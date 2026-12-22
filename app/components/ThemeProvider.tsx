"use client";

import { useEffect } from "react";
import { getTheme } from "@/lib/storage";

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme = getTheme();
      const dark = theme === "dark" || (theme === "system" && media.matches);
      document.documentElement.classList.toggle("dark", dark);
      document.documentElement.style.colorScheme = dark ? "dark" : "light";
    };

    apply();
    media.addEventListener?.("change", apply);
    window.addEventListener("storage", apply);
    window.addEventListener("azkar:theme-change", apply);

    return () => {
      media.removeEventListener?.("change", apply);
      window.removeEventListener("storage", apply);
      window.removeEventListener("azkar:theme-change", apply);
    };
  }, []);

  return <>{children}</>;
}
