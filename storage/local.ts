import { z } from "zod";
import {
  recordSchema,
  reduce,
  type Review,
  type Visit,
} from "../domain/review";
export type Records = Record<string, Review>;
export const key = "trace:v1:review";
export function restore(visits: Visit[], initial: Records) {
  const fallback = { records: initial, active: visits[0].id, warning: "" };
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { ...fallback, warning: "unavailable" };
  }
  if (!raw) return fallback;
  try {
    const { records, active } = z
      .object({
        records: z.record(z.string(), recordSchema),
        active: z.string(),
      })
      .parse(JSON.parse(raw));
    if (!visits.some((v) => v.id === active)) throw Error();
    for (const v of visits) {
      const r = records[v.id];
      if (
        !r ||
        (r.phase === "ready" && !r.claims.length) ||
        r.claims.some((c) =>
          c.sourceIds.some((id) => !v.sources.some((s) => s.id === id)),
        )
      )
        throw Error();
      records[v.id] = reduce(r, { type: "abort" }, 0);
    }
    return { records, active, warning: "" };
  } catch {
    return { ...fallback, warning: "damaged" };
  }
}
