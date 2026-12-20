import { unsupported } from "./evidence";
import { z } from "zod";
import type data from "../Trace-Agent-Kit/visits.json";
type Seed = (typeof data.visits)[number];
export type Visit = Omit<Seed, "draft" | "sources"> & {
  sources: Source[];
  recording?: string;
};
export type Source = Seed["sources"][number] & {
  cue?: { start: number; end: number; audio: string | Float32Array };
};
export const headings = {
  conversation: "Conversation",
  patient_report: "Patient report",
  follow_up: "Follow-up",
};
const nonempty = z.string().trim().min(1);
const statement = z.object({
  section: z.enum(["patient_report", "follow_up", "conversation"]),
  text: nonempty,
  sourceIds: z.array(nonempty),
  flags: z.array(
    z.enum(["check_wording", "missing_source", "conflicting_sources"]),
  ),
});
export const DraftSchema = z.object({ claims: z.array(statement).min(1) });
export function validate(input: unknown, v: Visit) {
  const draft = DraftSchema.parse(input);
  for (const c of draft.claims) {
    c.sourceIds = [...new Set(c.sourceIds)];
    if (
      v.recording
        ? c.section !== "conversation" || c.sourceIds.length !== 1
        : c.section === "conversation"
    )
      throw Error("Invalid recording evidence");
    if (
      c.sourceIds.some((id) => !v.sources.some((s) => s.id === id)) ||
      (c.flags.includes("conflicting_sources") && c.sourceIds.length < 2) ||
      (c.sourceIds.length && c.flags.includes("missing_source"))
    )
      throw Error("Invalid evidence");
    if (!c.sourceIds.length) c.flags = ["missing_source"];
  }
  return draft;
}
const version = z.object({
  currentText: z.string(),
  decision: z.enum(["pending", "accepted", "edited", "excluded"]),
  selectedSourceIds: z.array(z.string()),
  provenance: z.enum([
    "AI draft",
    "Edited by clinician",
    "Added by clinician",
    "AI suggestion · approved",
    "AI suggestion · edited by clinician",
  ]),
  revision: z.number(),
});
const claim = statement.extend(version.shape).extend({
  id: z.string(),
  originalText: z.string(),
  draftEdit: z.string().optional(),
  suggestion: z
    .object({
      text: z.string(),
      sourceId: z.string(),
      revision: z.number(),
      blocked: z.boolean(),
    })
    .optional(),
  choice: z.string().optional(),
  opened: z.boolean(),
});
export type Claim = z.infer<typeof claim>;
export const recordSchema = z.object({
  phase: z.enum(["idle", "generating", "ready", "failed"]),
  requestId: z.string().optional(),
  manual: z.boolean(),
  final: z.boolean(),
  claims: z.array(claim),
  history: z.array(
    z.object({
      id: z.string(),
      at: z.number(),
      action: z.string(),
      before: version,
      after: version,
    }),
  ),
});
export type Review = z.infer<typeof recordSchema>;
export function empty(phase: Review["phase"] = "idle"): Review {
  return { phase, claims: [], manual: false, final: false, history: [] };
}
export function create(v: Visit, input: unknown): Review {
  return {
    ...empty("ready"),
    claims: validate(input, v).claims.map((c, i) => ({
      ...c,
      id: v.id + "-" + i,
      originalText: c.text,
      currentText: c.text,
      decision: "pending",
      selectedSourceIds: c.sourceIds,
      provenance: "AI draft",
      revision: 0,
      opened: false,
    })),
  };
}
export const included = (c: Claim) =>
  c.decision === "accepted" || c.decision === "edited";
