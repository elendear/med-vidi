import data from "../../Trace-Agent-Kit/visits.json";
import { create, reduce } from "../../domain/review";
import Workspace from "./Workspace";
export function example(index = 1, variant = "") {
  const visits = structuredClone(data.visits);
  if (variant === "long")
    visits[0].sources[3].text += " " + visits[0].sources[3].text.repeat(16);
  if (variant === "overlap")
    visits[0].draft.claims[0].sourceIds.push("alex-s4");
  if (variant === "prior") visits.unshift(visits.splice(1, 1)[0]);
  const initial = Object.fromEntries(
    visits.map((v) => [v.id, create(v, v.draft)]),
  );
  const r = initial.alex;
  if (variant === "excluded" || variant === "history")
    initial.alex = reduce(
      r,
      { type: "exclude", id: "alex-1" },
      Date.UTC(2026, 3, 16, 12),
    );
  return function Example() {
    return (
      <Workspace
        initial={initial}
        startId={"alex-" + index}
        visits={visits}
        sandbox
        unavailable={variant === "unavailable"}
        reduced={variant === "reduced"}
      />
    );
  };
}
