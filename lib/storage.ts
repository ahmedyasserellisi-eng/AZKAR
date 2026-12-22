import type {
  AzkarType,
  DailyProgressStore,
  DailyTypeProgress,
} from "./types";

export const STORAGE_KEYS = {
  progress: "azkar-daily-progress-v2",
  legacyProgress: "azkar-progress-v1",
  favorites: "azkar-favorites-v1",
  fontScale: "azkar-font-scale-v1",
  theme: "azkar-theme-v1",
} as const;

const emptyDailyProgress = (): DailyTypeProgress => ({
  counts: {},
  completed: false,
});

const emptyStore = (): DailyProgressStore => ({ version: 2, days: {} });

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be disabled or full. The app remains usable for this session.
  }
}

/** Local calendar date, not UTC, so the daily reset follows the user's device. */
export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeStore(value: unknown): DailyProgressStore {
  if (
    value &&
    typeof value === "object" &&
    "version" in value &&
    (value as { version?: unknown }).version === 2 &&
    "days" in value &&
    (value as { days?: unknown }).days &&
    typeof (value as { days: unknown }).days === "object"
  ) {
    return value as DailyProgressStore;
  }
  return emptyStore();
}

function migrateLegacyProgress(): DailyProgressStore {
  const store = emptyStore();
  const legacy = readJson<Record<string, number>>(STORAGE_KEYS.legacyProgress, {});
  const hasLegacyEntries = Object.keys(legacy).length > 0;
  if (!hasLegacyEntries) return store;

  const today = getLocalDateKey();
  const morning: Record<string, number> = {};
  const evening: Record<string, number> = {};

  Object.entries(legacy).forEach(([id, count]) => {
    if (!Number.isFinite(count) || count <= 0) return;
    if (id.startsWith("morning-")) morning[id] = count;
    if (id.startsWith("evening-")) evening[id] = count;
  });

  if (Object.keys(morning).length) {
    store.days[today] = {
      ...store.days[today],
      morning: { counts: morning, completed: false },
    };
  }
  if (Object.keys(evening).length) {
    store.days[today] = {
      ...store.days[today],
      evening: { counts: evening, completed: false },
    };
  }

  writeJson(STORAGE_KEYS.progress, store);
  return store;
}

function readProgressStore(): DailyProgressStore {
  const raw = readJson<unknown>(STORAGE_KEYS.progress, null);
  if (raw) return normalizeStore(raw);
  return migrateLegacyProgress();
}

function writeProgressStore(store: DailyProgressStore) {
  writeJson(STORAGE_KEYS.progress, store);
}

export function getDailyProgress(
  type: AzkarType,
  date = getLocalDateKey(),
): DailyTypeProgress {
  const store = readProgressStore();
  const entry = store.days[date]?.[type];
  if (!entry || typeof entry !== "object") return emptyDailyProgress();
  return {
    counts: entry.counts && typeof entry.counts === "object" && !Array.isArray(entry.counts) ? entry.counts : {},
    completed: Boolean(entry.completed),
    completedAt: entry.completedAt,
  };
}

export function getProgress(type: AzkarType, date = getLocalDateKey()): Record<string, number> {
  return getDailyProgress(type, date).counts;
}

export function setProgress(
  type: AzkarType,
  counts: Record<string, number>,
  date = getLocalDateKey(),
) {
  const store = readProgressStore();
  const current = store.days[date]?.[type] ?? emptyDailyProgress();
  store.days[date] = {
    ...store.days[date],
    [type]: {
      ...current,
      counts: { ...counts },
    },
  };
  writeProgressStore(store);
}

export function completeDailyAzkar(
  type: AzkarType,
  counts: Record<string, number>,
  date = getLocalDateKey(),
) {
  const store = readProgressStore();
  store.days[date] = {
    ...store.days[date],
    [type]: {
      counts: { ...counts },
      completed: true,
      completedAt: new Date().toISOString(),
    },
  };
  writeProgressStore(store);
}

/** Starts a fresh reading round without deleting the fact that today's wird was completed. */
export function restartDailyAzkar(type: AzkarType, date = getLocalDateKey()) {
  const store = readProgressStore();
  const current = store.days[date]?.[type] ?? emptyDailyProgress();
  store.days[date] = {
    ...store.days[date],
    [type]: {
      ...current,
      counts: {},
    },
  };
  writeProgressStore(store);
}

export function isDailyAzkarComplete(type: AzkarType, date = getLocalDateKey()) {
  return getDailyProgress(type, date).completed;
}

export function getCompletionHistory(type?: AzkarType, limit = 30) {
  const store = readProgressStore();
  return Object.entries(store.days)
    .flatMap(([date, day]) => {
      const entries = type
        ? [[type, day[type]] as const]
        : (["morning", "evening"] as const).map((key) => [key, day[key]] as const);
      return entries
        .filter((entry): entry is readonly [AzkarType, DailyTypeProgress] => Boolean(entry[1]?.completed))
        .map(([kind, progress]) => ({
          date,
          type: kind,
          completedAt: progress.completedAt,
        }));
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

export function getFavorites(): string[] {
  const value = readJson<unknown>(STORAGE_KEYS.favorites, []);
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
}

export function setFavorites(ids: string[]) {
  writeJson(STORAGE_KEYS.favorites, [...new Set(ids)]);
}

export function getTheme(): "system" | "light" | "dark" {
  const value = readJson<unknown>(STORAGE_KEYS.theme, "system");
  return value === "light" || value === "dark" || value === "system" ? value : "system";
}

export function setTheme(theme: "system" | "light" | "dark") {
  writeJson(STORAGE_KEYS.theme, theme);
}

export function getFontScale(): number {
  const value = readJson<unknown>(STORAGE_KEYS.fontScale, 1);
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(1.3, Math.max(0.85, value))
    : 1;
}

export function setFontScale(scale: number) {
  writeJson(STORAGE_KEYS.fontScale, scale);
}
