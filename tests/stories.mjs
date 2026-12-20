import AxeBuilder from "@axe-core/playwright";
import { checkDoc } from "./catalog.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { chromium, expect } from "@playwright/test";
const root = resolve("storybook-static");
const server = createServer(async (req, res) => {
  const path = resolve(
    root,
    "." + new URL(req.url, "http://localhost").pathname,
  );
  try {
    if (!path.startsWith(root + sep)) throw Error();
    const file = await readFile(path);
    const mime = {
      ".html": "text/html",
      ".wav": "audio/wav",
      ".js": "text/javascript",
      ".css": "text/css",
      ".json": "application/json",
      ".woff2": "font/woff2",
      ".svg": "image/svg+xml",
    };
    res.setHeader(
      "content-type",
      mime[extname(path)] || "application/octet-stream",
    );
    res.end(file);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  channel: process.env.TRACE_CHROME === "1" ? "chrome" : undefined,
});
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4500);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copied = text;
        },
      },
    }),
  );
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  await page.route("**/*", (route) => {
    if (!route.request().url().startsWith(url)) {
      errors.push(route.request().url());
      return route.abort();
    }
    return route.continue();
  });
  const entries = JSON.parse(
    await readFile(resolve(root, "index.json"), "utf8"),
  ).entries;
  expect(Object.keys(entries)[0]).toBe("foundations-overview--docs");
  expect(Object.values(entries).filter((e) => e.type === "docs")).toHaveLength(
    27,
  );
  for (const { id, type } of Object.values(entries)) {
    if (type === "docs") {
      await page.goto(url + "/iframe.html?viewMode=docs&id=" + id);
      await checkDoc(page, id, entries, errors);
      console.log(id);
      continue;
    }
    await page.goto(url + "/iframe.html?viewMode=story&id=" + id);
    await expect(page.getByRole("main").first())
      .toBeVisible({ timeout: 5000 })
      .catch(async (e) => {
        console.log(
          (await page.locator("body").innerText()).slice(0, 300),
          errors,
        );
        throw e;
      });
    if (id.startsWith("review-ai-collaboration--")) {
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      const expected = {
        generate: "Use draft",
        "evidence-question": "AI response",
        "demo-default": "AI response",
        revision: "Apply changes",
        clarification: "Which work schedule should I document?",
        "second-review": "Only Fridays",
        russian: "Ответ ИИ",
      };
      await expect(dialog).toContainText(expected[id.split("--")[1]], {
        timeout: 8000,
      });
    }
    if (id.endsWith("--transcript")) {
      await expect(
        page.getByRole("button", {
          name: "Patient sleeps through the night.",
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Accept", exact: true }),
      ).toBeVisible();
      await expect(page.getByRole("textbox")).toHaveCount(0);
      await page.getByText("History", { exact: true }).click();
      await expect(page.getByText("Undid change")).toBeVisible();
    }
    if (id.endsWith("--contextual-help")) {
      await expect(page.getByRole("dialog")).toContainText("Check wording");
      await expect(
        page.getByRole("heading", { name: "Keyboard shortcuts" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Alt+ArrowDown");
      await expect(page.locator("li[data-active=true]")).toHaveId("alex-2");
    }
    if (id.endsWith("--theme-during-edit")) {
      await expect(page.getByRole("textbox")).toHaveValue(
        "Patient sleeps through the night. Draft",
      );
      await expect(
        page.getByRole("button", { name: "Switch to dark theme" }),
      ).toBeVisible();
    }
    if (id.endsWith("--inline-error"))
      await expect(
        page.getByText("Enter a statement before saving."),
      ).toBeVisible();
    if (id.endsWith("--confirm-decision"))
      await expect(page.getByRole("alertdialog")).toBeVisible();
    if (id.endsWith("--long-quote")) {
      await page.setViewportSize({ width: 320, height: 680 });
      await page.getByText("Sources", { exact: true }).first().click();
      const dlg = page.getByRole("dialog");
      await expect(dlg).toBeVisible();
      expect(await dlg.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(
        true,
      );
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    console.log(id);
  }
  await page.emulateMedia({ colorScheme: "dark" });
  await page.evaluate(() => localStorage.removeItem("trace:v1:theme"));
  for (const { id, type } of Object.values(entries)) {
    if (type !== "docs") continue;
    await page.goto(url + "/iframe.html?viewMode=docs&id=" + id);
    await expect(page.getByRole("main").first()).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled(
        document
          .getAnimations()
          .filter((a) => a.effect?.getTiming().iterations !== Infinity)
          .map((a) => a.finished),
      );
    });
    const report = await new AxeBuilder({ page })
      .include("main")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    for (const v of report.violations)
      errors.push([id, v.id, v.nodes[0].target, v.nodes[0].failureSummary]);
  }
  console.log("Dark documentation checks complete");
  expect(errors).toEqual([]);
} finally {
  await browser.close();
  server.close();
}
