import { useState } from "react";
import { Wave, type CaseAudio } from "./RecordingStudy";
import {
  Play,
  Square,
  RotateCcw,
  ArrowRightLeft,
  ArrowRight,
  Check,
  Undo2,
} from "lucide-react";
import { useLanguage } from "../../ui/language";
import s from "./case.module.css";

export function Walkthrough({
  sleep,
  friday,
}: {
  sleep: string;
  friday: string;
}) {
  const { t } = useLanguage();
  const [current, select] = useState(2);
  const [acted, act] = useState(false);
  const outcomes = [
    [
      t("Preview the draft", "Посмотреть черновик"),
      t("Follow-up in four weeks.", "Повторный приём через четыре недели."),
      t("Draft preview · 11:08", "Просмотр черновика · 11:08"),
    ],
    [
      t("Ask what’s missing", "Спросить, что упущено"),
      t(
        "The draft left out two details. The patient still wakes twice most nights and now falls asleep more easily.",
        "В черновике пропущены две детали. Пациент всё ещё просыпается дважды почти каждую ночь и засыпает легче.",
      ),
      t("Sample AI response", "Пример ответа ИИ"),
    ],
    [
      t("Apply this edit", "Применить правку"),
      t(
        "The patient falls asleep more easily but still wakes twice most nights.",
        "Пациенту стало легче засыпать, но почти каждую ночь он по-прежнему просыпается дважды.",
      ),
      t("Approved by clinician · History", "Одобрено врачом · История"),
    ],
    [
      t("Use the April visit", "Выбрать апрельский приём"),
      t(
        "The patient switched to day shifts last Monday.",
        "С прошлого понедельника пациент работает в дневную смену.",
      ),
      t("Proposed edit · Apr 16", "Предложение ИИ · 16 апреля"),
    ],
    [
      t("Run second review", "Запустить проверку"),
      t(
        "“Five days a week” is unsupported. The patient only mentioned Fridays.",
        "«Пять дней в неделю» не подтверждается. Пациент упоминает только пятницы.",
      ),
      t("Review finding · 06:15", "Результат проверки · 06:15"),
    ],
  ];
  const [action, result, status] = outcomes[current];
  const steps = [
    [
      t("Generate", "Черновик"),
      t("What goes into the draft?", "Что войдёт в черновик?"),
      t(
        "Trace groups the conversation by speaker, links statements to turns and shows each sentence beside its source. Stop keeps the sample intact. Accepting a new draft starts a fresh review.",
        "Trace группирует реплики по участникам и показывает каждую фразу рядом с источником. Генерацию можно остановить. Если врач выбирает новый черновик, проверка начинается заново.",
      ),
      t("11:08 · Provider", "11:08 · Врач"),
      t(
        "Let’s meet again in four weeks.",
        "Давайте встретимся через четыре недели.",
      ),
    ],
    [
      t("Ask", "Вопрос"),
      t("Why did you write that?", "Почему так написано?"),
      t(
        "A clinician can ask what supports a claim and what was left out. Trace keeps the exact quote visible so an answer can be challenged. For a claim without a source, the clinician can check the conversation and exclude or replace it.",
        "Врач может спросить, чем подтверждается фраза и что упущено. Цитата остаётся на экране, чтобы ответ можно было оспорить. Если ссылки нет, врач может свериться с беседой и исключить или заменить фразу.",
      ),
      t("04:32 · Patient", "04:32 · Пациент"),
      sleep,
    ],
    [
      t("Rewrite", "Правка"),
      t("Keep both details about sleep", "Сохранить обе детали о сне"),
      t(
        "The clinician specifies what to preserve. The proposed revision stays outside the note until approved. A second attempt, manual edit or dismissal costs no lost work. History records who approved the change.",
        "Врач уточняет, что сохранить. Предложение попадёт в запись только после одобрения. Можно запросить ещё вариант, доработать текст вручную или отклонить. Решение сохраняется в истории.",
      ),
      t("Example revision", "Пример правки"),
      t(
        "The patient falls asleep more easily but still wakes twice most nights.",
        "Пациенту стало легче засыпать, но почти каждую ночь он по-прежнему просыпается дважды.",
      ),
    ],
    [
      t("Clarify", "Уточнение"),
      t("Which shift should I record?", "Какую смену указать?"),
      t(
        "A March note says Jamie worked nights. In April, Jamie reports switching to days. Trace asks the clinician to select a dated source before proposing a revision. The original pair stays available in review.",
        "В марте у Джейми были ночные смены. В апреле речь идёт уже о дневных. До предложения правки Trace просит выбрать источник с датой. Оба исходных фрагмента доступны при проверке.",
      ),
      t("Apr 16 · 03:02 · Patient", "16 апреля · 03:02 · Пациент"),
      t(
        "I switched to days last Monday.",
        "С прошлого понедельника я работаю в дневную смену.",
      ),
    ],
    [
      t("Second review", "Повторная проверка"),
      t("Catch a missed generalization", "Заметить пропущенное обобщение"),
      t(
        "A second pass checks saved statements, including those with no initial warning. A separate rule catches the mismatch between Fridays and five days. A reviewer can return to that sentence, even if they already accepted it.",
        "Повторная проверка охватывает и фразы без предупреждений. Отдельное правило выявляет расхождение между пятницами и пятью днями. Врач может вернуться к фразе, даже если уже принял её.",
      ),
      t("06:15 · Patient", "06:15 · Пациент"),
      friday,
    ],
  ];
  const active = steps[current];
  return (
    <section id="review">
      <p className={s.label}>
        03 / {t("Human–AI interaction", "Взаимодействие с ИИ")}
      </p>
      <h2>
        {t(
          "Where the clinician takes control",
          "Какие решения остаются за врачом",
        )}
      </h2>
      <div className={s.lab}>
        <div
          className={s.options}
          role="group"
          aria-label={t("Scenario", "Сценарий")}
        >
          {steps.map(([name], i) => (
            <button
              type="button"
              key={i}
              aria-pressed={i === current}
              onClick={() => {
                if (i !== current) {
                  select(i);
                  act(false);
                }
              }}
            >
              {i + 1} · {name}
              <ArrowRight size={16} aria-hidden />
            </button>
          ))}
        </div>
        <div className={s.example} aria-live="polite">
          <div>
            <h3>{active[1]}</h3>
            <p>{active[2]}</p>
          </div>
          <div className={s.try}>
            <div>
              <strong
                data-severity={acted && current === 4 ? "warning" : undefined}
              >
                {acted ? (
                  <>
                    {current === 2 && <Check size={16} aria-hidden />} {status}
                  </>
                ) : (
                  active[3]
                )}
              </strong>
              {!acted && current === 2 && (
                <del>
                  {t(
                    "Patient sleeps through the night.",
                    "Пациент спит всю ночь без пробуждений.",
                  )}
                </del>
              )}
              <p>{acted ? result : active[4]}</p>
            </div>
            <button type="button" onClick={() => act(!acted)}>
              {acted ? (
                <>
                  <Undo2 size={16} aria-hidden />
                  {t("Reset example", "Вернуть пример")}
                </>
              ) : (
                <>
                  {action} <ArrowRight size={16} aria-hidden />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
      <p className={s.note}>
        {t(
          "Interactive examples use scripted responses. Your demo visit stays unchanged.",
          "В примерах используются подготовленные ответы. Изменения не затрагивают приём в демо.",
        )}
      </p>
    </section>
  );
}

export function Transcript({
  player,
  sources,
  waves,
  excerpt,
  selectExcerpt,
}: CaseAudio) {
  const { t, ru } = useLanguage();

  const [revision, showRevision] = useState<string>();
  const revised = revision === excerpt;
  const excerpts = [
    {
      time: "02:10",
      draft: t(
        "Patient reports improved focus during morning meetings.",
        "Пациент отмечает, что лучше концентрируется на утренних совещаниях.",
      ),
      edit: t(
        "The patient finds morning meetings easier to get through.",
        "Пациенту стало легче участвовать в утренних совещаниях.",
      ),
    },
    {
      time: "04:32",
      draft: t(
        "Patient sleeps through the night.",
        "Пациент спит всю ночь без пробуждений.",
      ),
      edit: t(
        "The patient falls asleep more easily but still wakes twice most nights.",
        "Пациенту стало легче засыпать, но почти каждую ночь он по-прежнему просыпается дважды.",
      ),
    },
    {
      time: "06:15",
      draft: t(
        "Patient works from home five days a week.",
        "Пациент работает из дома пять дней в неделю.",
      ),
      edit: t(
        "The patient works from home on Fridays.",
        "Пациент работает из дома по пятницам.",
      ),
    },
  ];
  const index = excerpts.findIndex((x) => x.time === excerpt);
  const sample = excerpts[index];
  const quote = sources.find((x) => x.time === sample.time)!.text;
  return (
    <div className={s.excerpt}>
      <div
        className={s.timeline}
        role="group"
        aria-label={t("Transcript excerpts", "Фрагменты беседы")}
      >
        {excerpts.map(({ time }, i) => {
          const source = sources.find((x) => x.time === time)!;
          const phase =
            player.state?.id === source.id ? player.state.phase : undefined;
          const Icon =
            phase === "playing" || phase === "loading"
              ? Square
              : phase === "failed"
                ? RotateCcw
                : Play;
          return (
            <button
              type="button"
              key={time}
              aria-label={time}
              title={
                phase === "failed"
                  ? t("Retry playback", "Повторить воспроизведение")
                  : phase
                    ? t("Stop playback", "Остановить звук")
                    : t("Play excerpt", "Слушать фрагмент")
              }
              data-playback={phase}
              aria-pressed={i === index}
              onClick={() => {
                void player.toggle(source);
                if (index !== i) {
                  selectExcerpt(time);
                  showRevision(undefined);
                }
              }}
            >
              <Wave bars={waves[time]} compact />
              <span>
                <Icon
                  size={16}
                  aria-hidden
                  fill={phase === "failed" ? "none" : "currentColor"}
                />
                {time}
              </span>
            </button>
          );
        })}
      </div>
      {player.state?.phase === "failed" && (
        <p role="alert" data-severity="error">
          {t(
            "Audio unavailable. Select a timestamp to retry.",
            "Звук недоступен. Нажмите на таймкод ещё раз.",
          )}
        </p>
      )}
      <div className={s.turn} aria-live="polite">
        <strong>{t("Patient")}</strong>
        <p>{ru ? "«" + quote.replace(/\.$/, "") + "»." : "“" + quote + "”"}</p>
      </div>
      <div className={s.draft}>
        <div className={s.flip}>
          <strong>
            {revised ? t("Proposed edit", "Правка ИИ") : t("AI draft")}
          </strong>
          <button
            type="button"
            aria-controls="wording"
            onClick={() => showRevision(revised ? undefined : excerpt)}
          >
            <ArrowRightLeft size={16} aria-hidden />
            {revised
              ? t("Show original draft", "Показать черновик")
              : t("Show proposed edit", "Показать правку")}
          </button>
        </div>
        <p aria-live="polite" aria-atomic="true" id="wording">
          <span>{revised ? sample.edit : sample.draft}</span>
        </p>
      </div>
    </div>
  );
}

export function Workweek({ all }: { all: boolean }) {
  const { ru } = useLanguage();
  const days = ru
    ? ["Пн", "Вт", "Ср", "Чт", "Пт"]
    : ["Mon", "Tue", "Wed", "Thu", "Fri"];
  return (
    <ol className={s.week} aria-hidden>
      {days.map((name, i) => (
        <li key={name} data-included={all || i === 4}>
          {name}
        </li>
      ))}
    </ol>
  );
}

export function ReviewSketch() {
  const { t } = useLanguage();
  return (
    <div className={s.sketch}>
      <div>
        <svg viewBox="0 0 160 94" aria-hidden>
          <path d="M12 17h61 M12 30h137 M12 40h120 M12 50h135 M12 60h84 M12 78h115" />
          <path d="M13 17h40 M90 60h5" className={s.ink} />
        </svg>
        {t("Continuous note", "Вся запись")}
      </div>
      <ArrowRight size={16} aria-hidden />
      <div>
        <svg viewBox="0 0 160 94" aria-hidden>
          <path d="M12 14h72 M12 24h48 M110 14h36 M110 24h30 M12 71h63 M12 81h39 M110 71h38" />
          <g className={s.linked}>
            <path className={s.band} d="M6 34h84v27H6z M104 34h50v27h-50z" />
            <path d="M90 47h14" className={s.join} />
          </g>
          <path
            d="M12 43h70 M12 53h42 M110 43h38 M110 53h27"
            className={s.ink}
          />
        </svg>
        {t("Linked statements", "Фраза и источник")}
      </div>
    </div>
  );
}
export function PilotSequence() {
  const { t } = useLanguage();
  const editor = t("Editor", "Редактор");
  return (
    <table className={s.pilot}>
      <caption>{t("Planned task order", "Порядок заданий в пилоте")}</caption>
      <thead>
        <tr>
          <th scope="col">{t("First", "Сначала")}</th>
          <th scope="col">{t("Then", "Затем")}</th>
        </tr>
      </thead>
      <tbody>
        {["A", "B"].flatMap((visit, i) =>
          [true, false].map((first) => (
            <tr key={visit + first}>
              <td>
                {first ? "Trace" : editor} · {visit}
              </td>
              <td>
                {first ? editor : "Trace"} · {i ? "A" : "B"}
              </td>
            </tr>
          )),
        )}
      </tbody>
    </table>
  );
}
