import { chromium, expect } from "@playwright/test";
const origin = process.env.TRACE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.setDefaultTimeout(90000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      url.protocol.startsWith("http") &&
      (url.origin !== origin ||
        (request.method() !== "GET" && url.pathname !== "/api/demo/draft") ||
        decodeURIComponent(url.href).includes("sleepProbe") ||
        request.postData()?.includes("sleepProbe"))
    )
      errors.push(url.pathname);
  });
  const panel = page.getByRole("dialog");
  const press = async (name) => {
    const target = (await panel.count()) ? panel : page;
    await target.getByRole("button", { name, exact: true }).click();
  };
  const wait = async (text) => {
    await expect(panel).toContainText(text, { timeout: 90000 });
    await expect(panel.getByRole("alert")).toHaveCount(0);
  };
  await page.goto(origin);
  await page.getByText("Demo AI", { exact: true }).waitFor({ timeout: 8000 });
  await press("Ask AI");
  await press("Use local AI");
  await wait("Qwen3 · 1.7B · Local AI");
  await panel
    .getByRole("textbox")
    .fill("Which sleep details are missing? (sleepProbe)");
  await press("Ask");
  await wait("AI response");
  console.log(
    "Question answered",
    (await panel.innerText()).split("AI response").at(-1).slice(0, 200),
  );
  await press("Ask a follow-up");
  await panel.getByRole("textbox").fill("How often?");
  await press("Ask");
  await wait("AI response");
  await press("Rewrite with AI");
  await panel
    .getByRole("textbox")
    .fill(
      "Include falling asleep and the number of awakenings in a single sentence.",
    );
  await press("Suggest revision");
  await wait("Proposed changes");
  console.log("Revision", await panel.locator("ins").allTextContents());
  await press("Discard");
  await press("Second review");
  await press("Start review");
  await wait("Only Fridays");
  console.log("Checked", await panel.locator("section").count());
  await press("Close");
  await press("Generate draft");
  await press("Generate draft");
  await wait("Use draft");
  await wait(/Fridays?/i);
  console.log(
    "Draft",
    (await panel.innerText()).split("Draft for review").at(-1).slice(0, 650),
  );
  await press("Discard");
  await page.getByRole("option", { name: /Jamie/ }).click();
  await press("RU");
  await press("Уточнить с ИИ");
  await panel.getByRole("radio", { name: /03:02/ }).check();
  await press("Предложить правку");
  await wait("Предложенные изменения");
  console.log("Clarification", await panel.locator("ins").allTextContents());
  await expect(panel.locator("ins")).toContainText(/дневн|днём|днем|день/);
  await press("Применить");
  await page.getByText("Предложение ИИ · одобрено врачом").waitFor();
  expect(errors).toEqual([]);
  console.log("All five local model interactions passed");
} finally {
  await browser.close();
}
