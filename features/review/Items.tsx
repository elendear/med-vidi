import { useChangeFeedback } from "../../ui/useChangeFeedback";
import { Cue } from "./playback";
import { useLanguage } from "../../ui/language";
import { useState, useEffect, useRef } from "react";
import {
  Check,
  CheckCircle2,
  CircleDashed,
  TriangleAlert,
  Unlink,
  MinusCircle,
  RotateCcw,
  FileText,
  ArrowRight,
  Undo2,
} from "lucide-react";
import { TextMorph } from "torph/react";
import { ConfirmDecision } from "../../ui/primitives";
import {
  issue,
  unchangedSuggestion,
  type Claim,
  type Action,
  type Visit,
  type Source,
  type Review,
} from "../../domain/review";
import s from "./trace.module.css";
export const date = (iso: string, ru = false) =>
  new Date(iso + "T12:00:00").toLocaleDateString(ru ? "ru-RU" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export type Dispatch = (a: Action) => void;
export function SourceLink({
  source,
  open,
}: {
  source: Source;
  open: () => void;
}) {
  const { t, ru } = useLanguage();
  if (source.cue) return <Cue source={source} open={open} className={s.time} />;
  return (
    <button
      className={s.time}
      aria-label={
        t("Open source ") +
        (source.time || t("Prior note ") + date(source.date, ru))
      }
      onClick={open}
    >
      {!source.time && <FileText />}
      {source.time || t("Prior note")}
    </button>
  );
}
export function DecisionBar({
  ai,
  c,
  send,
  open,
}: {
  ai?: React.ReactNode;
  c: Claim;
  send: Dispatch;
  open: () => void;
}) {
  const { t } = useLanguage();
  const accept = () => send({ type: "accept", id: c.id, confirmed: true });
  return (
    <div
      className={s.actions}
      role="group"
      aria-label={t("Decisions for ") + c.currentText}
    >
      <button
        className={s.btn}
        onClick={() => send({ type: "edit", id: c.id })}
      >
        {t("Edit")}
      </button>
      {c.sourceIds.length > 0 &&
        c.decision === "pending" &&
        (c.flags.length ? (
          c.opened ? (
            <ConfirmDecision
              warning
              title={t("Keep the original wording?")}
              description={
                t("The reviewed note will include “") +
                c.originalText +
                t("” despite the warning.")
              }
              label={t("Keep original")}
              onConfirm={accept}
            >
              <Check />
              {t("Accept")}
            </ConfirmDecision>
          ) : (
            <button
              className={s.openEvidence}
              onClick={() => open()}
              title={t("Open the source before accepting")}
            >
              {t("Open source")}
            </button>
          )
        ) : (
          <button className={s.btn} onClick={accept}>
            <Check />
            {t("Accept")}
          </button>
        ))}
      {c.id !== "manual" && (
        <button
          className={s.plain}
          onClick={() => send({ type: "exclude", id: c.id })}
        >
          {t("Exclude")}
        </button>
      )}
      {ai && <div className={s.inlineAI}>{ai}</div>}
    </div>
  );
}
function Editor({
  c,
  send,
  sources,
}: {
  c: Claim;
  send: Dispatch;
  sources: Source[];
}) {
  const { t, ru } = useLanguage();
  const [tried, set] = useState(false);
  const error = tried ? issue(c) : "";
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        set(true);
        if (issue(c)) {
          input.current?.focus();
          return;
        }
        send({ type: "save", id: c.id });
      }}
    >
      {c.flags.includes("conflicting_sources") && (
        <fieldset>
          <legend>{t("Source for this change")}</legend>
          {sources.map((x) => (
            <label key={x.id}>
              <input
                type="radio"
                name="source"
                checked={c.choice === x.id}
                onChange={() => send({ type: "choose", id: c.id, value: x.id })}
              />
              {date(x.date, ru)} · {x.time || t("Prior note")}
            </label>
          ))}
        </fieldset>
      )}
      {c.suggestion && (
        <p className={s.editOrigin} role="status">
          {unchangedSuggestion(c)
            ? t("AI suggestion", "Предложение ИИ")
            : t("AI suggestion · edited by clinician")}
        </p>
      )}
      <textarea
        ref={input}
        onKeyDown={(e) => {
          if (
            e.key !== "Enter" ||
            !(e.ctrlKey || e.metaKey) ||
            e.altKey ||
            e.shiftKey ||
            e.repeat ||
            e.nativeEvent.isComposing ||
            e.defaultPrevented
          )
            return;
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
        }}
        aria-label={c.id === "manual" ? t("Visit note") : t("Edit statement")}
        rows={c.id === "manual" ? 9 : 3}
        value={c.draftEdit}
        aria-invalid={!!error}
        aria-describedby={error ? c.id + "-error" : undefined}
        onChange={(e) =>
          send({ type: "edit", id: c.id, value: e.target.value })
        }
      />
      {error && (
        <p id={c.id + "-error"} className={s.error} role="alert">
          {t(error)}
        </p>
      )}
      <div className={s.actions}>
        <button
          className={s.solid}
          aria-keyshortcuts="Control+Enter Meta+Enter"
          title={t("Save changes") + " · Ctrl / ⌘ + Enter"}
        >
          <Check />
          {t("Save changes")}
        </button>
        {(c.id !== "manual" || c.currentText) && (
          <button
            type="button"
            className={s.btn}
            onClick={() => send({ type: "cancel", id: c.id })}
          >
            {t("Cancel")}
          </button>
        )}
      </div>
    </form>
  );
}
export function ReviewItem({
  line,
  ai,
  c,
  visit,
  active,
  open,
  send,
  undo,
}: {
  c: Claim;
  visit: Visit;
  active: boolean;
  open: (src?: Source) => void;
  send: Dispatch;
  undo: boolean;
  line?: number;
  ai?: React.ReactNode;
}) {
  const { t } = useLanguage();
  const sources = c.sourceIds.map((id) =>
    visit.sources.find((x) => x.id === id)!,
  );
  const pending = c.decision === "pending",
    editing = c.draftEdit !== undefined,
    missing = c.flags.includes("missing_source"),
    conflict = c.flags.includes("conflicting_sources");
  const feedback = useChangeFeedback<HTMLLIElement>(active ? c.id : undefined);
  const showIssue = pending && c.flags.length > 0;
  const undoBtn = undo && !editing && (
    <button className={s.undo} onClick={() => send({ type: "undo", id: c.id })}>
      <Undo2 />
      {t("Undo")}
    </button>
  );
  return (
    <li
      ref={feedback}
      id={c.id}
      tabIndex={-1}
      className={s.item}
      data-active={active}
      data-linked={c.selectedSourceIds.length > 0}
      data-excluded={c.decision === "excluded"}
    >
      {c.decision === "excluded" ? (
        <div className={s.excluded}>
          <MinusCircle />
          <span>
            {t("Excluded")} · {c.currentText}
          </span>
          <button
            className={s.plain}
            onClick={() => send({ type: "restore", id: c.id })}
          >
            <RotateCcw />
            {t("Restore")}
          </button>
          {undoBtn}
        </div>
      ) : (
        <>
          <div className={s.row}>
            <button
              className={s.statement}
              onClick={() => open()}
              aria-current={active ? "true" : undefined}
            >
              {pending ? (
                line ? (
                  <span aria-hidden className={s.lineNumber}>
                    {String(line).padStart(2, "0")}
                  </span>
                ) : (
                  <CircleDashed />
                )
              ) : (
                <CheckCircle2 className={s.decided} />
              )}
              <span>{c.currentText || t("Manual note")}</span>
            </button>
            <div className={s.links}>
              {sources
                .filter((x) => editing || c.selectedSourceIds.includes(x.id))
                .map((x) => (
                  <SourceLink key={x.id} source={x} open={() => open(x)} />
                ))}
            </div>
          </div>
          <div className={s.details}>
            {showIssue && (
              <div className={s.reason}>
                <span
                  className={s.warning}
                  data-severity={missing ? "error" : "warning"}
                >
                  {missing ? <Unlink /> : <TriangleAlert />}
                  {missing
                    ? t("No source found")
                    : conflict
                      ? t("Conflicting sources")
                      : t("Check wording")}
                </span>
                {active && (
                  <span>
                    {missing
                      ? t(
                          "No matching passage. Exclude this or write your own statement.",
                        )
                      : conflict
                        ? ai
                          ? t(
                              "AI asks: Which schedule should I use, nights or days?",
                              "Вопрос ИИ. Какие смены указать, ночные или дневные?",
                            )
                          : t("The two records disagree. Compare their dates.")
                        : visit.recording
                          ? t(
                              "Check the wording and who said it.",
                              "Сверьте формулировку и уточните, кто это сказал.",
                            )
                          : t("The draft may change what the patient said.")}
                  </span>
                )}
              </div>
            )}
            {!pending && (
              <div className={s.status}>
                <span>
                  {c.decision === "accepted" ? t("Accepted") : t(c.provenance)}
                </span>
                {undoBtn}
              </div>
            )}
            {active ? (
              editing ? (
                <Editor c={c} sources={sources} send={send} />
              ) : (
                <DecisionBar ai={ai} c={c} send={send} open={open} />
              )
            ) : (
              editing && <span className={s.hint}>{t("Unfinished edit")}</span>
            )}
          </div>
        </>
      )}
    </li>
  );
}
export function ReviewProgress({
  review: r,
  next,
  preview,
  reduced = false,
}: {
  review: Review;
  next: () => void;
  preview: () => void;
  reduced?: boolean;
}) {
  const { t } = useLanguage();
  const total = r.claims.length,
    count = r.claims.filter((c) => c.decision !== "pending").length;
  const [animate, set] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => set(!m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);
  return (
    <footer className={s.footer}>
      {!r.manual && (
        <>
          <div className={s.progress}>
            <span aria-hidden="true">
              <b>
                {animate && !reduced ? (
                  <TextMorph duration={180} ease="ease-out">
                    {String(count)}
                  </TextMorph>
                ) : (
                  count
                )}
              </b>{" "}
              {t("of", "из")} {total} {t("reviewed", "проверено")}
            </span>
            <span className={s.sr} role="status">
              {count} {t("of", "из")} {total} {t("reviewed", "проверено")}
            </span>
            <progress
              className={s.sr}
              aria-label={t("Statements reviewed")}
              max={total}
              value={count}
            />
            <span className={s.progressTrack} aria-hidden="true">
              <span
                style={{
                  transform:
                    "translateX(" +
                    ((100 * count) / Math.max(1, total) - 100) +
                    "%)",
                }}
              />
            </span>
          </div>
          {count < total && (
            <button className={s.next} onClick={next}>
              {t("Next unreviewed")}
            </button>
          )}
        </>
      )}
      <button className={s.primary} onClick={preview}>
        {t("Preview note")}
        <ArrowRight />
      </button>
    </footer>
  );
}
