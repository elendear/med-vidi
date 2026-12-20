import { visits, generate } from "../server/draft";
import { create, empty } from "../domain/review";
import Workspace from "../features/review/Workspace";
export default async function Page() {
  const [first, ...rest] = visits;
  const initial = await generate(first)
    .then((d) => create(first, d))
    .catch(() => empty("failed"));
  return (
    <Workspace
      visits={visits.map(
        ({ id, name, age, date, visitType, initial, sources }) => ({
          id,
          name,
          age,
          date,
          visitType,
          initial,
          sources,
        }),
      )}
      initial={Object.fromEntries([
        [first.id, initial],
        ...rest.map((v) => [
          v.id,
          empty(v.initial === "failed" ? "failed" : "idle"),
        ]),
      ])}
    />
  );
}
