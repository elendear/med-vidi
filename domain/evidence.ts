import type { Source } from "./review";
type Translate = (en: string, ru: string) => string;
// These checks cover known failure modes of the synthetic examples. They do
// not establish support for all claims in an arbitrary generated sentence.
export function unsupported(text: string, source: Source, t: Translate) {
  const quoted = source.text;
  const numbers = (s: string) => s.match(/\d+(?:[.,]\d+)?%?/g) ?? [];
  const allowed = new Set<string>(numbers(quoted));
  if (source.kind === "prior_note")
    allowed.add(String(Number(source.date.slice(-2))));
  if (/twice|дважды|two |две /i.test(quoted)) allowed.add("2");
  if (/three |три /i.test(quoted)) allowed.add("3");
  if (/four |четыре /i.test(quoted)) allowed.add("4");
  if (
    numbers(text.replaceAll(source.date, "")).some(
      (number) => !allowed.has(number),
    )
  )
    return t(
      "A number or date is missing from the source. Revise before using this text.",
      "В тексте есть число или дата, которых нет в источнике. Исправьте текст перед применением.",
    );
  if (
    source.id === "jamie-s3" &&
    (!/\bdays?\b|дневн|дн[её]м/i.test(text) ||
      !/monday|понедельник/i.test(text))
  )
    return t(
      "Verify the shift and the reference to last Monday.",
      "Сверьте смену и упоминание прошлого понедельника.",
    );
  if (
    source.id === "alex-s6" &&
    (!/friday|пятниц/i.test(text) || /five|пять/i.test(text))
  )
    return t(
      "The source only mentions Fridays.",
      "В источнике упомянуты только пятницы.",
    );
  if (
    source.id === "alex-s4" &&
    (!/twice|two times|2 times|дважды|два раза|2 раз/i.test(text) ||
      /through the night|без пробуждений/i.test(text))
  )
    return t(
      "The patient still wakes twice most nights.",
      "Пациент всё ещё просыпается дважды почти каждую ночь.",
    );
  return "";
}
