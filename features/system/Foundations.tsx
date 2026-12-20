import { useState, type CSSProperties } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CircleDashed,
  FileText,
  History,
  MessagesSquare,
  MinusCircle,
  Pencil,
  Search,
  TriangleAlert,
  Undo2,
  Unlink,
  RotateCcw,
  CornerUpLeft,
  LoaderCircle,
  EqualNot,
  TextCursorInput,
  type LucideIcon,
} from "lucide-react";
import { Page, CopyText, foundations, href, Options, type Topic } from "./Page";
import { useDarkTheme } from "../../ui/ThemeSwitch";
import { Live } from "./Live";
import t from "../review/trace.module.css";
import s from "./system.module.css";

const lead: Record<Topic, string> = {
  Overview:
    "A visual language for reviewing AI drafts. See how Trace separates what the model suggests, what the evidence says and what a clinician decides.",
  Color:
    "Sage marks the current visit. Blue connects a statement to its source, even when the two disagree. Yellow marks the primary action.",
  Typography:
    "Manrope names the task. Inter carries the patient’s words. Tabular figures keep timestamps aligned as the reviewer moves between sources.",
  "Spacing and shape":
    "A four-pixel scale keeps related actions close. Larger gaps separate statements, sources and decisions without boxing in every sentence.",
  Iconography:
    "One Lucide icon set supports navigation and decisions. Pair unfamiliar symbols with text and keep their meaning consistent across views.",
  Motion:
    "The row highlight follows the reviewer. Text fades in place when the statement or language changes. The count advances after a decision.",
  "Interaction states":
    "A warning belongs to the draft. A decision belongs to the clinician. Opening a source changes neither the saved wording nor the reviewed count.",
};
const icons: [LucideIcon, string, string][] = [
  [FileText, "FileText", "Draft or preview"],
  [MessagesSquare, "MessagesSquare", "Transcript or question"],
  [LoaderCircle, "LoaderCircle", "Operation in progress"],
  [TextCursorInput, "TextCursorInput", "Suggest revision"],
  [EqualNot, "EqualNot", "Clarify conflicting sources"],
  [History, "History", "View changes"],
  [CircleDashed, "CircleDashed", "Pending"],
  [TriangleAlert, "TriangleAlert", "Check wording"],
  [Unlink, "Unlink", "Missing source"],
  [CheckCircle2, "CheckCircle2", "Reviewed"],
  [Pencil, "Pencil", "Edit"],
  [Check, "Check", "Accept or save"],
  [MinusCircle, "MinusCircle", "Exclude"],
  [Undo2, "Undo2", "Undo"],
  [Search, "Search", "Find a passage"],
  [CornerUpLeft, "CornerUpLeft", "Return to claim"],
  [AlertCircle, "AlertCircle", "Draft failed"],
];
const css = (key: string) => "var(--trace-" + key + ")";
const pair = (fg: string, bg: string): CSSProperties => ({
  color: css(fg),
  backgroundColor: css(bg),
});
const steps = [1, 2, 3, 4, 5, 6, 8];
const summary = [
  "",
  "Roles, tokens and contrast",
  "Type scale and live samples",
  "Layout, spacing and radii",
  "Symbols and their meaning",
  "Timing and reduced motion",
  "AI flags and clinician decisions",
];
function Art({ index }: { index: number }) {
  const art = [
    null,
    [
      "text",
      "visit-edge",
      "visit-selected",
      "evidence",
      "evidence-edge",
      "cta",
    ].map((k) => <i key={k} style={{ background: css(k) }} />),
    <div key="type" className={s.letters}>
      Aa<span>04:32</span>
    </div>,
    <div key="space" className={s.bars}>
      {steps.map((n) => (
        <i key={n} style={{ height: "calc(" + css("space-" + n) + " * 3)" }} />
      ))}
    </div>,
    <div key="icons" className={s.symbols}>
      {icons.slice(0, 8).map(([Icon, key]) => (
        <Icon key={key} />
      ))}
    </div>,
    <div key="motion" className={s.motionTrack}>
      {[0.18, 0.35, 0.65, 1].map((n) => (
        <span style={{ opacity: n }} key={n} />
      ))}
    </div>,
    <div key="states" className={s.statusArt}>
      <span style={pair("attention", "attention-bg")}>
        <TriangleAlert size={16} />
        Check wording
      </span>
      <span style={pair("reviewed", "reviewed-bg")}>
        <CheckCircle2 size={16} />
        Reviewed
      </span>
    </div>,
  ];
  return (
    <div
      aria-hidden
      className={[
        s.art,
        index === 2 ? s.artDark : index === 3 || index === 6 ? s.artSand : "",
      ].join(" ")}
    >
      {art[index]}
    </div>
  );
}
function Overview() {
  return (
    <>
      <div className={s.galleries}>
        {foundations.slice(1).map((topic, i) => (
          <a key={topic} className={s.tile} href={href(topic)} target="_top">
            <Art index={i + 1} />
            <strong>
              {topic}
              <ArrowUpRight size={16} />
            </strong>
            <small>{summary[i + 1]}</small>
          </a>
        ))}
      </div>
      <section className={s.section}>
        <h2>Follow a decision</h2>
        <p>
          Start with the sentence at 04:32. Inspect its source, decide what to
          keep and see how that decision changes the note.
        </p>
        <div className={s.related}>
          {(
            [
              "ReviewItem",
              "EvidencePanel",
              "Assistant",
              "AITools",
              "DecisionBar",
              "Preview",
              "ChangeHistory",
            ] as const
          ).map((n) => (
            <a target="_top" href={href(n)} key={n}>
              {n}
              <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
const groups: Record<string, Record<string, string>> = {
  "Visit and evidence": {
    "visit-selected": "Selected visit",
    "visit-edge": "Selected visit rule",
    evidence: "Linked statement and quote",
    "evidence-edge": "Linked evidence rule",
  },
  "Text and surfaces": {
    text: "Clinical text",
    secondary: "Supporting text",
    canvas: "Visit queue",
    surface: "Document",
    "surface-muted": "Transcript",
    divider: "Structural rule",
    "control-edge": "Field outline",
  },
  "Actions and focus": {
    cta: "Primary action",
    "cta-text": "Primary label",
    "cta-hover": "Primary hover",
    action: "Source and navigation",
    "on-action": "Text on filled actions",
    "action-edge": "Secondary action outline",
    hover: "Interactive hover",
    provider: "Provider label",
    selection: "Neutral selection",
    "selection-edge": "Neutral selection rule",
    focus: "Keyboard outline",
  },
  "Review feedback": {
    attention: "Warning text",
    "attention-bg": "Warning surface",
    error: "Failure text",
    "error-bg": "Failure surface",
    reviewed: "Decision text",
    "reviewed-bg": "Decision surface",
  },
};
const combinations = [
  ["text", "visit-selected", "Current visit", "visit-edge"],
  ["text", "evidence", "Linked statement", "evidence-edge"],
  ["secondary", "evidence", "Source metadata", "evidence-edge"],
  ["cta-text", "cta", "Preview note"],
  ["on-action", "action", "Save changes"],
  ["text", "surface", "Document"],
  ["attention", "attention-bg", "Check wording"],
  ["error", "error-bg", "Draft unavailable"],
  ["error", "evidence", "Blocked suggestion"],
];
function value(key: string) {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue("--trace-" + key)
    .trim();
  if (!raw.startsWith("#")) return raw;
  return (
    raw.length === 4
      ? "#" +
        raw
          .slice(1)
          .split("")
          .map((n) => n + n)
          .join("")
      : raw
  ).toUpperCase();
}
function luminance(hex: string) {
  return [1, 3, 5].reduce((sum, i, j) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return (
      sum +
      [0.2126, 0.7152, 0.0722][j] *
        (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
}
function contrast(a: string, b: string) {
  const x = luminance(value(a)),
    y = luminance(value(b));
  return ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2);
}
function Finder({
  label,
  q,
  set,
}: {
  label: string;
  q: string;
  set: (v: string) => void;
}) {
  return (
    <div className={s.filter}>
      <Search size={16} />
      <input
        aria-label={label}
        placeholder={label}
        value={q}
        type="search"
        onChange={(e) => set(e.target.value)}
      />
      {q && (
        <button className={s.reset} onClick={() => set("")}>
          Clear
        </button>
      )}
    </div>
  );
}
function Colors() {
  useDarkTheme();
  const [q, set] = useState("");
  const matches = Object.entries(groups)
    .map(([group, roles]) => ({
      group,
      rows: Object.entries(roles).filter(([token, role]) =>
        ("--trace-" + token + " " + role + " " + value(token))
          .toLowerCase()
          .includes(q.toLowerCase().trim()),
      ),
    }))
    .filter((g) => g.rows.length);
  return (
    <>
      <div className={s.pairs}>
        {combinations.map(([a, b, label, edge]) => (
          <div
            key={label}
            className={s.pair}
            style={{
              ...pair(a, b),
              boxShadow: edge ? "inset 2px 0 " + css(edge) : undefined,
            }}
          >
            <strong>{label}</strong>
            <code>{contrast(a, b)}:1 contrast</code>
            {edge && <code>{contrast(edge, b)}:1 rule</code>}
          </div>
        ))}
      </div>
      <section className={s.section}>
        <h2>Color tokens</h2>
        <p>
          Use the sun or moon in the header to compare themes. Hex values and
          contrast update with the current theme. Aim for 4.5:1 for body text
          and 3:1 for the leading rule. Keep timestamps and decision labels
          visible. Orange marks wording or conflicting sources that need review.
          Red marks failures, missing evidence and blocked changes. Pair each
          color with a label. Keep the text of the draft neutral.
        </p>
        <Finder label="Find a color by role, token or hex" q={q} set={set} />
        {!matches.length && (
          <p role="status">No matching colors. Try “focus” or “error”.</p>
        )}
        {matches.map(({ group, rows }) => (
          <section key={group} className={s.section}>
            <h3 className={s.sub}>{group}</h3>
            {rows.map(([token, role]) => (
              <div key={token} className={s.tokenRow}>
                <i className={s.swatch} style={{ background: css(token) }} />
                <strong>{role}</strong>
                <span>
                  <CopyText text={css(token)} label={"--trace-" + token} />
                </span>
                <code>{value(token)}</code>
              </div>
            ))}
          </section>
        ))}
      </section>
    </>
  );
}
const fonts = [
  ["title", "Workspace title", "Draft note"],
  ["section", "Section title", "Patient report"],
  ["reading", "Document text", "Falling asleep is easier, though."],
  ["ui", "UI label", "In review"],
  ["meta", "Metadata", "Patient · 04:32"],
  ["button", "Button label", "Save changes"],
];
function Typography() {
  const [text, set] = useState("");
  return (
    <>
      <div className={s.typePair}>
        {["display", "body"].map((key, i) => (
          <div key={key} style={{ fontFamily: css(key) }}>
            <strong>{i ? "Inter" : "Manrope"}</strong>
            <span style={{ fontWeight: i ? 400 : 700 }}>Aa 123</span>
            <CopyText text={css(key)} />
          </div>
        ))}
      </div>
      <Finder
        label="Type a sample to compare all six styles"
        q={text}
        set={set}
      />
      {fonts.map(([key, label, example]) => {
        const [weight, size] = value(key).split(" ");
        return (
          <div key={key} className={s.sampleLine}>
            <div>
              <strong>{label}</strong>
              <small>
                {weight} · {size}
              </small>
            </div>
            <div style={{ font: css(key), fontVariantNumeric: "tabular-nums" }}>
              {text || example}
            </div>
            <CopyText text={css(key)} />
          </div>
        );
      })}
    </>
  );
}
function Space() {
  const [n, set] = useState(3);
  return (
    <>
      <div className={s.board}>
        <div className={s.labels}>
          Sample gap · {value("space-" + steps[n])}
        </div>
        <div
          className={s.sizes}
          style={{ gap: css("space-" + steps[n]), margin: "24px 0" }}
        >
          {["Draft", "Source", "Decision"].map((x) => (
            <span
              key={x}
              className={s.stateName}
              style={pair("action", "selection")}
            >
              {x}
            </span>
          ))}
        </div>
        <Options
          label="Gap in pixels"
          value={n}
          items={steps.map((k) => value("space-" + k))}
          select={set}
        />
      </div>
      <section className={s.section}>
        <h2>Spacing scale</h2>
        {steps.map((k) => (
          <div key={k} className={s.sampleLine}>
            <strong>{value("space-" + k)}</strong>
            <div className={s.sizes}>
              <div
                className={s.spaceBar}
                style={{ width: css("space-" + k) }}
              />
            </div>
            <CopyText text={css("space-" + k)} />
          </div>
        ))}
      </section>
      <section className={s.section}>
        <h2>Corner radius</h2>
        {["field", "cta", "dialog"].map((k, i) => (
          <div key={k} className={s.sampleLine}>
            <strong>
              {["Input field", "Primary action", "Dialog"][i]} ·{" "}
              {value("radius-" + k)}
            </strong>
            <div
              className={s.radius}
              style={{ borderRadius: css("radius-" + k) }}
            />
            <CopyText text={css("radius-" + k)} />
          </div>
        ))}
      </section>
      <section className={s.section}>
        <h2>Workspace layout</h2>
        <p>
          At 1440 px, a 224 px queue and 440 px transcript frame the note. Below
          1200 px the queue moves into a drawer. Below 900 px the transcript
          follows. The note stays editable at every width.
        </p>
      </section>
    </>
  );
}
function Icons() {
  const sizes = ["inline", "heading", "display"].map((role) =>
    parseInt(value("icon-" + role)),
  );
  const [n, set] = useState(0),
    [q, search] = useState("");
  const visible = icons.filter(([, name, label]) =>
    (name + " " + label).toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <>
      <Finder label="Find an icon or action" q={q} set={search} />
      <div className={s.tools}>
        <Options
          label="Icon size"
          items={sizes.map((size) => size + " px")}
          value={n}
          select={set}
        />
        <small>
          {["Inline", "Heading", "Display"][n]} · Stroke 1.85 · Lucide React
        </small>
      </div>
      {!visible.length && (
        <p role="status">No matching icons. Try “edit” or “source”.</p>
      )}
      <div className={s.iconGrid}>
        {visible.map(([Icon, key, label]) => (
          <div key={key}>
            <Icon aria-hidden strokeWidth={1.85} size={sizes[n]} />
            <strong>{key}</strong>
            <small>{label}</small>
          </div>
        ))}
      </div>
    </>
  );
}
function Motion() {
  const [n, set] = useState(0),
    [v, bump] = useState(0);
  return (
    <>
      <div className={s.example}>
        <div className={s.tools}>
          <Options
            label="Motion preference"
            items={["System", "Reduced"]}
            value={n}
            select={set}
          />
          <button className={s.reset} onClick={() => bump(v + 1)}>
            <RotateCcw size={16} />
            Replay
          </button>
        </div>
        <div className={s.stage}>
          <div data-static={n === 1} className={t.app + " " + s.specimen}>
            <Live
              key={n + "-" + v}
              name="ReviewProgress"
              mode={n ? 2 : 0}
              reset={() => bump(v + 1)}
            />
          </div>
        </div>
        <p className={s.instruction}>
          Choose Next unreviewed to see the next statement. Exclude a statement
          to advance the counter. Reduced skips both transitions.
        </p>
      </div>
      <section className={s.section}>
        <h2>Timing</h2>
        {["quick", "change", "ease", "ease-out"].map((k, i) => (
          <div key={k} className={s.sampleLine}>
            <strong>
              {
                [
                  "Selection and language",
                  "Progress and indicator",
                  "Language indicator curve",
                  "Panel and response curve",
                ][i]
              }
            </strong>
            <code>{value(k)}</code>
            <CopyText text={css(k)} />
          </div>
        ))}
      </section>
      <p>
        In the assistant, the panel settles in 200 ms. Each completed step and
        the final response take 160 ms. Keep sources still and show warnings
        immediately. Keyboard actions and reduced motion skip these transitions.
        Keep the animated number hidden from assistive technology and announce a
        single text update.
      </p>
    </>
  );
}
function States() {
  const [n, set] = useState(0),
    [v, bump] = useState(0);
  return (
    <>
      <div className={s.example}>
        <div className={s.tools}>
          <Options
            label="Evidence state"
            items={["Wording", "Unflagged", "Missing source", "Conflict"]}
            value={n}
            select={set}
          />
          <button className={s.reset} onClick={() => bump(v + 1)}>
            <RotateCcw size={16} />
            Reset example
          </button>
        </div>
        <div className={s.stage}>
          <div className={t.app + " " + s.specimen}>
            <Live
              key={n + "-" + v}
              name="ReviewItem"
              mode={n}
              reset={() => bump(v + 1)}
            />
          </div>
        </div>
        <p className={s.instruction}>
          Follow the decision, evidence and revision labels as you edit, exclude
          or undo. Open the unflagged statement to see why it still needs
          review.
        </p>
      </div>
      <section className={s.section}>
        <h2>AI assistance</h2>
        <p>
          The assistant can suggest a revision. The clinician controls the saved
          text. Show suggestions as a text comparison. Only a clinician’s
          decision earns a check mark.
        </p>
        {(
          [
            [
              LoaderCircle,
              "Working",
              "Name the operation and expose Stop. Keep the saved note intact if a request is interrupted.",
            ],
            [
              EqualNot,
              "Clarification",
              "Show both dated sources. Wait for the reviewer to select one before composing.",
            ],
            [
              TextCursorInput,
              "Proposed",
              "Show removed and inserted words. Support another attempt, a manual edit or dismissal.",
            ],
            [
              TriangleAlert,
              "Unsupported",
              "Flag ungrounded numbers. Block direct application and preserve the original wording.",
            ],
            [
              CheckCircle2,
              "Approved",
              "Track the source and approval even after a manual save. Distinguish unchanged suggestions from clinician revisions.",
            ],
          ] as [LucideIcon, string, string][]
        ).map(([Icon, label, desc], i) => (
          <div key={label} className={s.stateLine}>
            <strong
              className={s.stateName}
              style={
                i === 4
                  ? pair("reviewed", "reviewed-bg")
                  : i === 3
                    ? pair("error", "error-bg")
                    : pair("action", "selection")
              }
            >
              <Icon size={16} />
              {label}
            </strong>
            <p>{desc}</p>
          </div>
        ))}
        <div className={s.related}>
          {(
            ["Assistant", "AITools", "LanguageSwitch", "ThemeSwitch"] as const
          ).map((n) => (
            <a target="_top" href={href(n)} key={n}>
              {n}
              <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
      </section>
      <section className={s.section}>
        <h2>Decision states</h2>
        {(
          [
            [
              CircleDashed,
              "Pending",
              "The clinician has yet to decide. Opening a quote keeps the statement pending.",
            ],
            [
              Check,
              "Accepted",
              "The original wording will appear in the reviewed note.",
            ],
            [
              Pencil,
              "Edited",
              "The reviewed note uses the clinician’s saved text. History retains the original.",
            ],
            [
              MinusCircle,
              "Excluded",
              "Keep the statement out of the note. Restore brings back its previous decision.",
            ],
          ] as [LucideIcon, string, string][]
        ).map(([Icon, label, desc], i) => (
          <div key={label} className={s.stateLine}>
            <strong
              className={s.stateName}
              style={
                i === 1 || i === 2
                  ? pair("reviewed", "reviewed-bg")
                  : pair("secondary", "canvas")
              }
            >
              <Icon size={16} />
              {label}
            </strong>
            <p>{desc}</p>
          </div>
        ))}
      </section>
    </>
  );
}
const pages = {
  Overview,
  Color: Colors,
  Typography,
  "Spacing and shape": Space,
  Iconography: Icons,
  Motion,
  "Interaction states": States,
};
export function Foundations({ name }: { name: Topic }) {
  const Content = pages[name];
  return (
    <Page
      group={name === "Overview" ? "Design system" : "Foundations"}
      title={name === "Overview" ? "Foundations" : name}
      lead={lead[name]}
    >
      <Content />
    </Page>
  );
}