export function block(r: Review) {
  if (r.claims.some((c) => c.draftEdit !== undefined))
    return "Save or cancel unfinished edits first.";
  if (r.claims.some((c) => c.decision === "pending"))
    return "Review every statement before finalizing.";
  if (!r.claims.some(included))
    return "Include at least one statement to finalize.";
  return "";
}
export function sections(r: Review, original = false) {
  return (Object.keys(headings) as Claim["section"][])
    .map((key) => ({
      title: r.manual ? "Visit note" : headings[key],
      text: r.claims
        .filter((c) => c.section === key && (original || included(c)))
        .map((c) => (original ? c.originalText : c.currentText))
        .join(" "),
    }))
    .filter((s) => s.text);
}
const normalize = (text: string) => text.trim().replace(/\s+/g, " ");
export function unchangedSuggestion(c: Claim) {
  return (
    !!c.suggestion &&
    c.draftEdit !== undefined &&
    normalize(c.draftEdit) === normalize(c.suggestion.text)
  );
}
export function issue(c: Claim) {
  const text = c.draftEdit?.trim();
  if (!text) return "Enter a statement before saving.";
  if (text.replace(/\s+/g, " ") === c.originalText.trim().replace(/\s+/g, " "))
    return "Change the original wording or cancel this edit.";
  if (c.suggestion && unchangedSuggestion(c)) {
    if (c.choice !== c.suggestion.sourceId)
      return "Revise the suggestion to match the selected source.";
    if (
      c.suggestion.blocked ||
      c.revision !== c.suggestion.revision ||
      !c.sourceIds.includes(c.suggestion.sourceId)
    )
      return "Check the source and revise the suggestion before saving.";
  }
  if (c.flags.includes("conflicting_sources") && !c.choice)
    return "Choose the source for this change.";
  return "";
}
export function canGenerate(r: Review) {
  return (
    !r.final &&
    !r.manual &&
    !r.history.length &&
    r.phase !== "generating" &&
    r.claims.every((c) => c.decision === "pending" && c.draftEdit === undefined)
  );
}
export type Action =
  | { type: "useDraft"; visit: Visit; input: unknown; previous: Review }
  | {
      type: "applyAI" | "editAI";
      id: string;
      revision: number;
      value: string;
      source: Source;
    }
  | { type: "begin" | "failure"; requestId: string }
  | { type: "result"; requestId: string; visit: Visit; input: unknown }
  | { type: "manual" | "finalize" | "abort" }
  | {
      type:
        | "open"
        | "edit"
        | "cancel"
        | "save"
        | "accept"
        | "exclude"
        | "restore"
        | "undo"
        | "choose";
      id: string;
      value?: string;
      confirmed?: boolean;
    };
