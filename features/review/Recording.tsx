import { Playback } from "./playback";
import { hosted } from "./local";
import { createPortal } from "react-dom";
import { SelectField } from "../../ui/SelectField";
import {
  useContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  AudioLines,
  LoaderCircle,
  Play,
  Pause,
  Mic,
  Square,
  Pencil,
  Trash2,
  RotateCcw,
  Check,
  X,
  Undo2,
  MessageSquarePlus,
} from "lucide-react";
import { useLanguage } from "../../ui/language";
import { Sheet, ConfirmDecision } from "../../ui/primitives";
import { elapsed, peaks, segments } from "../../domain/audio";
import {
  useAudioSessions,
  type Recordings,
  type Clip,
  type Segment,
} from "./AudioSessions";
import s from "./recording.module.css";
import { LiveLevel } from "./LiveLevel";

type Props = {
  onDraft?: (clip: Clip) => void;
  visitId: string;
  readOnly?: boolean;
  sampleOnly?: boolean;
};
const blank: Recordings = {
  active: "sample",
  clips: [
    { id: "en", notes: [] },
    { id: "ru", notes: [] },
  ],
};

export function Recording({
  visitId,
  onDraft,
  readOnly = false,
  sampleOnly = false,
}: Props) {
  const { t, ru } = useLanguage();
  const playback = useContext(Playback);
  const [host, show] = useState<HTMLElement | null>(null);
  const shared = useAudioSessions();
  const [local, setLocal] = useState(blank);
  const key = visitId;
  const locale = ru ? "ru" : "en";
  const session = shared?.[0][key] ?? local;
  const update: Dispatch<SetStateAction<Recordings>> = (action) => {
    if (!shared) {
      setLocal(action);
      return;
    }
    shared[1]((all) => ({
      ...all,
      [key]: typeof action === "function" ? action(all[key] ?? blank) : action,
    }));
  };
  const clips = session.clips.filter(
    (x) => x.blob || x.id === locale || x.review,
  );
  const active =
    clips.find((x) => x.id === session.active) ??
    clips.find((x) => x.id === locale) ??
    clips[0];
  return (
    <>
      <button
        type="button"
        className={s.launch}
        aria-haspopup="dialog"
        onClick={(e) => {
          playback?.stop();
          // Keep the modal outside the responsive sidebar when it collapses.
          show(
            e.currentTarget.closest<HTMLElement>(
              "dialog, [data-trace-workspace]",
            ) ?? document.body,
          );
        }}
      >
        <AudioLines size={16} aria-hidden />
        {t("Recording", "Аудио")}
      </button>
      {host &&
        createPortal(
          <Studio
            key={key + active.id}
            readOnly={readOnly || !!active.review?.final}
            onDraft={onDraft}
            sampleOnly={sampleOnly}
            clip={active}
            session={{ ...session, clips }}
            update={update}
            close={() => show(null)}
            sample={
              "/clips/" +
              key +
              "-" +
              (active.blob ? locale : active.id) +
              ".wav"
            }
          />,
          host,
        )}
    </>
  );
}

