import { useSyncExternalStore } from "react";

export type Entry = {
  id: string;
  date: string;
  subject: string;
  minutes: number;
  confidence: number;
  createdAt?: number;
  note?: string;
};
export type Settings = {
  weeklyGoalHours: number;
  neglectDays: number;
  customSubjects: string[];
  examDate?: string;
  examName?: string;
};

export const MIN_WEEKLY_GOAL_HOURS = 0.5;
export const MAX_WEEKLY_GOAL_HOURS = 168;

export const DEFAULT_SUBJECTS = [
  "Mathematics",
  "Science",
  "English",
  "Social Science",
  "Computer Science",
  "Other",
];
const KEY_E = "studysprint.entries.v1";
const KEY_S = "studysprint.settings.v1";
export const DEFAULT_SETTINGS: Settings = {
  weeklyGoalHours: 10,
  neglectDays: 7,
  customSubjects: [],
};

type State = { entries: Entry[]; settings: Settings; ready: boolean };
const EMPTY: State = { entries: [], settings: DEFAULT_SETTINGS, ready: false };
let state: State = EMPTY;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const e = JSON.parse(localStorage.getItem(KEY_E) || "[]");
    const s = JSON.parse(localStorage.getItem(KEY_S) || "{}");
    state = { entries: sanitizeEntries(e), settings: sanitizeSettings(s), ready: true };
  } catch {
    state = { ...EMPTY, ready: true };
  }
}
/** Drops corrupt records so bad localStorage data can never crash the app. */
export function sanitizeEntries(raw: unknown): Entry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((x, i): Entry[] => {
    if (!x || typeof x !== "object") return [];
    const o = x as Record<string, unknown>;
    const minutes = Number(o["minutes"]),
      confidence = Number(o["confidence"]);
    if (
      typeof o["date"] !== "string" ||
      !isValidISODate(o["date"]) ||
      typeof o["subject"] !== "string" ||
      !o["subject"].trim()
    )
      return [];
    if (
      !Number.isInteger(minutes) ||
      minutes <= 0 ||
      minutes > 1440 ||
      !Number.isInteger(confidence) ||
      confidence < 1 ||
      confidence > 5
    )
      return [];
    return [
      {
        id: typeof o["id"] === "string" ? o["id"] : `legacy-${i}`,
        date: o["date"],
        subject: o["subject"].trim(),
        minutes,
        confidence,
        createdAt: typeof o["createdAt"] === "number" ? o["createdAt"] : i,
      },
    ];
  });
}
export function sanitizeSettings(raw: unknown): Settings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const g = Number(o["weeklyGoalHours"]),
    d = Number(o["neglectDays"]);
  const out: Settings = {
    weeklyGoalHours:
      Number.isFinite(g) &&
      g >= MIN_WEEKLY_GOAL_HOURS &&
      g <= MAX_WEEKLY_GOAL_HOURS
        ? g
        : DEFAULT_SETTINGS.weeklyGoalHours,
    neglectDays: Number.isInteger(d) && d >= 1 && d <= 60 ? d : DEFAULT_SETTINGS.neglectDays,
    customSubjects: Array.isArray(o["customSubjects"])
      ? (o["customSubjects"] as unknown[]).filter(
          (x): x is string => typeof x === "string" && !!x.trim(),
        )
      : [],
  };
  if (typeof o["examDate"] === "string" && isValidISODate(o["examDate"]))
    out.examDate = o["examDate"];
  if (typeof o["examName"] === "string") out.examName = o["examName"].slice(0, 60);
  return out;
}
function commit(next: Partial<State>) {
  state = { ...state, ...next };
  try {
    localStorage.setItem(KEY_E, JSON.stringify(state.entries));
    localStorage.setItem(KEY_S, JSON.stringify(state.settings));
  } catch {
    /* storage full or blocked: keep in-memory state */
  }
  subs.forEach((f) => f());
}
export function useStudy() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => {
      load();
      return state;
    },
    () => EMPTY,
  );
}
export const actions = {
  add(e: Omit<Entry, "id">) {
    commit({
      entries: [...state.entries, { ...e, id: crypto.randomUUID(), createdAt: Date.now() }],
    });
  },
  update(id: string, e: Omit<Entry, "id">) {
    commit({
      entries: state.entries.map((x) =>
        x.id === id ? { ...e, id, createdAt: x.createdAt ?? 0 } : x,
      ),
    });
  },
  remove(id: string) {
    commit({ entries: state.entries.filter((x) => x.id !== id) });
  },
  settings(s: Partial<Settings>) {
    commit({ settings: { ...state.settings, ...s } });
  },
  clearAll() {
    commit({ entries: [] });
  },
  /** Test helper: reset in-memory store so it reloads from localStorage. */
  _reload() {
    loaded = false;
    state = EMPTY;
    load();
    subs.forEach((f) => f());
  },
};

