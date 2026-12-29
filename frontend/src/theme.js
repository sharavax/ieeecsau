import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const root = document.documentElement, listeners = new Set();
const get = () => root.dataset.theme;
const apply = (theme) => { root.dataset.theme = theme; flushSync(() => listeners.forEach((f) => f())); };

// Follow the device until the visitor picks a theme.
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch { /* storage is blocked */ }
  if (!saved) apply(e.matches ? "dark" : "light");
});

/** Switches theme. The new one spreads out in a circle from x, y where the browser supports it. */
export function setTheme(theme, x = innerWidth / 2, y = innerHeight / 2) {
  if (theme === get()) return;
  try { localStorage.setItem("theme", theme); } catch { /* lasts until the page closes */ }
  if (!document.startViewTransition) return apply(theme);
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(() => apply(theme)).ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
    { duration: 650, easing: "cubic-bezier(.4, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" }
  )).catch(() => { /* skipped by the browser: the theme has still changed */ });
}
export const useTheme = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, get);