function Studio({
  onDraft,
  clip,
  session,
  update,
  sample,
  close,
  readOnly,
  sampleOnly,
}: {
  onDraft?: (clip: Clip) => void;
  clip: Clip;
  session: Recordings;
  update: Dispatch<SetStateAction<Recordings>>;
  sample: string;
  close: () => void;
  readOnly: boolean;
  sampleOnly: boolean;
}) {
  const { t, ru } = useLanguage();
  const player = useRef<HTMLAudioElement>(null);
  const until = useRef<number | undefined>(undefined);
  const recorder = useRef<MediaRecorder | null>(null);
  const track = useRef<MediaStream | null>(null);
  const closing = useRef(false);
  const worker = useRef<Worker | null>(null);
  const alive = useRef(true);
  const [position, setPosition] = useState(0);
  const [playing, play] = useState(false);
  const [speed, rate] = useState(1);
  const [sound, setSound] = useState<{
    samples: Float32Array;
    bars: number[];
    duration: number;
  }>();
  const [problem, report] = useState("");
  const [capture, setCapture] = useState<
    "off" | "waiting" | MediaStream | "saving"
  >("off");
  const mic = typeof capture === "string" ? capture : "live";
  const [seconds, tick] = useState(0);
  const [task, busy] = useState<"idle" | "loading" | "decode">("idle");
  const [percent, setPercent] = useState(0);
  const transcriptHeading = useRef<HTMLHeadingElement>(null);
  const transcribeAction = useRef<HTMLButtonElement>(null);
  const cancelAction = useRef<HTMLButtonElement>(null);
  const wasWorking = useRef(false);
  useLayoutEffect(() => {
    const started = !wasWorking.current && task !== "idle";
    const finished = wasWorking.current && task === "idle";
    wasWorking.current = task !== "idle";
    // Loading and decoding are one operation. Leave the user in an
    // annotation or playback control if they moved there while waiting.
    if (!started && !(finished && document.activeElement === document.body))
      return;
    const target = started
      ? cancelAction.current
      : clip.transcript
        ? transcriptHeading.current
        : transcribeAction.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  }, [task, clip.transcript]);
  const [editing, edit] = useState<{
    index: number;
    value: string;
    kind: "notes" | "transcript";
  }>();
  const [language, setLanguage] = useState(clip.language ?? (ru ? "ru" : "en"));
  const [retry, attempt] = useState(0);
  const disabled = mic !== "off" || task !== "idle";
  const playingTime = elapsed(position);
  const note = useRef<HTMLInputElement>(null);
  function patch(changes: Partial<Clip>) {
    update((prev) => ({
      ...prev,
      clips: prev.clips.map((item) =>
        item.id === clip.id ? { ...item, ...changes } : item,
      ),
    }));
  }
  function stopTracks() {
    track.current?.getTracks().forEach((x) => x.stop());
    track.current = null;
  }
  useEffect(() => {
    alive.current = true;
    const audio = player.current!;
    const control = new AbortController();
    let source = "";
    async function load() {
      try {
        const bytes =
          clip.blob ??
          (await fetch(sample, { signal: control.signal }).then((r) => {
            if (!r.ok) throw Error();
            return r.blob();
          }));
        if (!bytes) throw Error();
        const decoded = await new OfflineAudioContext(
          1,
          1,
          16000,
        ).decodeAudioData(await bytes.arrayBuffer());
        if (control.signal.aborted) return;
        const samples = decoded.getChannelData(0);
        source = URL.createObjectURL(bytes);
        audio.src = source;
        setSound({ samples, duration: decoded.duration, bars: peaks(samples) });
      } catch {
        if (!control.signal.aborted) report("audio");
      }
    }
    void load();
    return () => {
      alive.current = false;
      control.abort();
      audio.pause();
      audio.removeAttribute("src");
      if (source) URL.revokeObjectURL(source);
      worker.current?.terminate();
      if (recorder.current?.state === "recording") recorder.current.stop();
      stopTracks();
    };
  }, [sample, clip.blob, retry]);

  const stop = useCallback(() => {
    if (recorder.current?.state === "recording") {
      setCapture("saving");
      recorder.current.stop();
    }
    stopTracks();
  }, []);
  useEffect(() => {
    if (mic !== "live") return;
    const start = performance.now();
    const timer = setInterval(() => {
      const time = (performance.now() - start) / 1000;
      tick(time);
      if (time >= 300) stop();
    }, 250);
    return () => clearInterval(timer);
  }, [mic, stop]);

  async function record() {
    if (disabled || readOnly || sampleOnly) return;
    player.current?.pause();
    closing.current = false;
    report("");
    tick(0);
    setCapture("waiting");
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
        throw Error();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((x) => x.stop());
        return;
      }
      track.current = stream;
      const take = new MediaRecorder(stream);
      recorder.current = take;
      const parts: Blob[] = [];
      take.ondataavailable = (event) => {
        if (event.data.size) parts.push(event.data);
      };
      take.onerror = () => {
        recorder.current = null;
        stopTracks();
        setCapture("off");
        report("mic");
      };
      take.onstop = () => {
        stopTracks();
        if (!alive.current || recorder.current !== take) return;
        setCapture("off");
        if (!parts.length) {
          report("mic");
          return;
        }
        const created = Date.now();
        const next = {
          id: String(created),
          created,
          language: ru ? "ru" : "en",
          blob: new Blob(parts, { type: take.mimeType }),
          notes: [],
        };
        update((prev) => ({ active: next.id, clips: [...prev.clips, next] }));
        if (closing.current) close();
      };
      take.start();
      setCapture(stream);
    } catch {
      stopTracks();
      if (alive.current) {
        setCapture("off");
        report("mic");
      }
    }
  }
  function dismiss() {
    if (mic === "live") {
      closing.current = true;
      stop();
      return;
    }
    if (mic !== "saving") close();
  }
  function seek(time: number) {
    const el = player.current;
    if (!el || !sound || mic !== "off") return;
    until.current = undefined;
    el.currentTime = Math.max(0, Math.min(sound.duration, time));
    setPosition(el.currentTime);
  }
  async function listen(time?: number, end?: number) {
    const el = player.current;
    if (!el || !sound) return;
    if (time !== undefined) seek(time);
    until.current = end;
    if (time === undefined && !el.paused) {
      el.pause();
      return;
    }
    try {
      await el.play();
    } catch {
      if (alive.current) report("play");
    }
  }
  function cancel() {
    worker.current?.terminate();
    worker.current = null;
    busy("idle");
  }
  function transcribe() {
    if (!sound || disabled || readOnly) return;
    report("");
    if (!sound.bars.some((v) => v > 0.08)) {
      report("silent");
      return;
    }
    setPercent(0);
    busy("loading");
    function fail() {
      cancel();
      report("ai");
    }
    try {
      const job = new Worker(
        hosted ? "/trace-speech.js?hosted" : "/trace-speech.js",
        { type: "module" },
      );
      worker.current = job;
      job.onerror = (e) => {
        e.preventDefault();
        if (worker.current === job) fail();
      };
      job.onmessage = ({ data }) => {
        if (!alive.current || worker.current !== job) return;
        if (Number.isInteger(data.progress)) {
          setPercent(data.progress);
          return;
        }
        if (data.ready) {
          busy("decode");
          return;
        }
        if (data.error) {
          fail();
          return;
        }
        const lines = segments(data.chunks, sound.duration);
        cancel();
        if (lines.length)
          patch({ transcript: lines, samples: sound.samples, language });
        else report("silent");
      };
      job.postMessage({ samples: sound.samples, language });
    } catch {
      fail();
    }
  }
  function annotate() {
    if (!clip.draft?.text.trim()) return;
    patch({
      notes: [
        ...clip.notes,
        { ...clip.draft, text: clip.draft.text.trim() },
      ].sort((a, b) => a.time - b.time),
      draft: undefined,
    });
    note.current?.focus();
  }
  function rows(kind: "transcript" | "notes", lines: Segment[]) {
    return lines.map((line, index) => {
      const current = editing?.kind === kind && editing.index === index;
      const label = elapsed(line.time);
      const modify = (part: Partial<Segment>) =>
        patch({
          [kind]: lines.map((l, i) => (i === index ? { ...l, ...part } : l)),
        });
      return (
        <div
          key={index}
          className={s.line}
          data-active={
            kind === "transcript" &&
            position >= line.time &&
            position < (lines[index + 1]?.time ?? Infinity)
          }
        >
          <button
            className={s.time}
            disabled={!sound}
            aria-label={t("Play from ", "Слушать с ") + label}
            onClick={() =>
              listen(
                line.time,
                kind === "transcript"
                  ? Math.min(
                      line.end ?? Infinity,
                      lines[index + 1]?.time ?? sound!.duration,
                    )
                  : undefined,
              )
            }
          >
            {label}
          </button>
          {current ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editing.value.trim()) return;
                modify({
                  text: editing.value.trim(),
                  original: line.original ?? line.text,
                });
                edit(undefined);
              }}
            >
              <textarea
                autoFocus
                aria-label={t("Edit text", "Изменить текст")}
                value={editing.value}
                maxLength={1500}
                onChange={(e) => edit({ ...editing, value: e.target.value })}
              />
              <button className={s.action} disabled={!editing.value.trim()}>
                <Check size={16} />
                {t("Save", "Сохранить")}
              </button>
              <button type="button" onClick={() => edit(undefined)}>
                {t("Cancel")}
              </button>
            </form>
          ) : (
            <>
              <div>
                {line.text}
                {kind === "transcript" &&
                  line.original &&
                  line.original !== line.text && (
                    <small>
                      {t("Edited", "Исправлено")}{" "}
                      {!readOnly && !clip.review && (
                        <button
                          onClick={() =>
                            modify({ text: line.original, original: undefined })
                          }
                        >
                          <Undo2 size={16} />
                          {t("Restore AI text", "Вернуть текст ИИ")}
                        </button>
                      )}
                    </small>
                  )}
              </div>
              {!readOnly && (kind === "notes" || !clip.review) && (
                <div className={s.rowTools}>
                  <button
                    aria-label={t("Edit at ", "Изменить в ") + label}
                    onClick={() => edit({ index, kind, value: line.text })}
                  >
                    <Pencil size={16} />
                  </button>
                  {kind === "notes" && (
                    <button
                      aria-label={
                        t("Delete annotation at ", "Удалить аннотацию в ") +
                        label
                      }
                      onClick={() => {
                        edit(undefined);
                        patch({ notes: lines.filter((_, i) => i !== index) });
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      );
    });
  }
  const errors: Record<string, string> = {
    audio: t(
      "Unable to decode the recording.",
      "Не удалось прочитать аудиозапись.",
    ),
    mic: t(
      "Microphone unavailable. Check site permissions and the input device.",
      "Микрофон недоступен. Проверьте разрешения сайта и устройство ввода.",
    ),
    play: t(
      "Playback failed. Try playing again.",
      "Не удалось воспроизвести. Попробуйте ещё раз.",
    ),
    silent: t(
      "No speech detected. Check the recording and microphone.",
      "Речь не обнаружена. Проверьте звук и микрофон.",
    ),
    ai: hosted
      ? t(
          "Whisper couldn’t start or finish. Check your connection and free memory, then retry.",
          "Ошибка Whisper. Проверьте подключение и свободную память, затем повторите попытку.",
        )
      : t(
          "Local transcription unavailable. Check the Whisper installation (pnpm speech) and retry.",
          "Расшифровка недоступна. Проверьте установку Whisper (pnpm speech) и повторите попытку.",
        ),
  };
  return (
    <Sheet title={t("Visit recording", "Аудиозапись приёма")} close={dismiss}>
      <div className={s.studio}>
        <audio
          ref={player}
          onTimeUpdate={(e) => {
            const audio = e.currentTarget;
            if (
              until.current !== undefined &&
              audio.currentTime >= until.current
            ) {
              audio.pause();
              until.current = undefined;
            }
            setPosition(audio.currentTime);
          }}
          onPlay={() => play(true)}
          onPause={() => play(false)}
          onEnded={() => play(false)}
        />
        <div className={s.top}>
          <SelectField
            label={t("Audio clip", "Аудиофрагмент")}
            disabled={disabled}
            value={clip.id}
            onChange={(active) => update((prev) => ({ ...prev, active }))}
            items={session.clips.map((c, i) => ({
              value: c.id,
              label: c.created
                ? t("Take ", "Запись ") +
                  session.clips.slice(0, i + 1).filter((item) => item.blob)
                    .length +
                  " · " +
                  new Date(c.created).toLocaleTimeString(ru ? "ru" : "en-GB")
                : t("Sample conversation", "Пример беседы") +
                  (session.clips.filter((item) => !item.blob).length > 1
                    ? " · " + c.id.toUpperCase()
                    : ""),
            }))}
          />
          {!readOnly && !sampleOnly && (
            <>
              {clip.blob && !disabled && (
                <ConfirmDecision
                  className={s.remove}
                  title={t("Delete recording?", "Удалить запись?")}
                  description={
                    clip.review
                      ? t(
                          "This deletes the recording, transcript, annotations and its review history.",
                          "Будут удалены запись, расшифровка, аннотации и черновик с историей проверки.",
                        )
                      : t(
                          "This also deletes its transcript and annotations.",
                          "Расшифровка и аннотации этой записи тоже будут удалены.",
                        )
                  }
                  label={t("Delete recording", "Удалить запись")}
                  onConfirm={() =>
                    update((prev) => ({
                      active: "sample",
                      working:
                        prev.working === clip.id ? undefined : prev.working,
                      clips: prev.clips.filter((c) => c.id !== clip.id),
                    }))
                  }
                >
                  <Trash2 size={16} />
                  <span>{t("Delete", "Удалить")}</span>
                </ConfirmDecision>
              )}
              {mic === "live" ? (
                <button className={s.primary} onClick={stop}>
                  <Square size={16} fill="currentColor" />
                  {t("Stop", "Стоп")} {elapsed(seconds)}
                </button>
              ) : (
                <button
                  className={s.record}
                  disabled={disabled}
                  onClick={record}
                >
                  <Mic size={16} />
                  {mic === "waiting"
                    ? t("Allow access…", "Доступ…")
                    : mic === "saving"
                      ? t("Saving…", "Сохранение…")
                      : t("Record", "Записать")}
                </button>
              )}
            </>
          )}
        </div>
        <div className={s.player} hidden={mic === "live" || mic === "saving"}>
          <div className={s.transport}>
            <button
              className={s.play}
              aria-label={playing ? t("Pause", "Пауза") : t("Play", "Слушать")}
              disabled={!sound || mic !== "off"}
              onClick={() => listen()}
            >
              {playing ? (
                <Pause fill="currentColor" />
              ) : (
                <Play fill="currentColor" />
              )}
            </button>
            <div className={s.wave}>
              <div aria-hidden>
                {sound?.bars.map((h, i) => (
                  <i
                    key={i}
                    style={{ height: Math.max(4, h * 100) + "%" }}
                    data-past={
                      position / sound.duration > i / sound.bars.length
                    }
                  />
                ))}
              </div>
              <input
                type="range"
                min="0"
                max={sound?.duration ?? 0}
                step="0.1"
                value={Math.min(position, sound?.duration ?? 0)}
                disabled={!sound}
                aria-label={t("Playback position", "Позиция воспроизведения")}
                aria-valuetext={playingTime}
                onChange={(e) => seek(Number(e.target.value))}
              />
            </div>
            <SelectField
              compact
              value={String(speed)}
              label={t("Playback speed", "Скорость воспроизведения")}
              onChange={(next) => {
                rate(+next);
                player.current!.playbackRate = +next;
              }}
              items={[0.75, 1, 1.25, 1.5, 2].map((n) => ({
                value: String(n),
                label: n + "×",
              }))}
            />
          </div>
          <div className={s.times}>
            <span>
              {playingTime} / {sound ? elapsed(sound.duration) : "–:–"}
            </span>
            <button disabled={!sound} onClick={() => seek(0)}>
              <RotateCcw size={16} />
              {t("Rewind", "В начало")}
            </button>
          </div>
        </div>
        {typeof capture !== "string" && <LiveLevel stream={capture} />}
        <div role="status" className={s.hint}>
          {mic === "live"
            ? t(
                "Recording from the microphone. Stops after 5 minutes. Closing stops and keeps the take.",
                "Идёт запись с микрофона до 5 минут. Закрытие остановит и сохранит запись.",
              )
            : sampleOnly
              ? t(
                  "Synthetic audio example. Microphone and Whisper are available in the app.",
                  "Синтетический пример. Микрофон и Whisper доступны в приложении.",
                )
              : t(
                  "Synthetic demos only. Record with permission. Audio and annotations stay in this tab until reload or reset.",
                  "Только вымышленные беседы и с согласия участников. Звук и аннотации остаются во вкладке до перезагрузки или сброса.",
                )}
        </div>
        {problem && (
          <div role="alert" className={s.fail}>
            {errors[problem]}
            {problem === "audio" && (
              <button
                onClick={() => {
                  report("");
                  attempt(retry + 1);
                }}
              >
                {t("Retry")}
              </button>
            )}
          </div>
        )}

        {mic === "off" && (
          <>
            <div className={s.section}>
              <h3>
                {t("Annotations", "Аннотации")} · {clip.notes.length}
              </h3>
              {!readOnly && (
                <form
                  className={s.add}
                  onSubmit={(e) => {
                    e.preventDefault();
                    annotate();
                  }}
                >
                  <span>{elapsed(clip.draft?.time ?? position)}</span>
                  <input
                    ref={note}
                    maxLength={500}
                    aria-label={t("Annotation", "Аннотация")}
                    placeholder={t(
                      "Note at this moment…",
                      "Заметка к фрагменту…",
                    )}
                    value={clip.draft?.text ?? ""}
                    onChange={(e) =>
                      patch({
                        draft: e.target.value
                          ? {
                              time:
                                clip.draft?.time ?? player.current!.currentTime,
                              text: e.target.value,
                            }
                          : undefined,
                      })
                    }
                  />
                  <button
                    aria-label={t("Add annotation", "Добавить аннотацию")}
                    disabled={!clip.draft?.text.trim() || !!editing}
                  >
                    <MessageSquarePlus size={16} />
                  </button>
                </form>
              )}
              {rows("notes", clip.notes)}
            </div>
            {!sampleOnly && (
              <div className={s.section}>
                <h3 ref={transcriptHeading} tabIndex={-1}>
                  {t("AI transcript", "Расшифровка ИИ")}{" "}
                  <span>Whisper Tiny</span>
                </h3>
                {clip.transcript ? (
                  <>
                    <p className={s.hint}>
                      {t(
                        "Check the transcript against the audio before drafting.",
                        "Сверьте со звуком. Проверьте текст перед созданием черновика.",
                      )}
                    </p>
                    {onDraft && (!readOnly || clip.review) && (
                      <div className={s.draftAction}>
                        <button
                          className={s.primary}
                          disabled={!!editing || disabled}
                          onClick={() => {
                            player.current?.pause();
                            close();
                            onDraft(clip);
                          }}
                        >
                          {clip.review
                            ? t("Open document", "Открыть документ")
                            : t("Draft from recording", "Черновик по записи")}
                        </button>
                        <span className={s.hint}>
                          {clip.review
                            ? t(
                                "The transcript is locked to preserve citations.",
                                "Расшифровка зафиксирована для сверки с документом.",
                              )
                            : t(
                                "Creates a separate document in this tab.",
                                "Отдельный документ в этой вкладке.",
                              )}
                        </span>
                      </div>
                    )}
                    {rows("transcript", clip.transcript)}
                  </>
                ) : (
                  !readOnly && (
                    <>
                      <div className={s.run}>
                        {task === "idle" ? (
                          <>
                            <SelectField
                              label={t("Spoken language", "Язык записи")}
                              value={language}
                              onChange={setLanguage}
                              items={[
                                { value: "en", label: "English" },
                                { value: "ru", label: "Русский" },
                              ]}
                            />
                            <button
                              className={s.primary}
                              disabled={!sound}
                              ref={transcribeAction}
                              onClick={transcribe}
                            >
                              {t("Transcribe", "Расшифровать")}
                            </button>
                          </>
                        ) : (
                          <>
                            <span className={s.processing} role="status">
                              <LoaderCircle aria-hidden size={16} />
                              {task === "loading"
                                ? percent === 100
                                  ? t("Starting Whisper…", "Запускаем Whisper…")
                                  : t("Loading Whisper", "Загружаем Whisper") +
                                    " · " +
                                    percent +
                                    "%"
                                : t(
                                    "Transcribing locally…",
                                    "Распознаём речь…",
                                  )}
                            </span>
                            <button ref={cancelAction} onClick={cancel}>
                              <X size={16} />
                              {t("Cancel")}
                            </button>
                          </>
                        )}
                      </div>
                      <p className={s.hint}>
                        {hosted
                          ? t(
                              "Transcribe downloads 66 MB on first use. Your audio stays in this browser. Check the transcript before drafting.",
                              "При первой расшифровке загрузится 66 МБ. Аудио останется в браузере. Проверьте текст перед созданием черновика.",
                            )
                          : t(
                              "Runs in this browser. Check the wording before using it.",
                              "Работает в браузере. Проверьте текст перед использованием.",
                            )}
                      </p>
                    </>
                  )
                )}
              </div>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}
