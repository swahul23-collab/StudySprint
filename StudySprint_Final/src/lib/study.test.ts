import { describe, it, expect, beforeEach } from "vitest";
import {
  actions,
  averageConfidence,
  filterHistory,
  goalProgress,
  lastSevenDays,
  neglectedSubjects,
  sanitizeEntries,
  sanitizeSettings,
  validateSettings,
  smartAlerts,
  sortHistory,
  validateEntry,
  weekDaily,
  weekMinutes,
  weakestSubjects,
  type Entry,
} from "./study";

const e = (
  date: string,
  subject: string,
  minutes: number,
  confidence: number,
  createdAt = 0,
  id = date + subject + createdAt,
): Entry => ({ id, date, subject, minutes, confidence, createdAt });
const T = "2026-12-09";
const base = { date: "2026-12-01", subject: "Science", minutes: 30, confidence: 3 };

describe("form validation", () => {
  it("rejects blank date", () => expect(validateEntry({ ...base, date: "" }, T).date).toBeTruthy());
  it("rejects blank subject", () =>
    expect(validateEntry({ ...base, subject: "  " }, T).subject).toBeTruthy());
  it("rejects blank minutes", () =>
    expect(validateEntry({ ...base, minutes: "" }, T).minutes).toBeTruthy());
  it("rejects zero minutes", () =>
    expect(validateEntry({ ...base, minutes: 0 }, T).minutes).toBeTruthy());
  it("rejects negative minutes", () =>
    expect(validateEntry({ ...base, minutes: -10 }, T).minutes).toBeTruthy());
  it("rejects confidence 0 and 6", () => {
    expect(validateEntry({ ...base, confidence: 0 }, T).confidence).toBeTruthy();
    expect(validateEntry({ ...base, confidence: 6 }, T).confidence).toBeTruthy();
  });
  it("rejects impossible dates", () =>
    expect(validateEntry({ ...base, date: "2026-02-30" }, T).date).toBeTruthy());
  it("rejects future dates", () =>
    expect(validateEntry({ ...base, date: "2026-12-10" }, T).date).toBeTruthy());
  it("accepts a valid entry", () => expect(validateEntry({ ...base, date: T }, T)).toEqual({}));
});

describe("store: add, edit, delete, persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    actions._reload();
  });
  const read = () => JSON.parse(localStorage.getItem("studysprint.entries.v1") || "[]") as Entry[];
  it("adds a session and persists it to localStorage", () => {
    actions.add({ date: T, subject: "Science", minutes: 40, confidence: 4 });
    expect(read()).toHaveLength(1);
    expect(read()[0]?.minutes).toBe(40);
  });
  it("survives a reload", () => {
    actions.add({ date: T, subject: "English", minutes: 25, confidence: 2 });
    actions._reload();
    expect(read()[0]?.subject).toBe("English");
  });
  it("edits a session", () => {
    actions.add({ date: T, subject: "Science", minutes: 40, confidence: 4 });
    const id = read()[0]!.id;
    actions.update(id, { date: T, subject: "Mathematics", minutes: 90, confidence: 1 });
    expect(read()[0]).toMatchObject({ id, subject: "Mathematics", minutes: 90, confidence: 1 });
  });
  it("deletes a session", () => {
    actions.add({ date: T, subject: "Science", minutes: 40, confidence: 4 });
    actions.remove(read()[0]!.id);
    expect(read()).toHaveLength(0);
  });
  it("corrupt stored data does not crash and bad rows are dropped", () => {
    localStorage.setItem("studysprint.entries.v1", "{not json");
    expect(() => actions._reload()).not.toThrow();
    expect(
      sanitizeEntries([
        { date: "2026-02-30", subject: "X", minutes: 5, confidence: 3 },
        null,
        { date: T, subject: "Sci", minutes: 5, confidence: 3 },
      ]),
    ).toHaveLength(1);
  });
});

describe("settings validation and sanitization", () => {
  const validSettings = { weeklyGoalHours: "10", neglectDays: "7", examDate: "" };
  it("accepts the minimum and maximum weekly goals", () => {
    expect(validateSettings({ ...validSettings, weeklyGoalHours: "0.5" })).toEqual({});
    expect(validateSettings({ ...validSettings, weeklyGoalHours: "168" })).toEqual({});
    expect(sanitizeSettings({ weeklyGoalHours: 0.5 }).weeklyGoalHours).toBe(0.5);
  });
  it("rejects blank or sub-minimum weekly goals", () => {
    expect(validateSettings({ ...validSettings, weeklyGoalHours: "" }).goal).toBeTruthy();
    expect(validateSettings({ ...validSettings, weeklyGoalHours: "0.1" }).goal).toBeTruthy();
    expect(sanitizeSettings({ weeklyGoalHours: 0.1 }).weeklyGoalHours).toBe(10);
  });
  it("rejects weekly goals above 168 hours", () => {
    expect(validateSettings({ ...validSettings, weeklyGoalHours: "169" }).goal).toBeTruthy();
    expect(sanitizeSettings({ weeklyGoalHours: 169 }).weeklyGoalHours).toBe(10);
  });
  it("rejects invalid inactivity windows and impossible exam dates", () => {
    expect(validateSettings({ ...validSettings, neglectDays: "0" }).days).toBeTruthy();
    expect(validateSettings({ ...validSettings, examDate: "2026-02-30" }).examDate).toBeTruthy();
  });
  it("accepts a valid exam date", () => {
    expect(validateSettings({ ...validSettings, examDate: "2026-12-31" })).toEqual({});
  });
});

