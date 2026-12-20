import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
export async function checkDoc(page, id, entries, errors) {
  const key = id.split("--")[0];
  const title = entries[id].title.split("/")[1];
  const component = key.startsWith("components-");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = async (name) => button(name).click();
  const visible = async (text) =>
    expect(page.getByText(text, { exact: true }).first()).toBeVisible();
  await expect(
    page.getByRole("heading", {
      level: 1,
      name:
        title === "Overview"
          ? "Foundations"
          : key.startsWith("review-")
            ? "Component index"
            : title,
      exact: true,
    }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const links = await page
    .locator("main a")
    .evaluateAll((anchors) =>
      anchors.map((a) => new URL(a.href).searchParams.get("path")),
    );
  for (const path of links)
    expect(entries[path.split("/").pop()]).toBeDefined();
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    ),
  );
  const report = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  for (const v of report.violations)
    errors.push([key, v.id, v.nodes[0].target, v.nodes[0].failureSummary]);
  await page.screenshot({
    path: "test-results/" + key + ".png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 320, height: 760 });
  const check = async () => {
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      errors.push([
        key,
        "overflow",
        await page.evaluate(() =>
          [...document.querySelectorAll("main *")]
            .filter((n) => n.getBoundingClientRect().right > innerWidth + 3)
            .map((n) => n.className)
            .slice(0, 4),
        ),
      ]);
  };
  await check();
  if (component) {
    await visible("Props");
    const choices = page
      .getByRole("group", { name: "Example state" })
      .getByRole("button");
    const heights = [];
    for (const b of await choices.all()) {
      if (title === "SourceLink")
        heights.push(
          (
            await page
              .locator('[aria-label="Interactive example"]')
              .boundingBox()
          ).height,
        );
      await b.click();
      await expect(b).toHaveAttribute("aria-pressed", "true");
      await check();
    }
    if (title === "SourceLink") expect(new Set(heights).size).toBe(1);
    await click("Reset example");
    await expect(choices.first()).toHaveAttribute("aria-pressed", "true");
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  if (key.startsWith("review-")) return;
  if (["Assistant", "AITools", "LanguageSwitch"].includes(title)) {
    if (title === "LanguageSwitch") await click("Decision");
    const quote =
      "I still wake up twice most nights. Falling asleep is easier, though.";
    for (const action of ["Open source", "Open source 04:32"]) {
      await click(action);
      await visible(quote);
      await expect(button("Accept")).toBeVisible();
      await click("Reset example");
      if (title === "LanguageSwitch") await click("Decision");
    }
    await click("Reset example");
  }
  switch (title) {
    case "Assistant":
      await click("Launch assistant");
      const question = button("Why this wording?");
      await question.hover();
      await expect(question).toHaveCSS("padding-inline-start", "12px");
      await expect(question).toHaveCSS("padding-inline-end", "12px");
      await click("Check against transcript");
      await visible("AI response");
      await click("Rewrite with AI");
      await click("Suggest revision");
      await click("Apply changes");
      await visible("AI suggestion · approved");
      break;
    case "AITools":
      await click("Generate draft");
      await click("Close");
      await click("No source");
      await visible("Ask AI");
      await expect(button("Rewrite")).toHaveCount(0);
      break;
    case "ThemeSwitch":
      await page
        .getByRole("region", { name: "Interactive example" })
        .getByRole("button", { name: "Switch to light theme" })
        .click();
      await visible("Light appearance");
      break;
    case "ReviewHelp": {
      for (const [state, title] of [
        ["Wording", "Check wording"],
        ["Missing evidence", "No source found"],
        ["Conflict", "Conflicting sources"],
        ["Failed draft", "Draft unavailable"],
        ["Preview", "Before finalizing"],
      ]) {
        await click(state);
        await click("Help and shortcuts");
        const dialog = page.getByRole("dialog");
        await expect(
          dialog.getByRole("heading", { name: title }),
        ).toBeVisible();
        await dialog.getByText("Recording and privacy").click();
        await expect(dialog).toContainText("closing the tab");
        await page.keyboard.press("Escape");
        await expect(button("Help and shortcuts")).toBeFocused();
      }
      break;
    }
    case "LanguageSwitch":
      await click("RU");
      await visible(
        "Я всё ещё просыпаюсь дважды почти каждую ночь. Но засыпать стало легче.",
      );
      await click("EN");
      break;
    case "Color":
      await visible("8.77:1 contrast");
      await click("Switch to dark theme");
      await visible("10.72:1 contrast");
      await visible("10.87:1 contrast");
      await visible("6.52:1 rule");
      await click("Switch to light theme");
      await visible("13.47:1 contrast");
      await visible("14.40:1 contrast");
      await visible("4.94:1 rule");
      await page.getByRole("searchbox").fill("#EAF2F8");
      await visible("Linked statement and quote");
      await click("Copy --trace-evidence");
      expect(await page.evaluate(() => window.copied)).toBe(
        "var(--trace-evidence)",
      );
      await page.getByRole("searchbox").fill("#F4B942");
      await visible("Primary action");
      await click("Copy --trace-cta");
      await visible("Copied");
      expect(await page.evaluate(() => window.copied)).toBe("var(--trace-cta)");
      break;
    case "Typography":
      await page.getByRole("searchbox").fill("Sample 06:15");
      await expect(page.getByText("Sample 06:15", { exact: true })).toHaveCount(
        6,
      );
      break;
    case "Spacing and shape":
      await click("32px");
      await visible("Sample gap · 32px");
      break;
    case "Iconography":
      for (const size of [16, 24, 32]) {
        await click(size + " px");
        const selected = button(size + " px");
        await selected.hover();
        const background = await selected.evaluate(
          (el) => getComputedStyle(el).backgroundColor,
        );
        await page.mouse.move(0, 0);
        await expect(selected).toHaveCSS("background-color", background);
        await expect(
          page.locator("main [class*=iconGrid] svg").first(),
        ).toHaveCSS("width", size + "px");
      }
      await page.getByRole("searchbox").fill("Missing source");
      await visible("Unlink");
      break;
    case "Motion":
      await click("Next unreviewed");
      await visible("Follow-up in four weeks.");
      await click("Reduced");
      await click("Exclude");
      await expect(page.getByRole("progressbar")).toHaveAttribute("value", "4");
      await click("Replay");
      await expect(page.getByRole("progressbar")).toHaveAttribute("value", "3");
      break;
    case "ReviewItem":
    case "Interaction states":
      await click("Open source 04:32");
      await visible("Opened");
      await click("Edit");
      await page.getByRole("textbox").fill("New wording.");
      await click("Save changes");
      await visible("edited");
      await click("Undo");
      await visible("pending");
      break;
    case "SourceLink": {
      const area = page.locator('[aria-label="Interactive example"]');
      const height = (await area.boundingBox()).height;
      for (const name of ["Prior note", "Conflict", "Transcript"]) {
        await click(name);
        expect((await area.boundingBox()).height).toBe(height);
      }
      await click("Open source 04:32");
      await expect(button("Open source 04:32")).toHaveAttribute(
        "data-playback",
        "playing",
      );
      await click("Return to statement");
      await expect(button("Open source 04:32")).toBeFocused();
      break;
    }
    case "SelectField": {
      const field = page.getByRole("combobox", { name: "Spoken language" });
      await field.click();
      await page.getByRole("option", { name: "Русский" }).click();
      await expect(field).toHaveText("Русский");
      await field.press("Space");
      await page.keyboard.press("Escape");
      await expect(field).toBeFocused();
      break;
    }
    case "Recording":
      await click("Recording");
      await page
        .getByRole("textbox", { name: "Annotation" })
        .fill("Check this phrase");
      await click("Add annotation");
      await visible("Check this phrase");
      await click("Close");
      break;
    case "EvidencePanel":
      await page.getByRole("tab", { name: "Prior note" }).click();
      await click("Search transcript");
      await page.getByRole("textbox").fill("zzzzz");
      await visible("No matching passages.");
      break;
    case "DecisionBar":
      await click("Open source");
      await click("Accept");
      await expect(button("Cancel")).toBeFocused();
      await page.keyboard.press("Escape");
      await click("Missing source");
      await expect(button("Accept")).toHaveCount(0);
      break;
    case "ReviewProgress":
      await click("Next unreviewed");
      await visible("Follow-up in four weeks.");
      await click("Accept");
      await click("Preview note");
      await visible("Reviewed note");
      break;
    case "Preview":
      await expect(button("Finalize demo note")).toBeDisabled();
      await click("Complete");
      await click("Finalize demo note");
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Finalize demo note" })
        .click();
      await visible("Finalized · Read-only demo");
      break;
    case "ChangeHistory":
      await click("Undo last change");
      await visible("Undid change");
      break;
    case "VisitQueue":
      await page.getByRole("listbox").press("ArrowDown");
      await visible("Alex Morgan, 34");
      await page.keyboard.press("Enter");
      await visible("Jamie Lee, 40");
      break;
    case "Sheet":
      await click("Open history");
      await expect(
        page.getByRole("dialog").locator("section").first(),
      ).toHaveCSS("text-align", "left");
      await page.keyboard.press("Escape");
      await expect(button("Open history")).toBeFocused();
      await click("Source drawer");
      await click("Open source drawer");
      await expect(page.getByRole("dialog")).toBeVisible();
      await click("Close");
      break;
    case "ConfirmDecision":
      await click("Accept");
      await expect(
        page.getByRole("alertdialog").getByRole("heading"),
      ).toHaveCSS("text-align", "left");
      await expect(page.getByRole("alertdialog").locator("p")).toHaveCSS(
        "text-align",
        "left",
      );
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Keep original" })
        .click();
      await visible("Original wording accepted.");
      break;
    case "ReadNote":
      await click("All excluded");
      await visible("No statements included yet.");
      break;
  }
}