// ---------- pure logic ----------
export function todayISO(now = new Date()) {
  const d = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}
export function isValidISODate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && y >= 2000
  );
}
export type FormErrors = {
  date?: string;
  subject?: string;
  minutes?: string;
  confidence?: string;
  goal?: string;
  days?: string;
};
export type SettingsErrors = {
  goal?: string;
  days?: string;
  examDate?: string;
};
export function validateSettings(input: {
  weeklyGoalHours: string | number;
  neglectDays: string | number;
  examDate?: string;
}): SettingsErrors {
  const errors: SettingsErrors = {};
  const goal = Number(input.weeklyGoalHours);
  const days = Number(input.neglectDays);
  if (
    input.weeklyGoalHours === "" ||
    !Number.isFinite(goal) ||
    goal < MIN_WEEKLY_GOAL_HOURS ||
    goal > MAX_WEEKLY_GOAL_HOURS
  ) {
    errors.goal = `Enter a goal between ${MIN_WEEKLY_GOAL_HOURS} and ${MAX_WEEKLY_GOAL_HOURS} hours.`;
  }
  if (
    input.neglectDays === "" ||
    !Number.isInteger(days) ||
    days < 1 ||
    days > 60
  ) {
    errors.days = "Enter a whole number of days from 1 to 60.";
  }
  if (input.examDate && !isValidISODate(input.examDate)) {
    errors.examDate = "Enter a valid exam date.";
  }
  return errors;
}
export function validateEntry(
  input: { date: string; subject: string; minutes: string | number; confidence: string | number },
  today = todayISO(),
) {
  const errors: FormErrors = {};
  if (!input.date) errors.date = "Please choose a date.";
  else if (!isValidISODate(input.date)) errors.date = "That date doesn't exist.";
  else if (input.date > today) errors.date = "You can't log a session in the future.";
  if (!input.subject.trim()) errors.subject = "Please pick a subject.";
  const m = Number(input.minutes);
  if (input.minutes === "" || input.minutes === null)
    errors.minutes = "Enter how many minutes you studied.";
  else if (!Number.isFinite(m) || !Number.isInteger(m) || m <= 0)
    errors.minutes = "Minutes must be a positive whole number.";
  else if (m > 1440) errors.minutes = "A day only has 1440 minutes.";
  const c = Number(input.confidence);
  if (!Number.isInteger(c) || c < 1 || c > 5)
    errors.confidence = "Rate your confidence from 1 to 5.";
  return errors;
}
export function sortHistory(entries: Entry[]) {
  return [...entries].sort((a, b) =>
    a.date === b.date ? (b.createdAt ?? 0) - (a.createdAt ?? 0) : b.date.localeCompare(a.date),
  );
}
export type HistoryFilter = { subject?: string; from?: string; to?: string; q?: string };
/** All filters combine (AND); result is newest first. */
export function filterHistory(entries: Entry[], f: HistoryFilter) {
  const q = f.q?.trim().toLowerCase() ?? "";
  return sortHistory(entries).filter(
    (e) =>
      (!f.subject || f.subject === "all" || e.subject === f.subject) &&
      (!f.from || e.date >= f.from) &&
      (!f.to || e.date <= f.to) &&
      (!q || e.subject.toLowerCase().includes(q) || e.date.includes(q) || String(e.minutes) === q),
  );
}
export function weekStart(today: string) {
  const [y, m, d] = today.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = (dt.getUTCDay() + 6) % 7; // Monday = 0
  dt.setUTCDate(dt.getUTCDate() - dow);
  return dt.toISOString().slice(0, 10);
}
/** IAIB "this week" = today and the 6 days before it. */
export function rollingStart(today: string) {
  return addDays(today, -6);
}
export function lastSevenDays(entries: Entry[], today: string) {
  const start = rollingStart(today);
  return entries.filter((e) => e.date >= start && e.date <= today);
}
export function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}
export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
export function weekMinutes(entries: Entry[], today: string) {
  return lastSevenDays(entries, today).reduce((s, e) => s + e.minutes, 0);
}
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function weekDaily(entries: Entry[], today: string) {
  const start = rollingStart(today);
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(start, i);
    const [y, m, d] = day.split("-").map(Number) as [number, number, number];
    const label = i === 6 ? "Today" : DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]!;
    return {
      label,
      day,
      minutes: entries.filter((e) => e.date === day).reduce((s, e) => s + e.minutes, 0),
    };
  });
}
export function goalProgress(entries: Entry[], goalHours: number, today: string) {
  const done = weekMinutes(entries, today),
    goal = Math.round(goalHours * 60);
  return {
    done,
    goal,
    remaining: Math.max(0, goal - done),
    pct: goal ? Math.min(100, Math.round((done / goal) * 100)) : 0,
    achieved: done >= goal,
  };
}
export function averageConfidence(entries: Entry[]) {
  return entries.length ? entries.reduce((s, e) => s + e.confidence, 0) / entries.length : null;
}
export type Alert = { kind: "inactive" | "never" | "short" | "achieved"; message: string };
const hrs = (m: number) => {
  const h = Math.round((m / 60) * 10) / 10;
  return `${h} hour${h === 1 ? "" : "s"}`;
};
/** Dynamic smart alerts derived purely from saved sessions. */
export function smartAlerts(
  entries: Entry[],
  subjects: string[],
  goalHours: number,
  today: string,
  inactiveDays: number,
): Alert[] {
  if (!entries.length) return [];
  const out: Alert[] = [];
  for (const n of neglectedSubjects(entries, subjects, today, inactiveDays)) {
    out.push(
      n.daysSince === null
        ? { kind: "never", message: `You haven't studied ${n.subject} yet. Plan a first session!` }
        : {
            kind: "inactive",
            message: `You haven't studied ${n.subject} for ${n.daysSince} days. Time to revise it!`,
          },
    );
  }
  const g = goalProgress(entries, goalHours, today);
  out.unshift(
    g.achieved
      ? { kind: "achieved", message: `Weekly target reached — ${hrs(g.done)} in the last 7 days.` }
      : { kind: "short", message: `You're ${hrs(g.remaining)} short of this week's target.` },
  );
  return out;
}
export type SubjectStat = {
  subject: string;
  minutes: number;
  sessions: number;
  avgConfidence: number;
  lastDate: string | null;
};
export function subjectStats(entries: Entry[]): SubjectStat[] {
  const map = new Map<string, SubjectStat & { confSum: number }>();
  for (const e of entries) {
    const s = map.get(e.subject) ?? {
      subject: e.subject,
      minutes: 0,
      sessions: 0,
      avgConfidence: 0,
      lastDate: null,
      confSum: 0,
    };
    s.minutes += e.minutes;
    s.sessions += 1;
    s.confSum += e.confidence;
    if (!s.lastDate || e.date > s.lastDate) s.lastDate = e.date;
    map.set(e.subject, s);
  }
  return [...map.values()]
    .map(({ confSum, ...s }) => ({ ...s, avgConfidence: confSum / s.sessions }))
    .sort((a, b) => b.minutes - a.minutes);
}
/** Lowest average confidence first; ties broken by fewer minutes. */
export function weakestSubjects(entries: Entry[], limit = 3) {
  return subjectStats(entries)
    .sort((a, b) => a.avgConfidence - b.avgConfidence || a.minutes - b.minutes)
    .slice(0, limit);
}
/** Subjects not studied within the last `days` days (or never), among tracked subjects. */
export function neglectedSubjects(
  entries: Entry[],
  subjects: string[],
  today: string,
  days: number,
) {
  const stats = new Map(subjectStats(entries).map((s) => [s.subject, s]));
  return [...new Set(subjects)]
    .map((subject) => {
      const last = stats.get(subject)?.lastDate ?? null;
      return { subject, lastDate: last, daysSince: last ? daysBetween(last, today) : null };
    })
    .filter((s) => s.daysSince === null || s.daysSince >= days)
    .sort((a, b) => (b.daysSince ?? 9999) - (a.daysSince ?? 9999));
}
export function streak(entries: Entry[], today: string) {
  const days = new Set(entries.map((e) => e.date));
  let n = 0;
  let d = days.has(today) ? today : addDays(today, -1);
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}
export function fmtMinutes(m: number) {
  const h = Math.floor(m / 60),
    r = m % 60;
  return h ? (r ? `${h}h ${r}m` : `${h}h`) : `${r}m`;
}
export function allSubjects(s: Settings, entries: Entry[] = []) {
  return [
    ...new Set([
      ...DEFAULT_SUBJECTS.filter((x) => x !== "Other"),
      ...s.customSubjects,
      ...entries.map((e) => e.subject),
      "Other",
    ]),
  ];
}
