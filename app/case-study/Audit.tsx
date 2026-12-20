import { ChevronDown, ArrowUpRight } from "lucide-react";
import { useLanguage } from "../../ui/language";
import s from "./case.module.css";
import a from "./decisions.module.css";

export function Audit() {
  const { t } = useLanguage();
  const checks = [
    [
      t("System status", "Состояние системы"),
      t(
        "Moving to a new claim stops playback. Both timestamps return to Play. Only a review decision advances the counter.",
        "Смена фразы останавливает звук. На обоих таймкодах снова появляется кнопка воспроизведения. Счётчик меняется только после решения врача.",
      ),
    ],
    [
      t("Familiar language", "Привычный язык"),
      t(
        "Dates distinguish a previous note from a current answer. For new recordings, Trace uses a neutral speaker label until a person can verify the role.",
        "Даты отличают прошлую запись от свежего ответа. Для нового аудио подпись «Говорящий» оставляет определение роли человеку.",
      ),
    ],
    [
      t("User control", "Контроль и отмена"),
      t(
        "Closing the assistant discards its pending response. Undo keeps a record of the previous decision. A finalized demo note is read-only.",
        "Если закрыть помощника, его незавершённый ответ не попадёт в документ. После отмены прежнее решение остаётся в истории. Завершённая запись доступна только для чтения.",
      ),
    ],
    [
      t("Consistency", "Единообразие"),
      t(
        "A selected option lost contrast on hover. The component now preserves the selected style across the catalog, with automated checks for the icon sizes.",
        "При наведении выбранный вариант терял контраст. Исправление внесено в общий переключатель каталога и проверено на всех размерах иконок.",
      ),
    ],
    [
      t("Error prevention", "Предотвращение ошибок"),
      t(
        "Reset names what will be deleted. A claim with no source cannot be accepted directly. An empty edit fails validation even with the keyboard shortcut.",
        "Сброс перечисляет удаляемые данные. Фразу без источника нельзя принять напрямую. Пустая правка не пройдёт проверку и при сохранении с клавиатуры.",
      ),
    ],
    [
      t("Recognition", "Узнавание"),
      t(
        "The quote stays in view during editing. Matching highlights and a return arrow maintain the connection on small screens.",
        "При редактировании цитата остаётся на экране. На телефоне связь поддерживают одинаковая подсветка и стрелка возврата к фразе.",
      ),
    ],
    [
      t("Efficiency", "Скорость работы"),
      t(
        "Alt + N jumps to an unchecked statement. Alt + S opens the source. These commands stay out of editors, search and dialogs.",
        "Alt + N ведёт к непроверенной фразе, Alt + S открывает источник. Эти команды не перехватывают ввод в редакторе, поиске или диалоге.",
      ),
    ],
    [
      t("Visual hierarchy", "Визуальная иерархия"),
      t(
        "History used to repeat the whole sentence after a status change. Unchanged text appears once. Actual edits still show both versions.",
        "История повторяла предложение при каждой смене статуса. Теперь неизменившийся текст показан один раз, а у правки видны обе версии.",
      ),
    ],
    [
      t("Recovery", "Восстановление после ошибки"),
      t(
        "When draft generation fails, the transcript survives. A retry or manual note remains possible. Late responses cannot overwrite manual work.",
        "При сбое генерации расшифровка остаётся доступной. Можно повторить запрос или писать вручную. Запоздалый ответ не заменит ручную правку.",
      ),
    ],
    [
      t("Contextual help", "Контекстная справка"),
      t(
        "Alt + / explains the current decision. A conflict calls for comparing dates. Preview uses the same validation rule as finalization to explain a block.",
        "Alt + / открывает совет по текущей задаче. При конфликте справка предлагает сравнить даты. В просмотре она объясняет причину блокировки по тому же правилу, что и кнопка завершения.",
      ),
    ],
  ];
  const rows = [
    [
      t("Audio followed the old selection", "Звучала предыдущая реплика"),
      t(
        "The highlight moved on while the old audio played. The wrong passage could sound like evidence.",
        "Выделение перешло к новой фразе, а звук остался от старой. Врач мог связать слова с другой фразой.",
      ),
      t(
        "I tied playback to the active statement. A browser test starts 04:32, changes rows and checks that playback ends.",
        "Привязал воспроизведение к выбранной фразе. В браузерном тесте запускаем 04:32, переходим к следующей строке и проверяем остановку.",
      ),
    ],
    [
      t("Reset hid the cost of deletion", "Было непонятно, что удалит сброс"),
      t(
        "The warning mentioned edits and decisions. It omitted the recording, transcript and annotations.",
        "Подтверждение упоминало правки и решения. Про аудио, расшифровку и аннотации в нём ничего не было.",
      ),
      t(
        "I named the data at risk and kept Cancel focused. A tap outside cannot confirm deletion.",
        "В предупреждении перечислил данные, которые исчезнут. Фокус остаётся на отмене. Нажатие за пределами окна не подтверждает удаление.",
      ),
    ],
    [
      t(
        "A warning left the next step unclear",
        "Предупреждение не подсказывало следующий шаг",
      ),
      t(
        "An absent source and two conflicting sources require different decisions. A general help page would send the reviewer away from both.",
        "При отсутствии источника нужно искать подтверждение. При конфликте двух записей — сравнить даты.",
      ),
      t(
        "I put guidance beside the task. Alt + / opens a contextual answer. Alt + N moves on without approving anything.",
        "Добавил справку по текущей задаче. Alt + / открывает подсказку, а Alt + N позволяет перейти дальше, ничего не одобряя.",
      ),
    ],
  ];
  return (
    <section id="audit">
      <div className={s.split}>
        <div>
          <p className={s.label}>
            06 / {t("Heuristic review", "Эвристический аудит")}
          </p>
          <h2>
            {t("What changed after the audit?", "Что изменилось после аудита?")}
          </h2>
        </div>
        <div className={s.prose}>
          <p>
            {t(
              "I reviewed the prototype against ",
              "Для экспертной проверки прототипа я использовал ",
            )}
            <a
              href="https://www.nngroup.com/articles/ten-usability-heuristics/"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t(
                "Nielsen’s ten usability heuristics",
                "10 эвристик Якоба Нильсена",
              )}
              <ArrowUpRight size={16} aria-hidden />
            </a>
            {t(
              ". I prioritized two risks that could change the record or destroy work, then looked at how people recover when they get stuck.",
              ". В первую очередь разобрал два риска — неверно связать слова с фразой и потерять работу. Затем проверил, как вернуться к задаче, если следующий шаг непонятен.",
            )}
          </p>
        </div>
      </div>
      <div className={a.findings}>
        <div className={a.columnNames} aria-hidden>
          <span>{t("Finding", "Наблюдение")}</span>
          <span>{t("Risk", "Риск")}</span>
          <span>{t("Design response", "Решение")}</span>
        </div>
        {rows.map(([title, risk, decision], i) => (
          <article key={i}>
            <h3>{title}</h3>
            <p>{risk}</p>
            <p>{decision}</p>
            {i === 1 && (
              <div className={a.comparison}>
                <div>
                  <strong>{t("Before", "Было")}</strong>
                  <p>
                    {t(
                      "This removes your local edits, decisions and history for every demo visit.",
                      "Локальные правки, решения и история всех визитов будут удалены.",
                    )}
                  </p>
                </div>
                <div>
                  <strong>{t("After", "Стало")}</strong>
                  <p>
                    {t(
                      "This deletes local edits, decisions, history, ",
                      "Удалятся правки, решения, история, ",
                    )}
                    <mark>
                      {t(
                        "recordings, transcripts and annotations",
                        "аудиозаписи, расшифровки и аннотации",
                      )}
                    </mark>
                    {t(" for all visits.", " всех визитов.")}
                  </p>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
      <details className={a.auditList}>
        <summary>
          <span>
            {t(
              "All 10 heuristics and the resulting decisions",
              "Все 10 эвристик и принятые решения",
            )}
          </span>
          <ChevronDown size={16} aria-hidden />
        </summary>
        <ol>
          {checks.map(([name, description], i) => (
            <li key={i}>
              <strong>{name}</strong>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
