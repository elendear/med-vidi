import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });

test("case links speech, correction and a separate draft without touching a visit", async ({
  page,
}) => {
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" || r.url().includes("/api/local/"))
      posts.push(r.url());
  });
  await page.goto("/case-study");
  await button(page, "04:32").click();
  await expect(button(page, "04:32")).toHaveAttribute(
    "data-playback",
    "playing",
  );
  await button(page, "Play excerpt 04:32")
    .or(button(page, "Stop excerpt 04:32"))
    .click();
  await expect(button(page, "04:32")).not.toHaveAttribute(
    "data-playback",
    "playing",
  );
  await button(page, "06:15").click();
  await page.getByRole("link", { name: "Recording", exact: true }).click();
  const part = page.locator("#recording");
  await part.locator("summary").click();
  await expect(part.getByText(/Check the two details/)).toBeVisible();
  await button(page, "Play excerpt 04:32").click();
  await expect(button(page, "04:32")).toHaveAttribute("aria-pressed", "true");
  await expect(part.locator("mark")).toHaveText("night");
  await button(page, "Correct the transcript").press("Enter");
  await expect(part.locator("mark")).toHaveText("nights");
  await button(page, "Generate sample draft").click();
  await expect(part.getByText("Qwen3 · Example draft")).toBeVisible();
  await button(page, "RU").click();
  await expect(page.locator("[data-playback]")).toHaveCount(0);
  await part.getByRole("button", { name: /04:32 · Черновик/ }).click();
  await expect(button(page, "04:32")).toHaveAttribute(
    "data-playback",
    "playing",
  );
  await button(page, "Назад").click();
  await expect(part.locator("del")).toHaveText("стола");
  await expect(part.locator("mark")).toHaveText("стало");
  await button(page, "Назад").click();
  await expect(part.locator("mark")).toHaveText("стола");
  expect(posts).toEqual([]);
  expect(
    await page.evaluate(() => localStorage.getItem("trace:v1:review")),
  ).toBeNull();
});
test("audit details and recorded example remain accessible on narrow screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.goto("/case-study");
  await button(page, "RU").click();
  await page.getByRole("link", { name: "Аудит", exact: true }).click();
  await expect(page.locator("#audit mark")).toContainText("аудиозаписи");
  await page.locator("#audit summary").press("Enter");
  await expect(page.locator("#audit li")).toHaveCount(10);
  await expect(page.locator("#audit li").last()).toBeVisible();
  await button(page, "Исправить расшифровку").click();
  await button(page, "Создать пример черновика").click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]),
  ).toEqual([]);
});

test("case keeps navigation above its anchors and allows immediate stage reversal", async ({
  page,
}) => {
  await page.goto("/case-study");
  const header = page.locator("main > header");
  await button(page, "RU").click();
  for (const width of [1433, 320]) {
    await page.setViewportSize({ width, height: 820 });
    for (const id of ["audit", "recording"]) {
      await header.locator(`[href="#${id}"]`).press("Enter");
      await expect(page).toHaveURL(new RegExp("#" + id + "$"));
      await expect
        .poll(() => header.evaluate((h) => h.getBoundingClientRect().top))
        .toBe(0);
      const bottom = await header.evaluate(
        (h) => h.getBoundingClientRect().bottom,
      );
      const y = await page
        .locator("#" + id + " h2")
        .evaluate((h) => h.getBoundingClientRect().top);
      expect(y).toBeGreaterThan(bottom);
      expect(y).toBeLessThan(400);
    }
    const next = page.locator("#recording [aria-live]+div button").first();
    const position = () =>
      next.evaluate((el) => el.getBoundingClientRect().top + scrollY);
    const y = await position();
    await next.press("Enter");
    await next.press("Enter");
    await expect(next).toBeFocused();
    expect(await position()).toBeCloseTo(y, 0);
    await button(page, "Назад").press("Enter");
    await expect(page.locator("#recording del")).toHaveText("стола");
    expect(await position()).toBeCloseTo(y, 0);
    await button(page, "Назад").press("Enter");
    await expect(next).toBeFocused();
    await expect(page.locator("#recording [aria-current=step]")).toHaveText(
      "Расшифровка",
    );
    await expect(page.locator("#recording [aria-live] > div")).toHaveCount(1);
  }
});

