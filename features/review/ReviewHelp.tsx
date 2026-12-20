"use client";
import { useEffect, useEffectEvent, useState } from "react";
import { CircleHelp, ChevronDown } from "lucide-react";
import { block, type Review, type Claim } from "../../domain/review";
import { useLanguage } from "../../ui/language";
import { Sheet } from "../../ui/primitives";
import s from "./help.module.css";

const shortcuts = {
  help: ["Slash", "/", "Help and shortcuts", "Справка и клавиши"],
  previous: ["ArrowUp", "↑", "Previous statement", "Предыдущая фраза"],
  following: ["ArrowDown", "↓", "Next statement", "Следующая фраза"],
  pending: ["KeyN", "N", "Next unreviewed", "К непроверенной"],
  source: ["KeyS", "S", "Open source", "Открыть источник"],
  history: ["KeyH", "H", "History", "История"],
  preview: ["KeyP", "P", "Preview or return", "Просмотр или возврат"],
} as const;
type Key = keyof typeof shortcuts;
const keys = Object.keys(shortcuts) as Key[];
type Commands = Partial<Record<Exclude<Key, "help">, (() => void) | false>>;
type Props = {
  review: Review;
  claim?: Claim;
  preview?: boolean;
  recording?: boolean;
  audio?: boolean;
  ai?: boolean;
  commands?: Commands;
  onOpen?: () => void;
};

function guidance(
  { review: r, claim: c, preview, recording, ai }: Props,
  t: ReturnType<typeof useLanguage>["t"],
) {
  if (r.final)
    return [
      t("Final note"),
      t(
        "This demo is read-only. Open History to see decisions. Nothing was signed or sent.",
        "Запись доступна только для чтения. Решения можно посмотреть в истории. Документ не подписан и никуда не отправлен.",
      ),
    ];
  if (r.phase === "failed")
    return [
      t("Draft unavailable"),
      t(
        "Retry generation or choose Write manually. The transcript is still available. Starting a manual note stops generation.",
        "Повторите попытку или выберите «Написать вручную». Расшифровка доступна. Ручной ввод остановит генерацию.",
      ),
    ];
  if (r.phase !== "ready")
    return [
      t("Creating draft…"),
      t("You can start writing now. This will stop generation."),
    ];
  if (preview)
    return [
      t("Before finalizing", "Перед завершением"),
      block(r)
        ? t(block(r))
        : t(
            "Read the entire reviewed note. Finalizing makes it read-only and sends nothing.",
            "Прочитайте проверенную запись целиком. После завершения её нельзя будет изменить. Документ никуда не отправится.",
          ),
    ];
  if (c?.draftEdit !== undefined)
    return [
      t("Unfinished edit"),
      c.flags.includes("conflicting_sources")
        ? t(
            "Choose the dated source for this change, then save the wording. Cancel leaves the previous version intact.",
            "Укажите источник правки по дате и сохраните формулировку. При отмене останется прежняя версия.",
          )
        : t(
            "Check the text, then press Ctrl + Enter or ⌘ + Enter to save. Enter alone adds a new line.",
            "Проверьте текст и нажмите Ctrl + Enter или ⌘ + Enter для сохранения. Enter добавляет новую строку.",
          ),
    ];
  if (c?.decision === "excluded")
    return [
      t("Excluded"),
      t(
        "This statement is outside the note. Restore it to review it again.",
        "Фраза не войдёт в запись. Нажмите «Вернуть», чтобы проверить её заново.",
      ),
    ];
  if (r.manual || c?.decision !== "pending")
    return [
      t("Review your decision", "Проверка решения"),
      t(
        "Check the result in Preview note. History shows the original wording and your changes.",
        "Откройте «Просмотр записи», чтобы проверить результат. В истории видны исходный текст и ваши правки.",
      ),
    ];
  if (c.flags.includes("missing_source"))
    return [
      t("No source found"),
      t(
        "Search the transcript. If the statement has no support, exclude it. A manual replacement will have no source link.",
        "Поищите подтверждение в расшифровке. Если его нет, исключите фразу. У текста, написанного вручную взамен неё, не будет ссылки на источник.",
      ),
    ];
  if (c.flags.includes("conflicting_sources"))
    return [
      t("Conflicting sources"),
      t(
        "Compare the date of the prior note with the current conversation. Choose Edit and select the source that supports the new wording.",
        "Сравните дату прошлой записи с датой разговора. Выберите «Изменить» и укажите источник, который подтверждает новую формулировку.",
      ),
    ];
  if (recording)
    return [
      t("Check the recording", "Сверка с аудио"),
      t(
        "Play the timestamp and check who spoke. Transcription can combine turns. The model does not assign speaker roles.",
        "Прослушайте фрагмент и уточните, кто говорил. Распознавание может объединить реплики. Модель не определяет роли говорящих.",
      ),
    ];
  return [
    c.flags.length
      ? t("Check wording")
      : t("Check the source", "Сверка с источником"),
    t(
      "Compare the statement with the transcript. Check negations, numbers and frequency even without a warning.",
      "Сравните фразу с расшифровкой. Проверьте отрицания, числа и частоту, даже если предупреждения нет.",
    ) +
      (ai
        ? t(
            " Select a timestamp to play or stop the excerpt.",
            " Нажмите на таймкод, чтобы прослушать или остановить фрагмент.",
          )
        : ""),
  ];
}

