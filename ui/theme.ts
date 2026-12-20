export const themeKey = "trace:v1:theme";
const query = "(prefers-color-scheme: dark)";
export function themePreference() {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return matchMedia(query).matches ? "dark" : "light";
}
export function observePreference(update: () => void) {
  const media = matchMedia(query);
  function sync(event: StorageEvent) {
    if (event.key === themeKey || event.key === null) update();
  }
  media.addEventListener("change", update);
  window.addEventListener("storage", sync);
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener("storage", sync);
  };
}
// Resolve the preference before the first paint, including when storage is blocked.
export const themeInit = `(() => {
  const root = document.documentElement;
  const key = "${themeKey}";
  let value;
  try { value = localStorage.getItem(key); } catch {}
  root.dataset.theme = value === "dark" || value === "light"
    ? value : matchMedia("${query}").matches ? "dark" : "light";

  // The case header can be visible and clickable before React loads.
  function earlyClick(e) {
    if (!e.target.closest?.("[data-theme-boot]")) return;
    e.stopPropagation();
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem(key, next); }
    catch { root.dataset.sessionTheme = next; }
  }
  document.addEventListener("click", earlyClick, true);
  window.addEventListener("trace-theme-ready", () => {
    document.removeEventListener("click", earlyClick, true);
  }, { once: true });
})()`;
