import { useState } from "react";
import {
  ArrowUpRight,
  RotateCcw,
  Keyboard,
  CheckCircle2,
  TriangleAlert,
} from "lucide-react";
import { Page, CopyText, components, href, Options, type Part } from "./Page";
import { Live } from "./Live";
import { reference } from "./reference";
import t from "../review/trace.module.css";
import s from "./system.module.css";

export function Directory() {
  return (
    <Page
      title="Component index"
      group="Review system"
      lead="Follow a statement from its original source through a clinician’s decision to the finished note. Each example runs in isolation."
    >
      <div className={s.directory}>
        {components.map((name) => (
          <a key={name} href={href(name)} target="_top">
            <strong>{name}</strong>
            <span>{reference[name].lead}</span>
            <ArrowUpRight size={16} />
          </a>
        ))}
      </div>
    </Page>
  );
}
export function Components({ name }: { name: Part }) {
  const doc = reference[name];
  const [mode, set] = useState(0),
    [version, bump] = useState(0);
  const reset = () => {
    set(0);
    bump((x) => x + 1);
  };
  return (
    <Page group="Components" title={name} lead={doc.lead}>
      <section aria-label="Interactive example" className={s.example}>
        <div className={s.tools}>
          <Options
            items={doc.options}
            label="Example state"
            select={set}
            value={mode}
          />
          <button className={s.reset} onClick={reset}>
            <RotateCcw size={16} />
            Reset example
          </button>
        </div>
        <div className={s.stage}>
          <div
            className={t.app + " " + s.specimen}
            data-static={name === "ReviewProgress" && mode === 2}
          >
            <Live
              key={name + mode + version}
              name={name}
              mode={mode}
              reset={reset}
            />
          </div>
        </div>
        <p className={s.instruction}>
          <strong>Try it</strong> {doc.tryIt}
        </p>
      </section>
      <div className={s.rules}>
        <section>
          <h2>
            <CheckCircle2 size={24} />
            Usage
          </h2>
          <p>{doc.rule}</p>
        </section>
        <section>
          <h2>
            <TriangleAlert size={24} color="var(--trace-attention)" />
            Avoid
          </h2>
          <p>{doc.avoid}</p>
        </section>
        <section>
          <h2>
            <Keyboard size={24} />
            Keyboard and access
          </h2>
          <p>{doc.keys}</p>
        </section>
      </div>
      <section className={s.section}>
        <h2>Props</h2>
        {doc.props.length ? (
          <dl className={s.props}>
            {doc.props.map(([prop, type, note]) => (
              <div key={prop}>
                <dt>{prop}</dt>
                <dd>
                  <code>{type}</code>
                  <span>{note}</span>
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>
            The wordmark has no configurable props. Set its placement in the
            parent layout.
          </p>
        )}
        <div className={s.snippet}>
          <div>
            <code>{doc.file}</code>
            <CopyText text={doc.example} label="Copy JSX" />
          </div>
          <pre>{doc.example}</pre>
        </div>
      </section>
      <section className={s.section}>
        <h2>Related components</h2>
        <div className={s.related}>
          {doc.related.map((n) => (
            <a href={href(n)} key={n} target="_top">
              {n} <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
      </section>
    </Page>
  );
}