export function ReviewHelp(props: Props) {
  const { t } = useLanguage();
  const [shown, show] = useState(false);
  const title = t("Help and shortcuts", "Справка и клавиши");
  const launch = () => {
    props.onOpen?.();
    show(true);
  };
  const enabled = !!props.commands;
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (
      !props.commands ||
      event.defaultPrevented ||
      event.repeat ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !event.altKey ||
      event.getModifierState("AltGraph")
    )
      return;
    if (
      document.querySelector(
        'dialog[open], [role="alertdialog"], [role="combobox"][aria-expanded="true"]',
      )
    )
      return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.closest(
          'input,textarea,select,[role="textbox"],[role="combobox"],[role="listbox"],[role="tablist"],[role="menu"],[inert]',
        ))
    )
      return;
    const key = keys.find((id) => shortcuts[id][0] === event.code);
    if (!key) return;
    const action = key === "help" ? launch : props.commands[key];
    if (!action) return;
    event.preventDefault();
    action();
  });
  useEffect(() => {
    if (!enabled) return;
    const listener = (e: KeyboardEvent) => handle(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [enabled]);
  const [heading, body] = guidance(props, t);
  return (
    <>
      <button
        type="button"
        className={s.trigger}
        aria-label={title}
        aria-haspopup="dialog"
        aria-keyshortcuts={enabled ? "Alt+/" : undefined}
        title={title + (enabled ? " · Alt + /" : "")}
        onClick={launch}
      >
        <CircleHelp aria-hidden size={16} />
      </button>
      {shown && (
        <Sheet drawer title={title} close={() => show(false)}>
          <div className={s.content}>
            <section>
              <h3>{heading}</h3>
              <p>{body}</p>
            </section>
            {props.ai && (
              <details>
                <summary>
                  {t(
                    "How to verify AI suggestions",
                    "Как проверять предложения ИИ",
                  )}
                  <ChevronDown aria-hidden size={16} />
                </summary>
                <p>
                  {t(
                    "Ask AI to explain a statement. Compare its answer with the source. Rewrite offers a revision for approval. Second review can miss errors, so verify every statement.",
                    "«Спросить ИИ» объясняет фразу. Сверьте ответ с источником. «Переписать» предложит правку на проверку. Повторная проверка может пропустить ошибки, поэтому проверьте каждую фразу.",
                  )}
                </p>
              </details>
            )}
            {props.audio && (
              <details open={props.recording}>
                <summary>
                  {t("Recording and privacy", "Аудио и хранение данных")}
                  <ChevronDown aria-hidden size={16} />
                </summary>
                <p>
                  {t(
                    "Use fictional data with consent. Open Recording in the transcript, record, stop and transcribe. Correct the text before creating a separate draft. Reloading, closing the tab or resetting the demo clears recordings, annotations and their drafts.",
                    "Используйте вымышленные данные с согласия участников. В расшифровке откройте «Аудио», запишите разговор, остановите запись и запустите расшифровку. Исправьте текст до создания отдельного черновика. Перезагрузка, закрытие вкладки или сброс демо удалят аудио, аннотации и связанные черновики.",
                  )}
                </p>
              </details>
            )}
            <section>
              <h3>{t("Keyboard shortcuts", "Горячие клавиши")}</h3>
              <dl>
                {keys.map((key) => {
                  const [, label, en, ru] = shortcuts[key];
                  return (
                    <div key={key}>
                      <dt>{t(en, ru)}</dt>
                      <dd>
                        <kbd>Alt</kbd> + <kbd>{label}</kbd>
                      </dd>
                    </div>
                  );
                })}
                <div>
                  <dt>{t("Save in the editor", "Сохранить в редакторе")}</dt>
                  <dd>
                    <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Enter</kbd>
                  </dd>
                </div>
                <div>
                  <dt>{t("Close dialog", "Закрыть диалог")}</dt>
                  <dd>
                    <kbd>Esc</kbd>
                  </dd>
                </div>
              </dl>
              <p className={s.meta}>
                {t(
                  "Alt uses physical key positions in the workspace. On Mac use Option. Leave fields, menus and dialogs first.",
                  "На Mac используйте Option вместо Alt. В русской раскладке нажимайте те же физические клавиши. Сначала выйдите из поля ввода, меню или диалога.",
                )}
              </p>
            </section>
          </div>
        </Sheet>
      )}
    </>
  );
}
