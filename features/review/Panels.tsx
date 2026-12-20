import { Cue } from "./playback";
import type { Clip } from "./AudioSessions";
import Link from "next/link";
import { Recording } from "./Recording";
import { useLanguage } from "../../ui/language";
import { useEffect, useRef, useState } from "react";
import { Tabs, TabsList, TabsTab, TabsPanel } from "@ui-sdk/react/tabs";
import { Listbox, ListboxItem } from "@ui-sdk/react/listbox";
import {
  ArrowUpRight,
  ArrowLeft,
  Search,
  X,
  CornerUpLeft,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Unlink,
} from "lucide-react";
import { ConfirmDecision, notice } from "../../ui/primitives";
import {
  sections,
  block,
  type Visit,
  type Claim,
  type Review,
} from "../../domain/review";
import type { Records } from "../../storage/local";
import { date, type Dispatch } from "./Items";
import s from "./trace.module.css";
export function VisitQueue({
  disclosure,
  visits,
  records,
  id,
  choose,
  reset,
  sandbox,
}: {
  visits: Visit[];
  records: Records;
  id: string;
  choose: (id: string) => void;
  reset: () => void;
  sandbox?: boolean;
  disclosure?: string;
}) {
  const { t } = useLanguage();
  return (
    <div className={s.queue}>
      <h2>
        {t("Visit queue")} <span>{visits.length}</span>
      </h2>
      <Listbox
        aria-label={t("Visit queue")}
        value={id}
        activation="manual"
        deselectable
        onValueChange={(value, details) => {
          // A second press on the active visit should return to that visit.
          if (!value) details.cancel();
          choose(value || id);
        }}
      >
        {visits.map((v) => {
          const r = records[v.id],
            status = r.final
              ? "Finalized"
              : r.phase === "failed"
                ? "Failed"
                : r.phase === "generating"
                  ? "Generating"
                  : v.initial === "in_review" ||
                      r.history.length ||
                      v.id === id ||
                      r.manual
                    ? "In review"
                    : "Ready";
          return (
            <ListboxItem key={v.id} value={v.id} className={s.visit}>
              <span>
                <strong>{v.name}</strong>
                <span className={s.visitStatus} data-state={status}>
                  {status === "Failed" ? (
                    <AlertCircle />
                  ) : status === "Finalized" ? (
                    <CheckCircle2 />
                  ) : null}
                  {t(status)}
                </span>
              </span>
            </ListboxItem>
          );
        })}
      </Listbox>
      <div className={s.utilities}>
        {!sandbox && (
          <Link className={s.plain} href="/case-study" prefetch={false}>
            {t("Case study")}
            <ArrowUpRight />
          </Link>
        )}
        <ConfirmDecision
          className={s.plain}
          title={t("Reset all three visits?")}
          description={t(
            "This deletes local edits, decisions, history, recordings, transcripts and annotations for all visits.",
          )}
          label={t("Reset demo")}
          onConfirm={reset}
        >
          <RotateCcw />
          {t("Reset demo")}
        </ConfirmDecision>
        <p>{disclosure ?? t(notice)}</p>
      </div>
    </div>
  );
}
export function EvidencePanel({
  visit: v,
  r,
  c,
  back,
  audio = false,
  onDraft,
  prior = false,
  step = 0,
}: {
  visit: Visit;
  r: Review;
  c?: Claim;
  back?: (c: Claim) => void;
  audio?: boolean | "sample";
  onDraft?: (clip: Clip) => void;
  prior?: boolean;
  step?: number;
}) {
  const { t, ru } = useLanguage();
  const [search, setSearch] = useState(false),
    [q, setQ] = useState("");
  const target = useRef<HTMLElement>(null);
  const multi = v.sources.some((x) => x.kind === "prior_note");
  const conflict =
    c?.flags.includes("conflicting_sources") && c.decision === "pending";
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const bounds = el.getBoundingClientRect();
    if (step || bounds.bottom > innerHeight - 30 || bounds.top < 90)
      el.scrollIntoView({
        block: "center",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }, [step, c?.id, prior]);
  function list(kind: string) {
    const lines = v.sources.filter(
      (x) => x.kind === kind && x.text.toLowerCase().includes(q.toLowerCase()),
    );
    return (
      <div className={s.lines}>
        {c && !c.sourceIds.length && !r.manual && (
          <p className={s.warning} data-severity="error">
            <Unlink size={16} aria-hidden />
            {t("No passage is linked to this statement.")}
          </p>
        )}
        {c && conflict && (
          <div className={s.compare}>
            {v.sources
              .filter((x) => c.sourceIds.includes(x.id))
              .map((x) => (
                <div key={x.id}>
                  <strong>
                    {date(x.date, ru)} · {x.time || t("Prior note")}
                  </strong>
                  <p>{x.text}</p>
                </div>
              ))}
          </div>
        )}
        {!lines.length && <p>{t("No matching passages.")}</p>}
        {lines.map((x) => {
          const linked = r.claims.filter(
            (a) =>
              a.selectedSourceIds.includes(x.id) && a.decision !== "excluded",
          );
          const active = linked.some((a) => a.id === c?.id);
          return (
            <article
              key={x.id}
              ref={active ? target : undefined}
              data-active={active}
              className={s.turn}
            >
              <div>
                <span
                  className={s.speaker}
                  data-provider={x.speaker === "Provider"}
                >
                  {t(x.speaker)}
                </span>
                <div className={s.turnControls}>
                  {x.cue && <Cue source={x} />}
                  {back && linked.length
                    ? linked.map((a, i) => (
                        <button
                          key={a.id}
                          onClick={() => back(a)}
                          className={s.stamp}
                          title={t("Return to statement", "Вернуться к фразе")}
                          aria-label={
                            (x.time || date(x.date, ru)) +
                            (linked.length > 1 ? " · " + (i + 1) : "") +
                            t(" Return to ") +
                            a.currentText
                          }
                        >
                          {!x.cue && (x.time || date(x.date, ru))}
                          {linked.length > 1 && " · " + (i + 1)}
                          <CornerUpLeft />
                        </button>
                      ))
                    : !x.cue && <span>{x.time || date(x.date, ru)}</span>}
                </div>
              </div>
              <p>{x.text}</p>
            </article>
          );
        })}
      </div>
    );
  }
  return (
    <div className={s.evidence}>
      <div className={s.head}>
        <h2>{multi ? t("Sources") : t("Transcript")}</h2>
        {audio && (
          <Recording
            visitId={v.id}
            onDraft={onDraft}
            readOnly={!!r.final}
            sampleOnly={audio === "sample"}
          />
        )}
        <button
          aria-label={search ? t("Close search") : t("Search transcript")}
          className={s.icon}
          onClick={() => {
            setSearch(!search);
            setQ("");
          }}
        >
          {search ? <X /> : <Search />}
        </button>
      </div>
      {search && (
        <input
          autoFocus
          aria-label={t("Search passages")}
          placeholder={t("Search passages")}
          className={s.search}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      )}
      {multi ? (
        <Tabs
          className={s.tabs}
          key={step}
          defaultValue={prior ? "prior" : "today"}
        >
          <TabsList aria-label={t("Evidence")}>
            <TabsTab value="today">{t("Transcript")}</TabsTab>
            <TabsTab value="prior">{t("Prior note")}</TabsTab>
          </TabsList>
          <TabsPanel value="today">{list("transcript")}</TabsPanel>
          <TabsPanel value="prior">{list("prior_note")}</TabsPanel>
        </Tabs>
      ) : (
        list("transcript")
      )}
    </div>
  );
}
export function ReadNote({
  r,
  original = false,
}: {
  r: Review;
  original?: boolean;
}) {
  const { t } = useLanguage();
  const parts = sections(r, original);
  return (
    <>
      {parts.length ? (
        parts.map((p) => (
          <section key={t(p.title)}>
            <h3>{p.title}</h3>
            <p>{p.text}</p>
          </section>
        ))
      ) : (
        <p>{t("No statements included yet.")}</p>
      )}
    </>
  );
}
export function Preview({
  ai,
  r,
  go,
  send,
}: {
  r: Review;
  ai?: React.ReactNode;
  go: (c?: Claim) => void;
  send: Dispatch;
}) {
  const { t } = useLanguage();
  const [original, set] = useState(false);
  return (
    <>
      <div className={s.head}>
        <h2>{t("Preview note")}</h2>
        <button className={s.plain} onClick={() => go()}>
          <ArrowLeft />
          {t("Back to review")}
        </button>
      </div>
      {!original && ai}
      <div className={s.read}>
        {!r.manual && (
          <div className={s.switcher}>
            {["Reviewed", "Original"].map((x, i) => (
              <button
                key={x}
                aria-pressed={original === !!i}
                onClick={() => set(!!i)}
              >
                {t(x)}
              </button>
            ))}
          </div>
        )}
        <h2>{original ? t("Original draft") : t("Reviewed note")}</h2>
        <ReadNote r={r} original={original} />
        {(["pending", "excluded"] as const).map((d) => {
          const rows = r.claims.filter((c) => c.decision === d);
          return (
            !!rows.length && (
              <section key={d}>
                <h3>
                  {d === "pending" ? t("Remaining to review") : t("Excluded")} (
                  {rows.length})
                </h3>
                {rows.map((c) => (
                  <button
                    key={c.id}
                    className={s.return}
                    onClick={() => {
                      if (d === "excluded") send({ type: "restore", id: c.id });
                      go(c);
                    }}
                  >
                    {c.currentText || t("Manual note")}{" "}
                    <b>{d === "excluded" ? t("Restore") : t("Review")}</b>
                  </button>
                ))}
              </section>
            )
          );
        })}
      </div>
      <div className={s.footer}>
        <span
          className={s.hint}
          data-severity={!original && block(r) ? "warning" : undefined}
        >
          {original
            ? t("Switch to Reviewed to finalize.")
            : t(block(r)) || t("Local demo only. Nothing will be sent.")}
        </span>
        <ConfirmDecision
          className={s.primary}
          primary
          disabled={!!block(r) || original}
          title={t("Finalize demo note?")}
          description={t(
            "This visit will become read-only until you reset the demo. Nothing will be signed or sent.",
          )}
          label={t("Finalize demo note")}
          onConfirm={() => send({ type: "finalize" })}
        >
          {t("Finalize demo note")}
        </ConfirmDecision>
      </div>
    </>
  );
}
export function ChangeHistory({ r }: { r: Review }) {
  const { t, ru } = useLanguage();
  return (
    <div className={s.history}>
      {!r.history.length && <p>{t("No decisions yet.")}</p>}
      {r.history.toReversed().map((h, i) => (
        <section key={i}>
          <h3>{t(h.action)}</h3>
          <p className={s.hint}>
            {t("Clinician")} ·{" "}
            {new Date(h.at).toLocaleString(ru ? "ru-RU" : "en-US", {
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            · {t("Revision", "Версия")} {h.after.revision}
          </p>
          {h.before.currentText === h.after.currentText ? (
            <>
              <p className={s.changeLabel}>
                {t(h.before.decision)} → {t(h.after.decision)}
              </p>
              <p>{h.after.currentText || t("Empty")}</p>
            </>
          ) : (
            <>
              <p className={s.changeLabel}>
                {t("Before", "Было")} · {t(h.before.decision)}
              </p>
              <p className={s.oldText}>{h.before.currentText || t("Empty")}</p>
              <p className={s.changeLabel}>
                {t("After", "Стало")} · {t(h.after.decision)}
              </p>
              <p>{h.after.currentText || t("Empty")}</p>
            </>
          )}
        </section>
      ))}
    </div>
  );
}
