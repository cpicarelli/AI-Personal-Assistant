"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import {
  applyTheme,
  getCurrentTheme,
  getStoredTheme,
  getSystemTheme,
  persistTheme,
  THEME_STORAGE_KEY,
  type Theme,
} from "@/lib/theme";

function useTheme() {
  // null until mounted: the visual state is driven by CSS on [data-theme],
  // so server and client markup match and there is no flash.
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(getCurrentTheme());

    // Keep every toggle instance in sync with the <html> attribute.
    const observer = new MutationObserver(() => setTheme(getCurrentTheme()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    // Follow the OS preference while the user has not picked a theme.
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      if (!getStoredTheme()) applyTheme(getSystemTheme());
    };
    media.addEventListener("change", onSystemChange);

    // Sync across tabs.
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) applyTheme(getStoredTheme() ?? getSystemTheme());
    };
    window.addEventListener("storage", onStorage);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = () => {
    const next: Theme = getCurrentTheme() === "dark" ? "light" : "dark";
    applyTheme(next);
    persistTheme(next);
  };

  return { theme, toggle };
}

interface ThemeToggleProps {
  /** "full" = row with label + switch (sidebar); "compact" = icon button (mobile header). */
  variant?: "full" | "compact";
  className?: string;
}

export function ThemeToggle({ variant = "full", className = "" }: ThemeToggleProps) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  const label =
    theme === null ? "Cambia tema" : isDark ? "Attiva tema chiaro" : "Attiva tema scuro";

  const icons = (
    <span className="theme-icons" aria-hidden="true">
      <Sun className="theme-icon theme-icon-sun" strokeWidth={2} />
      <Moon className="theme-icon theme-icon-moon" strokeWidth={2} />
    </span>
  );

  if (variant === "compact") {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={label}
        title={label}
        onClick={toggle}
        className={`theme-toggle-compact ${className}`}
      >
        {icons}
      </button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={label}
      title={label}
      onClick={toggle}
      className={`theme-toggle-full ${className}`}
    >
      <span className="theme-toggle-text">
        <span className="theme-label-light">Tema chiaro</span>
        <span className="theme-label-dark">Tema scuro</span>
      </span>
      <span className="theme-track" aria-hidden="true">
        <span className="theme-knob">{icons}</span>
      </span>
    </button>
  );
}
