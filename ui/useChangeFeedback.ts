"use client";
import { useLayoutEffect, useRef } from "react";

// Keep the new text readable immediately. Never replay on initial render or typing.
export function useChangeFeedback<T extends HTMLElement>(
  value: string | boolean | undefined,
  scope?: string,
) {
  const ref = useRef<T>(null);
  const previous = useRef(value);
  useLayoutEffect(() => {
    const changed = previous.current !== value;
    previous.current = value;
    if (!changed || value === undefined || !ref.current) return;
    const target = scope
      ? ref.current.closest<HTMLElement>(scope)
      : ref.current;
    if (
      !target ||
      target.closest('[data-static="true"], [data-keyboard="true"]') ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const duration = parseFloat(
      getComputedStyle(target).getPropertyValue("--trace-quick"),
    );
    if (!duration) return;
    const animation = target.animate(
      { opacity: [scope ? 0.94 : 0.9, 1] },
      { duration, easing: "cubic-bezier(0.23,1,0.32,1)" },
    );
    return () => animation.cancel();
  }, [scope, value]);
  return ref;
}
