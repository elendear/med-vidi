import { hosted, prepareLocal } from "./local";
import { Cue } from "./playback";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  MessagesSquare,
  Square,
  ArrowRight,
  RotateCcw,
  Check,
  LoaderCircle,
  ChevronDown,
  Unlink,
} from "lucide-react";
import { unsupported } from "../../domain/evidence";
import { useLanguage } from "../../ui/language";
import { Sheet } from "../../ui/primitives";
import {
  canGenerate,
  type Claim,
  type Review,
  type Visit,
  type Source,
} from "../../domain/review";
import {
  ask,
  compose,
  generate,
  linked,
  questions,
  instruction,
  concern,
  diff,
  type Task,
} from "./collaboration";
import { date, type Dispatch } from "./Items";
import s from "./trace.module.css";

export function AITools({
  r,
  c,
  open,
  local,
  preview = false,
}: {
  r: Review;
  c?: Claim;
  open: (task: Task) => void;
  local: boolean;
  preview?: boolean;
}) {
  const { t } = useLanguage();
  if (c) {
    const conflict = c.sourceIds.length > 1 && c.decision === "pending";
    return (
      <>
        <button className={s.aiButton} onClick={() => open("ask")}>
          <MessagesSquare />
          {t("Ask AI", "Спросить ИИ")}
        </button>
        {!!c.sourceIds.length && (
          <button
            className={s.aiButton}
            onClick={() => open(conflict ? "clarify" : "rewrite")}
          >
            {conflict
              ? t("Clarify with AI", "Уточнить с ИИ")
              : t("Rewrite", "Переписать")}
          </button>
        )}
      </>
    );
  }
  const check =
    r.claims.some((x) => x.decision !== "excluded" && x.currentText) &&
    !r.claims.some((x) => x.draftEdit !== undefined);
  if (!check && !canGenerate(r)) return null;
  return (
    <div className={s.aiTools}>
      <span>
        {local ? t("Local AI", "Локальный ИИ") : t("Demo AI", "Демо ИИ")}
      </span>
      {!preview && canGenerate(r) && (
        <button className={s.plain} onClick={() => open("generate")}>
          {t("Generate draft", "Создать черновик")}
        </button>
      )}
      {check && (
        <button className={s.plain} onClick={() => open("check")}>
          {t("Second review", "Повторная проверка")}
        </button>
      )}
    </div>
  );
}
type Finding = { row: Claim; warning: string; answer: string };
type Props = {
  task: Task;
  visit: Visit;
  r: Review;
  c?: Claim;
  local: boolean;
  available: boolean;
  setLocal: (local: boolean) => void;
  send: Dispatch;
  replaceDraft: (draft: unknown) => void;
  go: (row?: Claim) => void;
  close: () => void;
};
export function Assistant({
  task,
  visit: v,
  r,
  c,
  local,
  available,
  setLocal,
  send,
  replaceDraft,
  go,
  close,
}: Props) {
  const { ru, t } = useLanguage();
  const [mode, change] = useState(task);
  const titles = {
    generate: t("Generate draft", "Создать черновик"),
    check: t("Second review", "Повторная проверка"),
    ask: t("Ask AI", "Спросить ИИ"),
    rewrite: t("Rewrite with AI", "Переписать с ИИ"),
    clarify: t("Clarify with AI", "Уточнить с ИИ"),
  };
  const writing = mode === "rewrite" || mode === "clarify",
    asking = mode === "ask",
    checking = mode === "check";
  const row = asking || writing ? c : undefined;
  const sources = row ? linked(row, v, writing) : [];
  const [choice, choose] = useState(
    row?.selectedSourceIds.length === 1 ? row.selectedSourceIds[0] : "",
  );
  const selected = sources.find((x) => x.id === choice);
  const [query, edit] = useState<string>(),
    [answer, respond] = useState(""),
    [status, setStatus] = useState(""),
    [error, fail] = useState(false);
  const [draft, setDraft] = useState<Awaited<ReturnType<typeof generate>>>();
  const [findings, setFindings] = useState<Finding[]>([]);
  const attempt = useRef(0);
  const [thread, remember] = useState<{ question: string; answer: string }[]>(
    [],
  );
  const input = useRef<HTMLTextAreaElement>(null);
  const [step, stage] = useState(-1);
  const steps = [
    t("Reading transcript", "Читаю расшифровку"),
    t("Extracting statements", "Выделяю фразы"),
    t("Matching evidence", "Сопоставляю с источниками"),
    t("Composing draft", "Составляю черновик"),
  ];
  const request = useRef<AbortController | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const question = useRef<HTMLButtonElement>(null);
  const returnToAction = useRef(false);
  const [loading, setLoading] = useState<number | null>(null);
  const [modelError, setModelError] = useState(false);
  const [cached, setCached] = useState(true);
  const toggle = useRef<HTMLButtonElement>(null);
  const returnToToggle = useRef(false);
  const busy = !!status || loading !== null;
  const rows = r.claims.filter(
    (x) => x.decision !== "excluded" && x.currentText,
  );
  const prompts = questions(t);
  const previous = asking ? thread.slice(0, answer ? -1 : thread.length) : [];
  const value = query ?? (writing ? instruction(selected, t) : "");
  const risk =
    writing && selected && answer ? unsupported(answer, selected, t) : "";
  const draftRisks = draft?.claims.map((x) =>
    unsupported(
      x.text,
      v.sources.find((y) => y.id === x.sourceIds.at(-1))!,
      t,
    ),
  );
  const changed =
    answer && row && answer !== row.currentText && answer !== row.originalText;
  const [start, before, after, end] = diff(row?.currentText || "", answer);
  useEffect(
    () => () => {
      request.current?.abort();
    },
    [],
  );
  useLayoutEffect(() => {
    // Keep the action reachable while the model runs. Never centre a long
    // answer in the viewport at the expense of its heading or source.
    const hasResult = answer || draft || findings.length || error;
    const target = busy
      ? cancel.current
      : returnToToggle.current
        ? toggle.current
        : hasResult
          ? result.current
          : returnToAction.current
            ? (question.current ?? submit.current)
            : null;
    returnToAction.current = false;
    returnToToggle.current = false;
    if (!target) return;
    target.focus({ preventScroll: true });
    const viewport = target.closest<HTMLElement>("[data-assistant]")!;
    const bounds = viewport.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    if (box.top < bounds.top || box.bottom > bounds.bottom) {
      target.scrollIntoView({
        block: box.height > viewport.clientHeight - 24 ? "start" : "nearest",
      });
    }
  }, [busy, answer, draft, findings, error, mode]);
  function reset() {
    request.current?.abort();
    request.current = null;
    respond("");
    setDraft(undefined);
    setFindings([]);
    stage(-1);
    fail(false);
    setModelError(false);
    setLoading(null);
    setStatus("");
  }
  async function switchEngine() {
    if (busy) return;
    reset();
    edit(undefined);
    remember([]);
    if (local) {
      setLocal(false);
      return;
    }
    const control = new AbortController();
    request.current = control;
    setLoading(0);
    try {
      const complete = await prepareLocal(control.signal, (percent) => {
        if (request.current === control) setLoading(percent);
      });
      if (request.current === control) {
        setCached(complete);
        setLocal(true);
      }
    } catch {
      if (request.current === control) setModelError(true);
    } finally {
      if (request.current === control) {
        returnToToggle.current = true;
        request.current = null;
        setLoading(null);
      }
    }
  }
  async function run(prompt = value, variation = 0) {
    attempt.current = variation;
    reset();
    const control = new AbortController();
    request.current = control;
    const signal = control.signal;
    const expire = () => {
      if (request.current === control) {
        reset();
        fail(true);
      }
    };
    let timeout = setTimeout(expire, 120000);
    const settings = { t, ru, local, signal, variation };
    setStatus(
      local
        ? t("Running Qwen3 locally…", "Qwen3 обрабатывает запрос…")
        : t("Checking sources…", "Сверяю с источниками…"),
    );
    try {
      if (mode === "generate") {
        const data = await generate(v, settings, (i, n, count) => {
          clearTimeout(timeout);
          timeout = setTimeout(expire, 120000);
          stage(i);
          setStatus(
            n
              ? t("Statement", "Фраза") + " " + n + " / " + count
              : t("Step", "Этап") + " " + (i + 1) + " / " + steps.length,
          );
        });
        signal.throwIfAborted();
        setDraft(data);
      } else if (checking) {
        const checks = [];
        for (const x of rows) {
          clearTimeout(timeout);
          timeout = setTimeout(expire, 120000);
          setStatus(
            t("Checking statement ", "Сверяю фразу ") +
              (checks.length + 1) +
              " / " +
              rows.length,
          );
          const text = await ask(x, v, prompts[3], settings);
          signal.throwIfAborted();
          checks.push({
            row: x,
            warning: concern(x, v, t),
            answer: local ? text : "",
          });
        }
        setFindings(
          checks.sort((a, b) => Number(!!b.warning) - Number(!!a.warning)),
        );
      } else if (row) {
        const text =
          writing && selected
            ? await compose(
                selected,
                prompt,
                settings,
                row.provenance === "AI draft" ? undefined : row.currentText,
              )
            : await ask(row, v, prompt, settings, thread.at(-1));
        signal.throwIfAborted();
        if (asking)
          remember((old) => [
            ...old.slice(-3),
            { question: prompt, answer: text },
          ]);
        respond(text);
      }
    } catch {
      if (!signal.aborted) {
        stage(-1);
        fail(true);
      }
    } finally {
      clearTimeout(timeout);
      if (request.current === control) {
        request.current = null;
        setStatus("");
      }
    }
  }
  function changeMode() {
    reset();
    edit(undefined);
    returnToAction.current = true;
    change(row && row.sourceIds.length > 1 ? "clarify" : "rewrite");
  }
  function quote(x: Source) {
    return (
      <span className={s.quote}>
        <b>
          {date(x.date, ru)} ·{" "}
          {x.cue ? <Cue source={x} /> : x.time || t("Prior note")} ·{" "}
          {t(x.speaker)}
        </b>
        {x.text}
      </span>
    );
  }
  function finish(manual: boolean) {
    if (!row || !selected) return;
    send({
      type: manual ? "editAI" : "applyAI",
      id: row.id,
      revision: row.revision,
      source: selected,
      value: answer,
    });
    close();
  }
  return (
    <Sheet title={titles[mode]} close={close} drawer>
      <div className={s.assistant} data-assistant={mode}>
        <div className={s.engine}>
          {local
            ? "Qwen3 · 1.7B · " + t("Local AI", "Локальный ИИ")
            : v.recording && mode === "generate"
              ? t("Transcript excerpts", "Фрагменты расшифровки")
              : t("Demo AI · Preset responses", "Демо ИИ · Готовые ответы")}
          {available && (
            <button disabled={busy} ref={toggle} onClick={switchEngine}>
              {local
                ? v.recording && mode === "generate"
                  ? t("Use excerpts", "Взять цитаты")
                  : t("Use demo", "Демо")
                : t("Use local AI", "Локальный ИИ")}
            </button>
          )}
        </div>
        <p className={s.hint}>
          {!v.recording && t("Synthetic visit. ", "Синтетический визит. ")}
          {local
            ? t(
                "Qwen3 runs in this browser. Check each answer against the source.",
                "Qwen3 работает в браузере. Сверяйте ответы с источником.",
              )
            : v.recording
              ? t(
                  "Only the selected recording is used. Quotations preserve the transcript wording.",
                  "Используется только выбранная запись. Цитаты сохраняют слова из расшифровки.",
                )
              : t(
                  "Simulated AI. Use the examples to explore the workflow.",
                  "Имитация ИИ. Используйте готовые примеры для знакомства со сценарием.",
                )}
        </p>
        {hosted && available && !local && loading === null && (
          <p className={s.hint}>
            {t(
              "Local AI downloads Qwen3 (1.11 GB) from Hugging Face on first use. Your text stays in this browser.",
              "Для локального ИИ с Hugging Face загрузится Qwen3 (1,11 ГБ). Текст останется в браузере.",
            )}
          </p>
        )}
        {local && !cached && (
          <p role="status" className={s.hint}>
            {t(
              "Qwen3 is ready, but the browser couldn’t save all the files. Reloading may require another download.",
              "Qwen3 готова, но браузер сохранил не все файлы. После обновления страницы может потребоваться повторная загрузка.",
            )}
          </p>
        )}
        {modelError && (
          <p role="alert" className={s.error}>
            {t(
              "Qwen3 couldn’t start. Check your connection and free memory, then try again or continue in the current mode.",
              "Не удалось запустить Qwen3. Проверьте подключение и свободную память. Попробуйте ещё раз или продолжайте в текущем режиме.",
            )}
          </p>
        )}
        {row && (
          <>
            <div>
              <h3>{t("Current statement", "Текущая фраза")}</h3>
              {row.currentText}
            </div>
            {writing && sources.length > 1 ? (
              <fieldset>
                <legend>
                  {t(
                    "Which work schedule should I document?",
                    "Какой график работы указать?",
                  )}
                </legend>
                {sources.map((x) => (
                  <label key={x.id}>
                    <input
                      disabled={busy}
                      type="radio"
                      name="ai-source"
                      checked={choice === x.id}
                      onChange={() => {
                        reset();
                        choose(x.id);
                        edit(undefined);
                      }}
                    />
                    {quote(x)}
                  </label>
                ))}
              </fieldset>
            ) : sources.length ? (
              sources.map((x) => <div key={x.id}>{quote(x)}</div>)
            ) : (
              <p className={s.warning} data-severity="error">
                <Unlink size={16} aria-hidden />
                {t(
                  "No linked evidence. Check the full transcript. AI cannot add a source.",
                  "Связанного источника нет. Сверьте с расшифровкой. ИИ не может добавить ссылку.",
                )}
              </p>
            )}
            {asking && (
              <div className={s.prompts + " " + s.questions}>
                {prompts.map((q) => (
                  <button
                    key={q}
                    ref={q === query ? question : undefined}
                    disabled={busy}
                    aria-pressed={q === query}
                    onClick={() => {
                      edit(q);
                      void run(q);
                    }}
                  >
                    {q}
                    <ArrowRight aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
            {(asking ? local : !!selected) && (
              <label className={s.prompt}>
                {asking
                  ? t("Your question", "Ваш вопрос")
                  : t("Instructions", "Инструкция")}
                <textarea
                  ref={input}
                  rows={3}
                  disabled={busy}
                  readOnly={!local}
                  maxLength={420}
                  placeholder={
                    asking
                      ? t("Ask about the evidence…", "Спросите об источнике…")
                      : instruction(selected, t)
                  }
                  value={value}
                  onChange={(e) => {
                    reset();
                    edit(e.target.value);
                  }}
                />
              </label>
            )}
          </>
        )}
        {checking && (
          <p>
            {t(
              "Compare saved statements with their sources, including unflagged claims. Excluded statements stay out. No decisions will change.",
              "Сверка всех сохранённых фраз с источниками, включая фразы без предупреждений. Исключения и решения сохранятся.",
            )}
          </p>
        )}
        {mode === "generate" && (
          <>
            <p>
              {v.recording
                ? t(
                    "Review the transcript before using this separate draft. Speaker roles are unknown. This document stays in the tab until reload or reset.",
                    "Проверьте расшифровку перед использованием отдельного черновика. Роли говорящих неизвестны. Документ останется во вкладке до перезагрузки или сброса.",
                  )
                : t(
                    "Create a new draft from this visit. Using it replaces the sample and starts a fresh review.",
                    "Составьте запись по этому визиту. Если выберете новый черновик, он заменит пример и проверка начнётся заново.",
                  )}
            </p>
            {v.recording && !draft && !busy && (
              <details className={s.previous}>
                <summary>
                  {t("Recording transcript", "Расшифровка записи")} ·{" "}
                  {v.recording === "en" || v.recording === "ru"
                    ? v.recording.toUpperCase()
                    : new Date(Number(v.recording)).toLocaleTimeString(
                        ru ? "ru" : "en-GB",
                      )}
                  <ChevronDown size={16} />
                </summary>
                {v.sources.map((x) => (
                  <div key={x.id}>{quote(x)}</div>
                ))}
              </details>
            )}
            <ol className={s.steps}>
              {steps.map((x, i) => (
                <li
                  key={x}
                  aria-current={busy && step === i ? "step" : undefined}
                  data-done={!!draft || step > i}
                >
                  <span className={s.stepMarker} aria-hidden="true">
                    {draft || step > i ? <Check /> : i + 1}
                  </span>
                  {x}
                </li>
              ))}
            </ol>
          </>
        )}
        {busy ? (
          <div className={s.busy}>
            <span role="status" aria-atomic="true">
              <LoaderCircle aria-hidden />
              {step >= 0 && <span className={s.sr}>{steps[step]} · </span>}
              {loading === null
                ? status
                : !hosted || loading === 100
                  ? t("Starting Qwen3…", "Запускаем Qwen3…")
                  : t("Loading Qwen3", "Загружаем Qwen3") +
                    " · " +
                    loading +
                    "%"}
            </span>
            <button
              ref={cancel}
              className={s.btn}
              onClick={() => {
                if (loading !== null) returnToToggle.current = true;
                else returnToAction.current = true;
                reset();
              }}
            >
              <Square />
              {t("Stop", "Остановить")}
            </button>
          </div>
        ) : (
          !(answer || draft || findings.length) &&
          (!asking || local) && (
            <button
              ref={submit}
              className={s.primary}
              disabled={
                (writing && !selected) || ((asking || writing) && !value.trim())
              }
              onClick={() => run()}
            >
              {error
                ? t("Retry")
                : asking
                  ? t("Ask", "Спросить")
                  : checking
                    ? t("Start review", "Начать проверку")
                    : writing
                      ? t("Suggest revision", "Предложить правку")
                      : titles.generate}
              <ArrowRight />
            </button>
          )
        )}
        <div
          ref={result}
          className={s.results}
          tabIndex={-1}
          aria-busy={busy}
          data-ready={!!(answer || draft || findings.length)}
        >
          {error && (
            <p className={s.error} role="alert">
              {t(
                "No complete response. Your note is unchanged. Retry or switch modes.",
                "Ответ не получен полностью. Запись сохранена без изменений. Повторите запрос или смените режим.",
              )}
            </p>
          )}
          {answer && asking && (
            <>
              <h3>{t("AI response", "Ответ ИИ")}</h3>
              <p>{answer}</p>
              {local && row && concern(row, v, t) && (
                <p className={s.risk}>
                  {t("Source check", "Сверка с источником")} ·{" "}
                  {concern(row, v, t)}
                </p>
              )}
              {local && (
                <button
                  className={s.btn}
                  onClick={() => {
                    reset();
                    edit("");
                    input.current?.focus();
                  }}
                >
                  <MessagesSquare />
                  {t("Ask a follow-up", "Задать ещё вопрос")}
                </button>
              )}
              {!!sources.length && (
                <button className={s.btn} onClick={changeMode}>
                  {t("Rewrite with AI", "Переписать с ИИ")}
                </button>
              )}
            </>
          )}
          {answer && writing && (
            <>
              <h3>{t("Proposed changes", "Предложенные изменения")}</h3>
              {risk && (
                <p className={s.error} role="alert">
                  {risk}
                </p>
              )}
              {changed ? (
                <div className={s.diff}>
                  <p>
                    <small>{t("Before", "Было")}</small>
                    {start}
                    <del>{before}</del>
                    {end}
                  </p>
                  <p>
                    <small>{t("AI suggestion", "Предложение ИИ")}</small>
                    {start}
                    <ins>{after}</ins>
                    {end}
                  </p>
                </div>
              ) : (
                <p>
                  {t(
                    "The suggestion repeats the current or original text. Try another instruction.",
                    "Предложение повторяет текущую или исходную фразу. Уточните инструкцию.",
                  )}
                </p>
              )}
              {changed && (
                <button
                  disabled={!!risk}
                  className={s.primary}
                  onClick={() => finish(false)}
                >
                  <Check />
                  {t("Apply changes", "Применить")}
                </button>
              )}
              <div className={s.revisionActions}>
                <button onClick={() => run(value, attempt.current + 1)}>
                  <RotateCcw />
                  {t("Try again", "Ещё вариант")}
                </button>
                <button onClick={() => finish(true)}>
                  {t("Edit manually", "Изменить вручную")}
                </button>
                <button onClick={close}>{t("Discard", "Отклонить")}</button>
              </div>
            </>
          )}
          {draft && (
            <>
              <h3>{t("Draft for review", "Черновик для проверки")}</h3>
              {draft.claims.map((x, i) => (
                <div key={i}>
                  {x.text}
                  {v.sources
                    .filter((y) => x.sourceIds.includes(y.id))
                    .map((y) => (
                      <div key={y.id}>{quote(y)}</div>
                    ))}
                </div>
              ))}
              {draftRisks?.some(Boolean) && (
                <>
                  <p className={s.error} role="alert">
                    {draftRisks.find(Boolean)}
                  </p>
                  <button
                    className={s.btn}
                    onClick={() => run("", attempt.current + 1)}
                  >
                    {t("Try again", "Ещё вариант")}
                  </button>
                </>
              )}
              <button
                disabled={draftRisks?.some(Boolean)}
                className={s.primary}
                onClick={() => replaceDraft(draft)}
              >
                {t("Use draft", "Использовать черновик")}
              </button>
              <button className={s.btn} onClick={close}>
                {t("Discard", "Отклонить")}
              </button>
            </>
          )}
          {!!findings.length && (
            <>
              <h3>
                {t("Statements checked", "Проверено фраз")} · {findings.length}
              </h3>
              {findings.map(({ row: x, warning, answer }) => (
                <section key={x.id}>
                  <strong>{x.currentText}</strong>
                  {warning && (
                    <p className={s.risk}>
                      {t("Source check", "Сверка с источником")} · {warning}
                    </p>
                  )}
                  {answer ? (
                    <p>
                      <b>Qwen3</b> · {answer}
                    </p>
                  ) : (
                    !warning && (
                      <p className={s.hint}>
                        {t(
                          "No preset warning. Verify manually.",
                          "Нет демопредупреждения. Проверьте вручную.",
                        )}
                      </p>
                    )
                  )}
                  {linked(x, v).map((y) => (
                    <div key={y.id}>{quote(y)}</div>
                  ))}
                  <button className={s.btn} onClick={() => go(x)}>
                    {t("Review statement", "Перейти к фразе")}
                    <ArrowRight />
                  </button>
                </section>
              ))}
            </>
          )}
        </div>
        {previous.length > 0 && (
          <section>
            <h3>{t("Previous questions", "Предыдущие вопросы")}</h3>
            {previous.map((turn, index) => (
              <details className={s.previous} key={index + turn.question}>
                <summary>
                  {turn.question}
                  <ChevronDown size={16} aria-hidden />
                </summary>
                <p>{turn.answer}</p>
              </details>
            ))}
          </section>
        )}
      </div>
    </Sheet>
  );
}
