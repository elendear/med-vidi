import { ReviewHelp } from "../review/ReviewHelp";
import { sampleVisit } from "../../domain/audio";
import { Playback, useCuePlayer } from "../review/playback";
import { SelectField } from "../../ui/SelectField";
import { Recording } from "../review/Recording";
import { useState, useRef } from "react";
import { ArrowLeft, Undo2 } from "lucide-react";
import data from "../../Trace-Agent-Kit/visits.json";
import {
  create,
  empty,
  reduce,
  type Action,
  type Review,
  type Source,
} from "../../domain/review";
import { Brand, ConfirmDecision, Sheet, notice } from "../../ui/primitives";
import { ReviewItem, ReviewProgress, SourceLink, date } from "../review/Items";
import {
  ChangeHistory,
  EvidencePanel,
  Preview,
  ReadNote,
  VisitQueue,
} from "../review/Panels";
import t from "../review/trace.module.css";
import s from "./system.module.css";
import type { Part } from "./Page";

const [alex, jamie] = data.visits;
const draft = (v = alex) => create(v, v.draft);
const start = Date.UTC(2026, 3, 16, 12);
function apply(r: Review, ...actions: Action[]) {
  return actions.reduce(
    (state, action) =>
      reduce(state, action, start + state.history.length * 60000),
    r,
  );
}
const sleep =
  "Falling asleep is easier, but the patient still wakes twice most nights.";
