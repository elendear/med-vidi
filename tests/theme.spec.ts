import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function audit(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(
      document
        .getAnimations()
        // Scroll timelines can stay mid-animation for as long as the reader pauses.
        .filter(
          (a) =>
            a.timeline === document.timeline &&
            a.effect?.getTiming().iterations !== Infinity,
        )
        .map((a) => a.finished),
    );
  });
  const report = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    report.violations.map((v) => [
      v.id,
      v.nodes[0].target,
      v.nodes[0].failureSummary,
    ]),
  ).toEqual([]);
}
test("device appearance, explicit choice and bilingual draft recovery", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme", "dark");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(button("Switch to light theme")).toBeVisible();
  await audit(page);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveAttribute("data-theme", "light");
  await button("Edit").click();
  await page.getByRole("textbox").fill("My unfinished revision");
  await button("Switch to dark theme").press("Enter");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("textbox")).toHaveValue("My unfinished revision");
  await button("RU").click();
  await page.reload();
  await expect(button("Включить светлую тему")).toBeVisible();
  await expect(
    page.getByRole("option", { name: /Alex Morgan.*На проверке/ }),
  ).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveValue("My unfinished revision");
  await page.getByRole("link", { name: "О проекте" }).click();
  await expect(page.locator("picture:visible img")).toHaveAttribute(
    "src",
    "/alex-ru-dark.png",
  );
  await audit(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await expect
    .poll(() =>
      page
        .locator("picture:visible img")
        .evaluate((el: HTMLImageElement) => el.currentSrc),
    )
    .toContain("drawer-ru-dark.png");
  await button("Включить светлую тему").click();
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.getByText("Открыть демо").first().click();
  await expect(page.getByRole("textbox")).toHaveValue("My unfinished revision");
  await expect(root).toHaveAttribute("data-theme", "light");
});
test("dark approval, AI comparison and narrow evidence", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.route("**/api/local/engine?status", (route) =>
    route.fulfill({ json: { available: false } }),
  );
  await page.goto("/");
  const press = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await press("Open source");
  await press("Accept");
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await audit(page);
  await page.keyboard.press("Escape");
  await press("Rewrite");
  await press("Suggest revision");
  await expect(page.locator("ins")).toBeVisible();
  await audit(page);
  await press("Apply changes");
  await expect(page.getByText("AI suggestion · approved")).toBeVisible();
  await press("RU");
  for (const width of [320, 390, 720, 860, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await press("Открыть источник 04:32");
  await expect(page.getByRole("dialog")).toBeVisible();
  await audit(page);
});
test("blocked storage still allows a session theme", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("Unavailable");
      },
    }),
  );
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("alert").filter({ hasText: "Storage unavailable" }),
  ).toBeVisible();
});

