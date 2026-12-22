"use client";

import { useEffect, useState } from "react";
import { BookIcon, CheckIcon, MoonIcon, SettingsIcon, SunIcon } from "../components/Icons";
import { getFontScale, getTheme, setFontScale, setTheme } from "@/lib/storage";

type Theme = "system" | "light" | "dark";

const MIN_SCALE = 0.85;
const MAX_SCALE = 1.3;
const STEP = 0.05;

export default function SettingsPage() {
  const [theme, setThemeState] = useState<Theme>("system");
  const [scale, setScale] = useState(1);

  useEffect(() => {
    setThemeState(getTheme());
    setScale(getFontScale());
  }, []);

  function applyTheme(nextTheme: Theme) {
    setThemeState(nextTheme);
    setTheme(nextTheme);
    const dark = nextTheme === "dark" || (
      nextTheme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches
    );
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    window.dispatchEvent(new Event("azkar:theme-change"));
  }

  function applyScale(nextScale: number) {
    const clamped = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(nextScale.toFixed(2))));
    setScale(clamped);
    setFontScale(clamped);
  }

  const progress = ((scale - MIN_SCALE) / (MAX_SCALE - MIN_SCALE)) * 100;

  return (
    <div className="container-mobile pb-10 pt-8 sm:pt-12">
      <header className="mb-8">
        <div className="mb-2 flex items-center gap-3 text-[var(--primary)]"><SettingsIcon size={24} /><span className="text-sm font-semibold">تخصيص التجربة</span></div>
        <h1 className="text-3xl font-bold">الإعدادات</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">اختَر المظهر وحجم الخط المناسب لك. التغييرات تُحفظ تلقائيًا على جهازك.</p>
      </header>

      <div className="space-y-4">
        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div><h2 className="font-semibold">المظهر</h2><p className="mt-1 text-xs text-[var(--muted)]">يتزامن خيار النظام مع مظهر جهازك</p></div>
            <MoonIcon size={20} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(["system", "light", "dark"] as Theme[]).map((option) => {
              const active = theme === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => applyTheme(option)}
                  aria-pressed={active}
                  className={`focus-ring flex flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-3 text-sm transition ${active ? "bg-[var(--surface-soft)] font-semibold text-[var(--primary)]" : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"}`}
                  style={{ borderColor: active ? "var(--primary)" : "var(--border)" }}
                >
                  {option === "system" ? <SettingsIcon size={19} /> : option === "light" ? <SunIcon size={19} /> : <MoonIcon size={19} />}
                  {option === "system" ? "النظام" : option === "light" ? "فاتح" : "داكن"}
                  {active && <CheckIcon size={14} />}
                </button>
              );
            })}
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">حجم خط القراءة</h2><p className="mt-1 text-xs text-[var(--muted)]">اختر حجمًا مريحًا لقراءة النصوص المشكولة</p></div><span className="text-sm font-semibold text-[var(--primary)]" dir="ltr">{Math.round(scale * 100)}%</span></div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => applyScale(scale - STEP)} disabled={scale <= MIN_SCALE} className="focus-ring rounded-2xl border px-4 py-3 text-sm font-semibold disabled:opacity-30" style={{ borderColor: "var(--border)" }}>A−</button>
            <div className="h-2 flex-1 overflow-hidden rounded-full progress-track"><div className="progress-fill h-full rounded-full" style={{ width: `${progress}%` }} /></div>
            <button type="button" onClick={() => applyScale(scale + STEP)} disabled={scale >= MAX_SCALE} className="focus-ring rounded-2xl border px-4 py-3 text-sm font-semibold disabled:opacity-30" style={{ borderColor: "var(--border)" }}>A+</button>
          </div>
          <div className="soft mt-5 rounded-2xl p-4">
            <p className="mb-2 text-xs text-[var(--muted)]">معاينة</p>
            <p className="dhikr-text text-center leading-[2.2]" style={{ fontSize: `${24 * scale}px` }}>سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ</p>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="soft rounded-2xl p-3 text-[var(--primary)]"><BookIcon /></div>
            <div>
              <h2 className="font-semibold">عن أذكار</h2>
              <p className="mt-1 text-sm leading-7 text-[var(--muted)]">تطبيق خفيف لقراءة أذكار الصباح والمساء. تقدمك ومفضلتك وإعداداتك محفوظة محليًا على هذا الجهاز، ولا تحتاج إلى حساب أو اتصال بقاعدة بيانات.</p>
              <p className="mt-4 text-xs text-[var(--muted)]">الإصدار 0.2.0</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
