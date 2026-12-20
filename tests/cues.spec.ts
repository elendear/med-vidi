import { test, expect } from "@playwright/test";

test("draft and transcript share one bounded player, with language-specific audio", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      document.body.dataset.cue = JSON.stringify(args);
      return original.apply(this, args);
    };
  });
  await page.goto("/");
  const source = page.getByRole("button", { name: "Open source 04:32" });
  await source.click();
  const linked = page.locator('[data-cue="alex-s4"][data-playback="playing"]');
  await expect(linked).toHaveCount(2);
  await expect(page.locator("body")).toHaveAttribute(
    "data-cue",
    JSON.stringify([0, 8.14, 13.71 - 8.14]),
  );
  for (const button of await linked.all()) {
    const colors = await button.evaluate((el) => [
      getComputedStyle(el).color,
      getComputedStyle(el).backgroundColor,
    ]);
    expect(colors[0]).not.toBe(colors[1]);
  }
  await page.getByRole("button", { name: "Stop playback 04:32" }).click();
  await expect(linked).toHaveCount(0);
  await page.getByRole("button", { name: "Play excerpt 01:56" }).press("Enter");
  await expect(page.locator('[data-playback="playing"]')).toHaveCount(1);
  await page.getByRole("button", { name: "Open source 06:15" }).click();
  await expect(
    page.locator('[data-cue="alex-s6"][data-playback="playing"]'),
  ).toHaveCount(2);
  await expect(page.locator("[data-playback]")).toHaveCount(0, {
    timeout: 5000,
  });
  await page.getByRole("button", { name: "RU", exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Открыть источник 04:32" }).click();
  await expect(
    page.getByRole("dialog").locator('[data-playback="playing"]'),
  ).toHaveCount(1);
  await expect(page.locator("body")).toHaveAttribute(
    "data-cue",
    JSON.stringify([0, 8.91, 14.95 - 8.91]),
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-playback]")).toHaveCount(0);
});
test("audio failure can be retried without losing the text or prior note link", async ({
  page,
}) => {
  await page.route("**/clips/jamie-en.wav", (r) => r.abort(), { times: 1 });
  await page.goto("/");
  await page.getByRole("option", { name: /Jamie/ }).click();
  const prior = page.getByRole("button", { name: /Open source Prior note/ });
  await expect(prior).not.toHaveAttribute("data-cue");
  const button = page.getByRole("button", { name: "Open source 03:02" });
  await button.click();
  await expect(button).toHaveAttribute("data-playback", "failed");
  await expect(
    page.getByText("I switched to days last Monday.").last(),
  ).toBeVisible();
  await button.click();
  await expect(button).toHaveAttribute("data-playback", "playing");
  await page.getByRole("option", { name: /Alex/ }).click();
  await expect(page.locator("[data-playback]")).toHaveCount(0);
});

test("changing statements stops the previous excerpt", async ({ page }) => {
  await page.goto("/");
  const play = page.getByRole("button", { name: "Open source 04:32" });
  await expect(play).toHaveAccessibleDescription("Play excerpt");
  await play.click();
  await expect(play).toHaveAccessibleDescription("Stop playback");
  await page.getByRole("button", { name: "Next unreviewed" }).click();
  await expect(page.locator("li[data-active=true]")).toHaveId("alex-2");
  await expect(page.locator("[data-playback]")).toHaveCount(0);
  await play.click();
  await expect(play).toHaveAttribute("data-playback", "playing");
  await page.getByText("Follow-up in four weeks.", { exact: true }).click();
  await expect(page.locator("[data-playback]")).toHaveCount(0);
});