export function reduce(r: Review, a: Action, at: number): Review {
  if (r.final) return r;
  switch (a.type) {
    case "useDraft": {
      if (!canGenerate(r) || a.previous !== r) return r;
      try {
        const next = create(a.visit, a.input);
        if (
          next.claims.some(
            (c) =>
              !c.sourceIds.length ||
              c.text.length > 1200 ||
              !!unsupported(
                c.text,
                a.visit.sources.find((x) => x.id === c.sourceIds.at(-1))!,
                (s) => s,
              ),
          )
        )
          return r;
        return next;
      } catch {
        return r;
      }
    }
    case "begin":
      return r.phase === "ready" || r.phase === "generating"
        ? r
        : { ...empty("generating"), requestId: a.requestId };
    case "abort":
      return r.phase === "generating" ? empty("failed") : r;
    case "result":
    case "failure":
      if (r.phase !== "generating" || a.requestId !== r.requestId) return r;
      if (a.type === "result") {
        try {
          return create(a.visit, a.input);
        } catch {}
      }
      return empty("failed");
    case "manual":
      return r.phase === "ready"
        ? r
        : {
            ...empty("ready"),
            manual: true,
            claims: [
              {
                id: "manual",
                section: "patient_report",
                text: "Manual note",
                originalText: "",
                currentText: "",
                sourceIds: [],
                selectedSourceIds: [],
                flags: [],
                revision: 0,
                decision: "pending",
                draftEdit: "",
                opened: false,
                provenance: "Added by clinician",
              },
            ],
          };
    case "finalize":
      return block(r) ? r : { ...r, final: true };
  }
  const c = r.claims.find((x) => x.id === a.id);
  if (!c) return r;
  const update = (patch: Partial<Claim>) => ({
    ...r,
    claims: r.claims.map((x) => (x === c ? { ...c, ...patch } : x)),
  });
  const commit = (action: string, patch: Partial<Claim>) => {
    const before = version.parse(c),
      after = { ...before, ...patch, revision: c.revision + 1 };
    return {
      ...update({
        ...after,
        draftEdit: r.manual && !after.currentText ? "" : undefined,
        choice: undefined,
        suggestion: undefined,
      }),
      history: [...r.history, { id: c.id, action, before, after, at }],
    };
  };
  const approve = (text: string, sourceId: string) =>
    commit("Applied AI suggestion", {
      decision: "edited",
      currentText: text,
      selectedSourceIds: [sourceId],
      provenance: "AI suggestion · approved",
    });
  switch (a.type) {
    case "editAI":
    case "applyAI": {
      const text = a.value.trim();
      if (
        c.revision !== a.revision ||
        c.draftEdit !== undefined ||
        c.decision === "excluded" ||
        !c.sourceIds.includes(a.source.id) ||
        !text
      )
        return r;
      const blocked =
        text.length > 1200 ||
        normalize(text) === normalize(c.currentText) ||
        normalize(text) === normalize(c.originalText) ||
        !!unsupported(text, a.source, (s) => s);
      if (a.type === "editAI")
        return update({
          draftEdit: text,
          choice: a.source.id,
          suggestion: {
            text,
            sourceId: a.source.id,
            revision: a.revision,
            blocked,
          },
        });
      return blocked ? r : approve(text, a.source.id);
    }
    case "open":
      return update({ opened: true });
    case "edit":
      return c.decision === "excluded"
        ? r
        : update({
            draftEdit: a.value ?? c.currentText,
            choice:
              c.draftEdit === undefined && c.selectedSourceIds.length === 1
                ? c.selectedSourceIds[0]
                : c.choice,
          });
    case "choose":
      return a.value && c.sourceIds.includes(a.value)
        ? update({ choice: a.value })
        : r;
    case "cancel":
      return r.manual && !c.currentText
        ? r
        : update({
            draftEdit: undefined,
            choice: undefined,
            suggestion: undefined,
          });
    case "save": {
      if (issue(c)) return r;
      if (c.suggestion && unchangedSuggestion(c))
        return approve(c.suggestion.text, c.suggestion.sourceId);
      const assisted =
        !!c.suggestion ||
        c.provenance === "AI suggestion · approved" ||
        c.provenance === "AI suggestion · edited by clinician";
      if (
        !c.suggestion &&
        c.decision === "edited" &&
        c.currentText === c.draftEdit &&
        c.selectedSourceIds[0] === c.choice
      )
        return update({ draftEdit: undefined, choice: undefined });
      return commit(assisted ? "Edited AI suggestion" : "Edited", {
        decision: "edited",
        currentText: c.draftEdit!,
        selectedSourceIds: c.choice ? [c.choice] : c.sourceIds,
        provenance: assisted
          ? "AI suggestion · edited by clinician"
          : c.sourceIds.length
            ? "Edited by clinician"
            : "Added by clinician",
      });
    }
    case "accept":
      return !c.sourceIds.length ||
        c.draftEdit !== undefined ||
        c.decision !== "pending" ||
        (c.flags.length && (!a.confirmed || !c.opened))
        ? r
        : commit("Accepted", { decision: "accepted" });
    case "exclude":
      return r.manual || c.draftEdit !== undefined || c.decision === "excluded"
        ? r
        : commit("Excluded", { decision: "excluded" });
    case "restore":
      return c.decision === "excluded"
        ? commit(
            "Restored",
            r.history.findLast((h) => h.id === a.id && h.action === "Excluded")
              ?.before ?? { decision: "pending" },
          )
        : r;
    case "undo": {
      const last = r.history.at(-1);
      return last?.id === c.id &&
        last.action !== "Undid change" &&
        c.draftEdit === undefined
        ? commit("Undid change", last.before)
        : r;
    }
  }
}
