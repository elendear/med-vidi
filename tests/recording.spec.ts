import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { resolve } from "node:path";
import { existsSync } from "node:fs";

const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
const micFile = resolve("public/clips/alex-en.wav");
const installed = existsSync(
  ".models/speech/onnx/encoder_model_quantized.onnx",
);

test("square visit selection, two pixel tab indicator and a stable in-app theme", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("unavailable");
      },
    }),
  );
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await click(page, "Switch to light theme");
  await expect(page.getByRole("option", { selected: true })).toHaveCSS(
    "border-radius",
    "0px",
  );
  await page.getByRole("option", { name: /Jamie/ }).click();
  await expect(page.getByRole("tab", { selected: true })).toHaveCSS(
    "border-bottom-width",
    "2px",
  );
  await click(page, "RU");
  await page.getByRole("link", { name: "О проекте" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "ошибки ИИ",
  );
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByText("Открыть демо").first().click();
  await expect(
    page.getByRole("button", { name: "Включить тёмную тему" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("annotations can be replayed and edited without changing a source or leaving the visit", async ({
  page,
}) => {
  await page.goto("/");
  await click(page, "Recording");
  const dialog = page.getByRole("dialog");
  await click(page, "Play");
  await click(page, "Pause");
  await click(page, "Rewind");
  await page
    .getByRole("textbox", { name: "Annotation" })
    .fill("Check this source");
  await click(page, "Add annotation");
  await click(page, "Play from 00:00");
  await click(page, "Pause");
  await click(page, "Edit at 00:00");
  await page.getByRole("textbox", { name: "Edit text" }).fill("Check again");
  await click(page, "Save");
  await expect(dialog.getByText("Check again")).toBeVisible();
  const report = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    report.violations.map((v) => [v.id, v.nodes[0].failureSummary]),
  ).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Case study" }).click();
  await page.getByText("Open demo").first().click();
  await click(page, "Recording");
  await expect(dialog.getByText("Check again")).toBeVisible();
  await click(page, "Delete annotation at 00:00");
  await expect(dialog.getByText("Check again")).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem("trace:v1:review")),
  ).not.toContain("Check again");
});

test("microphone denial leaves playback available on a narrow device", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () => Promise.reject(new Error("denied")),
    }),
  );
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/");
  await click(page, "Sources");
  await click(page, "Recording");
  await click(page, "Record");
  const dialog = page.getByRole("dialog", { name: "Visit recording" });
  await expect(dialog.getByRole("alert")).toContainText(
    "Microphone unavailable",
  );
  await click(page, "Play");
  await click(page, "Pause");
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test.use({
  launchOptions: {
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      "--use-file-for-fake-audio-capture=" + micFile,
    ],
  },
});
test("record, stop, replay, transcribe and correct a take across languages", async ({
  page,
}) => {
  await page.route("**/api/local/engine?status", (route) =>
    route.fulfill({ json: { available: false } }),
  );
  const uploads: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" || r.url().startsWith("https://"))
      uploads.push(r.url());
  });
  await page.goto("/");
  await click(page, "Recording");
  await click(page, "Record");
  await expect(
    page.getByRole("button", { name: /Stop 00:0[5-9]/ }),
  ).toBeVisible({ timeout: 12000 });
  await page.getByRole("button", { name: /Stop 00/ }).click();
  await click(page, "Play");
  await click(page, "Pause");
  if (installed) {
    await click(page, "Transcribe");
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText(/workday/i)).toBeVisible({
      timeout: 25000,
    });
    await dialog
      .getByRole("button", { name: /Edit at/ })
      .first()
      .click();
    await page
      .getByRole("textbox", { name: "Edit text" })
      .fill("Manual correction");
    await click(page, "Save");
    await click(page, "Restore AI text");
    await expect(dialog.getByText(/workday/i)).toBeVisible();
    await dialog
      .getByRole("button", { name: /Edit at/ })
      .first()
      .click();
    const corrected = "Morning meetings feel easier now.";
    await dialog.getByRole("textbox", { name: "Edit text" }).fill(corrected);
    await click(page, "Save");
    await click(page, "Draft from recording");
    await dialog.getByRole("button", { name: "Generate draft" }).click();
    await expect(dialog.getByText("Use draft")).toBeEnabled();
    await dialog.locator("[data-cue]").first().click();
    await expect(dialog.locator('[data-playback="playing"]')).toHaveCount(1);
    await click(page, "Use draft");
    const doc = page.getByRole("combobox", { name: "Document" });
    await expect(doc).toContainText("Recording");
    await expect(page.getByRole("main")).toContainText(corrected);
    await page.locator("main [data-cue]").first().click();
    await expect(page.locator('[data-playback="playing"]')).toHaveCount(2);
    await click(page, "Edit");
    await page
      .getByRole("textbox", { name: "Edit statement" })
      .fill("Pending local correction");
    await doc.click();
    await page.getByRole("option", { name: "Original visit" }).click();
    await expect(page.getByRole("main")).toContainText(
      "Patient sleeps through the night.",
    );
    await doc.click();
    await page.getByRole("option", { name: /Recording ·/ }).click();
    await expect(
      page.getByRole("textbox", { name: "Edit statement" }),
    ).toHaveValue("Pending local correction");
    expect(
      await page.evaluate(() => localStorage.getItem("trace:v1:review")),
    ).not.toContain("Pending local correction");
    await click(page, "Recording");
  }
  await click(page, "Close");
  await click(page, "RU");
  await click(page, "Аудио");
  await expect(
    page.getByRole("button", { name: "Удалить", exact: true }),
  ).toBeVisible();
  await click(page, "Удалить");
  await click(page, "Удалить запись");
  await expect(
    page.getByRole("combobox", { name: "Аудиофрагмент" }),
  ).toHaveText("Пример беседы");
  expect(uploads).toEqual([]);
});

test("SDK lists keep padding, selection and keyboard focus across sidebar collapse", async ({
  page,
}) => {
  await page.goto("/");
  await click(page, "Recording");
  const modal = page.getByRole("dialog");
  const pickers = modal.getByRole("combobox");
  await expect(pickers).toHaveCount(3);
  const speed = modal.getByRole("combobox", { name: "Playback speed" });
  await speed.press("Space");
  await expect(speed).toHaveAttribute("aria-expanded", "true");
  await page.setViewportSize({ width: 320, height: 680 });
  await expect(modal).toBeVisible();
  const option = page.getByRole("option", { name: "1.25×", exact: true });
  await expect(option).toBeInViewport();
  const report = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    report.violations.map((v) => [v.id, v.nodes[0].failureSummary]),
  ).toEqual([]);
  await option.click();
  await expect(speed).toHaveText("1.25×");
  await expect(modal.locator("audio")).toHaveJSProperty("playbackRate", 1.25);
  for (const picker of await pickers.all()) {
    const inset = await picker.evaluate(
      (el) =>
        el.getBoundingClientRect().right -
        el.querySelector("svg")!.getBoundingClientRect().right,
    );
    expect(inset).toBeGreaterThanOrEqual(10);
    await picker.click();
    await expect(picker).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(picker).toBeFocused();
  }
  await pickers.last().press("Space");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(pickers.last()).toHaveText("Русский");
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await click(page, "Sources");
  await click(page, "Recording");
  await page.getByRole("combobox", { name: "Audio clip" }).click();
  await page.getByRole("heading", { name: "Visit recording" }).click();
  await expect(
    page.getByRole("combobox", { name: "Audio clip" }),
  ).toHaveAttribute("aria-expanded", "false");
});
