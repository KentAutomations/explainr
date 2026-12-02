"use client";

// Applies the light/dark theme from Settings to the page.

import { useEffect } from "react";
import { useSettings } from "@/lib/storage";

export default function ThemeApplier() {
  const { theme } = useSettings();

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved = theme === "system" ? (media.matches ? "dark" : "light") : theme;
      document.documentElement.dataset.theme = resolved;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  return null;
}
