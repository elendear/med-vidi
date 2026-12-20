"use client";
import {
  createContext,
  useState,
  useEffect,
  useContext,
  type ReactNode,
} from "react";
import { useChangeFeedback } from "./useChangeFeedback";
import s from "../features/review/trace.module.css";
import type { Review, Visit } from "../domain/review";
const strings: Record<string, string> = {
  "Independent concept · Synthetic data · Simulated AI":
    "Независимый проект · Синтетические данные · Имитация ИИ",
  "ADHD follow-up": "Повторный приём · СДВГ",
  "Follow-up": "Повторный приём",
  Conversation: "Беседа",
  Speaker: "Говорящий",
  "Open queue": "Открыть список",
  "Session only": "До закрытия",
  "Saved locally": "Сохранено локально",
  Loading: "Загрузка",
  "Saved data is damaged. Reset demo to enable saving.":
    "Данные повреждены. Сбросьте демо, чтобы снова сохранять правки.",
  "Storage unavailable. Changes last only for this session.":
    "Хранилище недоступно. Правки сохранятся только до закрытия страницы.",
  "Final note": "Итоговая запись",
  "Manual note": "Ручная запись",
  "Draft note": "Черновик",
  Sources: "Источники",
  History: "История",
  "Finalized · Read-only demo": "Завершено · Только чтение",
  "Draft unavailable": "Черновик недоступен",
  "Creating draft…": "Создаём черновик…",
  "We couldn’t create this draft. The transcript is still available.":
    "Не удалось создать черновик. Расшифровка по-прежнему доступна.",
  "You can start writing now. This will stop generation.":
    "Можно начать запись вручную. Генерация остановится.",
  Retry: "Повторить",
  "Retrying…": "Повторяем…",
  "Write manually": "Написать вручную",
  "History · ": "История · ",
  Visits: "Визиты",
  "Source details": "Источники",
  "Patient report": "Со слов пациента",
  "Open source ": "Открыть источник ",
  "Prior note ": "Прошлая запись ",
  "Prior note": "Прошлая запись",
  "Decisions for ": "Действия для фразы ",
  Edit: "Изменить",
  "Keep the original wording?": "Оставить исходный текст?",
  "The reviewed note will include “": "В запись войдёт фраза «",
  "” despite the warning.": "», несмотря на предупреждение.",
  "Keep original": "Оставить",
  Accept: "Принять",
  "Open the source before accepting": "Сначала откройте источник",
  "Open source": "Открыть источник",
  Exclude: "Исключить",
  "Source for this change": "Источник для правки",
  "Visit note": "Запись о визите",
  "Edit statement": "Редактировать фразу",
  "Save changes": "Сохранить",
  Cancel: "Отмена",
  Undo: "Отменить",
  Excluded: "Исключено",
  Restore: "Вернуть",
  "No source found": "Нет источника",
  "Conflicting sources": "Расхождение",
  "Check wording": "Проверьте формулировку",
  "No matching passage. Exclude this or write your own statement.":
    "Подтверждения нет. Исключите фразу или напишите свою.",
  "The two records disagree. Compare their dates.":
    "В записях разные сведения. Сравните даты.",
  "The draft may change what the patient said.":
    "Возможно, черновик искажает слова пациента.",
  Accepted: "Принято",
  "Unfinished edit": "Несохранённая правка",
  "Statements reviewed": "Проверено фраз",
  "Next unreviewed": "К следующей",
  "Preview note": "Просмотр записи",
  "Visit queue": "Визиты",
  Finalized: "Завершено",
  Failed: "Ошибка",
  Generating: "Подготовка",
  "In review": "На проверке",
  Ready: "Готово",
  "Case study": "О проекте",
  "Reset all three visits?": "Сбросить все три визита?",
  "This deletes local edits, decisions, history, recordings, transcripts and annotations for all visits.":
    "Удалятся правки, решения, история, аудиозаписи, расшифровки и аннотации всех визитов.",
  "Reset demo": "Сбросить демо",
  "No passage is linked to this statement.":
    "У этой фразы нет связанного фрагмента.",
  "No matching passages.": "Совпадений нет.",
  Patient: "Пациент",
  Provider: "Врач",
  Clinician: "Врач",
  " Return to ": " Вернуться к фразе ",
  Transcript: "Расшифровка",
  "Close search": "Закрыть поиск",
  "Search transcript": "Поиск по расшифровке",
  "Search passages": "Найти фрагмент",
  Evidence: "Источники",
  "No statements included yet.": "Пока нет включённых фраз.",
  "Back to review": "К проверке",
  Reviewed: "Проверено",
  Original: "Оригинал",
  "Original draft": "Исходный черновик",
  "Reviewed note": "Проверенная запись",
  "Remaining to review": "Осталось проверить",
  Review: "Проверить",
  "Switch to Reviewed to finalize.": "Для завершения выберите «Проверено».",
  "Local demo only. Nothing will be sent.":
    "Локальное демо. Данные не отправляются.",
  "Finalize demo note?": "Завершить запись?",
  "This visit will become read-only until you reset the demo. Nothing will be signed or sent.":
    "Запись будет доступна только для чтения до сброса демо. Данные не подписываются и не отправляются.",
  "Finalize demo note": "Завершить запись",
  "No decisions yet.": "Пока нет решений.",
  Empty: "Пусто",
  Close: "Закрыть",
  "AI draft": "Черновик ИИ",
  "AI suggestion · edited by clinician": "Предложение ИИ · изменено врачом",
  "Edited AI suggestion": "Врач изменил предложение ИИ",
  "Revise the suggestion to match the selected source.":
    "Уточните предложение с учётом выбранного источника.",
  "Check the source and revise the suggestion before saving.":
    "Сверьтесь с источником и исправьте предложение перед сохранением.",
  "Edited by clinician": "Изменено врачом",
  "Added by clinician": "Добавлено врачом",
  "AI suggestion · approved": "Предложение ИИ · одобрено врачом",
  "Applied AI suggestion": "Принято предложение ИИ",
  "Save or cancel unfinished edits first.":
    "Сначала сохраните или отмените правки.",
  "Review every statement before finalizing.": "Сначала проверьте все фразы.",
  "Include at least one statement to finalize.": "Включите хотя бы одну фразу.",
  "Enter a statement before saving.": "Сначала введите текст.",
  "Change the original wording or cancel this edit.":
    "Измените исходный текст или отмените правку.",
  "Choose the source for this change.": "Выберите источник для правки.",
  Edited: "Изменено",
  Restored: "Восстановлено",
  "Undid change": "Правка отменена",
  accepted: "принято",
  pending: "на проверке",
  edited: "изменено",
  excluded: "исключено",
};
const samples: Record<string, string> = {
  "What has changed about your workday?": "Что изменилось в вашем рабочем дне?",
  "I can get through my morning meetings more easily now.":
    "Теперь мне легче даются утренние совещания.",
  "How have you been sleeping?": "Как вы спите?",
  "I still wake up twice most nights. Falling asleep is easier, though.":
    "Я всё ещё просыпаюсь дважды почти каждую ночь. Но засыпать стало легче.",
  "Which days do you work from home?": "В какие дни вы работаете из дома?",
  "I work from home on Fridays.": "Я работаю из дома по пятницам.",
  "When should we talk again?": "Когда мы снова поговорим?",
  "Let’s meet again in four weeks.": "Давайте встретимся через четыре недели.",
  "Patient reports improved focus during morning meetings.":
    "Пациент отмечает, что лучше концентрируется на утренних совещаниях.",
  "Patient sleeps through the night.": "Пациент спит всю ночь без пробуждений.",
  "Patient works from home five days a week.":
    "Пациент работает из дома пять дней в неделю.",
  "Patient has started weekly coaching.":
    "Пациент начал еженедельные занятия с коучем.",
  "Follow-up in four weeks.": "Повторный приём через четыре недели.",
  "Patient works night shifts.": "Пациент работает в ночную смену.",
  "Are you still working nights?": "Вы всё ещё работаете по ночам?",
  "I switched to days last Monday.":
    "С прошлого понедельника я работаю в дневную смену.",
  "I take the train to work.": "Я езжу на работу на поезде.",
  "Let’s meet again in three weeks.": "Давайте встретимся через три недели.",
  "Patient commutes by train.": "Пациент добирается до работы на поезде.",
  "Follow-up in three weeks.": "Повторный приём через три недели.",
  "I started a new job last week.":
    "На прошлой неделе я начал работать на новом месте.",
  "Let’s check in again in two weeks.":
    "Давайте снова свяжемся через две недели.",
  "Patient started a new job last week.":
    "Пациент начал работать на новом месте на прошлой неделе.",
  "Follow-up in two weeks.": "Повторный приём через две недели.",
};
const language = createContext({
  ru: false,
  change: (_value: boolean) => {
    void _value;
  },
});
export function Language({
  children,
  persist = true,
}: {
  children: ReactNode;
  persist?: boolean;
}) {
  const [ru, set] = useState(false);
  useEffect(() => {
    if (!persist) return;
    try {
      const saved = localStorage.getItem("trace:v1:language") === "ru";
      queueMicrotask(() => set(saved));
    } catch {}
  }, [persist]);
  useEffect(() => {
    if (persist) document.documentElement.lang = ru ? "ru" : "en";
  }, [ru, persist]);
  function change(value: boolean) {
    set(value);
    if (persist)
      try {
        localStorage.setItem("trace:v1:language", value ? "ru" : "en");
      } catch {}
  }
  return (
    <language.Provider value={{ ru, change }}>{children}</language.Provider>
  );
}
export function useLanguage() {
  const { ru, change } = useContext(language);
  const t = (key: string, translated?: string) =>
    ru ? (translated ?? strings[key] ?? key) : key;
  return { ru, change, t };
}
export function LanguageSwitch() {
  const { ru, change, t } = useLanguage();
  const ref = useChangeFeedback<HTMLDivElement>(ru, "[lang]");
  return (
    <div
      ref={ref}
      className={s.languages}
      role="group"
      aria-label={t("Language", "Язык")}
    >
      {["EN", "RU"].map((item, i) => (
        <button
          type="button"
          key={item}
          lang={item.toLowerCase()}
          aria-pressed={ru === !!i}
          onClick={() => change(!!i)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
export function localVisit(v: Visit, ru: boolean): Visit {
  return ru
    ? {
        ...v,
        sources: v.sources.map((x) => ({
          ...x,
          text: samples[x.text] ?? x.text,
        })),
      }
    : v;
}
export function localReview(r: Review, ru: boolean): Review {
  if (!ru || r.manual) return r;
  const display = (x: string) => samples[x] ?? x;
  const version = <V extends { currentText: string; provenance: string }>(
    v: V,
  ) =>
    v.provenance === "AI draft"
      ? { ...v, currentText: display(v.currentText) }
      : v;
  return {
    ...r,
    claims: r.claims.map((c) => ({
      ...version(c),
      originalText: display(c.originalText),
    })),
    history: r.history.map((h) => ({
      ...h,
      before: version(h.before),
      after: version(h.after),
    })),
  };
}