describe("history", () => {
  const data = [
    e("2026-12-07", "Mathematics", 60, 2, 1),
    e("2026-12-08", "Science", 30, 5, 2),
    e("2026-12-08", "English", 20, 3, 3),
    e("2026-11-20", "Mathematics", 20, 4, 4),
  ];
  it("newest date first", () => expect(sortHistory(data)[0]?.date).toBe("2026-12-08"));
  it("same-day sessions: most recently recorded first", () =>
    expect(
      sortHistory(data)
        .slice(0, 2)
        .map((x) => x.subject),
    ).toEqual(["English", "Science"]));
  it("filters by subject", () =>
    expect(filterHistory(data, { subject: "Mathematics" }).map((x) => x.date)).toEqual([
      "2026-12-07",
      "2026-11-20",
    ]));
  it("filters by date range inclusive", () =>
    expect(filterHistory(data, { from: "2026-12-07", to: "2026-12-07" })).toHaveLength(1));
  it("combines subject, range and search", () => {
    expect(
      filterHistory(data, { subject: "Mathematics", from: "2026-12-01", q: "math" }).map(
        (x) => x.date,
      ),
    ).toEqual(["2026-12-07"]);
    expect(filterHistory(data, { q: "zzz" })).toHaveLength(0);
  });
});

describe("rolling seven days", () => {
  const data = [
    e("2026-12-03", "Science", 30, 3),
    e("2026-12-02", "Science", 999, 3),
    e(T, "English", 45, 4),
    e("2026-12-10", "English", 100, 4),
  ];
  it("includes today and the 6 days before, not Mon-Sun", () =>
    expect(weekMinutes(data, T)).toBe(75));
  it("boundary: day 7 back is excluded", () =>
    expect(lastSevenDays(data, T).some((x) => x.date === "2026-12-02")).toBe(false));
  it("daily chart has 7 days ending today", () => {
    const d = weekDaily(data, T);
    expect(d).toHaveLength(7);
    expect(d[0]?.day).toBe("2026-12-03");
    expect(d[6]?.day).toBe(T);
  });
});

describe("goal progress and confidence", () => {
  it("computes percentage and remaining", () =>
    expect(goalProgress([e(T, "Science", 180, 3)], 10, T)).toMatchObject({
      done: 180,
      goal: 600,
      remaining: 420,
      pct: 30,
      achieved: false,
    }));
  it("caps at 100% when goal achieved", () =>
    expect(goalProgress([e(T, "Science", 700, 3)], 10, T)).toMatchObject({
      remaining: 0,
      pct: 100,
      achieved: true,
    }));
  it("average confidence", () =>
    expect(averageConfidence([e(T, "A", 10, 2), e(T, "B", 10, 5)])).toBe(3.5));
  it("average confidence empty = null", () => expect(averageConfidence([])).toBeNull());
  it("weakest = lowest average confidence", () =>
    expect(weakestSubjects([e(T, "Mathematics", 10, 1), e(T, "Science", 10, 4)])[0]?.subject).toBe(
      "Mathematics",
    ));
});

describe("smart alerts", () => {
  it("inactivity from latest session per subject", () => {
    const a = smartAlerts(
      [
        e("2026-12-06", "Science", 30, 3),
        e("2026-12-01", "Science", 30, 3),
        e(T, "English", 600, 3),
      ],
      ["Science", "English"],
      10,
      T,
      3,
    );
    expect(a.map((x) => x.message)).toContain(
      "You haven't studied Science for 3 days. Time to revise it!",
    );
  });
  it("never-studied subject is flagged", () =>
    expect(neglectedSubjects([e(T, "English", 10, 3)], ["English", "Science"], T, 3)).toEqual([
      { subject: "Science", lastDate: null, daysSince: null },
    ]));
  it("hours short of target", () => {
    const a = smartAlerts([e(T, "Science", 180, 3)], ["Science"], 10, T, 3);
    expect(a[0]?.message).toBe("You're 7 hours short of this week's target.");
  });
  it("goal achieved alert", () =>
    expect(smartAlerts([e(T, "Science", 600, 3)], ["Science"], 10, T, 3)[0]?.kind).toBe(
      "achieved",
    ));
  it("no sessions = no alerts", () => expect(smartAlerts([], ["Science"], 10, T, 3)).toEqual([]));
});
