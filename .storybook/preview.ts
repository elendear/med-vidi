import "../app/globals.css";
import "./docs.css";
import { themePreference } from "../ui/theme";
if (typeof document !== "undefined")
  document.documentElement.dataset.theme = themePreference();

export const parameters = {
  layout: "fullscreen",
  options: {
    panelPosition: "bottom",
    showPanel: false,
  },
  controls: { disable: true },
  docs: { story: { inline: false, height: "840px" } },
};
