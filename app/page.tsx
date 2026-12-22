"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookIcon,
  CheckIcon,
  MoonIcon,
  SearchIcon,
  SettingsIcon,
  StarIcon,
  SunIcon,
} from "./components/Icons";
import { getAdhkar } from "@/lib/adhkar";
import { getProgress, isDailyAzkarComplete } from "@/lib/storage";
import type { AzkarType } from "@/lib/types";

type DailySummary = Record<AzkarType, { done: number; complete: boolean }>;

function calculateDone(type: AzkarType) {
  const items = getAdhkar(type);
  const progress = getProgress(type);
  return items.reduce(
    (sum, item) => sum + Math.min(progress[item.id] ?? 0, item.repetitions),
    0,
  );
}

export default function Home() {
  const morning = getAdhkar("morning");
  const evening = getAdhkar("evening");
  const [summary, setSummary] = useState<DailySummary>({
    morning: { done: 0, complete: false },
    evening: { done: 0, complete: false },
  });

  const refreshProgress = useCallback(() => {
    setSummary({
      morning: {
        done: calculateDone("morning"),
        complete: isDailyAzkarComplete("morning"),
      },
      evening: {
        done: calculateDone("evening"),
        complete: isDailyAzkarComplete("evening"),
      },
    });
  }, []);

  useEffect(() => {
    refreshProgress();
    window.addEventListener("focus", refreshProgress);
    window.addEventListener("azkar:progress-change", refreshProgress);
    window.addEventListener("storage", refreshProgress);
    return () => {
      window.removeEventListener("focus", refreshProgress);
      window.removeEventListener("azkar:progress-change", refreshProgress);
      window.removeEventListener("storage", refreshProgress);
    };
  }, [refreshProgress]);

  const morningTotal = useMemo(
    () => morning.reduce((sum, item) => sum + item.repetitions, 0),
    [morning],
  );
  const eveningTotal = useMemo(
    () => evening.reduce((sum, item) => sum + item.repetitions, 0),
    [evening],
  );

  const morningComplete = summary.morning.complete || summary.morning.done >= morningTotal;
  const eveningComplete = summary.evening.complete || summary.evening.done >= eveningTotal;

  const morningPercent = morningComplete
    ? 100
    : morningTotal > 0
      ? Math.min(100, Math.round((summary.morning.done / morningTotal) * 100))
      : 0;
  const eveningPercent = eveningComplete
    ? 100
    : eveningTotal > 0
      ? Math.min(100, Math.round((summary.evening.done / eveningTotal) * 100))
      : 0;

  const renderStatus = (percent: number, complete: boolean) => {
    if (complete) {
      return <span className="inline-flex items-center gap-2"><CheckIcon size={16} /> أتممت الورد اليوم</span>;
    }
    return percent > 0 ? <>استكمال الورد <span dir="ltr">{percent}%</span></> : "ابدأ الآن";
  };

  return (
    <div className="container-mobile pb-10 pt-8 sm:pt-12">
      <header className="mb-8 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 flex items-center gap-2 text-sm text-[var(--muted)]">
            <span>السلام عليكم</span>
            <span aria-hidden="true">🌿</span>
          </p>
          <h1 className="text-3xl font-bold leading-[1.45] tracking-tight sm:text-4xl">
            خذ دقائق من يومك
            <br />
            مع ذكر الله
          </h1>
          <p className="mt-3 max-w-md text-sm leading-7 text-[var(--muted)]">
            وردك اليومي بين يديك، بهدوء وبأقل عدد ممكن من الخطوات.
          </p>
        </div>
        <Link
          href="/settings"
          className="focus-ring shrink-0 rounded-2xl border p-3 text-[var(--muted)] transition hover:bg-[var(--surface-soft)]"
          style={{ borderColor: "var(--border)" }}
          aria-label="الإعدادات"
        >
          <SettingsIcon />
        </Link>
      </header>

      <section className="card mb-8 overflow-hidden p-5 sm:p-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="mb-1 text-sm text-[var(--muted)]">وردك اليومي</p>
            <h2 className="text-xl font-semibold">ابدأ من حيث أنت</h2>
          </div>
          <div className="soft flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[var(--primary)]" aria-hidden="true">
            <BookIcon size={23} />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href={`/reading/morning${morningComplete ? "?restart=1" : ""}`}
            className="focus-ring group rounded-3xl bg-[var(--primary)] p-5 text-white transition duration-200 hover:-translate-y-0.5 hover:opacity-95"
          >
            <div className="mb-7 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10"><SunIcon size={22} /></div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs">الصباح</span>
            </div>
            <div className="mb-2 text-xl font-semibold">أذكار الصباح</div>
            <div className="mb-5 text-sm text-white/75">{morning.length} ذكر · {morningTotal} تكرار</div>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-white/90 transition-all duration-500" style={{ width: `${morningPercent}%` }} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{renderStatus(morningPercent, morningComplete)}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 transition-transform duration-200 group-hover:-translate-x-1" aria-hidden="true">
                <ArrowLeft size={19} />
              </span>
            </div>
          </Link>

          <Link
            href={`/reading/evening${eveningComplete ? "?restart=1" : ""}`}
            className="focus-ring group rounded-3xl border p-5 transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--surface-soft)]"
            style={{ borderColor: "var(--border)" }}
          >
            <div className="mb-7 flex items-center justify-between">
              <div className="soft flex h-11 w-11 items-center justify-center rounded-2xl text-[var(--primary)]"><MoonIcon size={22} /></div>
              <span className="soft rounded-full px-3 py-1 text-xs text-[var(--muted)]">المساء</span>
            </div>
            <div className="mb-2 text-xl font-semibold">أذكار المساء</div>
            <div className="mb-5 text-sm text-[var(--muted)]">{evening.length} ذكر · {eveningTotal} تكرار</div>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-[var(--surface-soft)]">
              <div className="h-full rounded-full bg-[var(--primary)] transition-all duration-500" style={{ width: `${eveningPercent}%` }} />
            </div>
            <div className="flex items-center justify-between text-[var(--primary)]">
              <span className="text-sm font-semibold">{renderStatus(eveningPercent, eveningComplete)}</span>
              <span className="soft flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-200 group-hover:-translate-x-1" aria-hidden="true">
                <ArrowLeft size={19} />
              </span>
            </div>
          </Link>
        </div>
      </section>

      <section className="mb-8">
        <div className="mb-3">
          <h2 className="text-lg font-semibold">وصول سريع</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">كل اللي تحتاجه في خطوة واحدة</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/search" className="focus-ring card group p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--surface-soft)]">
            <div className="soft flex h-10 w-10 items-center justify-center rounded-2xl text-[var(--primary)]"><SearchIcon size={20} /></div>
            <div className="mt-4 font-semibold">ابحث عن ذكر</div>
            <div className="mt-1 text-sm leading-6 text-[var(--muted)]">اعثر على الذكر بكلمة أو عبارة</div>
            <div className="mt-4 text-[var(--primary)]"><ArrowLeft size={17} /></div>
          </Link>
          <Link href="/favorites" className="focus-ring card group p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-[var(--surface-soft)]">
            <div className="soft flex h-10 w-10 items-center justify-center rounded-2xl text-[var(--primary)]"><StarIcon size={20} /></div>
            <div className="mt-4 font-semibold">المفضلة</div>
            <div className="mt-1 text-sm leading-6 text-[var(--muted)]">ارجع لأذكارك المحفوظة</div>
            <div className="mt-4 text-[var(--primary)]"><ArrowLeft size={17} /></div>
          </Link>
        </div>
      </section>

      <section className="card overflow-hidden p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="soft flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[var(--primary)]"><BookIcon size={20} /></div>
          <div>
            <p className="mb-1 text-sm text-[var(--muted)]">فكرة أذكار</p>
            <p className="leading-8">
              تجربة هادئة تساعدك على قراءة أذكارك بسهولة، مع حفظ تقدمك ومفضلاتك وإعداداتك على جهازك بدون إنشاء حساب.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
