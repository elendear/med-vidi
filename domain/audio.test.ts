import { recordingVisit, sampleVisit } from "./audio";
import data from "../Trace-Agent-Kit/visits.json";
import { validate, create, reduce } from "./review";
import { it, expect } from "vitest";
import { elapsed, peaks, segments } from "./audio";
it("limits transcript cues to the audio and keeps their order", () => {
  expect(
    segments(
      [
        { timestamp: [4], text: "test" },
        { timestamp: [3], text: "  first " },
        { timestamp: [-1], text: "a" },
        { timestamp: [10], text: "b" },
        { timestamp: [0], text: " " },
        null,
      ],
      10,
    ),
  ).toEqual([
    { time: 3, text: "first" },
    { time: 4, text: "test" },
  ]);
  expect(segments("oops", 10)).toEqual([]);
});
it("handles quiet waveforms and invalid media durations", () => {
  expect(peaks(new Float32Array([0, 0, -1, 0]), 2)).toEqual([0, 1]);
  expect(elapsed(Infinity)).toBe("00:00");
  expect(elapsed(121.99)).toBe("02:01");
});
it("maps every synthetic turn to an ordered region of its own localized recording", () => {
  for (const v of data.visits)
    for (const ru of [false, true]) {
      let last = 0;
      for (const x of sampleVisit(v, ru).sources) {
        if (!x.time) {
          expect(x.cue).toBeUndefined();
          continue;
        }
        expect(x.cue?.audio).toBe(
          "/clips/" + v.id + (ru ? "-ru" : "-en") + ".wav",
        );
        expect(x.cue!.start).toBeGreaterThanOrEqual(last);
        expect(x.cue!.end).toBeGreaterThan(x.cue!.start);
        last = x.cue!.end;
      }
    }
});
it("clips overlapping recognition windows and rejects cross-recording evidence", () => {
  const transcript = segments(
    [
      { timestamp: [0, 1.8], text: "A" },
      { timestamp: [1, 3], text: "B" },
      { timestamp: [1, 3], text: "C" },
    ],
    2,
  );
  const clip = { id: "35", samples: new Float32Array(32000), transcript };
  const v = recordingVisit(data.visits[0], clip);
  expect(v.sources.map((x) => [x.cue?.start, x.cue?.end, x.text])).toEqual([
    [0, 1, "A"],
    [1, 2, "B C"],
  ]);
  const input = {
    claims: [
      {
        text: "B C",
        section: "conversation",
        sourceIds: [v.sources[1].id],
        flags: ["check_wording"],
      },
    ],
  };
  const review = create(v, input);
  expect(review.claims[0].decision).toBe("pending");
  const other = recordingVisit(data.visits[0], { ...clip, id: "40" });
  expect(() => validate(input, other)).toThrow();
  expect(() => validate(input, data.visits[0])).toThrow();
  const finalized = { ...review, final: true };
  expect(
    reduce(
      finalized,
      { type: "useDraft", visit: v, input, previous: finalized },
      1,
    ),
  ).toBe(finalized);
});
