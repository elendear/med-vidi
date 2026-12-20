import { useState, type ReactNode } from "react";
import { ArrowUpRight, Copy, Check } from "lucide-react";
import { ThemeSwitch } from "../../ui/ThemeSwitch";
import { Brand, notice } from "../../ui/Brand";
import s from "./system.module.css";

export const components = [
  "Assistant",
  "AITools",
  "ReviewHelp",
  "LanguageSwitch",
  "ThemeSwitch",
  "ReviewItem",
  "SourceLink",
  "EvidencePanel",
  "Recording",
  "SelectField",
  "DecisionBar",
  "ReviewProgress",
  "Preview",
  "ReadNote",
  "ChangeHistory",
  "VisitQueue",
  "ConfirmDecision",
  "Sheet",
  "Brand",
] as const;
export const foundations = [
  "Overview",
  "Color",
  "Typography",
  "Spacing and shape",
  "Iconography",
  "Motion",
  "Interaction states",
] as const;
export type Part = (typeof components)[number];
export type Topic = (typeof foundations)[number];
export const href = (title: Part | Topic) =>
  "./?path=/docs/" +
  (foundations.some((x) => x === title) ? "foundations-" : "components-") +
  title.toLowerCase().replaceAll(" ", "-") +
  "--docs";

export function Page({
  title,
  group,
  lead,
  children,
}: {
  title: string;
  group: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <main className={"sb-unstyled " + s.page}>
      <div className={s.mast}>
        <a href={href("Overview")} target="_top" aria-label="Trace foundations">
          <Brand />
        </a>
        <span>{notice}</span>
        <ThemeSwitch />
      </div>
      <header className={s.hero}>
        <p className={s.kicker}>{group}</p>
        <h1>{title}</h1>
        <p>{lead}</p>
      </header>
      {children}
      <footer className={s.end}>
        <a href={href("Overview")} target="_top">
          Foundations
        </a>
        <a href="./?path=/docs/review-reviewitem--docs" target="_top">
          Component index
        </a>
        <a href="./?path=/story/review-reviewitem--transcript" target="_top">
          Review workspace <ArrowUpRight size={16} />
        </a>
      </footer>
    </main>
  );
}
export function CopyText({ text, label }: { text: string; label?: string }) {
  const [result, set] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      set("Copied");
      setTimeout(() => set(""), 2200);
    } catch {
      set("Copy manually");
    }
  }
  if (result === "Copy manually")
    return (
      <input
        className={s.manual}
        aria-label="Select and copy"
        readOnly
        value={text}
        onFocus={(e) => e.target.select()}
        autoFocus
        onBlur={() => set("")}
      />
    );
  return (
    <button
      className={s.copy}
      aria-live="polite"
      aria-label={
        result || (label === "Copy JSX" ? label : "Copy " + (label || text))
      }
      onClick={copy}
    >
      {result === "Copied" ? <Check size={16} /> : <Copy size={16} />}
      {result || label || text}
    </button>
  );
}
export function Options({
  items,
  value,
  select,
  label,
}: {
  items: readonly string[];
  value: number;
  select: (i: number) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className={s.options}>
      {items.map((item, i) => (
        <button key={item} aria-pressed={i === value} onClick={() => select(i)}>
          {item}
        </button>
      ))}
    </div>
  );
}
