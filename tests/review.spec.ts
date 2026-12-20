import { test, expect, type Page, type Locator } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const sleep =
  "Falling asleep is easier, but the patient still wakes twice most nights.";
const work = "Patient works from home on Fridays.";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const visit = (p: Page, name: string) =>
  p.getByRole("option", { name: new RegExp(name) }).click();
const shot = async (p: Page, name: string) => {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(380);
  await p.screenshot({ path: "public/" + name + ".png" });
};
async function audit(p: Page) {
  const { violations } = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
    [],
  );
}
test.beforeEach(async ({ page: p, baseURL }) => {
  const issues: string[] = [];
  p.on("pageerror", (e) => issues.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text());
  });
  await p.route("**/*", (route) => {
    if (
      route.request().url().startsWith("file:") ||
      new URL(route.request().url()).origin === baseURL
    )
      return route.continue();
    issues.push(route.request().url());
    return route.abort();
  });
  await p.goto("/");
  await expect(p.getByText("Saved locally")).toBeVisible();

  errors.set(p, issues);
});
const errors = new WeakMap<Page, string[]>();
test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([]);
});
test("first frames, queue keys, consent and axe", async ({ page: p }) => {
  await shot(p, "alex");
  await audit(p);
  await p.setViewportSize({ width: 1280, height: 800 });
  await shot(p, "alex-1280");
  await expect(p.getByText(/I still wake/)).toBeInViewport({ ratio: 1 });
  await expect(button(p, "Accept")).toHaveCount(0);
  await button(p, "Open source").click();
  await button(p, "Accept").click();
  await expect(button(p, "Cancel")).toBeFocused();
  await p.keyboard.press("Escape");
  await expect(button(p, "Accept")).toBeFocused();
  await p.getByRole("listbox").press("ArrowDown");
  await expect(p.getByText("Alex Morgan, 34")).toBeVisible();
  await p.keyboard.press("Enter");
  await expect(p.getByText("Jamie Lee, 40")).toBeVisible();
});
for (const keyboard of [false, true])
  test(
    "Alex complete " + (keyboard ? "keyboard" : "pointer"),
    async ({ page: p }) => {
      const act = async (l: Locator) => {
        if (!keyboard) return l.click();
        for (let i = 0; i < 55; i++) {
          if (await l.evaluate((n) => n === document.activeElement)) {
            await p.keyboard.press("Enter");
            return;
          }
          await p.keyboard.press("Tab");
        }
        throw Error("Not reachable " + l);
      };
      const press = (name: string) => act(button(p, name));
      async function edit(text: string) {
        await press("Edit");
        await expect(p.getByRole("textbox")).toBeFocused();
        await p.keyboard.press("ControlOrMeta+a");
        await p.keyboard.insertText(text);
        await press("Save changes");
      }
      await press("Open source 04:32");
      await edit(sleep);
      await press("Open source 06:15");
      await edit(work);
      await press("Patient has started weekly coaching.");
      await press("Exclude");
      await press("Open source 02:10");
      await press("Accept");
      await press("Preview note");
      await expect(button(p, "Finalize demo note")).toBeDisabled();
      await act(
        p.getByRole("button", { name: /Follow-up in four weeks.*Review/ }),
      );
      await press("Accept");
      await press("Preview note");
      await expect(p.locator("main section").first()).toHaveText(
        "Patient reportPatient reports improved focus during morning meetings. " +
          sleep +
          " " +
          work,
      );
      await expect(p.locator("main section").nth(1)).toHaveText(
        "Follow-upFollow-up in four weeks.",
      );
      if (!keyboard) await shot(p, "preview");
      await press("Original");
      await expect(p.locator("main")).toContainText("five days");
      await press("Reviewed");
      await press("Finalize demo note");
      await act(
        p
          .getByRole("alertdialog")
          .getByRole("button", { name: "Finalize demo note" }),
      );
      await expect(p.getByText("Final note")).toBeVisible();
      await press("History");
      await expect(p.getByRole("dialog")).toContainText("sleeps through");
      await p.keyboard.press("Escape");
      await expect(button(p, "History")).toBeFocused();
      await p.reload();
      await expect(p.getByText("Final note")).toBeVisible();
      await expect(button(p, "Edit")).toHaveCount(0);
    },
  );
