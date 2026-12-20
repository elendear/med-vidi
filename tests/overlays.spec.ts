import { test, expect, type Page } from "@playwright/test";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const panel = (page: Page) => page.getByRole("dialog");
async function open(page: Page, name: string) {
  await button(page, name).click();
  await expect(panel(page)).toBeVisible();
  await expect(button(page, "Close")).toBeFocused();
}
test.beforeEach(async ({ page }) => {
  await page.route("**/api/local/engine?status", (route) =>
    route.fulfill({ json: { available: false } }),
  );
  await page.goto("/");
  await expect(button(page, "Ask AI")).toBeVisible();
});

test("backdrop dismisses secondary surfaces without clicking the visit underneath", async ({
  page,
}) => {
  const jamie = page.getByRole("option", { name: /Jamie/ });
  const rect = (await jamie.boundingBox())!;
  for (const name of [
    "Ask AI",
    "Rewrite",
    "Generate draft",
    "Second review",
    "History",
  ]) {
    await open(page, name);
    await panel(page).getByRole("heading").first().click();
    await expect(panel(page)).toBeVisible();
    await page.mouse.click(rect.x + 20, rect.y + 20);
    await expect(panel(page)).toHaveCount(0);
    await expect(button(page, name)).toBeFocused();
    await expect(jamie).toHaveAttribute("aria-selected", "false");
  }
  await jamie.click();
  await open(page, "Clarify with AI");
  await page.mouse.click(10, 200);
  await expect(button(page, "Clarify with AI")).toBeFocused();
});

test("dismissing a running generation keeps the current note and aborts the response", async ({
  page,
}) => {
  await open(page, "Generate draft");
  await panel(page).getByRole("button", { name: "Generate draft" }).click();
  await expect(button(page, "Stop")).toBeVisible();
  await page.mouse.click(90, 130);
  await expect(panel(page)).toHaveCount(0);
  await open(page, "Generate draft");
  await expect(
    panel(page).getByRole("button", { name: "Generate draft" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button(page, "Patient sleeps through the night.")).toBeVisible();
});

for (const legacy of [false, true])
  test(
    "drag across the edge does not dismiss the sheet " +
      (legacy ? "(fallback)" : "(native)"),
    async ({ page }) => {
      if (legacy) {
        await page.evaluate(() =>
          Reflect.deleteProperty(HTMLDialogElement.prototype, "closedBy"),
        );
      }
      await open(page, "Ask AI");
      if (legacy)
        await panel(page).evaluate((el) => el.removeAttribute("closedby"));
      const bounds = (await panel(page).boundingBox())!;
      const inside = bounds.x + 60,
        outside = bounds.x - 45;
      for (const [from, to] of [
        [inside, outside],
        [outside, inside],
      ]) {
        await page.mouse.move(from, 90);
        await page.mouse.down();
        await page.mouse.move(to, 90, { steps: 5 });
        await page.mouse.up();
        await expect(panel(page)).toBeVisible();
      }
      await page.mouse.click(outside, 100);
      await expect(panel(page)).toHaveCount(0);
      await expect(button(page, "Ask AI")).toBeFocused();
    },
  );

test.describe("touch dismiss", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("tap the backdrop of sources, queue or history while editing", async ({
    page,
  }) => {
    await button(page, "Edit").click();
    const editor = page.getByRole("textbox", { name: "Edit statement" });
    await editor.fill("Unfinished note");
    for (const name of [
      "Sources",
      "Open queue",
      "History",
      "Open source 04:32",
    ]) {
      await open(page, name);
      expect((await panel(page).boundingBox())!.x).toBeGreaterThan(8);
      await page.touchscreen.tap(6, 250);
      await expect(panel(page)).toHaveCount(0);
      await expect(button(page, name)).toBeFocused();
      await expect(editor).toHaveValue("Unfinished note");
    }
  });
  test("nested confirmation requires a decision and cannot reset by tapping outside", async ({
    page,
  }) => {
    await open(page, "Open queue");
    await button(page, "Reset demo").click();
    await expect(button(page, "Cancel")).toBeFocused();
    await expect(page.getByRole("alertdialog")).toContainText(
      "recordings, transcripts and annotations",
    );
    await page.touchscreen.tap(8, 160);
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await expect(button(page, "Cancel")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(button(page, "Reset demo")).toBeFocused();
    await page.getByRole("option", { name: /Alex/ }).tap();
    await expect(panel(page)).toHaveCount(0);
    await expect(button(page, "Open queue")).toBeFocused();
  });
});
