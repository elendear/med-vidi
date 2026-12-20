import { useRef, useState } from "react";
import {
  ArrowRight,
  Play,
  RotateCcw,
  Square,
  LoaderCircle,
  Check,
} from "lucide-react";
import type { Source } from "../../domain/review";
import type { useCuePlayer } from "../../features/review/playback";
import { useLanguage } from "../../ui/language";
import s from "./case.module.css";
import a from "./decisions.module.css";

export type CaseAudio = {
  player: ReturnType<typeof useCuePlayer>;
  waves: Record<string, number[]>;
  sources: Source[];
  excerpt: string;
  selectExcerpt: (time: string) => void;
};

export function Wave({
  bars,
  compact = false,
}: {
  bars: number[];
  compact?: boolean;
}) {
  const step = compact ? 4 : 1;
  const path = bars
    .map((h, i) => {
      if (i % step) return "";
      const peak = compact ? Math.max(...bars.slice(i, i + step)) : h;
      return "M" + (i + step / 2) * 4 + " " + (30 - peak) + "v" + 2 * peak;
    })
    .join("");
  return (
    <svg viewBox="0 0 448 60" aria-hidden preserveAspectRatio="none">
      <path d={path} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function RecordingStudy({
  player,
  waves,
  sources,
  selectExcerpt,
}: CaseAudio) {
  const { t, ru } = useLanguage();
  const advance = useRef<HTMLButtonElement>(null);
  const [stage, setStage] = useState<"raw" | "checked" | "draft">("raw");
  const [transition, setTransition] = useState<
    "correct" | "forward" | "back"
  >();
  const source = sources.find((x) => x.time === "04:32")!;
  const phase = player.state?.id === source.id ? player.state.phase : undefined;
  const active = phase === "playing" || phase === "loading";
  const Icon =
    phase === "loading"
      ? LoaderCircle
      : phase === "playing"
        ? Square
        : phase === "failed"
          ? RotateCcw
          : Play;
  const label =
    phase === "failed"
      ? t("Retry playback", "Повторить воспроизведение")
      : active
        ? t("Stop excerpt", "Остановить фрагмент")
        : t("Play excerpt", "Слушать фрагмент");
  const raw = stage === "raw",
    draft = stage === "draft";
  const word = ru ? "стало" : "nights";
  const error = ru ? "стола" : "night";
  const [start, end] = source.text.split(word);
  const duration = source.cue!.end - source.cue!.start;
  const play = () => {
    selectExcerpt("04:32");
    void player.toggle(source);
  };
  const next = (pointer: boolean) => {
    if (draft) player.stop();
    setTransition(
      !pointer ? undefined : raw ? "correct" : draft ? "back" : "forward",
    );
    setStage(raw ? "checked" : draft ? "raw" : "draft");
  };
  return (
    <section id="recording">
      <div className={s.split}>
        <div>
          <p className={s.label}>
            02 / {t("Recording to draft", "От аудио к черновику")}
          </p>
          <h2>
            {t(
              "Where should the clinician step in?",
              "В какой момент врачу стоит вмешаться?",
            )}
          </h2>
        </div>
        <div className={s.prose}>
          <p>
            {t(
              "A single Record and draft button would save a step. But during a test, Whisper transcribed “most nights” as “most night”. The draft repeated it. A more consequential error could travel just as far.",
              "Кнопка «Записать и создать черновик» сэкономила бы один шаг. Но в тестовой записи Whisper распознал «стало легче» как «стола легче». Так же легко в черновик могла бы попасть ошибка в числе или отрицании.",
            )}
          </p>
          <p>
            <strong>
              {t(
                "I split the flow at the transcript.",
                "Поэтому между записью и генерацией появилась сверка.",
              )}
            </strong>{" "}
            {t(
              "After stopping a recording, the clinician can replay a passage, annotate it and correct the text before generating a draft.",
              "После остановки записи врач может прослушать реплику, оставить аннотацию и исправить текст до того, как его получит модель.",
            )}
          </p>
        </div>
      </div>
      <div className={a.studio}>
        <div className={a.tape}>
          <div className={a.tapeLabel}>
            <strong>{t("Recorded answer", "Запись ответа")}</strong>
            <span>Alex Morgan · 04:32</span>
          </div>
          <button
            type="button"
            className={a.player}
            aria-label={label + " 04:32"}
            aria-pressed={active}
            onClick={play}
          >
            <span className={a.transport}>
              <Icon
                size={16}
                fill={
                  phase === "failed" || phase === "loading"
                    ? "none"
                    : "currentColor"
                }
                aria-hidden
              />
            </span>
            <span className={a.signal}>
              <Wave bars={waves["04:32"]} />
              {phase === "playing" && (
                <span
                  className={a.progress}
                  style={{ animationDuration: duration + "s" }}
                >
                  <Wave bars={waves["04:32"]} />
                </span>
              )}
            </span>
          </button>
          <div className={a.scale}>
            <span>{label}</span>
            <span>
              {duration.toFixed(1).replace(".", ru ? "," : ".")}{" "}
              {t("sec", "сек")}
            </span>
          </div>
          <p className={a.utterance}>
            {ru
              ? "«" + source.text.replace(/\.$/, "") + "»."
              : "“" + source.text + "”"}
          </p>
          <details className={a.annotation}>
            <summary>
              {t("View sample annotation", "Показать пример аннотации")}
              <span>04:32</span>
            </summary>
            <p>
              {t(
                "Check the two details separately. Falling asleep is easier, but waking up is still a problem.",
                "Проверить отдельно засыпание и пробуждения. Засыпать стало легче, но пациент всё ещё просыпается.",
              )}
            </p>
          </details>
          {phase === "failed" && (
            <p role="alert" data-severity="error">
              {t(
                "Audio unavailable. The transcript is still here.",
                "Звук недоступен. Текст реплики можно прочитать.",
              )}
            </p>
          )}
        </div>
        <div className={a.paper} data-transition={transition}>
          <ol
            className={a.steps}
            aria-label={t("Draft stages", "Этапы подготовки")}
          >
            {[
              t("Transcript", "Расшифровка"),
              t("Correction", "Правка"),
              t("AI draft", "Черновик ИИ"),
            ].map((step, i) => {
              const index = raw ? 0 : draft ? 2 : 1;
              return (
                <li
                  key={i}
                  aria-current={index === i ? "step" : undefined}
                  data-done={index > i}
                >
                  {index > i && <Check size={16} aria-hidden />}
                  {step}
                </li>
              );
            })}
          </ol>
          <div aria-live="polite" aria-atomic="true" className={a.output}>
            <div key={stage}>
              <strong>
                {raw
                  ? "Whisper Tiny"
                  : draft
                    ? t("Qwen3 · Example draft", "Qwen3 · Пример черновика")
                    : t("Clinician’s correction", "Правка врача")}
              </strong>
              <p>
                {draft ? (
                  t(
                    "The speaker still wakes twice most nights but finds it easier to fall asleep.",
                    "Собеседник по-прежнему просыпается дважды почти каждую ночь, но засыпать стало легче.",
                  )
                ) : (
                  <>
                    {start}
                    {!raw && <del>{error}</del>}
                    {!raw && " "}
                    <mark data-error={raw}>{raw ? error : word}</mark>
                    {end}
                  </>
                )}
              </p>
              <small>
                {raw ? (
                  t(
                    "Compare the highlighted word with the recording.",
                    "Сверьте выделенное слово с аудио.",
                  )
                ) : draft ? (
                  <>
                    <button
                      className={a.source}
                      type="button"
                      aria-label={label + " 04:32 · " + t("Draft note")}
                      onClick={play}
                    >
                      <Icon size={16} aria-hidden />
                      04:32
                    </button>
                    {" · "}
                    {t(
                      "Awaiting review. Speaker role unknown.",
                      "Ждёт проверки. Роль говорящего неизвестна.",
                    )}
                  </>
                ) : (
                  t(
                    "The wording changed. The audio link stayed at 04:32.",
                    "Текст изменился. Ссылка на звук осталась на 04:32.",
                  )
                )}
              </small>
            </div>
          </div>
          <div className={a.actions}>
            <button
              ref={advance}
              type="button"
              onClick={(e) => next(e.detail > 0)}
            >
              {draft ? <RotateCcw aria-hidden size={16} /> : null}
              {raw
                ? t("Correct the transcript", "Исправить расшифровку")
                : draft
                  ? t("Start over", "Начать заново")
                  : t("Generate sample draft", "Создать пример черновика")}
              {!draft && <ArrowRight size={16} aria-hidden />}
            </button>
            {!raw && (
              <button
                type="button"
                onClick={(e) => {
                  if (!draft) advance.current?.focus({ preventScroll: true });
                  setTransition(e.detail ? "back" : undefined);
                  setStage(draft ? "checked" : "raw");
                }}
              >
                {t("Back", "Назад")}
              </button>
            )}
          </div>
        </div>
      </div>
      <p className={s.note}>
        {t(
          "This example replays synthetic audio and a prepared draft. To try the local models in the demo, open Recording, then Record, Stop and Transcribe. Use fictional material with consent.",
          "Здесь звучит синтетическая запись, а черновик подготовлен заранее. В демо можно пройти весь путь с локальными моделями через «Аудио» → «Записать» → «Стоп» → «Расшифровать». Используйте вымышленные данные с согласия участников.",
        )}
      </p>
      <div className={a.outcome}>
        <h3>{t("Why a separate document?", "Зачем отдельный документ?")}</h3>
        <p>
          {t(
            "Replacing the visit would erase earlier decisions. The new draft has its own sources and history. Each statement starts unchecked. The recording and its draft stay in this tab until reload, close or reset.",
            "При замене исходной записи потерялись бы решения врача. У нового черновика свои источники и история. Каждая фраза ждёт проверки. Аудио и этот черновик хранятся во вкладке до перезагрузки, закрытия или сброса.",
          )}
        </p>
      </div>
    </section>
  );
}
