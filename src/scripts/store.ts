// Brauzer yaddaşı: bütün oxu/yazı try/catch ilə, yaddaş bağlı olsa da sayt işləyir.
export function get<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch { return fallback; }
}
export function set(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

export type Progress = Record<string, { basliq: string; nov: string; faiz: number; t: number }>;
export type Bookmarks = Record<string, { basliq: string; nov: string; t: number }>;
export type Notes = Record<string, { basliq: string; metn: string; t: number }>;

export const KEYS = { settings: 'ib3d:settings', progress: 'ib3d:progress', bookmarks: 'ib3d:bookmarks', notes: 'ib3d:notes', cards: 'ib3d:cards', quiz: 'ib3d:quiz' };