test("scroll links the evidence and reduced motion keeps the final illustration", async ({
  page,
}) => {
  await page.goto("/case-study");
  const wave = page.locator(
    "#recording button[aria-pressed] span:nth-child(2) svg",
  );
  const place = async (position: number) =>
    wave.evaluate(
      (svg, y) =>
        window.scrollBy(0, svg.getBoundingClientRect().top - y * innerHeight),
      position,
    );
  const amplitude = () =>
    wave.evaluate((svg) => new DOMMatrix(getComputedStyle(svg).transform).d);
  await place(0.9);
  await expect.poll(amplitude).toBeLessThan(0.95);
  await place(0.5);
  await expect.poll(amplitude).toBeCloseTo(1);
  await place(0.9);
  await expect.poll(amplitude).toBeLessThan(0.95);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(wave).toHaveCSS("transform", "none");
  await button(page, "Correct the transcript").click();
  await expect(page.locator("#recording del")).toHaveCSS(
    "text-decoration-line",
    "line-through",
  );
  expect(
    await page
      .locator("main")
      .evaluate((main) => main.getAnimations({ subtree: true }).length),
  ).toBe(0);
});

test("case navigation follows every chapter without stealing focus or changing history", async ({
  page,
}) => {
  await page.goto("/case-study#recording");
  const nav = page.locator("main > header nav");
  const current = nav.locator('[aria-current="location"]');
  await expect(current).toHaveAttribute("href", "#recording");
  const ids = await page
    .locator("main > section")
    .evaluateAll((nodes) => nodes.map((el) => el.id));
  expect(ids).toHaveLength(7);
  for (const width of [1433, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 740 : 1261 });
    if (width === 320) {
      await button(page, "RU").click();
      await button(page, "Включить тёмную тему").click();
    }
    const focus = await page.evaluateHandle(() => document.activeElement);
    for (const id of [...ids, ...ids.slice(0, -1).reverse()]) {
      await page.locator("#" + id).evaluate((el) => el.scrollIntoView());
      await expect(current).toHaveAttribute("href", "#" + id);
      await expect(current).toBeInViewport({ ratio: 0.98 });
    }
    await expect(page).toHaveURL(/#recording$/);
    expect(
      await page.evaluate((el) => document.activeElement === el, focus),
    ).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(current).toHaveCount(0);
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect(current).toHaveAttribute("href", "#evaluation");
    await expect(current).toBeInViewport({ ratio: 0.98 });
    // Align the URL and reading position before testing history restoration.
    // Back may restore either the saved scroll offset or the fragment.
    await page.locator("#recording").evaluate((el) => el.scrollIntoView());
    await expect(current).toHaveAttribute("href", "#recording");
    await nav.locator('[href="#blind-spot"]').press("Enter");
    await expect(current).toHaveAttribute("href", "#blind-spot");
    await page.goBack();
    await expect(page).toHaveURL(/#recording$/);
    await expect(current).toHaveAttribute("href", "#recording");
  }
});

test("keyboard review updates content without replaying pointer animations", async ({
  page,
}) => {
  await page.goto("/case-study");
  const moving = (section: string) =>
    page
      .locator(section)
      .evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.timeline === document.timeline).length,
      );
  await button(page, "Correct the transcript").press("Enter");
  await expect(page.locator("#recording del")).toHaveCSS(
    "text-decoration-line",
    "line-through",
  );
  expect(await moving("#recording")).toBe(0);
  await button(page, "Generate sample draft").press("Enter");
  expect(await moving("#recording")).toBe(0);
  const choices = page.locator("#review [aria-pressed]");
  for (const i of [1, 3, 2]) {
    await choices.nth(i).press("Enter");
    await expect(choices.nth(i)).toHaveAttribute("aria-pressed", "true");
    expect(await moving("#review")).toBe(0);
  }
});
