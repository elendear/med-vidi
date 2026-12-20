"use client";
import { ThemeSwitch, useDarkTheme } from "../../ui/ThemeSwitch";
import { useState, useEffect, useRef, type MouseEvent } from "react";
import { Sheet } from "../../ui/primitives";
import {
  Walkthrough,
  Transcript,
  Workweek,
  ReviewSketch,
  PilotSequence,
} from "./Studies";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ArrowDown,
  CheckCircle2,
  TriangleAlert,
  TextCursorInput,
} from "lucide-react";
import { Brand, notice } from "../../ui/Brand";
import data from "../../Trace-Agent-Kit/visits.json";
import { LanguageSwitch, localVisit, useLanguage } from "../../ui/language";
import s from "./case.module.css";
import { Audit } from "./Audit";
import { RecordingStudy } from "./RecordingStudy";
import { sampleVisit } from "../../domain/audio";
import { useCuePlayer } from "../../features/review/playback";

type Capture = "alex" | "drawer" | "jamie" | "foundations";
function imagePath(name: Capture, ru: boolean, dark: boolean) {
  const language = ru && name !== "foundations" ? "-ru" : "";
  return "/" + name + language + (dark ? "-dark" : "") + ".png";
}

function CaseNavigation() {
  const { t, ru } = useLanguage();
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState("");
  useEffect(() => {
    const bar = nav.current!;
    const header = bar.closest("header")!;
    const links = Array.from(bar.querySelectorAll("a"));
    const sections = links.map((link) =>
      document.getElementById(link.hash.slice(1))!,
    );
    let frame = 0;
    let previous = -2;

    function update() {
      frame = 0;
      // Use the reading line below the sticky header, even after a jump over several chapters.
      const line =
        header.getBoundingClientRect().bottom +
        Math.min(innerHeight * 0.18, 140);
      const atEnd =
        window.scrollY + innerHeight >=
        document.documentElement.scrollHeight - 2;
      let index = sections.length - 1;
      if (!atEnd) {
        while (index >= 0 && sections[index].getBoundingClientRect().top > line)
          index--;
      }
      if (previous === index) return;
      previous = index;
      setActive(sections[index]?.id ?? "");
      // Only scroll the narrow navigation strip. Keep the document, URL and focus intact.
      if (bar.scrollWidth <= bar.clientWidth) return;
      if (index < 0) {
        bar.scrollLeft = 0;
        return;
      }
      const item = links[index].getBoundingClientRect();
      const bounds = bar.getBoundingClientRect();
      const inset = parseFloat(getComputedStyle(bar).paddingInlineStart);
      if (
        item.left < bounds.left + inset ||
        item.right > bounds.right - inset
      ) {
        const left = bar.scrollLeft + item.left - bounds.left;
        const max = bar.scrollWidth - bar.clientWidth;
        // Prefer a complete group of links over clipped words at both edges.
        if (left + item.width <= bounds.width - inset) bar.scrollLeft = 0;
        else if (left >= max + inset) bar.scrollLeft = max;
        else bar.scrollLeft = left - (bounds.width - item.width) / 2;
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(() => {
      previous = -2;
      schedule();
    });
    [header, ...sections].forEach((el) => observer.observe(el));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ru]);

  return (
    <nav ref={nav} aria-label={t("Case sections", "Разделы кейса")}>
      {[
        ["design", t("Approach", "Подход")],
        ["recording", t("Recording", "Аудио")],
        ["review", t("AI review", "Работа с ИИ")],
        ["blind-spot", t("Blind spot", "Слепая зона")],
        ["system", t("System", "Система")],
        ["audit", t("Audit", "Аудит")],
        ["evaluation", t("Evaluation", "Проверка")],
      ].map(([id, label]) => (
        <a
          key={id}
          href={"#" + id}
          aria-current={active === id ? "location" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}

export default function CaseStudy({
  waves,
}: {
  waves: Record<"en" | "ru", Record<string, number[]>>;
}) {
  const { t, ru } = useLanguage();
  const dark = useDarkTheme();
  const alex = sampleVisit(localVisit(data.visits[0], ru), ru);
  const player = useCuePlayer();
  const stop = player.stop;
  useEffect(() => () => stop(), [stop, ru]);
  const [excerpt, selectExcerpt] = useState("04:32");
  const audio = {
    sources: alex.sources,
    waves: waves[ru ? "ru" : "en"],
    player,
    excerpt,
    selectExcerpt,
  };
  const sleep = alex.sources.find((source) => source.time === "04:32")!;

  const friday = alex.sources.find((source) => source.time === "06:15")!;

  const jamie = localVisit(data.visits[1], ru);
  const shifts = jamie.sources.filter((x) =>
    data.visits[1].draft.claims[0].sourceIds.includes(x.id),
  );
  const when = new Intl.DateTimeFormat(ru ? "ru-RU" : "en-US", {
    dateStyle: "medium",
  });
  const capture = (name: Capture) => imagePath(name, ru, dark);
  const [viewer, setViewer] = useState<Capture | null>(null);
  const [zoom, setZoom] = useState(false);
  function openCapture(event: MouseEvent<HTMLAnchorElement>, name: Capture) {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    stop();
    setZoom(false);
    setViewer(
      name === "alex" && matchMedia("(max-width: 700px)").matches
        ? "drawer"
        : name,
    );
  }
  const viewerTitle =
    viewer === "foundations"
      ? "Storybook · Foundations"
      : viewer === "jamie"
        ? t("Jamie Lee · Sources", "Джейми Ли · Источники")
        : t("Alex Morgan · Review", "Алекс Морган · Проверка");
  const demo = (
    <Link className={s.cta} href="/">
      {t("Open demo", "Открыть демо")}
      <ArrowUpRight size={16} />
    </Link>
  );
  return (
    <main lang={ru ? "ru" : "en"} className={s.case}>
      <header>
        <Brand />
        <span className={s.context}>{t("Case study")}</span>
        <CaseNavigation />
        <div className={s.preferences}>
          <ThemeSwitch />
          <LanguageSwitch />
        </div>
        {demo}
      </header>

      <div className={s.intro}>
        <div>
          <p className={s.role}>
            {t("Product design", "Продуктовый дизайн")} <span>/</span> Human–AI
            Interaction
          </p>
          <h1>
            {t(
              "Designing for AI mistakes in clinical documentation",
              "Как врачу заметить ошибки ИИ в записи о приёме",
            )}
          </h1>
          <p className={s.deck}>
            {t(
              "The draft says the patient sleeps through the night. Listen to 04:32. How can a clinician catch the discrepancy before it enters the record?",
              "В черновике пациент спит всю ночь. Послушайте ответ на 04:32. Как помочь врачу заметить расхождение, пока оно не попало в итоговую запись?",
            )}
          </p>
          <a className={s.read} href="#design">
            <ArrowDown size={16} />
            {t("Why review one line at a time?", "Почему так устроен редактор")}
          </a>
        </div>
        <Transcript {...audio} />
      </div>
      <figure className={s.hero}>
        <div className={s.stage}>
          {(["light", "dark"] as const).map((mode) => (
            <a
              key={mode}
              data-variant={mode}
              aria-haspopup="dialog"
              onClick={(event) => openCapture(event, "alex")}
              href={imagePath("alex", ru, mode === "dark")}
              aria-label={t(
                "View review workspace at full size",
                "Увеличить снимок редактора",
              )}
            >
              <picture
                key={imagePath("alex", ru, mode === "dark")}
                onErrorCapture={(event) =>
                  event.currentTarget.removeAttribute("data-placeholder")
                }
                data-placeholder={t(
                  "Loading the review workspace…",
                  "Загружаем снимок редактора…",
                )}
              >
                <source
                  media="(max-width: 700px)"
                  srcSet={imagePath("drawer", ru, mode === "dark")}
                />
                <Image
                  unoptimized
                  loading="eager"
                  fetchPriority="high"
                  src={imagePath("alex", ru, mode === "dark")}
                  width={1440}
                  height={900}
                  alt={t(
                    "Sleep claim and the highlighted quote at 04:32.",
                    "Фраза о сне и выделенная реплика на 04:32.",
                  )}
                />
              </picture>
              <span className={s.open}>
                <Maximize2 size={16} aria-hidden />
                {t("Full size", "Увеличить")}
              </span>
            </a>
          ))}
        </div>
        <figcaption>
          <span>
            {t(
              "Alex Morgan · Matching timestamps connect the draft and the transcript.",
              "Алекс Морган · Одинаковое время связывает фразу с репликой пациента.",
            )}
          </span>
          <span>{t(notice)}</span>
        </figcaption>
      </figure>

      <section id="design" className={s.split}>
        <div>
          <p className={s.label}>
            01 / {t("Design decision", "Дизайн-решение")}
          </p>
          <h2>
            {t(
              "Review the whole note or one line at a time?",
              "Проверять запись целиком или по фразам?",
            )}
          </h2>
          <ReviewSketch />
        </div>
        <div className={s.prose}>
          <p>
            {t(
              "Falling asleep more easily says nothing about waking up at night. My hypothesis was that keeping the quote in view during an edit could help clinicians catch changes in meaning without slowing down review.",
              "Засыпать стало легче, но ночные пробуждения остались. Моя гипотеза — если при редактировании видеть цитату, за то же время врач заметит больше искажений смысла.",
            )}
          </p>
          <p>
            <strong>{t("A continuous editor", "Сплошной текст")}</strong>
            {t(
              " makes it easy to read the whole story. But after looking up a quote, the reviewer has to find their place again and remember what they checked.",
              " удобно читать целиком. Но после поиска цитаты врачу приходится заново искать место в тексте и вспоминать, что уже проверено.",
            )}
          </p>
          <p>
            <strong>
              {t(
                "I chose statement review.",
                "В Trace врач проверяет каждую фразу.",
              )}
            </strong>{" "}
            {t(
              "Each sentence keeps its source and the clinician’s decision. The extra stops break the flow, so Preview puts the saved sentences back into paragraphs before sign-off.",
              "Рядом видны источники и решение врача. Такая проверка прерывает чтение, поэтому в режиме просмотра можно перечитать сохранённый текст целиком.",
            )}
          </p>
        </div>
      </section>

      <RecordingStudy {...audio} />

      <Walkthrough sleep={sleep.text} friday={friday.text} />

      <section id="blind-spot">
        <div className={s.split}>
          <div>
            <p className={s.label}>04 / {t("A blind spot", "Слепая зона")}</p>
            <h2>
              {t("The mistake with no warning", "Ошибка без предупреждения")}
            </h2>
          </div>
          <div className={s.prose}>
            <p>
              {t(
                "A warning about sleep might draw attention away from the next line. I left a second error unmarked in the sample draft to test that risk. Its link leads to exactly the right quote.",
                "Предупреждение о сне может отвлечь от следующей строки. Чтобы проверить этот риск, в черновике оставлена ещё одна ошибка без пометки. Ссылка ведёт к нужной реплике.",
              )}
            </p>
          </div>
        </div>
        <div className={s.pair}>
          <div>
            <Workweek all />
            <strong>{t("AI draft")}</strong>
            <p>
              {t("Patient works from home ", "Пациент работает из дома ")}
              <mark>{t("five days a week", "пять дней в неделю")}</mark>.
            </p>
          </div>
          <div>
            <Workweek all={false} />
            <strong>
              {t("Patient")} <span>{friday.time}</span>
            </strong>
            <p>
              {ru ? "«Я работаю из дома " : "“I work from home on "}
              <mark>{t("Fridays", "по пятницам")}</mark>
              {ru ? "»." : ".”"}
            </p>
          </div>
        </div>
        <p className={s.takeaway}>
          {t(
            "That’s why progress counts decisions by the clinician. A link or a silent checker can’t move it forward.",
            "Поэтому прогресс отражает только решения врача. Наличие ссылки и отсутствие предупреждений на него не влияют.",
          )}
        </p>
      </section>

      <section id="system">
        <div className={s.split}>
          <div>
            <p className={s.label}>
              05 / {t("Design system", "Дизайн-система")}
            </p>
            <h2>{t("Who made the decision?", "Кто принял решение?")}</h2>
          </div>
          <div className={s.prose}>
            <p>
              {t(
                "Jamie’s March note says nights. The April transcript says days. The clinician picks which one supports the edit and can still inspect the other.",
                "В мартовской записи у Джейми ночные смены, а в апрельской беседе речь уже о дневных. Врач выбирает, на какой источник опереться при правке. Второй остаётся доступен для сравнения.",
              )}
            </p>
            <p>
              {t(
                "I carried this distinction into the components. SourceLink identifies the evidence, Assistant keeps a proposal separate from the note, and ChangeHistory records whether a clinician approved or rewrote it.",
                "В компонентах это разделение сохраняется. SourceLink ведёт к источнику, Assistant показывает предложение отдельно от записи, а ChangeHistory фиксирует, принял врач правку ИИ или изменил её.",
              )}
            </p>
          </div>
        </div>
        <div className={s.gallery}>
          <figure>
            <div className={s.detail}>
              <h3>
                {t(
                  "Jamie Lee · Conflicting sources",
                  "Jamie Lee · Источники расходятся",
                )}
              </h3>
              {shifts.map((x) => (
                <div key={x.id}>
                  <strong>
                    {when.format(new Date(x.date + "T12:00:00"))} ·{" "}
                    {x.time ? t(x.speaker) + " " + x.time : t("Prior note")}
                  </strong>
                  <p>{x.text}</p>
                </div>
              ))}
            </div>
            <a
              className={s.expand}
              href={capture("jamie")}
              aria-haspopup="dialog"
              onClick={(event) => openCapture(event, "jamie")}
            >
              <span>
                {t("View full comparison", "Открыть сравнение целиком")}{" "}
                <ArrowUpRight size={16} />
              </span>
              <Image
                unoptimized
                key={capture("jamie")}
                src={capture("jamie")}
                width={1440}
                height={900}
                alt={t(
                  "Comparing Jamie’s shift schedules on two dates.",
                  "Сравнение графиков работы Джейми за две даты.",
                )}
              />
            </a>
            <figcaption>
              {t(
                "Jamie Lee · The prior note and the current conversation stay side by side.",
                "Джейми Ли · Прошлая запись и текущая беседа доступны для сверки.",
              )}
            </figcaption>
          </figure>
          <figure>
            <div className={s.detail}>
              <h3>
                {t(
                  "Foundations · Interaction states",
                  "Foundations · Состояния",
                )}
              </h3>
              <div>
                <strong>
                  <TextCursorInput size={16} />
                  {t("Proposed", "Предложение ИИ")}
                </strong>
                <p>
                  {t(
                    "Compare the suggested wording with the original.",
                    "Сравните предложение с исходной фразой.",
                  )}
                </p>
              </div>
              <div>
                <strong data-severity="error">
                  <TriangleAlert size={16} />
                  {t("Unsupported", "Нет подтверждения")}
                </strong>
                <p>
                  {t(
                    "Check the source before applying a change.",
                    "Сверьте правку с источником перед применением.",
                  )}
                </p>
              </div>
              <div>
                <strong>
                  <CheckCircle2 size={16} />
                  {t("Approved", "Одобрено врачом")}
                </strong>
                <p>
                  {t(
                    "History keeps the previous wording and who changed it.",
                    "История хранит прежний текст и авторство правки.",
                  )}
                </p>
              </div>
            </div>
            <a
              className={s.expand}
              href={capture("foundations")}
              aria-haspopup="dialog"
              onClick={(event) => openCapture(event, "foundations")}
            >
              <span>
                {t("View Storybook overview", "Посмотреть каталог Storybook")}{" "}
                <ArrowUpRight size={16} />
              </span>
              <Image
                unoptimized
                key={capture("foundations")}
                src={capture("foundations")}
                width={1440}
                height={900}
                alt={t(
                  "The Trace design system in Storybook.",
                  "Дизайн-система Trace в Storybook.",
                )}
              />
            </a>
            <figcaption>
              {process.env.NODE_ENV === "development" ? (
                <a href="http://127.0.0.1:6006/?path=/docs/foundations-overview--docs">
                  Storybook
                </a>
              ) : (
                "Storybook"
              )}
              {" · "}
              {t(
                "Foundations and 19 component guides, including contextual help. Run locally with ",
                "Foundations и 19 руководств, включая контекстную справку. Для запуска используйте ",
              )}
              <code>pnpm storybook</code>.
            </figcaption>
          </figure>
        </div>
      </section>

      <Audit />
      <section id="evaluation" className={s.split}>
        <div>
          <p className={s.label}>
            07 / {t("Evaluation plan", "План исследования")}
          </p>
          <h2>
            {t(
              "Would fewer errors survive review?",
              "Как измерить эффект проверки?",
            )}
          </h2>
          <PilotSequence />
        </div>
        <div className={s.prose}>
          <p>
            {t(
              "Browser tests cover playback, draft review and keyboard controls. The audit identified risks. Whether clinicians catch more errors is still an open question. No participant study or clinical validation has taken place.",
              "В браузере проверены воспроизведение, работа с черновиком и горячие клавиши. Аудит выявил риски. Заметят ли врачи больше ошибок, пока неизвестно. Исследований с участниками и клинической валидации ещё не было.",
            )}
          </p>
          <p>
            {t(
              "In a pilot, 4–6 documentation specialists would each review two synthetic visits (A and B), one in Trace and one in a continuous editor. I’d vary the order and keep AI assistance off to isolate the effect of the layout.",
              "В пилоте 4–6 специалистов по документации проверят по два вымышленных приёма A и B. Один в Trace, другой в обычном редакторе. Порядок будет меняться. Чтобы оценить сам интерфейс, на этом этапе отключим помощника.",
            )}
          </p>
          <p>
            <strong>
              {t(
                "The primary measure is the share of seeded errors retained in the final note.",
                "Основной показатель — ",
              )}
            </strong>
            {t(
              " I’d also count lost facts and new mistakes. If reviewers finish faster but miss more unflagged errors, I’d revisit how much attention warnings draw.",
              "доля заложенных ошибок, которые попадут в итоговую запись. Отдельно учтём потерянные факты и новые ошибки. Если проверка ускорится, но врачи станут чаще пропускать ошибки без пометки, стоит пересмотреть заметность предупреждений.",
            )}
          </p>
        </div>
      </section>
      <footer className={s.split}>
        <div>
          <h2>{t("Project scope", "О проекте")}</h2>
          {demo}
        </div>
        <div className={s.prose}>
          <p>
            {t(
              "My design brief covered the review flow, failure scenarios and visual direction. A coding agent implemented the prototype, component library, local model integration and automated tests.",
              "Моя роль в дизайне проекта — логика проверки, сценарии ошибок и визуальное направление. ИИ-агент реализовал прототип, библиотеку компонентов, интеграцию локальной модели и автотесты.",
            )}
          </p>
          <p>
            {t(
              "The visits are fictional and this case uses prepared examples. In the demo, local Whisper Tiny transcribes new recordings and Qwen3 drafts from the corrected text. Without Qwen3, Trace can assemble direct excerpts.",
              "Все приёмы вымышлены, примеры в кейсе подготовлены заранее. В демо локальная Whisper Tiny расшифровывает новую запись, а Qwen3 составляет черновик по исправленному тексту. Без Qwen3 можно собрать черновик из цитат.",
            )}
          </p>
          <p>
            {t(
              "Independent concept inspired by the visual language of ",
              "Независимый проект. Визуальный ориентир — ",
            )}
            <a href="https://medvidi.com/">MEDvidi</a>
            {t(
              ". No affiliation or access to patient records.",
              ". Связи с компанией и доступа к медицинским картам нет.",
            )}
          </p>
        </div>
      </footer>
      {viewer && (
        <div className={s.viewer} data-mobile={viewer === "drawer"}>
          <Sheet close={() => setViewer(null)} title={viewerTitle}>
            <div className={s.viewerControls}>
              <button
                type="button"
                aria-pressed={zoom}
                onClick={() => setZoom(!zoom)}
              >
                {zoom ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
                {zoom
                  ? t("Fit to window", "По размеру окна")
                  : t("Actual size", "Исходный размер")}
              </button>
              <a href={capture(viewer)} target="_blank" rel="noopener">
                {t("Open PNG", "Открыть PNG")} <ArrowUpRight size={16} />
              </a>
            </div>
            <div
              className={s.canvas}
              tabIndex={0}
              role="region"
              aria-label={viewerTitle}
              data-zoom={zoom}
            >
              <Image
                unoptimized
                key={capture(viewer)}
                loading="eager"
                src={capture(viewer)}
                width={viewer === "drawer" ? 390 : 1440}
                height={viewer === "drawer" ? 844 : 900}
                alt={viewerTitle}
              />
            </div>
          </Sheet>
        </div>
      )}
    </main>
  );
}