const edited = apply(
  draft(),
  { type: "edit", id: "alex-1", value: sleep },
  { type: "save", id: "alex-1" },
);
const excluded = apply(draft(), { type: "exclude", id: "alex-3" });
const incomplete = apply(
  edited,
  { type: "accept", id: "alex-0" },
  { type: "exclude", id: "alex-3" },
);
const complete = apply(
  incomplete,
  { type: "edit", id: "alex-2", value: "Patient works from home on Fridays." },
  { type: "save", id: "alex-2" },
  { type: "accept", id: "alex-4" },
);
const blank = draft().claims.reduce(
  (r, c) => apply(r, { type: "exclude", id: c.id }),
  draft(),
);
const manual = apply(
  empty("failed"),
  { type: "manual" },
  {
    type: "edit",
    id: "manual",
    value: "Patient started a new job last week. Follow-up in two weeks.",
  },
  { type: "save", id: "manual" },
);
type Demo = { name: Part; mode: number; reset: () => void };
function Queue({ mode, reset }: Demo) {
  const [id, choose] = useState("alex");
  const records: Record<string, Review> = {
    alex: mode ? apply(complete, { type: "finalize" }) : edited,
    jamie: draft(jamie),
    taylor: empty("failed"),
  };
  const r = records[id],
    visit = data.visits.find((v) => v.id === id)!;
  return (
    <div className={s.queueDemo}>
      <VisitQueue
        visits={data.visits}
        records={records}
        id={id}
        choose={choose}
        reset={reset}
        sandbox
      />
      <div className={s.queueDetail} aria-live="polite">
        <strong>
          {visit.name}, {visit.age}
        </strong>
        <p>
          {visit.visitType} · {date(visit.date)}
        </p>
        <p data-severity={r.phase === "failed" ? "error" : undefined}>
          {r.phase === "failed"
            ? "Draft unavailable. The transcript is still available."
            : r.final
              ? "Finalized · Read-only demo"
              : r.claims.filter((c) => c.decision !== "pending").length +
                " of " +
                r.claims.length +
                " reviewed"}
        </p>
      </div>
    </div>
  );
}
function Confirm({ mode }: Demo) {
  const [done, set] = useState(false);
  const [trigger, title, description, label, result] = [
    [
      "Accept",
      "Keep the original wording?",
      "The note will include “Patient sleeps through the night.” despite the warning.",
      "Keep original",
      "Original wording accepted.",
    ],
    [
      "Finalize demo note",
      "Finalize demo note?",
      "This visit becomes read-only. Nothing will be signed or sent.",
      "Finalize demo note",
      "Finalized · Read-only demo",
    ],
    [
      "Reset demo",
      "Reset all three visits?",
      "This deletes local edits, decisions, history, recordings, transcripts and annotations for all visits.",
      "Reset demo",
      "Example reset.",
    ],
  ][mode];
  return (
    <div className={s.center}>
      <ConfirmDecision
        key={mode}
        title={title}
        description={description}
        warning={mode === 0}
        primary={mode === 1}
        className={mode === 1 ? t.primary : t.btn}
        label={label}
        onConfirm={() => set(true)}
      >
        {trigger}
      </ConfirmDecision>
      <span role="status">{done ? result : "Awaiting confirmation"}</span>
    </div>
  );
}
function Overlay({ mode }: Demo) {
  const [open, set] = useState(false);
  return (
    <div className={s.center}>
      <button className={t.solid} onClick={() => set(true)}>
        {mode ? "Open source drawer" : "Open history"}
      </button>
      {open && (
        <Sheet
          drawer={!!mode}
          title={mode ? "Source details" : "History · Alex Morgan"}
          close={() => set(false)}
        >
          {mode ? (
            <>
              <p className={t.summary} data-linked="true">
                {alex.draft.claims[1].text}
              </p>
              <EvidencePanel visit={alex} r={draft()} c={draft().claims[1]} />
            </>
          ) : (
            <ChangeHistory r={complete} />
          )}
          <small className={t.disclosure}>{notice}</small>
        </Sheet>
      )}
    </div>
  );
}
function Links({ mode }: Demo) {
  const v = mode ? jamie : alex;
  const playback = useCuePlayer();
  const cues = sampleVisit(v, false).sources;
  const [selected, set] = useState<Source>();
  const opener = useRef<HTMLButtonElement | null>(null);
  const citations = useRef<HTMLDivElement>(null);
  const sources =
    mode === 0
      ? [alex.sources[3]]
      : mode === 1
        ? [jamie.sources[0]]
        : [jamie.sources[0], jamie.sources[2]];
  const turn = selected ?? sources[0];
  const passage = (source: Source) => (
    <>
      <strong>
        {date(source.date)} · {source.speaker} {source.time}
      </strong>
      <p>{source.text}</p>
    </>
  );
  return (
    <div className={s.padded}>
      <Playback.Provider value={playback}>
        <div className={s.linkRow}>
          <span>{v.draft.claims[mode ? 0 : 1].text}</span>
          <div ref={citations} className={s.citations}>
            {sources.map((source) => (
              <SourceLink
                key={source.id}
                source={cues.find((x) => x.id === source.id)!}
                open={() => {
                  opener.current = document.activeElement as HTMLButtonElement;
                  set(source);
                }}
              />
            ))}
          </div>
        </div>
        <div className={s.quote}>
          <div className={s.passage}>
            {/* Size the shared slot from the real examples, including wrapped lines. */}
            {[alex.sources[3], jamie.sources[0], jamie.sources[2]].map(
              (source) => (
                <div key={source.id} aria-hidden="true">
                  {passage(source)}
                </div>
              ),
            )}
            <div aria-live="polite" aria-atomic="true">
              {passage(turn)}
            </div>
          </div>
          <button
            className={t.plain}
            onClick={() => {
              playback.stop();
              const target =
                opener.current ?? citations.current?.querySelector("button");
              target?.focus();
            }}
          >
            <ArrowLeft />
            Return to statement
          </button>
        </div>
      </Playback.Provider>
    </div>
  );
}
function Evidence({ mode }: Demo) {
  const playback = useCuePlayer();
  const v = mode ? alex : jamie,
    r = draft(v);
  const [idx, select] = useState(mode === 0 ? 0 : mode === 1 ? 1 : 3);
  const c = r.claims[idx];
  const trigger = useRef<HTMLButtonElement>(null);
  const [step, jump] = useState(0);
  return (
    <div className={s.panelDemo}>
      <div>
        <span className={s.kicker}>Selected statement</span>
        <button
          ref={trigger}
          className={s.selected}
          data-linked={c.selectedSourceIds.length > 0}
          onClick={() => jump(step + 1)}
        >
          {c.currentText}
        </button>
      </div>
      <div className={s.panel}>
        <Playback.Provider value={playback}>
          <EvidencePanel
            key={step}
            step={step}
            visit={sampleVisit(v, false)}
            r={r}
            c={c}
            back={(row) => {
              select(r.claims.indexOf(row));
              playback.stop();
              trigger.current?.focus();
            }}
          />
        </Playback.Provider>
      </div>
    </div>
  );
}
function History({ mode }: Demo) {
  const [r, set] = useState([edited, excluded, draft()][mode]);
  const last = r.history.at(-1);
  return (
    <>
      {last && last.action !== "Undid change" && (
        <div className={s.historyTools}>
          <button
            className={t.plain}
            onClick={() => set(apply(r, { type: "undo", id: last.id }))}
          >
            <Undo2 />
            Undo last change
          </button>
        </div>
      )}
      <ChangeHistory r={r} />
    </>
  );
}
function ReviewExample({ name, mode }: Demo) {
  const progress = name === "ReviewProgress",
    preview = name === "Preview";
  const conflict = name === "ReviewItem" && mode === 3;
  const v = conflict ? jamie : alex;
  const seed = progress
    ? mode === 1
      ? complete
      : incomplete
    : preview
      ? [incomplete, complete, blank][mode]
      : name === "DecisionBar" && mode === 3
        ? edited
        : mode === 4
          ? excluded
          : draft(v);
  const [r, set] = useState(seed);
  const [idx, select] = useState(
    progress || preview ? 2 : conflict ? 0 : [1, 2, 3, 1, 3][mode],
  );
  const [reading, read] = useState(preview);
  const [source, show] = useState<Source>();
  const c = r.claims[idx],
    last = r.history.at(-1);
  const send = (a: Action) => {
    set((old) => apply(old, a));
    if (
      "id" in a &&
      ["save", "cancel", "accept", "exclude", "restore", "undo"].includes(
        a.type,
      )
    )
      requestAnimationFrame(() =>
        document.getElementById(a.id)?.focus({ preventScroll: true }),
      );
  };
  const next = () => {
    const order = [...r.claims.slice(idx + 1), ...r.claims.slice(0, idx + 1)];
    const row = order.find((x) => x.decision === "pending");
    if (row) {
      select(r.claims.indexOf(row));
      show(undefined);
    }
  };
  const open = (x?: Source) => {
    show(x || v.sources.find((src) => src.id === c.selectedSourceIds[0]));
    send({ type: "open", id: c.id });
  };
  if (r.final)
    return (
      <div className={t.read}>
        <strong>Finalized · Read-only demo</strong>
        <ReadNote r={r} />
      </div>
    );
  if (reading)
    return (
      <Preview
        r={r}
        send={send}
        go={(row) => {
          if (row) select(r.claims.indexOf(row));
          read(false);
          show(undefined);
        }}
      />
    );
  return (
    <div data-static={progress && mode === 2} className={s.review}>
      {!(progress && !r.claims.some((a) => a.decision === "pending")) && (
        <>
          <ul>
            <ReviewItem
              c={c}
              visit={v}
              active
              open={open}
              send={send}
              undo={last?.id === c.id && last.action !== "Undid change"}
            />
          </ul>
          {source && (
            <EvidenceQuotes
              sources={
                conflict
                  ? v.sources.filter((x) => c.sourceIds.includes(x.id))
                  : [source]
              }
            />
          )}
        </>
      )}
      {progress || preview ? (
        <ReviewProgress
          review={r}
          next={next}
          preview={() => read(true)}
          reduced={progress && mode === 2}
        />
      ) : (
        <div className={s.decision} role="status">
          <span>
            Decision <b>{c.decision}</b>
          </span>
          <span>
            Evidence{" "}
            <b>
              {!c.sourceIds.length
                ? "Unavailable"
                : c.opened
                  ? "Opened"
                  : "Unopened"}
            </b>
          </span>
          <span>
            Revision <b>{c.revision}</b>
          </span>
        </div>
      )}
    </div>
  );
}
import {
  Language,
  LanguageSwitch,
  localVisit,
  localReview,
  useLanguage,
} from "../../ui/language";
import { Assistant, AITools } from "../review/Assistant";
import type { Task } from "../review/collaboration";
function EvidenceQuotes({ sources }: { sources: Source[] }) {
  const { ru, t: label } = useLanguage();
  return (
    <div className={s.quote} aria-live="polite">
      {sources.map((x) => (
        <div key={x.id}>
          <strong>
            {date(x.date, ru)} · {x.time || label("Prior note")} ·{" "}
            {label(x.speaker)}
          </strong>
          <p>{x.text}</p>
        </div>
      ))}
    </div>
  );
}
function Collaboration({ name, mode }: Demo) {
  const language = name === "LanguageSwitch",
    tools = name === "AITools";
  const example = mode === 2 ? jamie : alex;
  const { ru, t: label } = useLanguage();
  const v = localVisit(example, ru);
  const [raw, set] = useState(() => draft(example));
  const r = localReview(raw, ru);
  const [task, open] = useState<Task>();
  const [index, focus] = useState(mode === 2 ? 0 : tools && mode === 3 ? 3 : 1);
  const c = r.claims[index] || r.claims[0];
  const send = (a: Action) => set((state) => apply(state, a));
  const close = () => open(undefined);
  const visibleSources = v.sources.filter((x) =>
    (c.draftEdit !== undefined ? c.sourceIds : c.selectedSourceIds).includes(
      x.id,
    ),
  );
  const actions = <AITools local={false} r={r} c={c} open={open} />;
  const initial: Task[] = ["ask", "rewrite", "clarify", "generate", "check"];
  return (
    <div className={s.collaboration} lang={ru ? "ru" : "en"}>
      {language && <LanguageSwitch />}
      {language && mode === 0 ? (
        <div className={s.quote}>
          <strong>
            {date(v.date, ru)} · 04:32 · {label("Patient")}
          </strong>
          <p>{v.sources[3].text}</p>
        </div>
      ) : (
        <>
          {tools && (mode === 0 || mode === 4) && (
            <AITools local={false} r={r} preview={mode === 4} open={open} />
          )}
          <ul>
            <ReviewItem
              c={c}
              visit={v}
              active
              open={() => send({ type: "open", id: c.id })}
              send={send}
              undo={
                r.history.at(-1)?.id === c.id &&
                r.history.at(-1)?.action !== "Undid change"
              }
              ai={tools && mode !== 0 && mode !== 4 ? actions : undefined}
            />
          </ul>
          {c.opened &&
            c.decision !== "excluded" &&
            visibleSources.length > 0 && (
              <EvidenceQuotes sources={visibleSources} />
            )}
          {!tools && !language && (
            <button
              className={t.solid}
              onClick={() => open(initial[mode])}
              disabled={
                c.draftEdit !== undefined ||
                c.decision === "excluded" ||
                (mode === 3 && !!r.history.length)
              }
            >
              Launch assistant
            </button>
          )}
        </>
      )}
      {task && (
        <Assistant
          task={task}
          visit={v}
          r={r}
          c={c}
          local={false}
          available={false}
          setLocal={() => {}}
          send={send}
          replaceDraft={(input) => {
            send({ type: "useDraft", visit: v, input, previous: raw });
            focus(0);
            close();
          }}
          go={(row) => {
            if (row) focus(r.claims.indexOf(row));
            close();
          }}
          close={close}
        />
      )}
    </div>
  );
}
import { ThemeSwitch } from "../../ui/ThemeSwitch";
function Appearance({ mode }: Demo) {
  const [dark, set] = useState(mode === 0);
  return (
    <div data-theme={dark ? "dark" : "light"} className={s.themeExample}>
      <div>
        {dark ? "Dark appearance" : "Light appearance"}
        <ThemeSwitch dark={dark} onChange={set} />
      </div>
      <p>
        <strong>04:32 · Patient</strong>
        <br />
        {alex.sources[3].text}
      </p>
    </div>
  );
}
function Choice({ mode }: Demo) {
  const [value, setValue] = useState("0");
  const speed = mode === 1;
  const labels = speed
    ? ["1×", "1.25×", "1.5×", "2×"]
    : mode === 2
      ? [
          "Morning follow-up · Check work schedule and sleep · 10:34:27",
          "Sample conversation",
        ]
      : ["English", "Русский"];
  const label = speed
    ? "Playback speed"
    : mode === 2
      ? "Audio clip"
      : "Spoken language";
  return (
    <div className={s.choice}>
      <span>{label}</span>
      <SelectField
        label={label}
        items={labels.map((text, i) => ({ label: text, value: String(i) }))}
        value={value}
        onChange={setValue}
        compact={speed}
        disabled={mode === 3}
      />
    </div>
  );
}
export function Live(props: Demo) {
  const { name, mode } = props;
  switch (name) {
    case "ReviewHelp": {
      const review =
        mode === 2
          ? draft(jamie)
          : mode === 3
            ? empty("failed")
            : mode === 4
              ? incomplete
              : draft();
      const claim = review.claims[mode === 2 ? 0 : mode === 1 ? 3 : 1];
      return (
        <div className={s.helpExample}>
          <span>
            {mode === 3
              ? "Draft unavailable"
              : mode === 4
                ? "Reviewed note"
                : claim.currentText}
          </span>
          <ReviewHelp
            review={review}
            claim={claim}
            preview={mode === 4}
            ai
            audio
          />
        </div>
      );
    }
    case "ThemeSwitch":
      return <Appearance {...props} />;
    case "Assistant":
    case "AITools":
    case "LanguageSwitch":
      return (
        <Language persist={false}>
          <Collaboration {...props} />
        </Language>
      );
    case "Brand":
      return (
        <div
          className={s.center}
          style={{
            background: [
              "var(--trace-surface)",
              "var(--trace-canvas)",
              "var(--trace-surface-muted)",
            ][mode],
          }}
        >
          <Brand />
          <span>{notice}</span>
        </div>
      );
    case "Sheet":
      return <Overlay {...props} />;
    case "VisitQueue":
      return <Queue {...props} />;
    case "ConfirmDecision":
      return <Confirm {...props} />;
    case "ChangeHistory":
      return <History {...props} />;
    case "SourceLink":
      return <Links {...props} />;
    case "SelectField":
      return <Choice {...props} />;
    case "Recording":
      return (
        <Language persist={false}>
          <Recording key={mode} sampleOnly visitId={mode ? "jamie" : "alex"} />
        </Language>
      );
    case "EvidencePanel":
      return <Evidence {...props} />;
    case "ReadNote":
      return (
        <div className={t.read}>
          <ReadNote
            r={[complete, complete, manual, blank][mode]}
            original={mode === 1}
          />
        </div>
      );
    default:
      return <ReviewExample {...props} />;
  }
}
