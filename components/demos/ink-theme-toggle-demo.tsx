"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

import {
  InkThemeProvider,
  InkThemeToggle,
  useInkTheme,
} from "@/registry/new-york/ink-theme-toggle";
import type { InkTheme } from "@/registry/new-york/ink-theme-toggle";

const InkThemeDemoSurface = () => {
  const { ready, setTheme, theme } = useInkTheme();
  const { resolvedTheme, setTheme: setNextTheme } = useTheme();
  const lastInkTheme = useRef<InkTheme>(theme);
  const lastNextTheme = useRef(resolvedTheme);

  useEffect(() => {
    if (!(ready && resolvedTheme)) {
      return;
    }

    const inkChanged = theme !== lastInkTheme.current;
    const nextChanged = resolvedTheme !== lastNextTheme.current;
    lastInkTheme.current = theme;
    lastNextTheme.current = resolvedTheme;

    if (inkChanged && resolvedTheme !== theme) {
      setNextTheme(theme);
      return;
    }

    if (nextChanged && resolvedTheme !== theme) {
      setTheme(resolvedTheme === "dark" ? "dark" : "light");
    }
  }, [ready, resolvedTheme, setNextTheme, setTheme, theme]);

  return (
    <div className="mat-panel flex w-full max-w-md flex-col gap-5 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[var(--int-ink)]">
          Liquid ink theme transition
        </p>
        <p className="text-xs leading-relaxed text-[var(--int-ink-2)]">
          Floods the page with ribbons of ink from the button.
        </p>
      </div>
      <InkThemeToggle
        showLabel
        className="shrink-0 self-start border border-[var(--int-hairline)] bg-[var(--int-btn-1)] text-[var(--int-ink)] shadow-[var(--int-shadow-cap)] sm:self-auto"
      />
    </div>
  );
};

const InkThemeDemoMount = ({ initialTheme }: { initialTheme: InkTheme }) => (
  <InkThemeProvider defaultTheme={initialTheme} persist={false}>
    <InkThemeDemoSurface />
  </InkThemeProvider>
);

export const InkThemeToggleDemo = () => {
  const { resolvedTheme } = useTheme();
  const [initialTheme, setInitialTheme] = useState<InkTheme | null>(null);

  useEffect(() => {
    if (resolvedTheme && !initialTheme) {
      setInitialTheme(resolvedTheme === "dark" ? "dark" : "light");
    }
  }, [initialTheme, resolvedTheme]);

  if (!initialTheme) {
    return <div aria-hidden="true" className="h-24 w-full" />;
  }

  return <InkThemeDemoMount initialTheme={initialTheme} />;
};