test("visit, linked evidence and primary action follow MEDvidi roles in both themes", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  const preview = page.getByRole("button", {
    name: "Preview note",
    exact: true,
  });
  await expect(
    page.getByRole("button", { name: "Edit", exact: true }),
  ).toBeVisible();
  for (const theme of ["light", "dark"]) {
    if (theme === "dark")
      await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(preview).toHaveCSS("background-color", "rgb(244, 185, 66)");
    const dark = theme === "dark";
    const visit = page.getByRole("option", { selected: true });
    const claim = page.locator('li[data-active="true"]');
    const quote = page.locator('article[data-active="true"]');
    const sage = dark ? "rgb(43, 54, 48)" : "rgb(229, 235, 230)";
    const blue = dark ? "rgb(38, 52, 65)" : "rgb(234, 242, 248)";
    const sageRule = dark ? "rgb(166, 190, 174)" : "rgb(85, 104, 90)";
    const blueRule = dark ? "rgb(156, 190, 215)" : "rgb(70, 105, 131)";
    await expect(visit).toHaveCSS("background-color", sage);
    await expect(visit).toHaveCSS(
      "box-shadow",
      sageRule + " 2px 0px 0px 0px inset",
    );
    for (const row of [claim, quote]) {
      await expect(row).toHaveCSS("background-color", blue);
      await expect(row).toHaveCSS(
        "box-shadow",
        blueRule + " 2px 0px 0px 0px inset",
      );
    }
    const orange = dark ? "rgb(255, 179, 99)" : "rgb(153, 67, 0)";
    const red = dark ? "rgb(255, 118, 102)" : "rgb(188, 32, 19)";
    await expect(page.getByText("Check wording", { exact: true })).toHaveCSS(
      "color",
      orange,
    );
    await expect(page.getByText("No source found", { exact: true })).toHaveCSS(
      "color",
      red,
    );
    await expect(page.getByText("Failed", { exact: true })).toHaveCSS(
      "color",
      red,
    );
    const exceptions = await preview.evaluate((primary) => {
      const found: string[] = [];
      for (const el of document.querySelectorAll("body *")) {
        if (!el.getClientRects().length) continue;
        const style = getComputedStyle(el);
        for (const key of [
          "color",
          "backgroundColor",
          "borderLeftColor",
          "borderBottomColor",
        ] as const) {
          if (
            key === "backgroundColor" &&
            (el === primary ||
              el.matches(
                '[role="option"][aria-selected="true"],li[data-active="true"],article[data-active="true"]',
              ))
          )
            continue;
          if (
            key !== "backgroundColor" &&
            el.closest('[data-severity],[data-state="Failed"]') &&
            style[key] === getComputedStyle(el).color
          )
            continue;
          const rgb = style[key].match(/^rgba?\((\d+), (\d+), (\d+)/);
          if (rgb && (rgb[1] !== rgb[2] || rgb[2] !== rgb[3]))
            found.push(el.tagName + " " + key + " " + style[key]);
        }
      }
      return found;
    });
    expect(exceptions).toEqual([]);
    const other = page.getByRole("option", { name: /Jamie/ });
    await other.hover();
    await expect(other).toHaveCSS(
      "background-color",
      dark ? "rgb(40, 40, 40)" : "rgb(236, 236, 236)",
    );
    await page.getByRole("listbox").press("ArrowDown");
    await expect(visit).toContainText("Alex");
    await expect(visit).toHaveCSS("background-color", sage);
    await page.getByRole("listbox").press("ArrowUp");
    await page.getByRole("button", { name: "Open source 06:15" }).click();
    await expect(quote).toContainText("Fridays");
    await expect(quote).toHaveCSS("background-color", blue);
    await page
      .getByRole("button", { name: "Patient has started weekly coaching." })
      .click();
    await expect(quote).toHaveCount(0);
    await expect(claim).toHaveCSS(
      "background-color",
      dark ? "rgb(50, 50, 50)" : "rgb(237, 237, 237)",
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open source 04:32" }).click();
    const sheet = page.getByRole("dialog");
    await expect(
      sheet.getByText("Patient sleeps through the night.", { exact: true }),
    ).toHaveCSS("background-color", blue);
    await expect(sheet.locator("article[data-active=true]")).toHaveCSS(
      "background-color",
      blue,
    );
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.reload();
    await expect(preview).toBeVisible();
  }
});

test("a slow case image cannot keep the previous theme on screen", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/alex-dark.png", async (route) => {
    await gate;
    await route.continue().catch(() => {});
  });
  await page.goto("/case-study", { waitUntil: "domcontentloaded" });
  const shot = page.locator("picture:visible img");
  await expect
    .poll(() => shot.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(1440);
  const initial = await shot.boundingBox();
  const old = await shot.elementHandle();
  try {
    await page
      .getByRole("button", { name: "Show proposed edit" })
      .press("Enter");
    await expect(page.locator("#wording")).toContainText("still wakes twice");
    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect(shot).toHaveAttribute("src", "/alex-dark.png");
    expect(await old!.isVisible()).toBe(false);
    expect(
      await shot.evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBe(0);
    expect((await shot.boundingBox())?.height).toBe(initial?.height);
    await expect(page.locator("#wording")).toContainText("still wakes twice");
    await page
      .getByRole("button", { name: "Show original draft" })
      .press("Space");
    await expect(page.locator("#wording")).toHaveText(
      "Patient sleeps through the night.",
    );
    await page.locator("header button[aria-label*=theme]").dblclick();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  } finally {
    release();
  }
  await expect
    .poll(() => shot.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(1440);
  await page.reload();
  await expect(shot).toHaveAttribute("src", "/alex-dark.png");
  await expect(
    page.getByRole("button", { name: "Switch to light theme" }),
  ).toBeVisible();
});

test("case, demo and restored pages reflect the same choice", async ({
  page,
  context,
}) => {
  await page.goto("/case-study");
  const demo = await context.newPage();
  await demo.goto("/");
  await page.getByRole("button", { name: "5 · Second review" }).click();
  await demo.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("picture:visible img")).toHaveAttribute(
    "src",
    "/alex-dark.png",
  );
  await expect(
    page.getByRole("button", { name: "5 · Second review" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(demo.locator("html")).toHaveAttribute("data-theme", "light");
  // Simulate a change missed while frozen. No storage event fires in the writing tab.
  await page.evaluate(() => {
    localStorage.setItem("trace:v1:theme", "dark");
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    );
  });
  await expect(
    page.getByRole("button", { name: "Switch to light theme" }),
  ).toBeVisible();
  await expect(page.locator("picture:visible img")).toHaveAttribute(
    "src",
    "/alex-dark.png",
  );
  await demo.close();
});

test("saved appearance works before the case scripts load", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("trace:v1:theme", "dark"),
  );
  await page.emulateMedia({ colorScheme: "light" });
  let resume!: () => void;
  const waiting = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() === "script") await waiting;
    await route.continue();
  });
  const button = (name: string) => page.getByRole("button", { name });
  await page.goto("/case-study", { waitUntil: "commit" });
  try {
    await expect(button("Switch to light theme")).toBeVisible();
    await expect(page.locator("picture:visible img")).toHaveAttribute(
      "src",
      "/alex-dark.png",
    );
    await button("Switch to light theme").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("picture:visible img")).toHaveAttribute(
      "src",
      "/alex.png",
    );
  } finally {
    resume();
  }
  await page.waitForLoadState("load");
  await expect(
    page.locator("header button[aria-label*=theme]"),
  ).toHaveAccessibleName("Switch to dark theme");
  await button("Switch to dark theme").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("case evidence, walkthrough and image viewer stay local", async ({
  page,
}) => {
  await page.goto("/case-study");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("06:15").click();
  await expect(page.locator("#wording")).toContainText("five days");
  await button("Show proposed edit").click();
  await expect(page.locator("#wording")).toContainText("Fridays");
  await button("02:10").click();
  await expect(page.locator("#wording")).toContainText("focus");
  const opener = page.getByRole("link", {
    name: "View review workspace at full size",
  });
  await opener.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await button("Actual size").click();
  await expect(dialog.locator("img")).toHaveCSS("width", "1440px");
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await opener.click();
  await expect(dialog.locator("img")).toHaveAttribute("src", "/drawer.png");
  await audit(page);
  await page.mouse.click(2, 2);
  await expect(dialog).toHaveCount(0);
  const scenarios = page
    .getByRole("group", { name: "Scenario" })
    .getByRole("button");
  for (let i = 0; i < 5; i++) {
    await scenarios.nth(i).click();
    await page.locator("#review [aria-live] button").click();
    await button("Reset example").click();
    await expect(scenarios.nth(i)).toHaveAttribute("aria-pressed", "true");
  }
  expect(
    await page.evaluate(() => localStorage.getItem("trace:v1:review")),
  ).toBeNull();
});
