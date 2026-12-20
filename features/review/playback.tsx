import {
  createContext,
  useCallback,
  useContext,
  useId,
  useEffect,
  useRef,
  useState,
} from "react";
import { LoaderCircle, Play, Square, CircleAlert } from "lucide-react";
import type { Source } from "../../domain/review";
import { useLanguage } from "../../ui/language";
import s from "./trace.module.css";

type Playing = { id: string; phase: "loading" | "playing" | "failed" };
export function useCuePlayer() {
  const [state, set] = useState<Playing>();
  const current = useRef<AbortController | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const cache = useRef<{ path: string; buffer: AudioBuffer } | null>(null);
  const stop = useCallback(() => {
    current.current?.abort();
    current.current = null;
    set(undefined);
  }, []);
  useEffect(
    () => () => {
      current.current?.abort();
      void audio.current?.close();
      audio.current = null;
    },
    [],
  );
  async function toggle(source: Source) {
    stop();
    const cue = source.cue;
    if (!cue || (state?.id === source.id && state.phase !== "failed")) return;
    const job = new AbortController();
    current.current = job;
    const { signal } = job;
    set({ id: source.id, phase: "loading" });
    try {
      const ctx = (audio.current ??= new AudioContext());
      await ctx.resume();
      signal.throwIfAborted();
      let buffer: AudioBuffer;
      let start = cue.start;
      if (typeof cue.audio === "string") {
        if (cache.current?.path !== cue.audio) {
          const res = await fetch(cue.audio, { signal });
          if (!res.ok) throw Error();
          const decoded = await ctx.decodeAudioData(await res.arrayBuffer());
          signal.throwIfAborted();
          cache.current = { path: cue.audio, buffer: decoded };
        }
        buffer = cache.current.buffer;
      } else {
        const part = cue.audio.subarray(
          Math.floor(start * 16000),
          Math.ceil(cue.end * 16000),
        );
        buffer = ctx.createBuffer(1, part.length, 16000);
        buffer.getChannelData(0).set(part);
        start = 0;
      }
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(ctx.destination);
      node.onended = () => {
        node.disconnect();
        if (current.current === job) stop();
      };
      node.start(0, start, cue.end - cue.start);
      signal.addEventListener(
        "abort",
        () => {
          node.onended = null;
          node.stop();
          node.disconnect();
        },
        { once: true },
      );
      set({ id: source.id, phase: "playing" });
    } catch {
      if (!signal.aborted) set({ id: source.id, phase: "failed" });
    }
  }
  return { state, stop, toggle };
}
export const Playback = createContext<ReturnType<typeof useCuePlayer> | null>(
  null,
);

export function Cue({
  source,
  open,
  className,
}: {
  source: Source;
  open?: () => void;
  className?: string;
}) {
  const player = useContext(Playback);
  const description = useId();
  const { t } = useLanguage();
  if (!player || !source.cue) return null;
  const phase = player.state?.id === source.id ? player.state.phase : undefined;
  const pressed = phase === "playing" || phase === "loading";
  const label =
    phase === "failed"
      ? t("Playback failed. Retry", "Ошибка звука. Повторить")
      : pressed
        ? t("Stop playback", "Остановить звук")
        : t("Play excerpt", "Слушать фрагмент");
  const Icon =
    phase === "failed"
      ? CircleAlert
      : phase === "playing"
        ? Square
        : phase === "loading"
          ? LoaderCircle
          : Play;
  return (
    <button
      type="button"
      className={className ?? s.stamp}
      data-cue={source.id}
      data-playback={phase}
      aria-pressed={pressed}
      aria-label={
        open ? t("Open source ") + source.time : label + " " + source.time
      }
      aria-describedby={open ? description : undefined}
      title={label + " · " + source.time}
      onClick={() => {
        if (!pressed) open?.();
        void player.toggle(source);
      }}
    >
      <Icon
        aria-hidden
        fill={phase === "playing" || !phase ? "currentColor" : "none"}
        size={16}
      />
      {source.time}
      {open && (
        <span id={description} hidden>
          {label}
        </span>
      )}
      {phase === "failed" && <span role="alert">{t("Retry")}</span>}
    </button>
  );
}
