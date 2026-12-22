"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookIcon,
  HomeIcon,
  SearchIcon,
  SettingsIcon,
  StarIcon,
} from "./Icons";

const items = [
  { href: "/", label: "الرئيسية", Icon: HomeIcon },
  { href: "/azkar/morning", label: "الأذكار", Icon: BookIcon },
  { href: "/search", label: "البحث", Icon: SearchIcon },
  { href: "/favorites", label: "المفضلة", Icon: StarIcon },
  { href: "/settings", label: "الإعدادات", Icon: SettingsIcon },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/azkar/morning") return pathname.startsWith("/azkar/");
  return pathname === href || (href !== "/" && pathname.startsWith(href));
}

export default function BottomNav() {
  const pathname = usePathname();
  const isReading = pathname.startsWith("/reading/");
  if (isReading) return null;

  return (
    <>
      <nav
        aria-label="التنقل الرئيسي"
        className="desktop-nav sticky top-0 z-40 hidden border-b md:block"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="mx-auto flex w-full max-w-[980px] items-center justify-between gap-6 px-7 py-3">
          <Link href="/" className="focus-ring flex shrink-0 items-center gap-3 rounded-2xl px-2 py-1">
            <span className="soft flex h-10 w-10 items-center justify-center rounded-2xl text-[var(--primary)]"><BookIcon size={21} /></span>
            <span>
              <span className="block text-base font-bold">أذكار</span>
              <span className="block text-[10px] text-[var(--muted)]">رفيقك اليومي</span>
            </span>
          </Link>
          <div className="flex items-center gap-1">
            {items.map(({ href, label, Icon }) => {
              const active = isActivePath(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`focus-ring flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${active ? "bg-[var(--surface-soft)] font-semibold text-[var(--primary)]" : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"}`}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      <nav
        aria-label="التنقل الرئيسي"
        className="bottom-nav fixed inset-x-0 bottom-0 z-40 border-t md:hidden"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="mx-auto flex w-full max-w-[760px] items-center justify-around gap-1 px-2 pt-2">
          {items.map(({ href, label, Icon }) => {
            const active = isActivePath(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`nav-link focus-ring flex flex-col items-center gap-1 rounded-2xl px-1 py-1.5 text-[10px] transition sm:text-xs ${
                  active ? "font-semibold text-[var(--primary)]" : "text-[var(--muted)]"
                }`}
              >
                <span className="nav-icon-wrap flex h-8 w-10 items-center justify-center rounded-xl transition">
                  <Icon size={20} />
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
