"use client";
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useLanguage } from "./language";
import { themeKey, themePreference, observePreference } from "./theme";
import s from "./theme.module.css";

const event = "trace-theme";
let temporary: string | undefined;
function subscribe(refresh: () => void) {
  const { dataset } = document.documentElement;
  if (dataset.sessionTheme) {
    temporary = dataset.sessionTheme;
    delete dataset.sessionTheme;
  }
  window.dispatchEvent(new Event("trace-theme-ready"));
  const sync = () => {
    document.documentElement.dataset.theme = temporary ?? themePreference();
    refresh();
  };
  const stop = observePreference(sync);
  // A page restored from the back/forward cache may have missed storage events.
  window.addEventListener("pageshow", sync);
  window.addEventListener(event, refresh);
  return () => {
    stop();
    window.removeEventListener("pageshow", sync);
    window.removeEventListener(event, refresh);
  };
}
function apply(dark: boolean) {
  const value = dark ? "dark" : "light";
  document.documentElement.dataset.theme = value;
  try {
    localStorage.setItem(themeKey, value);
    temporary = undefined;
  } catch {
    temporary = value;
  }
  window.dispatchEvent(new Event(event));
}
const isDark = () => document.documentElement.dataset.theme === "dark";
function useAppearance() {
  return useSyncExternalStore<boolean | null>(subscribe, isDark, () => null);
}
export function useDarkTheme() {
  return useAppearance() ?? false;
}
type Props = { dark: boolean; onChange: (dark: boolean) => void };
export function ThemeSwitch(props?: Partial<Props>) {
  const active = useAppearance();
  const dark = props?.dark ?? active;
  const { t } = useLanguage();
  const lightLabel = t("Switch to light theme", "Включить светлую тему");
  const darkLabel = t("Switch to dark theme", "Включить тёмную тему");
  const label = dark === null ? undefined : dark ? lightLabel : darkLabel;
  return (
    <button
      type="button"
      className={s.toggle}
      data-theme-boot={dark === null ? "" : undefined}
      aria-label={label}
      title={label}
      onClick={() =>
        props?.onChange ? props.onChange(!dark) : apply(!isDark())
      }
    >
      {dark === null ? (
        <>
          <span className={s.sun} title={lightLabel}>
            <Sun aria-hidden size={16} />
            <span>{lightLabel}</span>
          </span>
          <span className={s.moon} title={darkLabel}>
            <Moon aria-hidden size={16} />
            <span>{darkLabel}</span>
          </span>
        </>
      ) : dark ? (
        <Sun aria-hidden size={16} />
      ) : (
        <Moon aria-hidden size={16} />
      )}
    </button>
  );
}
