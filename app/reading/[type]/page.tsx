"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckIcon,
  CopyIcon,
  ShareIcon,
  StarIcon,
} from "../../components/Icons";
import { getAdhkar } from "@/lib/adhkar";
import {
  completeDailyAzkar,
  getFavorites,
  getFontScale,
  getLocalDateKey,
  getProgress,
  restartDailyAzkar,
  setFavorites,
  setFontScale,
  setProgress,
} from "@/lib/storage";
import { copyTextToClipboard, createDhikrStoryImage, downloadBlob } from "@/lib/share";
import type { AzkarType } from "@/lib/types";

const MIN_SCALE = 0.85;
const MAX_SCALE = 1.3;
const STEP = 0.05;
const BASE_FONT_SIZE = 25;

export default function ReadingPage() {
  const params = useParams<{ type: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const rawType = params.type;
  const validType = rawType === "morning" || rawType === "evening";
  const type: AzkarType = validType ? rawType : "morning";
  const items = getAdhkar(type);

  const startParam = search.get("start");
  const requestedStart = startParam === null ? -1 : Number(startParam);
  const hasRequestedStart = Number.isInteger(requestedStart) && requestedStart >= 0 && requestedStart < items.length;
  const shouldRestart = search.get("restart") === "1";
  const restartApplied = useRef(false);
  const activeDate = useRef("");
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const [progress, setProgressState] = useState<Record<string, number>>({});
  const [index, setIndex] = useState(() => (hasRequestedStart ? requestedStart : 0));
  const [count, setCount] = useState(0);
  const [favorites, setFavs] = useState<string[]>([]);
  const [scale, setScale] = useState(1);
  const [doneMessage, setDoneMessage] = useState(false);
  const [showVirtue, setShowVirtue] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [sharing, setSharing] = useState(false);

  const item = items[index];

  useEffect(() => {
    if (!validType) {
      router.replace("/");
      return;
    }

    if (shouldRestart && !restartApplied.current) {
      restartApplied.current = true;
      restartDailyAzkar(type);
      setProgressState({});
      setIndex(0);
      setCount(0);
      window.dispatchEvent(new Event("azkar:progress-change"));
      router.replace(`/reading/${type}`);
    } else {
      const savedProgress = getProgress(type);
      setProgressState(savedProgress);
      if (!hasRequestedStart) {
        const firstIncomplete = items.findIndex((current) => (savedProgress[current.id] ?? 0) < current.repetitions);
        setIndex(firstIncomplete === -1 ? 0 : firstIncomplete);
      }
    }

    setFavs(getFavorites());
    setScale(getFontScale());
  }, [hasRequestedStart, items, router, shouldRestart, type, validType]);

  useEffect(() => {
    activeDate.current = getLocalDateKey();
    const refreshForNewDay = () => {
      const today = getLocalDateKey();
      if (activeDate.current === today) return;
      activeDate.current = today;
      const freshProgress = getProgress(type);
      setProgressState(freshProgress);
      setIndex(0);
      setCount(0);
      setDoneMessage(false);
      window.dispatchEvent(new Event("azkar:progress-change"));
    };

    window.addEventListener("focus", refreshForNewDay);
    document.addEventListener("visibilitychange", refreshForNewDay);
    return () => {
      window.removeEventListener("focus", refreshForNewDay);
      document.removeEventListener("visibilitychange", refreshForNewDay);
    };
  }, [type]);

  useEffect(() => {
    if (!item) return;
    setShowVirtue(false);
    setCount(Math.min(progress[item.id] ?? 0, item.repetitions));
  }, [item?.id, progress]);

  const completedUnits = useMemo(
    () => items.reduce((sum, current) => sum + Math.min(progress[current.id] ?? 0, current.repetitions), 0),
    [items, progress],
  );
  const totalUnits = useMemo(
    () => items.reduce((sum, current) => sum + current.repetitions, 0),
    [items],
  );
  const percent = totalUnits > 0 ? Math.min(100, Math.round((completedUnits / totalUnits) * 100)) : 0;

  if (!validType || !item) return null;

  function announce(message: string) {
    setFeedback(message);
    window.setTimeout(() => setFeedback(""), 2400);
  }

  function toggleFavorite() {
    const next = favorites.includes(item.id)
      ? favorites.filter((id) => id !== item.id)
      : [...favorites, item.id];
    setFavs(next);
    setFavorites(next);
    window.dispatchEvent(new Event("azkar:favorites-change"));
    announce(next.includes(item.id) ? "تمت الإضافة إلى المفضلة" : "تم الحذف من المفضلة");
  }

  function markDone() {
    if (count >= item.repetitions) return;

    const nextCount = Math.min(count + 1, item.repetitions);
    const nextProgress = { ...progress, [item.id]: nextCount };
    setProgressState(nextProgress);

    if (nextCount < item.repetitions) {
      setProgress(type, nextProgress);
      window.dispatchEvent(new Event("azkar:progress-change"));
      setCount(nextCount);
      return;
    }

    const updatedUnits = items.reduce(
      (sum, current) =>
        sum + Math.min(
          current.id === item.id ? nextCount : nextProgress[current.id] ?? 0,
          current.repetitions,
        ),
      0,
    );

    // Record completion only when every dhikr and repetition is actually complete,
    // regardless of the order in which the user opened the items.
    if (updatedUnits >= totalUnits) {
      completeDailyAzkar(type, nextProgress);
      setProgressState(nextProgress);
      setCount(nextCount);
      setDoneMessage(true);
      window.dispatchEvent(new Event("azkar:progress-change"));
      return;
    }

    setProgress(type, nextProgress);
    window.dispatchEvent(new Event("azkar:progress-change"));
    if (index < items.length - 1) {
      setIndex((current) => Math.min(current + 1, items.length - 1));
    } else {
      setCount(nextCount);
    }
  }

  function previous() {
    if (index <= 0) return;
    setIndex((current) => current - 1);
  }

  function next() {
    if (index >= items.length - 1) return;
    setIndex((current) => current + 1);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") return;
    const target = event.target;
    if (target instanceof Element && target.closest("button, a, input, textarea, select")) return;
    swipeStart.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 58 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;
    if (deltaX < 0) next();
    else previous();
  }

  function increaseFont() {
    const nextScale = Math.min(MAX_SCALE, Number((scale + STEP).toFixed(2)));
    setScale(nextScale);
    setFontScale(nextScale);
  }

  function decreaseFont() {
    const nextScale = Math.max(MIN_SCALE, Number((scale - STEP).toFixed(2)));
    setScale(nextScale);
    setFontScale(nextScale);
  }

  function restartReading() {
    restartDailyAzkar(type);
    setProgressState({});
    setIndex(0);
    setCount(0);
    setDoneMessage(false);
    setShowVirtue(false);
    setScale(getFontScale());
    window.dispatchEvent(new Event("azkar:progress-change"));
  }

  async function copyDhikr() {
    const copied = await copyTextToClipboard(`${item.text}\n\n${item.source}`);
    announce(copied ? "تم نسخ الذكر والمصدر" : "تعذر النسخ من هذا المتصفح");
  }

  async function shareStory() {
    setSharing(true);
    try {
      const blob = await createDhikrStoryImage(item);
      const file = new File([blob], `azkar-${type}-${item.order}.png`, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: type === "morning" ? "ذكر من أذكار الصباح" : "ذكر من أذكار المساء",
            text: "ذكر من تطبيق أذكار",
          });
          announce("اختَر حالة واتساب من قائمة المشاركة");
        } catch (shareError) {
          if (shareError instanceof Error && shareError.name === "AbortError") return;
          downloadBlob(blob, `azkar-${type}-${item.order}.png`);
          announce("المشاركة المباشرة غير متاحة هنا؛ تم تنزيل صورة الذكر لتشاركها من واتساب.");
        }
      } else {
        downloadBlob(blob, `azkar-${type}-${item.order}.png`);
        announce("تم تجهيز صورة الذكر. افتح واتساب واختر تحديث الحالة.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      announce(error instanceof Error ? error.message : "تعذر تجهيز صورة المشاركة");
    } finally {
      setSharing(false);
    }
  }

  const readingFontSize = BASE_FONT_SIZE * scale;
  const canIncreaseFont = scale < MAX_SCALE;
  const canDecreaseFont = scale > MIN_SCALE;
  const isFirst = index === 0;
  const isLast = index === items.length - 1;
  const currentIsComplete = count >= item.repetitions;

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="container-mobile pb-10 pt-5 sm:pt-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="focus-ring rounded-2xl p-2 text-[var(--muted)] transition hover:bg-[var(--surface-soft)]"
            aria-label="رجوع"
          >
            <ArrowRight />
          </button>

          <div className="text-center">
            <div className="text-sm text-[var(--muted)]">أذكار {type === "morning" ? "الصباح" : "المساء"}</div>
            <div className="mt-1 font-semibold" dir="ltr">{index + 1} / {items.length}</div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={decreaseFont}
              disabled={!canDecreaseFont}
              className="focus-ring flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-semibold transition hover:bg-[var(--surface-soft)] disabled:opacity-30"
              style={{ borderColor: "var(--border)" }}
              aria-label="تصغير النص"
            >A−</button>
            <button
              type="button"
              onClick={increaseFont}
              disabled={!canIncreaseFont}
              className="focus-ring flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-semibold transition hover:bg-[var(--surface-soft)] disabled:opacity-30"
              style={{ borderColor: "var(--border)" }}
              aria-label="تكبير النص"
            >A+</button>
          </div>
        </div>

        <div className="mb-2 h-1.5 overflow-hidden rounded-full progress-track" role="progressbar" aria-label="تقدم الورد" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill h-full rounded-full" style={{ width: `${percent}%` }} />
        </div>
        <div className="mb-5 flex items-center justify-between text-xs text-[var(--muted)]">
          <span>{percent === 100 ? "أتممت الورد" : "تقدم الورد"}</span>
          <span dir="ltr">{percent}%</span>
        </div>

        <div className="reading-swipe-area" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={() => { swipeStart.current = null; }}>
          <article key={item.id} className="reading-card-transition card overflow-hidden p-5 sm:p-8">
            <div className="mb-5 flex h-10 items-center justify-between gap-3">
              <span className="soft rounded-full px-3 py-1.5 text-xs text-[var(--muted)]">
                التكرار <span dir="ltr">{count} / {item.repetitions}</span>
              </span>
              <button
                type="button"
                onClick={toggleFavorite}
                className={`focus-ring rounded-full p-2 transition hover:bg-[var(--surface-soft)] ${favorites.includes(item.id) ? "text-[var(--primary)]" : "text-[var(--muted)]"}`}
                aria-label={favorites.includes(item.id) ? "إزالة من المفضلة" : "حفظ في المفضلة"}
                aria-pressed={favorites.includes(item.id)}
              >
                <StarIcon filled={favorites.includes(item.id)} />
              </button>
            </div>

            <div className="flex min-h-[42vh] max-h-[560px] items-center justify-center overflow-y-auto px-1 py-4 sm:min-h-[390px]">
              <p
                style={{ fontSize: `${readingFontSize}px` }}
                className="dhikr-text w-full whitespace-pre-line text-center"
                dir="rtl"
              >
                {item.text}
              </p>
            </div>

            <div className="mt-5 border-t pt-5" style={{ borderColor: "var(--border)" }}>
              <div className="text-sm leading-7 text-[var(--muted)]">
                <span className="font-semibold text-[var(--foreground)]">المصدر:</span> {item.source}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" onClick={copyDhikr} className="focus-ring inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium text-[var(--muted)] transition hover:bg-[var(--surface-soft)]" style={{ borderColor: "var(--border)" }}>
                  <CopyIcon /> نسخ الذكر
                </button>
                <button type="button" onClick={shareStory} disabled={sharing} className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-3 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60">
                  <ShareIcon /> {sharing ? "جاري تجهيز الصورة…" : "مشاركة ستوري واتساب"}
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-[var(--muted)]">سيتم تجهيز صورة للذكر وفتح قائمة المشاركة في هاتفك؛ اختر «حالتي» داخل واتساب.</p>

              {item.virtue && (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setShowVirtue((current) => !current)}
                    className="focus-ring flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-right transition hover:bg-[var(--surface-soft)]"
                    style={{ borderColor: "var(--border)", background: "var(--surface-soft)" }}
                    aria-expanded={showVirtue}
                    aria-controls="dhikr-virtue"
                  >
                    <span className="flex items-center gap-2 font-semibold text-[var(--primary)]"><span aria-hidden="true">✧</span> فضل الذكر</span>
                    <span className={`text-[var(--muted)] transition-transform duration-200 ${showVirtue ? "rotate-180" : ""}`} aria-hidden="true">⌄</span>
                  </button>
                  {showVirtue && (
                    <div id="dhikr-virtue" className="mt-2 rounded-2xl border p-4" style={{ borderColor: "var(--border)", background: "var(--surface)" }}>
                      <p className="text-sm leading-7 text-[var(--muted)]">{item.virtue}</p>
                      {item.virtueSource && <div className="mt-3 border-t pt-3 text-xs leading-6 text-[var(--muted)]" style={{ borderColor: "var(--border)" }}><span className="font-semibold text-[var(--foreground)]">مصدر الفضل:</span> {item.virtueSource}</div>}
                    </div>
                  )}
                </div>
              )}
            </div>
          </article>

          <p className="mt-3 text-center text-xs text-[var(--muted)]">اسحب يمينًا أو يسارًا للتنقل بين الأذكار</p>

          <div className="mt-5 grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={previous}
              disabled={isFirst}
              className="focus-ring flex h-14 min-w-0 items-center justify-center gap-1.5 rounded-2xl border px-3 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-soft)] disabled:opacity-30 sm:min-w-[112px] sm:gap-2 sm:px-4"
              style={{ borderColor: "var(--border)" }}
              aria-label="الذكر السابق"
            >
              <ArrowRight size={18} /><span>السابق</span>
            </button>

            <button
              type="button"
              onClick={markDone}
              disabled={currentIsComplete}
              className="focus-ring flex h-14 items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] px-4 font-semibold text-white shadow-lg shadow-black/5 transition hover:opacity-95 active:scale-[0.99] disabled:cursor-default disabled:opacity-65"
            >
              <CheckIcon />
              <span>{currentIsComplete ? "مكتمل" : "تم"}</span>
            </button>

            <button
              type="button"
              onClick={next}
              disabled={isLast}
              className="focus-ring flex h-14 min-w-0 items-center justify-center gap-1.5 rounded-2xl border px-3 text-sm font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-soft)] disabled:opacity-30 sm:min-w-[112px] sm:gap-2 sm:px-4"
              style={{ borderColor: "var(--border)" }}
              aria-label="الذكر التالي"
            >
              <span>التالي</span><ArrowLeft size={18} />
            </button>
          </div>
        </div>
      </div>

      {feedback && <div role="status" className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[var(--foreground)] px-4 py-2.5 text-sm font-medium text-[var(--background)] shadow-xl">{feedback}</div>}

      {doneMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--background)]/95 px-5 backdrop-blur-sm">
          <div className="w-full max-w-sm text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-lg shadow-black/10"><CheckIcon size={34} /></div>
            <p className="mb-2 text-sm text-[var(--muted)]">ما شاء الله 🤍</p>
            <h1 className="text-3xl font-bold leading-tight">أتممت أذكار {type === "morning" ? "الصباح" : "المساء"}</h1>
            <p className="mt-3 leading-8 text-[var(--muted)]">الحمد لله الذي أعانك على ذكره. تم حفظ إنجاز اليوم على جهازك.</p>
            <div className="mt-7 flex gap-3">
              <Link href="/" className="focus-ring flex-1 rounded-2xl border px-4 py-3 text-center transition hover:bg-[var(--surface-soft)]" style={{ borderColor: "var(--border)" }}>الرئيسية</Link>
              <button type="button" onClick={restartReading} className="focus-ring flex-1 rounded-2xl bg-[var(--primary)] px-4 py-3 font-semibold text-white transition hover:opacity-95">إعادة الورد</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
