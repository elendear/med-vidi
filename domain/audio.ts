import type { Visit, Source } from "./review";
export function elapsed(value: number) {
  const seconds = Math.floor(Math.max(0, Number.isFinite(value) ? value : 0));
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function peaks(samples: Float32Array, count = 104) {
  const width = Math.ceil(samples.length / count);
  return Array.from({ length: count }, (_, i) => {
    let energy = 0;
    for (let j = i * width; j < Math.min(samples.length, (i + 1) * width); j++)
      energy += samples[j] ** 2;
    return Math.min(1, Math.sqrt(energy / Math.max(1, width)) * 5);
  });
}
export function segments(input: unknown, duration: number) {
  if (!Array.isArray(input)) return [];
  const lines = input
    .flatMap((item) => {
      const time = item?.timestamp?.[0];
      const text = typeof item?.text === "string" ? item.text.trim() : "";
      if (!Number.isFinite(time) || time < 0 || time >= duration || !text)
        return [];
      const end = item.timestamp[1];
      return [
        {
          text,
          time,
          ...(Number.isFinite(end) && end > time
            ? { end: Math.min(end, duration) }
            : {}),
        },
      ];
    })
    .sort((a, b) => a.time - b.time);
  const merged: typeof lines = [];
  for (const line of lines) {
    const prev = merged.at(-1);
    if (prev && prev.time === line.time) {
      prev.text += " " + line.text;
      prev.end = line.end;
    } else merged.push(line);
  }
  return merged;
}

// Measured speech boundaries in the bundled 16 kHz WAVs, including a short
// lead-in and tail. The visit clock intentionally omits the gaps between turns.
const ranges: Record<string, [number, number, number, number]> = {
  "alex-s1": [0, 2.18, 0, 2.93],
  "alex-s2": [2.59, 5.55, 3.26, 6.69],
  "alex-s3": [5.98, 7.72, 6.96, 8.6],
  "alex-s4": [8.14, 13.71, 8.91, 14.95],
  "alex-s5": [14.1, 16.33, 15.2, 18.14],
  "alex-s6": [16.75, 18.86, 18.43, 20.98],
  "alex-s7": [19.28, 21.08, 21.25, 23.38],
  "alex-s8": [21.5, 24.085, 23.64, 27.54],
  "jamie-s2": [0, 1.83, 0, 2.79],
  "jamie-s3": [2.26, 4.46, 3.11, 6.79],
  "jamie-s4": [4.85, 6.66, 7.05, 9.45],
  "jamie-s5": [7.09, 9.655, 9.7, 13.399],
  "taylor-s1": [0, 2.18, 0, 3.58],
  "taylor-s2": [2.57, 5.27, 3.8, 7.877],
};
export function sampleVisit(visit: Visit, ru: boolean): Visit {
  const audio = "/clips/" + visit.id + (ru ? "-ru.wav" : "-en.wav");
  return {
    ...visit,
    sources: visit.sources.map((x) => {
      const range = ranges[x.id];
      if (!range || x.kind !== "transcript") return x;
      const i = ru ? 2 : 0;
      return { ...x, cue: { start: range[i], end: range[i + 1], audio } };
    }),
  };
}

export function recordingVisit(
  visit: Visit,
  clip: {
    id: string;
    samples?: Float32Array;
    transcript?: { time: number; end?: number; text: string }[];
  },
): Visit {
  const { samples, transcript } = clip;
  if (!samples || !transcript?.length) throw Error("No recognized speech");
  const duration = samples.length / 16000;
  const sources: Source[] = transcript.map((line, i) => {
    const { time: start, text } = line;
    const end = Math.min(
      duration,
      line.end ?? Infinity,
      transcript[i + 1]?.time ?? duration,
    );
    if (
      !text.trim() ||
      !Number.isFinite(start) ||
      start < 0 ||
      !Number.isFinite(end) ||
      end <= start
    )
      throw Error("Invalid audio range");
    return {
      id: "take-" + visit.id + "-" + clip.id + "-" + i,
      date: visit.date,
      speaker: "Speaker",
      text,
      time: elapsed(start),
      kind: "transcript",
      cue: { start, end, audio: samples },
    };
  });
  return { ...visit, recording: clip.id, sources };
}
