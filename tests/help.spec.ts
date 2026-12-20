import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const byName = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(byName(page, "Help and shortcuts")).toBeEnabled();
  await expect(page.getByText("Saved locally")).toBeVisible();
});
test("help follows the current decision and stays read-only", async ({
  page,
}) => {
  const dialog = page.getByRole("dialog");
  const help = byName(page, "Help and shortcuts");
  await help.click();
  await expect(
    dialog.getByRole("heading", { name: "Check wording" }),
  ).toBeVisible();
  await expect(byName(page, "Close")).toBeFocused();
  await expect(
    dialog.getByRole("heading", { name: "Keyboard shortcuts" }),
  ).toBeVisible();
  await page.keyboard.press("Alt+n");
  await expect(dialog).toContainText("Check wording");
  await dialog.getByText("How to verify AI suggestions").click();
  await expect(dialog).toContainText("Second review");
  await dialog.getByText("Recording and privacy").click();
  await expect(dialog).toContainText("annotations");
  const audit = await new AxeBuilder({ page })
    .include("dialog")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(help).toBeFocused();
  await expect(byName(page, "Open source")).toBeVisible();
  await page.keyboard.press("Alt+n");
  await expect(page.locator("li[data-active=true]")).toHaveId("alex-2");
  await page.keyboard.press("Alt+ArrowDown");
  await page.keyboard.press("Alt+/");
  await expect(dialog).toContainText("No source found");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+ArrowUp");
  await expect(page.locator("li[data-active=true]")).toHaveId("alex-2");
  await page.keyboard.press("Alt+p");
  await expect(byName(page, "Back to review")).toBeVisible();
  await page.keyboard.press("Alt+/");
  await expect(dialog).toContainText(
    "Review every statement before finalizing.",
  );
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+p");
  await expect(page.locator("li[data-active=true]")).toBeFocused();
  await page.keyboard.press("Alt+h");
  await expect(dialog).toContainText("No decisions yet.");
});

test("shortcuts respect the editor, search and confirmations", async ({
  page,
}) => {
  const key = (key: string) => page.keyboard.press(key);
  await key("Alt+s");
  await byName(page, "Accept").click();
  await key("Alt+n");
  await key("Alt+/");
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await key("Escape");
  await byName(page, "Search transcript").click();
  const search = page.getByLabel("Search passages");
  await search.fill("meetings");
  await key("Alt+ArrowDown");
  await key("Alt+p");
  await byName(page, "Close search").click();
  await byName(page, "Edit").click();
  const input = page.getByRole("textbox");
  await input.fill("");
  await key("Control+Enter");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Enter a statement before saving.",
  );
  await input.fill("Partial");
  await key("Enter");
  await key("Alt+n");
  await key("Alt+/");
  await expect(input).toHaveValue("Partial\n");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("li[data-active=true]")).toHaveId("alex-1");
  await input.fill("Falling asleep is easier.");
  await key("Control+Enter");
  await expect(byName(page, "Falling asleep is easier.")).toBeVisible();
  await key("Alt+h");
  await expect(page.getByRole("dialog")).toContainText(
    "Falling asleep is easier.",
  );
});

test("Russian help and mobile sources at 320px", async ({ page }) => {
  await byName(page, "RU").click();
  await byName(page, "Включить тёмную тему").click();
  await page.setViewportSize({ width: 320, height: 680 });
  await page.keyboard.press("Alt+/");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Проверьте формулировку");
  await expect(
    dialog.getByRole("heading", { name: "Горячие клавиши" }),
  ).toBeVisible();
  expect(await dialog.evaluate((el) => el.clientWidth >= el.scrollWidth)).toBe(
    true,
  );
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+s");
  await expect(dialog).toContainText("Я всё ещё просыпаюсь");
  await page.keyboard.press("Escape");
  await expect(byName(page, "Принять")).toBeVisible();
  await byName(page, "Открыть список").click();
  await page.getByRole("option", { name: /Taylor/ }).click();
  await byName(page, "Справка и клавиши").click();
  await expect(dialog).toContainText("Написать вручную");
});
