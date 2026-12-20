import data from "../../../Trace-Agent-Kit/visits.json";
import Workspace from "../../../features/review/Workspace";
import { create } from "../../../domain/review";
export default function Pilot() {
  const { draft, ...visit } = data.visits[0];
  return (
    <Workspace
      visits={[visit]}
      initial={{ [visit.id]: create(visit, draft) }}
      sandbox
    />
  );
}
