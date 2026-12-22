"use client";

import Link from "next/link";
import { useMemo, useState, type ChangeEvent } from "react";
import { ArrowLeft, BookIcon, CopyIcon, SearchIcon, XIcon } from "../components/Icons";
import { adhkar } from "@/lib/adhkar";
import { copyTextToClipboard } from "@/lib/share";
import type { AzkarType, Dhikr } from "@/lib/types";

type SearchFilter = "all" | AzkarType;

function normalizeArabic(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/ـ/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ؤ]/g, "و")
    .replace(/[ئ]/g, "ي")
    .replace(/[ة]/g, "ه")
    .replace(/ى/g, "ي")
    .toLowerCase()
    .trim();
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const allItems = useMemo(() => [...adhkar.morning, ...adhkar.evening], []);
  const results = useMemo(() => {
    const normalizedQuery = normalizeArabic(query);
    const sourceItems = allItems.filter((item) => filter === "all" || item.type === filter);
    if (!normalizedQuery) return sourceItems;
    return sourceItems.filter((item) => {
      const searchable = normalizeArabic([
        item.text,
        item.source,
        item.virtue ?? "",
        item.virtueSource ?? "",
      ].join(" "));
      return searchable.includes(normalizedQuery);
    });
  }, [allItems, filter, query]);

  async function copyDhikr(item: Dhikr) {
    const content = `${item.text}\n\n${item.source}`;
    const copied = await copyTextToClipboard(content);
    setCopiedId(copied ? item.id : null);
    setMessage(copied ? "تم نسخ الذكر" : "تعذر النسخ من هذا المتصفح");
    window.setTimeout(() => setMessage(""), 2200);
  }

  const filters: { value: SearchFilter; label: string }[] = [
    { value: "all", label: "الكل" },
    { value: "morning", label: "الصباح" },
    { value: "evening", label: "المساء" },
  ];

  return (
    <div className="container-mobile pb-10 pt-8 sm:pt-12">
      <header className="mb-7">
        <div className="mb-2 flex items-center gap-3 text-[var(--primary)]">
          <SearchIcon size={24} />
          <span className="text-sm font-semibold">مكتبة الأذكار</span>
        </div>
        <h1 className="text-3xl font-bold">ابحث عن ذكر</h1>
        <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
          ابحث بكلمة من الذكر أو من فضله أو مصدره. البحث يتجاهل التشكيل لتسهيل الوصول.
        </p>
      </header>

      <div className="card mb-4 flex items-center gap-3 p-3">
        <span className="pr-1 text-[var(--muted)]"><SearchIcon size={21} /></span>
        <input
          value={query}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
          placeholder="مثال: أصبحنا وأصبح الملك لله"
          aria-label="ابحث في الأذكار"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-[var(--muted)]"
          autoComplete="off"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} className="focus-ring rounded-xl p-2 text-[var(--muted)] hover:bg-[var(--surface-soft)]" aria-label="مسح البحث">
            <XIcon size={17} />
          </button>
        )}
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {filters.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setFilter(option.value)}
            aria-pressed={filter === option.value}
            className={`focus-ring rounded-full border px-4 py-2 text-sm font-medium transition ${filter === option.value ? "bg-[var(--primary)] text-white" : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"}`}
            style={{ borderColor: filter === option.value ? "var(--primary)" : "var(--border)" }}
          >
            {option.label}
          </button>
        ))}
        <span className="ms-auto text-xs text-[var(--muted)]">{results.length} نتيجة</span>
      </div>

      {message && <p role="status" className="status-live mb-3 text-sm text-[var(--success)]">{message}</p>}

      {results.length === 0 ? (
        <div className="card px-6 py-12 text-center">
          <div className="soft mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-[var(--primary)]"><SearchIcon size={25} /></div>
          <h2 className="font-semibold">ملقيناش نتائج مطابقة</h2>
          <p className="mt-2 text-sm leading-7 text-[var(--muted)]">جرّب كلمة أقصر أو اكتب جزءًا من الذكر بدون تشكيل.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((item) => (
            <article key={item.id} className="card p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[var(--primary)]">{item.type === "morning" ? "أذكار الصباح" : "أذكار المساء"}</span>
                <span className="text-xs text-[var(--muted)]">التكرار: {item.repetitions}</span>
              </div>
              <p className="dhikr-text line-clamp-4 text-lg leading-[2.1] sm:text-xl">{item.text}</p>
              <p className="mt-3 text-xs leading-6 text-[var(--muted)]">{item.source}</p>
              <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3" style={{ borderColor: "var(--border)" }}>
                <Link href={`/reading/${item.type}?start=${item.order - 1}`} className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[var(--surface-soft)] px-3 py-2 text-sm font-semibold text-[var(--primary)] transition hover:opacity-80">
                  <BookIcon size={17} /> افتح الذكر
                </Link>
                <button type="button" onClick={() => copyDhikr(item)} className="focus-ring inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-[var(--muted)] transition hover:bg-[var(--surface-soft)]" aria-label="نسخ الذكر">
                  <CopyIcon size={16} /> {copiedId === item.id ? "تم النسخ" : "نسخ"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="mt-7 text-center">
        <Link href="/" className="focus-ring inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm text-[var(--muted)] hover:bg-[var(--surface-soft)]">
          <ArrowLeft size={17} /> العودة للرئيسية
        </Link>
      </div>
    </div>
  );
}
