"use client";
import { ReviewHelp } from "./ReviewHelp";
import { Playback, useCuePlayer } from "./playback";
import { recordingVisit, sampleVisit } from "../../domain/audio";
import { SelectField } from "../../ui/SelectField";
import { AudioSessions, useAudioSessions, type Clip } from "./AudioSessions";
import { ThemeSwitch } from "../../ui/ThemeSwitch";
import {
  useLanguage,
  LanguageSwitch,
  Language,
  localReview,
  localVisit,
} from "../../ui/language";
import { useEffect, useState, useRef } from "react";
import { Assistant, AITools } from "./Assistant";
import { hosted } from "./local";
import type { Task } from "./collaboration";
import {
  History,
  PanelLeft,
  MessagesSquare,
  AlertCircle,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import { Brand, Sheet, notice } from "../../ui/primitives";
import {
  headings,
  empty,
  reduce,
  type Action,
  type Visit,
  type Claim,
  type Source,
} from "../../domain/review";
import { key, restore, type Records } from "../../storage/local";
import {
  EvidencePanel,
  VisitQueue,
  Preview,
  ChangeHistory,
  ReadNote,
} from "./Panels";
import { ReviewItem, ReviewProgress, date } from "./Items";
import s from "./trace.module.css";
export default function Workspace(props: Parameters<typeof Desk>[0]) {
  if (!props.sandbox) return <Desk {...props} />;
  return (
    <Language persist={false}>
      <AudioSessions>
        <Desk {...props} />
      </AudioSessions>
    </Language>
  );
}
function Desk({
  visits,
  initial,
  sandbox = false,
  unavailable = false,
  reduced = false,
  startId = "",
}: {
  visits: Visit[];
  initial: Records;
  sandbox?: boolean;
  unavailable?: boolean;
  reduced?: boolean;
  startId?: string;
}) {
  const { t, ru } = useLanguage();
  const sessions = useAudioSessions();
  // Capture shortcuts even when focus is on the page rather than a button.
  const [keyboard, setKeyboard] = useState(false);
  useEffect(() => {
    const keys = () => setKeyboard(true);
    const pointer = () => setKeyboard(false);
    window.addEventListener("keydown", keys, true);
    window.addEventListener("pointerdown", pointer, true);
    return () => {
      window.removeEventListener("keydown", keys, true);
      window.removeEventListener("pointerdown", pointer, true);
    };
  }, []);
  const player = useCuePlayer();
  const [candidate, propose] = useState<Clip>();
  const [task, assist] = useState<Task>();
  const [available, enable] = useState(hosted && !sandbox),
    [local, setLocal] = useState(false);
  useEffect(() => {
    if (
      sandbox ||
      hosted ||
      !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
    )
      return;
    const control = new AbortController();
    fetch("/api/local/engine?status", { signal: control.signal })
      .then((response) => response.json())
      .then((data) => {
        if (data.available && !control.signal.aborted) {
          enable(true);
        }
      })
      .catch(() => {});
    return () => control.abort();
  }, [sandbox]);
  const [records, setRecords] = useState(initial),
    [id, setId] = useState(visits[0].id),
    [loaded, load] = useState(sandbox),
    [warning, warn] = useState("");
  const [selected, select] = useState(startId),
    [overlay, show] = useState(""),
    [preview, read] = useState(false);
  const [source, setSource] = useState({ step: 0, prior: false });
  const controller = useRef<AbortController | null>(null);
  const seed = visits.find((x) => x.id === id)!;
  const session = sessions?.[0][id];
  const drafts = session?.clips.filter((x) => x.review) ?? [];
  const bound = drafts.find((x) => x.id === session?.working);
  const canAssist = !sandbox || visits.length > 1;
  const translated = localVisit(seed, ru);
  const v = bound
    ? recordingVisit(seed, bound)
    : canAssist
      ? sampleVisit(translated, ru)
      : translated;
  const raw = bound?.review ?? records[id];
  const r = bound ? raw : localReview(raw, ru);
  const last = r.history.at(-1);
  const stop = player.stop;
  useEffect(() => () => stop(), [stop, id, ru, bound?.id, task, preview]);
  function switchDocument(clip?: Clip) {
    stop();
    show("");
    select("");
    read(false);
    setSource((prev) => ({ step: prev.step + 1, prior: false }));
    if (clip && !clip.review) {
      propose(clip);
      assist("generate");
      return;
    }
    sessions?.[1]((all) => ({
      ...all,
      [id]: { ...all[id], working: clip?.id, active: clip?.id ?? "sample" },
    }));
  }
  function closeAssistant() {
    assist(undefined);
    propose(undefined);
  }
  function applyRecordingDraft(clip: Clip, input: unknown) {
    const visit = recordingVisit(seed, clip);
    const previous = empty("ready");
    const review = reduce(
      previous,
      { type: "useDraft", visit, input, previous },
      0,
    );
    if (review === previous || r.final) return;
    sessions?.[1]((all) => {
      const current = all[id];
      if (!current?.clips.includes(clip) || clip.review) return all;
      return {
        ...all,
        [id]: {
          ...current,
          working: clip.id,
          active: clip.id,
          clips: current.clips.map((x) => (x === clip ? { ...x, review } : x)),
        },
      };
    });
    setSource((prev) => ({ step: prev.step + 1, prior: false }));
    closeAssistant();
    requestAnimationFrame(() => document.querySelector("main")?.focus());
  }
  const c =
    r.claims.find((a) => a.id === selected) ||
    r.claims.find((a) => a.draftEdit !== undefined) ||
    r.claims.find((a) => a.flags.length > 0 && a.decision === "pending") ||
    r.claims[0];
  useEffect(() => {
    const state = sandbox
      ? {
          active: visits[0].id,
          records: initial,
          warning: unavailable ? "unavailable" : "",
        }
      : restore(visits, initial);
    queueMicrotask(() => {
      setRecords(state.records);
      setId(state.active);
      warn(state.warning);
      load(true);
    });
    return () => controller.current?.abort();
  }, [visits, initial, sandbox, unavailable]);
  useEffect(() => {
    if (!loaded || sandbox || warning) return;
    try {
      localStorage.setItem(key, JSON.stringify({ records, active: id }));
    } catch {
      queueMicrotask(() => warn("unavailable"));
    }
  }, [loaded, records, id, sandbox, warning]);
  function send(action: Action) {
    if (action.type === "edit" && action.value === undefined) {
      const { id } = action;
      action = {
        ...action,
        value: r.claims.find((a) => a.id === id)?.currentText,
      };
    }
    const time = new Date().getTime();
    if ("id" in action) select(action.id);
    if (bound) {
      sessions?.[1]((all) => {
        const current = all[id];
        if (current?.working !== bound.id) return all;
        return {
          ...all,
          [id]: {
            ...current,
            clips: current.clips.map((x) =>
              x.id === bound.id && x.review
                ? { ...x, review: reduce(x.review, action, time) }
                : x,
            ),
          },
        };
      });
    } else
      setRecords((prev) => ({ ...prev, [id]: reduce(prev[id], action, time) }));
    if (action.type === "manual") controller.current?.abort();
    if (
      "id" in action &&
      [
        "applyAI",
        "save",
        "cancel",
        "accept",
        "exclude",
        "undo",
        "restore",
      ].includes(action.type)
    )
      focusRow(action.id);
    if (action.type === "finalize") {
      read(false);
      requestAnimationFrame(() => document.querySelector("main")?.focus());
    }
  }
  function focusRow(row: string) {
    requestAnimationFrame(() => {
      const el = document.getElementById(row);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "nearest" });
    });
  }
  async function retry(visit: Visit) {
    const requestId = crypto.randomUUID(),
      control = new AbortController();
    controller.current?.abort();
    controller.current = control;
    function update(a: Action) {
      setRecords((prev) => ({
        ...prev,
        [visit.id]: reduce(prev[visit.id], a, 0),
      }));
    }
    update({ type: "begin", requestId });
    const timer = setTimeout(() => control.abort(), 12000);
    try {
      const res = await fetch("/api/demo/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitId: visit.id, requestId }),
        signal: control.signal,
      });
      const body = await res.json();
      if (!res.ok || body.visitId !== visit.id || body.requestId !== requestId)
        throw Error();
      update({ type: "result", requestId, input: body.draft, visit });
    } catch {
      update({ type: "failure", requestId });
    } finally {
      clearTimeout(timer);
    }
  }
  function choose(next: string) {
    show("");
    if (next === id) return;
    controller.current?.abort();
    send({ type: "abort" });
    setId(next);
    select("");
    read(false);
    setSource({ step: 0, prior: false });
    if (records[next].phase === "idle")
      void retry(visits.find((x) => x.id === next)!);
  }
  function reset() {
    setLocal(false);
    sessions?.[1]({});
    controller.current?.abort();
    try {
      if (!sandbox) localStorage.removeItem(key);
      warn(unavailable ? "unavailable" : "");
    } catch {
      warn("unavailable");
    }
    setRecords(initial);
    setId(visits[0].id);
    select("");
    read(false);
    show("");
    setSource({ step: 0, prior: false });
  }
  function go(row?: Claim) {
    stop();
    read(false);
    show("");
    if (row) {
      select(row.id);
      focusRow(row.id);
      setSource((p) => ({
        step: p.step + 1,
        prior:
          row.selectedSourceIds.length === 1 &&
          v.sources.find((x) => x.id === row.selectedSourceIds[0])?.kind ===
            "prior_note",
      }));
    }
  }
  function open(row: Claim, src?: Source) {
    stop();
    select(row.id);
    send({ type: "open", id: row.id });
    setSource((p) => ({ step: p.step + 1, prior: src?.kind === "prior_note" }));
    if (matchMedia("(max-width: 899px)").matches && row.sourceIds.length)
      show("sources");
    else if (!row.opened && row.flags.length && row.draftEdit === undefined)
      focusRow(row.id);
  }
  function next() {
    const i = r.claims.indexOf(c) + 1;
    go(
      [...r.claims.slice(i), ...r.claims.slice(0, i)].find(
        (x) => x.decision === "pending",
      ),
    );
  }
  const reviewing = r.phase === "ready" && !preview && !r.final && !r.manual;
  const position = r.claims.indexOf(c);
  const disclosure = local
    ? t(
        "Independent concept · Synthetic data · Sample drafts + local AI",
        "Независимый проект · Синтетические данные · Примеры и локальный ИИ",
      )
    : t(notice);
  const queue = (
    <VisitQueue
      disclosure={disclosure}
      visits={visits}
      records={Object.fromEntries(
        visits.map((visit) => {
          const session = sessions?.[0][visit.id];
          const working = session?.clips.find(
            (clip) => clip.id === session.working,
          );
          return [visit.id, working?.review ?? records[visit.id]];
        }),
      )}
      id={id}
      choose={choose}
      reset={reset}
      sandbox={sandbox}
    />
  );
  const evidence = (
    <EvidencePanel
      key={id + "-" + source.step}
      onDraft={!sandbox ? switchDocument : undefined}
      audio={sandbox ? (canAssist ? "sample" : false) : true}
      visit={v}
      r={r}
      c={r.final ? undefined : c}
      back={r.final ? undefined : go}
      {...source}
    />
  );
  return (
    <Playback.Provider value={player}>
      <div
        lang={ru ? "ru" : "en"}
        className={s.app}
        data-trace-workspace=""
        data-static={reduced}
        data-keyboard={keyboard}
        inert={!loaded}
      >
        <header className={s.header}>
          <div>
            <button
              className={s.menu}
              aria-label={t("Open queue")}
              onClick={() => show("visits")}
            >
              <PanelLeft />
            </button>
            <Brand />
          </div>
          <div className={s.patient}>
            <strong>
              {v.name}, {v.age}
            </strong>
            <span>{t(v.visitType)}</span>
            <span>{date(v.date, ru)}</span>
          </div>
          <span className={s.saved}>
            {warning || sandbox || bound
              ? t("Session only")
              : loaded
                ? t("Saved locally")
                : t("Loading")}
          </span>
          <div className={s.preferences}>
            <ReviewHelp
              review={r}
              claim={c}
              preview={preview}
              recording={!!bound}
              ai={canAssist}
              audio={!sandbox}
              onOpen={stop}
              commands={
                loaded
                  ? {
                      previous:
                        reviewing &&
                        position > 0 &&
                        (() => go(r.claims[position - 1])),
                      following:
                        reviewing &&
                        position + 1 < r.claims.length &&
                        (() => go(r.claims[position + 1])),
                      pending:
                        reviewing &&
                        r.claims.some((a) => a.decision === "pending") &&
                        next,
                      source:
                        reviewing &&
                        !!c?.selectedSourceIds.length &&
                        c.decision !== "excluded" &&
                        (() =>
                          open(
                            c,
                            v.sources.find(
                              (x) => x.id === c.selectedSourceIds[0],
                            ),
                          )),
                      history:
                        !preview &&
                        (() => {
                          stop();
                          show("history");
                        }),
                      preview:
                        r.phase === "ready" &&
                        !r.final &&
                        (() => {
                          if (preview) go(c);
                          else {
                            read(true);
                            requestAnimationFrame(() =>
                              document.querySelector("main")?.focus(),
                            );
                          }
                        }),
                    }
                  : undefined
              }
            />
            <ThemeSwitch />
            <LanguageSwitch />
          </div>
          <span className={s.mobileNotice}>{disclosure}</span>
        </header>
        {!!warning && (
          <div role="alert" className={s.error}>
            {warning === "damaged"
              ? t("Saved data is damaged. Reset demo to enable saving.")
              : t("Storage unavailable. Changes last only for this session.")}
          </div>
        )}
        <div className={s.columns}>
          <aside className={s.rail}>{queue}</aside>
          <main tabIndex={-1} className={s.main} key={id + (bound?.id ?? "")}>
            {drafts.length > 0 && (
              <div className={s.documents}>
                <SelectField
                  label={t("Document", "Документ")}
                  value={bound?.id ?? "sample"}
                  onChange={(value) =>
                    switchDocument(drafts.find((x) => x.id === value))
                  }
                  items={[
                    {
                      value: "sample",
                      label: t("Original visit", "Исходный визит"),
                    },
                    ...drafts.map((x) => ({
                      value: x.id,
                      label: x.created
                        ? t("Recording", "Аудиозапись") +
                          " · " +
                          new Date(x.created).toLocaleTimeString(
                            ru ? "ru" : "en-GB",
                          )
                        : t("Sample audio", "Аудиопример") +
                          " · " +
                          x.id.toUpperCase(),
                    })),
                  ]}
                />
                {bound && (
                  <span>
                    {t("In this tab until reload", "До перезагрузки вкладки")}
                  </span>
                )}
              </div>
            )}
            {preview && !r.final ? (
              <Preview
                ai={
                  canAssist && (
                    <AITools preview r={r} local={local} open={assist} />
                  )
                }
                r={r}
                go={go}
                send={send}
              />
            ) : (
              <>
                <div className={s.head + " " + s.noteHeader}>
                  <h1>
                    {r.final && <CheckCircle2 />}
                    {r.final
                      ? t("Final note")
                      : r.manual
                        ? t("Manual note")
                        : t("Draft note")}
                  </h1>
                  {canAssist && !r.final && (
                    <AITools r={r} local={local} open={assist} />
                  )}
                  <div className={s.tools}>
                    <button
                      className={s.mobileSources}
                      onClick={() => {
                        if (c) send({ type: "open", id: c.id });
                        show("sources");
                      }}
                    >
                      <MessagesSquare />
                      {t("Sources")}
                    </button>
                    <button
                      className={s.plain}
                      aria-keyshortcuts="Alt+H"
                      onClick={() => {
                        stop();
                        show("history");
                      }}
                    >
                      <History />
                      {t("History")}
                    </button>
                  </div>
                </div>

                {r.final ? (
                  <div className={s.read}>
                    <span className={s.status}>
                      {t("Finalized · Read-only demo")}
                    </span>
                    <ReadNote r={r} />
                  </div>
                ) : r.phase !== "ready" ? (
                  <div className={s.read}>
                    <h2
                      data-severity={r.phase === "failed" ? "error" : undefined}
                    >
                      {r.phase === "failed" ? (
                        <>
                          <AlertCircle />
                          {t("Draft unavailable")}
                        </>
                      ) : (
                        t("Creating draft…")
                      )}
                    </h2>
                    <p>
                      {r.phase === "failed"
                        ? t(
                            "We couldn’t create this draft. The transcript is still available.",
                          )
                        : t(
                            "You can start writing now. This will stop generation.",
                          )}
                    </p>
                    <div className={s.actions}>
                      <button
                        className={s.solid}
                        disabled={r.phase !== "failed"}
                        onClick={() => retry(v)}
                      >
                        <RotateCcw />
                        {r.phase === "failed" ? t("Retry") : t("Retrying…")}
                      </button>
                      {r.phase === "generating" && (
                        <button
                          className={s.btn}
                          onClick={() => {
                            controller.current?.abort();
                            send({ type: "abort" });
                          }}
                        >
                          {t("Stop", "Остановить")}
                        </button>
                      )}
                      <button
                        className={s.btn}
                        onClick={() => send({ type: "manual" })}
                      >
                        {t("Write manually")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className={s.document}>
                      {Object.entries(headings).map(([key, title]) => {
                        const rows = r.claims.filter((a) => a.section === key);
                        return (
                          rows.length > 0 && (
                            <section key={key}>
                              {!r.manual && <h2>{t(title)}</h2>}
                              <ul>
                                {rows.map((a) => (
                                  <ReviewItem
                                    key={a.id}
                                    line={
                                      r.manual
                                        ? undefined
                                        : r.claims.indexOf(a) + 1
                                    }
                                    ai={
                                      canAssist && (
                                        <AITools
                                          r={r}
                                          c={a}
                                          open={assist}
                                          local={local}
                                        />
                                      )
                                    }
                                    c={a}
                                    visit={v}
                                    active={a === c}
                                    open={(src) => open(a, src)}
                                    send={send}
                                    undo={
                                      last?.id === a.id &&
                                      last.action !== "Undid change"
                                    }
                                  />
                                ))}
                              </ul>
                            </section>
                          )
                        );
                      })}
                    </div>
                    <ReviewProgress
                      review={r}
                      next={next}
                      preview={() => read(true)}
                      reduced={reduced || keyboard}
                    />
                  </>
                )}
              </>
            )}
          </main>
          <aside className={s.right}>{overlay !== "sources" && evidence}</aside>
        </div>
        {task && (
          <Assistant
            key={task + id}
            task={task}
            visit={candidate ? recordingVisit(seed, candidate) : v}
            r={r}
            c={c}
            local={local}
            available={available}
            setLocal={setLocal}
            go={(row) => {
              closeAssistant();
              go(row);
            }}
            close={closeAssistant}
            send={send}
            replaceDraft={(input) => {
              if (candidate) return applyRecordingDraft(candidate, input);
              send({ type: "useDraft", visit: v, input, previous: raw });
              select("");
              assist(undefined);
              setSource({ step: 0, prior: false });
              requestAnimationFrame(() =>
                document.querySelector("main")?.focus(),
              );
            }}
          />
        )}
        {overlay && (
          <Sheet
            drawer={overlay !== "history"}
            title={
              overlay === "history"
                ? t("History · ") + v.name
                : overlay === "visits"
                  ? t("Visits")
                  : t("Source details")
            }
            close={() => {
              stop();
              show("");
              // Let the browser return to the opener unless the decision bar
              // replaced "Open source" with "Accept" while the sheet was open.
              if (overlay === "sources" && c && !r.final) {
                requestAnimationFrame(() => {
                  if (document.activeElement === document.body)
                    document.getElementById(c.id)?.focus();
                });
              }
            }}
          >
            {overlay === "history" ? (
              <ChangeHistory r={r} />
            ) : overlay === "visits" ? (
              queue
            ) : (
              <>
                {c && !r.final && (
                  <p
                    className={s.summary}
                    data-linked={
                      c.selectedSourceIds.length > 0 &&
                      c.decision !== "excluded"
                    }
                  >
                    {c.currentText}
                  </p>
                )}
                {evidence}
              </>
            )}
            {overlay !== "visits" && (
              <small className={s.disclosure}>{disclosure}</small>
            )}
          </Sheet>
        )}
      </div>
    </Playback.Provider>
  );
}
