import { test, expect } from "@playwright/test";
import { open } from "node:fs/promises";
import manifest from "../features/review/qwen.json" with { type: "json" };

if (process.env.NEXT_PUBLIC_TRACE_HOSTED === "1") {
  test("model startup is opt-in, cancellable and rejects damaged weights", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 760 });
    let requests = 0;
    await page.route(manifest.url, async (route) => {
      requests++;
      if (requests === 1) return;
      await route.fulfill({
        status: 206,
        headers: { "access-control-allow-origin": "*" },
        body: "invalid",
      });
    });
    await page.goto("/");
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await button("Ask AI").click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toContainText("1.11 GB");
    expect(requests).toBe(0);
    await button("Use local AI").press("Enter");
    await expect.poll(() => requests).toBe(1);
    await expect(button("Stop")).toBeFocused();
    await button("Stop").press("Enter");
    await expect(button("Use local AI")).toBeFocused();
    await button("Use local AI").click();
    await expect(sheet.getByRole("alert")).toContainText("Qwen3");
    await expect(sheet).toContainText("Demo AI");
    expect(
      await sheet.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThan(2);
    await button("What’s missing?").click();
    await expect(sheet).toContainText("AI response");
    await page.keyboard.press("Escape");
    await expect(page.getByText("0 of 5 reviewed").first()).toBeVisible();
  });

  if (["1", "fixture"].includes(process.env.TRACE_LIVE_MODELS ?? "")) {
    test("transcribe, ask a free-form question and reopen cached Qwen3", async ({
      page,
    }) => {
      test.setTimeout(900_000);
      const issues: string[] = [];
      const downloads: string[] = [];
      const external: string[] = [];
      const origin = new URL(test.info().project.use.baseURL!).origin;
      page.on("pageerror", (error) => issues.push(error.message));
      page.context().on("request", (r) => {
        const url = new URL(r.url());
        if (!url.protocol.startsWith("http")) return;
        if (url.pathname.startsWith("/trace-models/"))
          downloads.push(url.pathname);
        if (url.origin !== origin) {
          external.push(url.hostname);
          if (!(url.href === manifest.url || url.hostname.endsWith(".hf.co")))
            issues.push(url.hostname);
        }
        if (r.method() !== "GET" || url.href.includes("privateProbe"))
          issues.push(url.pathname);
      });
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const sheet = page.getByRole("dialog");
      await page.goto("/");
      await expect(page.getByText("Demo AI", { exact: true })).toBeVisible();
      await button("Recording").click();
      await expect(button("Transcribe")).toBeEnabled();
      expect(downloads).toEqual([]);
      await button("Transcribe").click();
      await expect(
        sheet.getByRole("button", { name: /Edit at/ }).first(),
      ).toBeVisible({ timeout: 90000 });
      await expect(sheet).toContainText(/morning|workday/i);
      console.log("Whisper transcribed sample", downloads.length);
      await button("Close").click();
      await button("Ask AI").click();
      expect(external).toEqual([]);
      // Exercise the real GGUF without downloading it again on repeat runs.
      if (process.env.TRACE_LIVE_MODELS === "fixture") {
        await page.route(manifest.url, async (route) => {
          const range = route.request().headers().range;
          const [start, end] = range.slice(6).split("-").map(Number);
          const file = await open(".models/qwen17.gguf");
          try {
            const body = Buffer.alloc(end - start + 1);
            await file.read(body, 0, body.length, start);
            await route.fulfill({
              status: 206,
              headers: { "access-control-allow-origin": "*" },
              body,
            });
          } finally {
            await file.close();
          }
        });
      }
      await button("Use local AI").click();
      let previous = "";
      await expect
        .poll(
          async () => {
            const status = await sheet.getByRole("status").allTextContents();
            if (status.join() !== previous) {
              previous = status.join();
              console.log(previous);
            }
            if (await sheet.getByRole("alert").count()) return "failed";
            return (await sheet.getByRole("textbox").count())
              ? "ready"
              : "loading";
          },
          { timeout: 720000, intervals: [2000] },
        )
        .not.toBe("loading");
      await expect(sheet.getByRole("textbox")).toBeVisible();
      await sheet
        .getByRole("textbox")
        .fill("How many times does the patient wake up? privateProbe");
      await button("Ask").click();
      await expect(sheet.getByText("AI response", { exact: true })).toBeVisible(
        { timeout: 120000 },
      );
      console.log("Qwen3 answered a free-form question");
      await button("Use demo").click();
      await expect(sheet).toContainText("Demo AI");
      const first = external.length;
      expect(first).toBeGreaterThan(0);
      const cached = await page.evaluate(async (parts) => {
        const root = await navigator.storage.getDirectory();
        const files = await root.getDirectoryHandle("trace-models-v1");
        let count = 0;
        for (const hash of parts) {
          const handle = await files.getFileHandle(encodeURIComponent(hash));
          if ((await handle.getFile()).size > 0) count++;
        }
        return {
          count,
          storage: await navigator.storage.estimate(),
        };
      }, manifest.parts);
      console.log("Verified cache entries", cached);
      expect(cached.count).toBe(manifest.parts.length);
      await page.route(manifest.url, (route) => route.abort());
      await page.reload();
      await expect(page.getByText("Demo AI", { exact: true })).toBeVisible();
      await button("Ask AI").click();
      await button("Use local AI").click();
      await expect(sheet.getByRole("textbox")).toBeVisible({ timeout: 90000 });
      expect(external.length).toBe(first);
      expect(issues).toEqual([]);
      console.log("Cached restart verified");
    });
  }
}
