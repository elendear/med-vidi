import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";
import { observePreference, themePreference } from "../ui/theme";

function refreshTheme() {
  const base = themePreference();
  const dark = base === "dark";
  const action = dark ? "#ededed" : "#292929";
  addons.setConfig({
    theme: create({
      base,
      brandTitle: "Trace · Review system",
      brandUrl: "./?path=/docs/foundations-overview--docs",
      brandTarget: "_self",
      colorPrimary: action,
      colorSecondary: dark ? "#999999" : action,
      barSelectedColor: action,
      appBg: dark ? "#171717" : "#fafafa",
      appContentBg: dark ? "#202020" : "#ffffff",
      barBg: dark ? "#1b1b1b" : "#ffffff",
      appBorderColor: dark ? "#3c3c3c" : "#dedede",
      textColor: dark ? "#ededed" : "#242424",
      inputBorder: dark ? "#929292" : "#808080",
      appBorderRadius: 5,
    }),
    initialActivePanel: "storybook/interactions/panel",
    showPanel: false,
  });
}
refreshTheme();
observePreference(refreshTheme);
