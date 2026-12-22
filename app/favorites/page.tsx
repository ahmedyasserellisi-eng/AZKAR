"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookIcon, StarIcon, XIcon } from "../components/Icons";
import { getFavorites, setFavorites } from "@/lib/storage";
import { adhkar } from "@/lib/adhkar";
import type { Dhikr } from "@/lib/types";

export default function FavoritesPage() {
  const [items, setItems] = useState<Dhikr[]>([]);

  const refresh = useCallback(() => {
    const ids = getFavorites();
    setItems(Object.values(adhkar).flat().filter((item) => ids.includes(item.id)));
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("azkar:favorites-change", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("azkar:favorites-change", refresh);
    };
  }, [refresh]);

  const groups = useMemo(() => ({
    morning: items.filter((item) => item.type === "morning"),
    evening: items.filter((item) => item.type === "evening"),
  }), [items]);

  function removeFavorite(item: Dhikr) {
    setFavorites(getFavorites().filter((id) => id !== item.id));
    window.dispatchEvent(new Event("azkar:favorites-change"));
    refresh();
  }

  return (
    <div className="container-mobile pb-10 pt-8 sm:pt-12">
      <header className="mb-7">
        <div className="mb-2 flex items-center gap-3 text-[var(--primary)]"><StarIcon size={23} /><span className="text-sm font-semibold">قائمتك الخاصة</span></div>
        <h1 className="text-3xl font-bold">المفضلة</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">الأذكار التي حفظتها على جهازك للعودة إليها بسهولة.</p>
      </header>

      {items.length === 0 ? (
        <div className="card px-6 py-12 text-center">
          <div className="soft mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-[var(--primary)]"><StarIcon size={25} /></div>
          <h2 className="text-lg font-semibold">لم تحفظ أي ذكر بعد</h2>
          <p className="mt-2 leading-7 text-[var(--muted)]">اضغط على النجمة أثناء القراءة ليظهر الذكر هنا.</p>
          <Link href="/azkar/morning" className="focus-ring mt-6 inline-flex items-center gap-2 rounded-2xl bg-[var(--primary)] px-5 py-3 font-semibold text-white transition hover:opacity-90">استعرض الأذكار <ArrowLeft /></Link>
        </div>
      ) : (
        <div className="space-y-7">
          {(["morning", "evening"] as const).map((type) => {
            const group = groups[type];
            if (!group.length) return null;
            return (
              <section key={type}>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-semibold">{type === "morning" ? "أذكار الصباح" : "أذكار المساء"}</h2>
                  <span className="text-xs text-[var(--muted)]">{group.length} ذكر</span>
                </div>
                <div className="space-y-3">
                  {group.map((item) => (
                    <article key={item.id} className="card p-4 sm:p-5">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-[var(--primary)]">التكرار: {item.repetitions}</span>
                        <button type="button" onClick={() => removeFavorite(item)} className="focus-ring rounded-xl p-2 text-[var(--muted)] transition hover:bg-[var(--surface-soft)] hover:text-[var(--danger)]" aria-label="إزالة من المفضلة"><XIcon size={17} /></button>
                      </div>
                      <p className="dhikr-text line-clamp-4 text-lg leading-[2.1]">{item.text}</p>
                      <p className="mt-3 text-xs leading-6 text-[var(--muted)]">{item.source}</p>
                      <div className="mt-4 border-t pt-3" style={{ borderColor: "var(--border)" }}>
                        <Link href={`/reading/${item.type}?start=${item.order - 1}`} className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[var(--surface-soft)] px-3 py-2 text-sm font-semibold text-[var(--primary)] transition hover:opacity-80"><BookIcon size={16} /> افتح الذكر <ArrowLeft size={16} /></Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
