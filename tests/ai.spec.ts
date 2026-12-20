import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test.beforeEach(async ({ page }) => {
  await page.route("**/api/local/engine?status", (route) =>
    route.fulfill({ json: { available: false } }),
  );
  await page.goto("/");
  await expect(page.getByText("Saved locally")).toBeVisible();
});
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const panel = (page: Page) => page.getByRole("dialog");
const click = (page: Page, name: string) => button(page, name).click();
const within = (page: Page, name: string) =>
  panel(page).getByRole("button", { name, exact: true }).click();
test("cancel a new draft then review a validated candidate", async ({
  page: p,
}) => {
  await click(p, "Generate draft");
  await within(p, "Generate draft");
  await within(p, "Stop");
  await expect(panel(p).getByText("Use draft")).toHaveCount(0);
  await within(p, "Generate draft");
  await within(p, "Use draft");
  await expect(p.getByText("0 of 4 reviewed").first()).toBeVisible();
  await expect(p.getByText("Patient sleeps through the night.")).toHaveCount(0);
  await p.reload();
  await expect(
    button(p, "The patient works from home on Fridays."),
  ).toBeVisible();
});
test("ask, compare, discard, revise and undo without implicit acceptance", async ({
  page: p,
}) => {
  await click(p, "Ask AI");
  await within(p, "What’s missing?");
  await expect(panel(p)).toContainText("Easier sleep onset");
  await within(p, "Rewrite with AI");
  await within(p, "Suggest revision");
  await expect(panel(p).locator("del")).toContainText("sleeps");
  const report = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(report.violations.map((v) => v.id)).toEqual([]);
  await within(p, "Try again");
  await within(p, "Discard");
  await expect(button(p, "Patient sleeps through the night.")).toBeVisible();
  await click(p, "Rewrite");
  await click(p, "Suggest revision");
  await click(p, "Apply changes");
  await expect(p.getByText("AI suggestion · approved")).toBeVisible();
  await expect(button(p, "Generate draft")).toHaveCount(0);
  await click(p, "History");
  await expect(panel(p)).toContainText("Applied AI suggestion");
  await p.keyboard.press("Escape");
  await click(p, "Undo");
  await expect(button(p, "Patient sleeps through the night.")).toBeVisible();
});
test("clarification requires an explicit source and keeps it through reload", async ({
  page: p,
}) => {
  await p.getByRole("option", { name: /Jamie/ }).click();
  await click(p, "Clarify with AI");
  await expect(button(p, "Suggest revision")).toBeDisabled();
  await panel(p).getByRole("radio", { name: /03:02/ }).check();
  await click(p, "Suggest revision");
  await click(p, "Apply changes");
  await p.reload();
  await expect(
    button(p, "The patient switched to day shifts last Monday."),
  ).toBeVisible();
  await expect(button(p, "Open source 03:02")).toBeVisible();
  await expect(
    p.getByRole("button", { name: /Open source Prior/ }),
  ).toHaveCount(0);
});
test("second review includes an accepted miss and skips excluded claims", async ({
  page: p,
}) => {
  await click(p, "Patient works from home five days a week.");
  await click(p, "Accept");
  await click(p, "Patient has started weekly coaching.");
  await expect(button(p, "Rewrite")).toHaveCount(0);
  await click(p, "Exclude");
  await click(p, "Preview note");
  await click(p, "Second review");
  await click(p, "Start review");
  const source = panel(p)
    .locator("section")
    .filter({ hasText: "Only Fridays" });
  await expect(source).toBeVisible();
  await expect(panel(p)).not.toContainText("coaching");
  await source.getByRole("button", { name: "Review statement" }).click();
  await expect(
    button(p, "Patient works from home five days a week."),
  ).toHaveAttribute("aria-current", "true");
  await expect(p.getByText("Accepted", { exact: true })).toBeVisible();
});
test("Russian on mobile and across the case, retaining a pending edit", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 360, height: 800 });
  await click(p, "RU");
  await click(p, "Переписать");
  await click(p, "Предложить правку");
  await click(p, "Изменить вручную");
  await p.getByRole("textbox").fill("Оставить мой текст");
  await click(p, "EN");
  await expect(p.getByRole("textbox")).toHaveValue("Оставить мой текст");
  await click(p, "RU");
  await p.reload();
  await expect(p.getByRole("textbox")).toHaveValue("Оставить мой текст");
  await click(p, "Открыть список");
  await p.getByRole("link", { name: "О проекте" }).click();
  await expect(p.getByRole("heading", { level: 1 })).toContainText("ошибки ИИ");
  await click(p, "5 · Повторная проверка");
  await expect(
    p.locator("[aria-live=polite]").getByText(/Я работаю из дома по пятницам/),
  ).toBeVisible();
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
});
test("manual handoff distinguishes approval from a clinician revision after reload", async ({
  page: p,
}) => {
  for (const change of [false, true]) {
    await click(p, "Rewrite");
    await within(p, "Suggest revision");
    await within(p, "Edit manually");
    await p.reload();
    const field = p.getByRole("textbox", { name: "Edit statement" });
    await expect(field).toHaveValue(/twice/);
    if (change) await field.fill("Still wakes twice most nights.");
    await click(p, "Save changes");
    await expect(
      p.getByText(
        change
          ? "AI suggestion · edited by clinician"
          : "AI suggestion · approved",
        { exact: true },
      ),
    ).toBeVisible();
    await click(p, "History");
    await expect(panel(p)).toContainText(
      change ? "Edited AI suggestion" : "Applied AI suggestion",
    );
    await p.keyboard.press("Escape");
    await click(p, "Undo");
  }
});
test("case adapts the two dated quotes and AI state examples for phones", async ({
  page: p,
}) => {
  await p.goto("/case-study");
  await p.setViewportSize({ width: 390, height: 844 });
  const comparison = p.locator("figure").nth(1),
    states = p.locator("figure").nth(2);
  for (const text of [
    "Mar 19, 2026",
    "Apr 16, 2026",
    "Patient works night shifts.",
    "I switched to days last Monday.",
  ])
    await expect(comparison.getByText(text, { exact: false })).toBeVisible();
  await expect(states.getByText("Approved", { exact: true })).toBeVisible();
  await click(p, "RU");
  await click(p, "Включить тёмную тему");
  await expect(
    comparison.getByText("Пациент работает в ночную смену."),
  ).toBeVisible();
  await expect(states.getByText("Одобрено врачом")).toBeVisible();
  await expect(comparison.getByRole("link")).toHaveAttribute(
    "href",
    "/jamie-ru-dark.png",
  );
  await p.setViewportSize({ width: 1280, height: 800 });
  await expect(comparison.locator("img")).toBeVisible();
  await expect(states.locator("img")).toBeVisible();
});

