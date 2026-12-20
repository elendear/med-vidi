import { useEffect, useRef } from "react";
import s from "./recording.module.css";

export function LiveLevel({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      !window.AudioContext ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const bars = Array.from(ref.current!.querySelectorAll("i"));
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const energy = samples.reduce((sum, n) => sum + n * n, 0);
      const level = Math.min(100, Math.sqrt(energy / samples.length) * 700);
      bars.forEach((bar, i) => {
        bar.style.height =
          bars[i + 1]?.style.height || Math.max(4, level) + "%";
      });
    }, 90);
    return () => {
      clearInterval(timer);
      source.disconnect();
      void context.close();
    };
  }, [stream]);
  return (
    <div className={s.wave} aria-hidden style={{ marginTop: 16 }}>
      <div ref={ref}>
        {Array.from({ length: 96 }, (_, i) => (
          <i key={i} style={{ height: "4%" }} data-past="true" />
        ))}
      </div>
    </div>
  );
}
