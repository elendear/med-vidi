import {
  type Claim,
  type Visit,
  type Source,
  validate,
} from "../../domain/review";
import { unsupported } from "../../domain/evidence";
import { infer } from "./local";
export type Task = "ask" | "rewrite" | "clarify" | "generate" | "check";
export type Translate = (en: string, ru: string) => string;
export function questions(t: Translate) {
  return [
    t("Why this wording?", "Почему такая формулировка?"),
    t("Show supporting evidence", "Что подтверждает фразу?"),
    t("What’s missing?", "Что упущено?"),
    t("Check against transcript", "Сверить с расшифровкой"),
  ];
}
export function instruction(x: Source | undefined, t: Translate) {
  if (x?.id === "jamie-s3")
    return t(
      "Describe the switch to day shifts and when it happened, using the patient’s relative date.",
      "Укажи переход на дневные смены. Сохрани слова «с прошлого понедельника».",
    );
  return x?.id === "alex-s4"
    ? t(
        "Include both sleep onset and nighttime awakenings. Preserve the frequency.",
        "Укажи, как изменилось засыпание и как часто пациент просыпается ночью.",
      )
    : x?.kind === "prior_note"
      ? t(
          "Describe the previous schedule as historical, with its date.",
          "Укажи прежний график и дату прошлой записи.",
        )
      : t(
          "Paraphrase only what the speaker says in one sentence.",
          "Передай смысл реплики одним предложением без дополнительных сведений.",
        );
}
const examples: Record<string, [string, string]> = {
  "alex-s2": [
    "The patient finds morning meetings easier to get through.",
    "Пациенту стало легче участвовать в утренних совещаниях.",
  ],
  "alex-s4": [
    "The patient falls asleep more easily but still wakes twice most nights.",
    "Пациенту стало легче засыпать, но почти каждую ночь он по-прежнему просыпается дважды.",
  ],
  "alex-s6": [
    "The patient works from home on Fridays.",
    "Пациент работает из дома по пятницам.",
  ],
  "alex-s8": [
    "The provider suggested meeting again in four weeks.",
    "Врач предложил встретиться через четыре недели.",
  ],
  "jamie-s1": [
    "The March 19 note recorded night shifts.",
    "В записи от 19 марта указаны ночные смены.",
  ],
  "jamie-s3": [
    "The patient switched to day shifts last Monday.",
    "С прошлого понедельника пациент работает в дневную смену.",
  ],
  "jamie-s4": [
    "The patient takes the train to work.",
    "Пациент ездит на работу на поезде.",
  ],
  "jamie-s5": [
    "The provider suggested meeting again in three weeks.",
    "Врач предложил встретиться через три недели.",
  ],
  "taylor-s1": [
    "The patient started a new job last week.",
    "На прошлой неделе пациент начал работать на новом месте.",
  ],
  "taylor-s2": [
    "The provider suggested checking in again in two weeks.",
    "Врач предложил связаться через две недели.",
  ],
};
export function linked(c: Claim, v: Visit, all = false) {
  return v.sources.filter((x) =>
    (all ? c.sourceIds : c.selectedSourceIds).includes(x.id),
  );
}
export function concern(c: Claim, v: Visit, t: Translate) {
  const evidence = linked(c, v);
  if (!evidence.length)
    return t(
      "No linked source. Check the full transcript before including this.",
      "Нет источника. Перед включением фразы проверьте всю расшифровку.",
    );
  if (evidence.length > 1)
    return t(
      "The earlier note says nights. The patient later reports switching to days. Which date should this statement describe?",
      "В прошлой записи указаны ночные смены. Сейчас пациент говорит о дневных. За какую дату нужны сведения?",
    );
  if (v.recording) return unsupported(c.currentText, evidence[0], t);
  const source = evidence[0].text;
  if (
    /friday|пятниц/i.test(source) &&
    /five|\b5\b|every day|пять|каждый день/i.test(c.currentText)
  )
    return t(
      "Only Fridays are mentioned. The five-day schedule is unsupported.",
      "Упомянуты только пятницы. График в пять дней не подтверждён.",
    );
  if (
    /twice|дважды/i.test(source) &&
    !/twice|two times|2 times|дважды|два раза|2 раз/i.test(c.currentText)
  )
    return t(
      "Easier sleep onset does not imply uninterrupted sleep. The patient still wakes twice most nights.",
      "Засыпать стало легче, но почти каждую ночь пациент всё ещё просыпается дважды.",
    );
  if (
    /morning meetings|утренние совещания/i.test(source) &&
    /focus|концентр/i.test(c.currentText)
  )
    return t(
      "The patient describes easier meetings, without attributing this to focus.",
      "Пациенту легче на совещаниях. Причину он не называет.",
    );
  return "";
}
export function diff(a: string, b: string) {
  const x = a.split(/(\s+)/),
    y = b.split(/(\s+)/);
  let start = 0,
    end = 0;
  while (start < x.length && x[start] === y[start]) start++;
  while (
    end < Math.min(x.length, y.length) - start &&
    x.at(-1 - end) === y.at(-1 - end)
  )
    end++;
  return [
    x.slice(0, start).join(""),
    x.slice(start, x.length - end).join(""),
    y.slice(start, y.length - end).join(""),
    x.slice(x.length - end).join(""),
  ];
}
type Run = {
  local: boolean;
  ru: boolean;
  t: Translate;
  signal: AbortSignal;
  variation: number;
};
function pause(signal: AbortSignal, ms = 380) {
  return new Promise<void>((done, fail) => {
    signal.throwIfAborted();
    const timer = setTimeout(done, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        fail(signal.reason);
      },
      { once: true },
    );
  });
}
export async function compose(
  x: Source,
  request: string,
  run: Run,
  current?: string,
) {
  const { signal, local, ru, t, variation } = run;
  if (x.speaker === "Speaker") {
    if (!local) {
      await pause(signal, 30);
      return x.text;
    }
    return infer(
      "Rewrite the quoted speech as a concise third-person summary in " +
        (ru ? "Russian" : "English") +
        ". Do not copy first person speech. Never infer a speaker role. Keep uncertainty, negations, timing and quantities. Report questions as questions. " +
        "Editing request: " +
        request +
        "\nOnly evidence: " +
        JSON.stringify(x.text) +
        "\nOutput just one sentence in indirect speech. Start with " +
        (ru ? "«Собеседник»." : "'The speaker'."),
      ru,
      signal,
      variation,
    );
  }
  if (!local) {
    await pause(signal);
    const pair = examples[x.id];
    if (!pair) throw Error();
    if (variation % 2)
      return t(
        "On " +
          x.date +
          ", the " +
          x.speaker.toLowerCase() +
          " stated: “" +
          x.text +
          "”",
        "По данным от " + x.date + " — «" + x.text + "»",
      );
    return t(...pair);
  }
  const actor =
    x.speaker === "Patient"
      ? "patient"
      : x.kind === "prior_note"
        ? "earlier note"
        : "provider";
  return infer(
    "Write one factual sentence for a visit note in " +
      (ru ? "Russian" : "English") +
      ". " +
      "Instructions: " +
      request +
      (current
        ? "\nDraft to revise (may contain errors): " + JSON.stringify(current)
        : "") +
      "\nOnly evidence, from the " +
      actor +
      (x.kind === "prior_note" ? " on " + x.date : "") +
      ": " +
      JSON.stringify(x.text) +
      "\nParaphrase in third person. Preserve exact timing and quantities. Output only the new sentence. Begin with " +
      (ru
        ? x.speaker === "Provider"
          ? "Врач"
          : "Пациент"
        : x.speaker === "Provider"
          ? "The provider"
          : "The patient") +
      ".",
    ru,
    signal,
    variation,
  );
}
export async function ask(
  c: Claim,
  v: Visit,
  q: string,
  run: Run,
  previous?: { question: string; answer: string },
) {
  const { local, t, signal, ru, variation } = run;
  const evidence = linked(c, v);
  const context =
    evidence.length && (v.recording || q !== questions(t)[3])
      ? evidence
      : v.sources;
  if (local)
    return infer(
      "Evidence: " +
        JSON.stringify(
          context.map((x) => [x.date, x.time, x.speaker, x.text]),
        ) +
        "\nStatement: " +
        JSON.stringify(c.currentText) +
        (previous
          ? "\nPrevious exchange for context only (not evidence): " +
            JSON.stringify(previous).slice(0, 600)
          : "") +
        "\nQuestion: " +
        q +
        "\nCompare meaning to the evidence. Mention unsupported details. Do not invent a rationale. Use at most two sentences in " +
        (ru ? "Russian" : "English") +
        ".",
      ru,
      signal,
      variation,
    );
  await pause(signal);
  const warning = concern(c, v, t);
  const answer =
    warning ||
    t(
      "Compare the statement with the exact words below. This demo cannot verify arbitrary edits.",
      "Сверьте фразу с цитатой ниже. В демо нельзя проверить произвольные правки.",
    );
  const index = questions(t).indexOf(q);
  if (!evidence.length)
    return c.flags.includes("missing_source") && c.provenance === "AI draft"
      ? t(
          "Coaching is not mentioned in this visit. Exclude the claim or supply your own wording after checking the transcript.",
          "В беседе нет упоминания о коучинге. Исключите фразу или напишите свою после проверки расшифровки.",
        )
      : answer;
  if (index === 1)
    return (
      evidence.map((x) => "“" + x.text + "”").join(" ") +
      (warning ? " " + warning : "")
    );
  if (index === 0)
    return (
      t(
        "This wording is a paraphrase, not a quotation. ",
        "Это пересказ, а не цитата. ",
      ) + answer
    );
  if (index === 2)
    return (
      warning ||
      t(
        "Verify who said this, the timing and any qualifiers in the source.",
        "Проверьте автора, время и оговорки в источнике.",
      )
    );
  return answer;
}
export async function generate(
  v: Visit,
  run: Run,
  step: (i: number, n?: number, total?: number) => void,
) {
  step(0);
  await pause(run.signal);
  const statements = v.sources.filter(
    (x) => x.kind === "transcript" && !x.text.trim().endsWith("?"),
  );
  const turns = v.recording && !statements.length ? v.sources : statements;
  step(1);
  await pause(run.signal);
  const evidence = turns.map((x) => ({
    x,
    ids:
      x.id === "jamie-s3"
        ? v.sources
            .filter((y) => y.kind === "prior_note" || y.id === x.id)
            .map((y) => y.id)
        : [x.id],
  }));
  step(2);
  await pause(run.signal);
  const claims = [];
  for (const { x, ids } of evidence) {
    step(3, claims.length + 1, turns.length);
    const text = await compose(x, instruction(x, run.t), run);
    claims.push({
      text,
      section: v.recording
        ? "conversation"
        : x.speaker === "Provider"
          ? "follow_up"
          : "patient_report",
      sourceIds: ids,
      flags: ids.length > 1 ? ["conflicting_sources"] : ["check_wording"],
    });
  }
  return validate({ claims }, v);
}
