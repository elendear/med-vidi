import { test, expect } from "@playwright/test";

for (const preference of ["no-preference", "reduce"] as const) {
  test(
    "in-place feedback for selection and language · " + preference,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: preference });
      await page.goto("/");
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await expect(button("Next unreviewed")).toBeEnabled();
      // Read the animation on the same frame as the committed selection.
      const transition = async (name: string, selector: string) =>
        button(name).evaluate(async (el, target) => {
          (el as HTMLButtonElement).click();
          await new Promise(requestAnimationFrame);
          const animations =
            document.querySelector(target)?.getAnimations() ?? [];
          return animations.some(
            (a) =>
              a.effect instanceof KeyframeEffect &&
              a.effect.getKeyframes().some((k) => k.opacity),
          );
        }, selector);
      expect(await transition("Next unreviewed", "li[data-active=true]")).toBe(
        preference === "no-preference",
      );
      await expect(page.locator("li[data-active=true]")).toBeFocused();
      expect(await transition("RU", "[data-trace-workspace]")).toBe(
        preference === "no-preference",
      );
      await expect(button("RU")).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("link", { name: "О проекте" }).click();
      await expect(page.locator("main[lang=ru]")).toBeVisible();
      expect(await transition("EN", "main[lang=en]")).toBe(
        preference === "no-preference",
      );
    },
  );
}