test("generation keeps markers and Stop aligned, and returns focus on cancellation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await click(page, "RU");
  await click(page, "Создать черновик");
  const dialog = panel(page);
  const generate = dialog.getByRole("button", {
    name: "Создать черновик",
    exact: true,
  });
  const stop = dialog.getByRole("button", { name: "Остановить", exact: true });
  const stages = dialog.locator("ol li");
  const geometry = () =>
    stages.evaluateAll((nodes) =>
      nodes.map((el) => [
        (el as HTMLElement).offsetTop,
        (el as HTMLElement).offsetHeight,
        (el.firstElementChild as HTMLElement).offsetWidth,
      ]),
    );
  await expect(stages).toHaveCount(4);
  const initial = await geometry();
  await generate.press("Enter");
  await expect(stop).toBeFocused();
  await expect(stop).toBeInViewport();
  const top = await stop.evaluate((el) => (el as HTMLElement).offsetTop);
  await expect(stages.nth(1)).toHaveAttribute("data-done", "true");
  expect(await geometry()).toEqual(initial);
  expect(await stop.evaluate((el) => (el as HTMLElement).offsetTop)).toBe(top);
  await stop.press("Enter");
  await expect(generate).toBeFocused();
  await expect(dialog.locator("[aria-current=step]")).toHaveCount(0);
  await expect(dialog.locator("ol svg")).toHaveCount(0);
  await generate.click();
  const result = dialog.getByText("Черновик для проверки");
  await expect(result).toBeInViewport();
  await expect(dialog.locator("[data-ready=true]")).toBeFocused();
  expect(await geometry()).toEqual(initial);
});

