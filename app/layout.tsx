import type { Metadata, Viewport } from "next";
import { Noto_Naskh_Arabic, Noto_Sans_Arabic } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import BottomNav from "./components/BottomNav";
import ThemeProvider from "./components/ThemeProvider";
import ServiceWorker from "./components/ServiceWorker";

const uiFont = Noto_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-ui",
});

const readingFont = Noto_Naskh_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-reading",
});

export const metadata: Metadata = {
  title: "أذكار — رفيقك اليومي",
  description: "تجربة هادئة وسهلة لأذكار الصباح والمساء، مع بحث ومفضلة وحفظ التقدم على جهازك.",
  manifest: "/manifest.webmanifest",
  applicationName: "أذكار",
  appleWebApp: {
    capable: true,
    title: "أذكار",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#2F6B4F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${uiFont.variable} ${readingFont.variable}`}>
      <Script id="azkar-theme-bootstrap" strategy="beforeInteractive">
        {`try { const raw = localStorage.getItem("azkar-theme-v1"); const theme = raw ? JSON.parse(raw) : "system"; const dark = theme === "dark" || (theme === "system" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches); document.documentElement.classList.toggle("dark", Boolean(dark)); document.documentElement.style.colorScheme = dark ? "dark" : "light"; } catch {}`}
      </Script>
        <ThemeProvider>
          <ServiceWorker />
          <main className="azkar-shell">{children}</main>
          <BottomNav />
        </ThemeProvider>
      </body>
    </html>
  );
}