test("Jamie compares, edits and retains binding", async ({ page: p }) => {
  await visit(p, "Jamie");
  await expect(p.getByText("Conflicting sources")).toBeVisible();
  await shot(p, "jamie");
  await button(p, "Open source Prior note Mar 19, 2026").click();
  await expect(p.getByRole("tab", { name: "Prior note" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await button(p, "Open source 03:02").click();
  await button(p, "Edit").click();
  await p.getByRole("textbox").fill("Patient switched to days last Monday.");
  await p.getByLabel(/Apr 16, 2026 · 03:02/).check();
  await button(p, "Save changes").click();
  await expect(button(p, "Open source Prior note Mar 19, 2026")).toHaveCount(0);
  for (const t of ["05:10", "08:18"]) {
    await button(p, "Open source " + t).click();
    await button(p, "Accept").click();
  }
  await button(p, "Preview note").click();
  await expect(button(p, "Finalize demo note")).toBeEnabled();
});
test("undo, isolate and restore pending work", async ({ page: p }) => {
  await button(p, "Exclude").click();
  await button(p, "Undo").click();
  await button(p, "Edit").click();
  await p.getByRole("textbox").fill("Unfinished");
  await visit(p, "Taylor");
  await p.reload();
  await expect(button(p, "Retry")).toBeVisible();
  await visit(p, "Alex");
  await expect(p.getByRole("textbox")).toHaveValue("Unfinished");
  await button(p, "Preview note").click();
  await expect(p.locator("main")).not.toContainText("Unfinished");
  await button(p, "Back to review").click();
  await button(p, "History").click();
  await expect(p.getByRole("dialog")).toContainText("Undid change");
});
test("retry, reset and keep manual text", async ({ page: p }) => {
  await visit(p, "Taylor");
  await button(p, "Retry").dblclick();
  await expect(
    p.getByText("Patient started a new job last week."),
  ).toBeVisible();
  await button(p, "Reset demo").click();
  await p
    .getByRole("alertdialog")
    .getByText("Reset demo", { exact: true })
    .click();
  await visit(p, "Taylor");
  await button(p, "Write manually").click();
  await p.getByRole("textbox").fill("New job last week.");
  await visit(p, "Alex");
  await visit(p, "Taylor");
  await p.reload();
  await expect(p.getByRole("textbox")).toHaveValue("New job last week.");
  await button(p, "Save changes").click();
  await button(p, "Preview note").click();
  await expect(p.locator("main")).toContainText("New job last week.");
  await expect(button(p, "Finalize demo note")).toBeEnabled();
});
for (const reset of [true, false])
  test(
    "late response after " + (reset ? "reset" : "manual"),
    async ({ page: p }) => {
      let release!: () => void;
      const hold = new Promise<void>((r) => (release = r));
      await p.route("**/api/demo/draft", async (route) => {
        const res = await route.fetch();
        await hold;
        await route.fulfill({ response: res }).catch(() => {});
      });
      await visit(p, "Taylor");
      await button(p, "Retry").click();
      await expect(button(p, "Retry")).toHaveCount(0);
      if (reset) {
        await button(p, "Reset demo").click();
        await p
          .getByRole("alertdialog")
          .getByText("Reset demo", { exact: true })
          .click();
        await visit(p, "Taylor");
      } else {
        await button(p, "Write manually").click();
        await p.getByRole("textbox").fill("Keep this");
      }
      release();
      await p.waitForTimeout(1300);
      if (reset) await expect(button(p, "Retry")).toBeVisible();
      else await expect(p.getByRole("textbox")).toHaveValue("Keep this");
    },
  );
test("drawer, reflow, reduced motion and unavailable storage", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.setViewportSize({ width: 390, height: 844 });
  await button(p, "Open source 04:32").click();
  await shot(p, "drawer");
  await expect(
    p.getByRole("dialog").getByText(/I still wake/),
  ).toBeInViewport();
  await audit(p);
  await p.keyboard.press("Escape");
  for (const [width, height] of [
    [320, 680],
    [720, 450],
  ]) {
    await p.setViewportSize({ width, height });
    await button(p, "Edit").click();
    await p.getByRole("textbox").fill("Long".repeat(250));
    await expect(p.getByRole("textbox")).toBeInViewport();
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
      width,
    );
    await button(p, "Cancel").click();
  }
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error();
      },
    }),
  );
  await p.reload();
  await expect(
    p.getByRole("alert").filter({ hasText: "Storage unavailable" }),
  ).toBeVisible();
  await button(p, "Exclude").click();
  await expect(button(p, "Restore")).toBeVisible();
});
test("case page, two pilot visits and local baseline editors", async ({
  page: p,
}) => {
  await p.getByText("Case study").click();
  await expect(p.getByRole("heading", { level: 1 })).toContainText(
    "Designing for AI mistakes",
  );
  await audit(p);
  await p.setViewportSize({ width: 390, height: 844 });
  await shot(p, "case-mobile");
  await p.getByText("Open demo").first().click();
  await expect(button(p, "Preview note")).toBeVisible();
  for (const id of ["a", "b"]) {
    await p.goto("/pilot/" + id);
    await expect(button(p, "Edit")).toBeVisible();
    await p.goto(
      new URL("../docs/research/" + id + ".html", import.meta.url).href,
    );
    await p.getByRole("textbox").fill("Edited note");
    p.once("dialog", (d) => d.accept());
    await button(p, "Finalize demo note").click();
    await expect(button(p, "Finalized")).toBeDisabled();
  }
});
test("unlinked replacement, invalid input and empty exclusion", async ({
  page: p,
}) => {
  await button(p, "Patient has started weekly coaching.").click();
  await expect(button(p, "Accept")).toHaveCount(0);
  await button(p, "Edit").click();
  await button(p, "Save changes").click();
  await expect(
    p.getByText("Change the original wording or cancel this edit."),
  ).toBeVisible();
  await p.getByRole("textbox").fill("Clinician observation.");
  await button(p, "Save changes").click();
  await expect(p.getByText("Added by clinician")).toBeVisible();
  await button(p, "Exclude").click();
  for (const time of ["02:10", "04:32", "06:15", "11:08"]) {
    await button(p, "Open source " + time).click();
    await button(p, "Exclude").click();
  }
  await button(p, "Preview note").click();
  await expect(button(p, "Finalize demo note")).toBeDisabled();
  await expect(
    p.getByText("Include at least one statement to finalize."),
  ).toBeVisible();
});
test("restore only Trace storage after corruption", async ({ page: p }) => {
  await p.evaluate(() => {
    localStorage.setItem("trace:v1:review", "{");
    localStorage.setItem("outside", "safe");
  });
  await p.reload();
  await expect(p.getByText(/Saved data is damaged/)).toBeVisible();
  await button(p, "Reset demo").click();
  await p
    .getByRole("alertdialog")
    .getByText("Reset demo", { exact: true })
    .click();
  await expect(p.getByText("Saved locally")).toBeVisible();
  expect(await p.evaluate(() => localStorage.getItem("outside"))).toBe("safe");
});

test("mobile queue and reset confirmation", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await button(p, "Open queue").click();
  await visit(p, "Taylor");
  await expect(button(p, "Retry")).toBeVisible();
  await button(p, "Open queue").click();
  await button(p, "Reset demo").click();
  await expect(button(p, "Cancel")).toBeFocused();
  await p
    .getByRole("alertdialog")
    .getByText("Reset demo", { exact: true })
    .click({ timeout: 3000 });
  await expect(p.getByText("Alex Morgan, 34")).toBeVisible();
});