test("AI keyboard requests, cancellation and repeated comparisons stay immediate", async ({
  page,
}) => {
  const dialog = panel(page);
  const moving = () =>
    dialog.evaluate(
      (el) =>
        el
          .getAnimations({ subtree: true })
          .filter((a) => a.effect?.getTiming().iterations !== Infinity).length,
    );
  await button(page, "Ask AI").press("Enter");
  expect(await moving()).toBe(0);
  const prompt = dialog.getByRole("button", {
    name: "What’s missing?",
    exact: true,
  });
  await prompt.press("Enter");
  await expect(
    dialog.getByRole("button", { name: "Stop", exact: true }),
  ).toBeFocused();
  await dialog
    .getByRole("button", { name: "Stop", exact: true })
    .press("Enter");
  await expect(prompt).toBeFocused();
  await prompt.press("Enter");
  await expect(dialog.getByText("AI response")).toBeVisible();
  expect(await moving()).toBe(0);
  await dialog
    .getByRole("button", { name: "Rewrite with AI", exact: true })
    .press("Enter");
  const suggest = dialog.getByRole("button", {
    name: "Suggest revision",
    exact: true,
  });
  await expect(suggest).toBeFocused();
  await suggest.press("Enter");
  await expect(dialog.locator("ins")).toBeVisible();
  await dialog
    .getByRole("button", { name: "Try again", exact: true })
    .press("Enter");
  await expect(dialog.locator("ins")).toHaveCount(0);
  await dialog
    .getByRole("button", { name: "Stop", exact: true })
    .press("Enter");
  await expect(suggest).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(
    button(page, "Patient sleeps through the night."),
  ).toHaveAttribute("aria-current", "true");
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(
    "AI response moves as one unit and preserves reading contrast · " +
      reducedMotion,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await click(page, "Rewrite");
      const dialog = panel(page);
      const result = dialog.locator("[data-ready]");
      await result.evaluate((el) => {
        el.addEventListener("transitionrun", (e) => {
          if (e.target === el)
            el.setAttribute(
              "data-motion-test",
              (e as TransitionEvent).propertyName,
            );
        });
      });
      await within(page, "Suggest revision");
      await expect(dialog.locator("ins")).toBeVisible();
      await expect(result).toHaveCSS("opacity", "1");
      if (reducedMotion === "no-preference")
        await expect(result).toHaveAttribute("data-motion-test", "transform");
      else await expect(result).not.toHaveAttribute("data-motion-test");
      await within(page, "Apply changes");
      const progress = page.getByRole("progressbar");
      await expect(progress).toHaveJSProperty("value", 1);
      await click(page, "Undo");
      await expect(progress).toHaveJSProperty("value", 0);
    },
  );
}

test("follow-up questions stay anchored while the history moves below the answer", async ({
  page,
}) => {
  await click(page, "Ask AI");
  const dialog = panel(page);
  const next = dialog.getByRole("button", { name: "Check against transcript" });
  await within(page, "What’s missing?");
  await expect(dialog.getByText("AI response")).toBeVisible();
  const top = () => next.evaluate((el) => (el as HTMLElement).offsetTop);
  const y = await top();
  await next.click();
  await expect(next).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByText("Previous questions")).toBeVisible();
  expect(await top()).toBe(y);
  await expect(dialog.getByText("AI response")).toBeVisible();
  const summary = dialog.locator("summary");
  await summary.click();
  await expect(dialog.locator("details p")).toContainText("Easier sleep onset");
  expect(await top()).toBe(y);
});
