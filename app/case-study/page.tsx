import { readFileSync } from "node:fs";
import { join } from "node:path";
import { peaks, sampleVisit } from "../../domain/audio";
import data from "../../Trace-Agent-Kit/visits.json";
import CaseStudy from "./CaseStudy";
export const metadata = {
  title: "Designing for AI mistakes in clinical documentation · Trace",
  description:
    "Follow a recorded answer from transcription to a clinician’s decision. A bilingual interactive design case with a heuristic review.",
};

// Pre-render each waveform from the same mono 16 kHz PCM interval that the
// workspace plays. Only the envelope reaches the client before a play request.
function waveforms(ru: boolean) {
  const visit = sampleVisit(data.visits[0], ru);
  const bytes = readFileSync(
    join(process.cwd(), "public", "clips", ru ? "alex-ru.wav" : "alex-en.wav"),
  );
  const offset = bytes.indexOf("data") + 8;
  const samples = Float32Array.from(
    new Int16Array(
      bytes.buffer,
      bytes.byteOffset + offset,
      (bytes.length - offset) / 2,
    ),
    (v) => v / 32768,
  );
  return Object.fromEntries(
    visit.sources.flatMap(({ time, cue }) => {
      if (!cue || !time || !["02:10", "04:32", "06:15"].includes(time))
        return [];
      const slice = samples.subarray(
        Math.floor(cue.start * 16000),
        Math.ceil(cue.end * 16000),
      );
      return [
        [time, peaks(slice, 112).map((v) => Math.max(1, Math.round(v * 27)))],
      ] as const;
    }),
  );
}

export default function Page() {
  return <CaseStudy waves={{ en: waveforms(false), ru: waveforms(true) }} />;
}
