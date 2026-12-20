import { it, expect } from "vitest";
import data from "../Trace-Agent-Kit/visits.json";
import {
  issue,
  recordSchema,
  canGenerate,
  create,
  reduce,
  sections,
  type Action,
} from "./review";
import { concern, diff, generate } from "../features/review/collaboration";
import { localReview, localVisit } from "../ui/language";
const [alex, jamie] = data.visits;
const r = create(alex, alex.draft);
const apply: Action = {
  type: "applyAI",
  id: "alex-1",
  source: alex.sources[3],
  revision: 0,
  value: "Wakes twice most nights.",
};
it("rejects a stale reply, a foreign source, an excluded row and unfinished edits", () => {
  for (const a of [
    { ...apply, source: jamie.sources[0] },
    { ...apply, value: " " },
    { ...apply, revision: -1 },
    { ...apply, id: "alex-3" },
  ])
    expect(reduce(r, a, 5)).toBe(r);
  for (const state of [
    reduce(r, apply, 1),
    reduce(r, { type: "exclude", id: apply.id }, 1),
    reduce(r, { type: "edit", id: apply.id }, 1),
    { ...r, final: true },
  ])
    expect(reduce(state, apply, 2)).toBe(state);
});
it("retains provenance, exact source and undo for the clinician’s choice", () => {
  const j = create(jamie, jamie.draft);
  const state = reduce(
    j,
    {
      ...apply,
      id: "jamie-0",
      source: jamie.sources[2],
      value: "Switched to days last Monday.",
    },
    3,
  );
  expect(state.claims[0]).toMatchObject({
    selectedSourceIds: ["jamie-s3"],
    sourceIds: ["jamie-s1", "jamie-s3"],
    provenance: "AI suggestion · approved",
  });
  expect(sections(state)[0].text).toBe("Switched to days last Monday.");
  expect(
    reduce(state, { type: "undo", id: "jamie-0" }, 4).claims[0]
      .selectedSourceIds,
  ).toEqual(["jamie-s1", "jamie-s3"]);
});
it("checks current text even when the draft supplied no warning", () => {
  const c = r.claims[2];
  expect(c.flags).toEqual([]);
  expect(concern(c, alex, (x) => x)).toContain("Fridays");
  expect(
    concern(
      { ...c, currentText: "Works from home on Fridays." },
      alex,
      (x) => x,
    ),
  ).toBe("");
  expect(
    concern(
      localReview(r, true).claims[2],
      localVisit(alex, true),
      (_, y) => y,
    ),
  ).toContain("пятниц");
});
it("never translates authored revisions or unfinished text", () => {
  const state = reduce(
    reduce(r, apply, 2),
    { type: "edit", id: "alex-2", value: "My own text" },
    3,
  );
  const localized = localReview(state, true);
  expect(localized.claims[1].currentText).toBe(apply.value);
  expect(localized.claims[2].draftEdit).toBe("My own text");
  expect(localized.history[0].after.currentText).toBe(apply.value);
  expect(localized.claims[0].currentText).not.toBe(r.claims[0].currentText);
});
it("preserves both strings in a revision comparison", () => {
  for (const [a, b] of [
    ["one word", "one more word"],
    ["", "a"],
    ["a b c", "a c"],
    ["x", "x"],
    ["было так", "стало так"],
  ]) {
    const [start, before, after, end] = diff(a, b);
    expect(start + before + end).toBe(a);
    expect(start + after + end).toBe(b);
  }
});
it("replaces only the same pristine snapshot with validated evidence", () => {
  const action: Action = {
    type: "useDraft",
    visit: alex,
    previous: r,
    input: { claims: [alex.draft.claims[0]] },
  };
  expect(reduce(r, action, 1).claims).toHaveLength(1);
  expect(reduce(r, { ...action, input: alex.draft }, 1)).toBe(r);
  const edited = reduce(r, apply, 2);
  expect(canGenerate(edited)).toBe(false);
  expect(reduce(edited, action, 3)).toBe(edited);
  expect(reduce(edited, { ...action, previous: edited }, 3)).toBe(edited);
});
it("cancels draft composition before any candidate can be returned", async () => {
  const controller = new AbortController();
  const draft = generate(
    alex,
    {
      t: (x) => x,
      local: false,
      ru: false,
      variation: 0,
      signal: controller.signal,
    },
    () => {},
  );
  controller.abort();
  await expect(draft).rejects.toMatchObject({ name: "AbortError" });
});
it("blocks unsupported model numbers while allowing explicit source counts", () => {
  expect(
    reduce(
      r,
      {
        ...apply,
        value: "Patient wakes twice most nights with 90% certainty.",
      },
      3,
    ),
  ).toBe(r);
  expect(
    reduce(r, { ...apply, value: "Patient wakes 2 times most nights." }, 3)
      .history,
  ).toHaveLength(1);
});
it("keeps suggestion attribution and validation through manual edits, reload and undo", () => {
  const id = apply.id;
  const staged = reduce(r, { ...apply, type: "editAI" }, 1);
  const restored = recordSchema.parse(JSON.parse(JSON.stringify(staged)));
  const save: Action = { type: "save", id };
  expect(reduce(restored, save, 2)).toEqual(reduce(r, apply, 2));
  const edited = reduce(
    restored,
    { type: "edit", id, value: "Wakes twice on most nights." },
    2,
  );
  const saved = reduce(edited, save, 3);
  expect(saved.claims[1].provenance).toBe(
    "AI suggestion · edited by clinician",
  );
  expect(saved.history[0].action).toBe("Edited AI suggestion");
  expect(saved.claims[1].suggestion).toBeUndefined();
  expect(reduce(saved, { type: "undo", id }, 4).claims[1].provenance).toBe(
    "AI draft",
  );
  expect(reduce(staged, { type: "cancel", id }, 3)).toEqual(r);
  expect(reduce(r, { ...apply, type: "editAI", revision: -1 }, 1)).toBe(r);
});
it("does not bypass source checks by opening the editor or switching evidence", () => {
  const blocked = reduce(
    r,
    { ...apply, type: "editAI", value: "Wakes 9 times." },
    1,
  );
  const padded = reduce(
    blocked,
    { type: "edit", id: apply.id, value: "  Wakes   9 times." },
    2,
  );
  expect(issue(padded.claims[1])).toBeTruthy();
  expect(reduce(padded, { type: "save", id: apply.id }, 3)).toBe(padded);
  const id = "jamie-0";
  const proposal = reduce(
    create(jamie, jamie.draft),
    {
      ...apply,
      id,
      type: "editAI",
      source: jamie.sources[2],
      value: "Working days since Monday.",
    },
    1,
  );
  const other = reduce(
    proposal,
    { type: "choose", id, value: jamie.sources[0].id },
    2,
  );
  expect(issue(other.claims[0])).toContain("selected source");
  expect(reduce(other, { type: "save", id }, 3)).toBe(other);
});
