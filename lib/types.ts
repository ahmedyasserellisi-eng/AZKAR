export type AzkarType = "morning" | "evening";

export type Dhikr = {
  id: string;
  type: AzkarType;
  order: number;
  text: string;
  repetitions: number;
  source: string;
  virtue?: string;
  virtueSource?: string;
};

export type DailyTypeProgress = {
  counts: Record<string, number>;
  completed: boolean;
  completedAt?: string;
};

export type DailyProgressStore = {
  version: 2;
  days: Record<string, Partial<Record<AzkarType, DailyTypeProgress>>>;
};

/** Per-adhkar counter map used by the local daily progress store. */
export type ProgressState = Record<string, number>;
