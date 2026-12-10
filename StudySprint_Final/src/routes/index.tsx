import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  Hourglass,
  Layers,
  PlusCircle,
  Star,
  Target,
  TrendingDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/AppShell";
import {
  allSubjects,
  averageConfidence,
  daysBetween,
  fmtMinutes,
  goalProgress,
  lastSevenDays,
  neglectedSubjects,
  smartAlerts,
  streak,
  subjectStats,
  todayISO,
  useStudy,
  weakestSubjects,
  weekDaily,
} from "@/lib/study";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — StudySprint" },
      {
        name: "description",
        content:
          "Your study week at a glance: hours, goal progress, weakest and neglected subjects.",
      },
      { property: "og:title", content: "Dashboard — StudySprint" },
      {
        property: "og:description",
        content:
          "Your study week at a glance: hours, goal progress, weakest and neglected subjects.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});
const COLORS = [1, 2, 3, 4, 5, 6].map((n) => `var(--chart-${n})`);

function Dashboard() {
  const { entries, settings, ready } = useStudy();
  const today = todayISO();
  const {
    done: week,
    remaining,
    pct,
    achieved,
  } = goalProgress(entries, settings.weeklyGoalHours, today);
  const stats = subjectStats(lastSevenDays(entries, today));
  const avgConf = averageConfidence(entries);
  const tracked = allSubjects(settings, entries).filter((s) => s !== "Other");
  const alerts = smartAlerts(
    entries,
    tracked,
    settings.weeklyGoalHours,
    today,
    settings.neglectDays,
  );
  const examIn = settings.examDate ? daysBetween(today, settings.examDate) : null;
  const weak = weakestSubjects(entries);
  const neglected = neglectedSubjects(
    entries,
    allSubjects(settings, entries).filter((s) => s !== "Other"),
    today,
    settings.neglectDays,
  );
  const daily = weekDaily(entries, today);
  const total = entries.reduce((s, e) => s + e.minutes, 0);

  if (ready && entries.length === 0)
    return (
      <>
        <PageHeader
          title="Welcome to StudySprint"
          subtitle="Log your first session to unlock your insights."
        />
        <Panel className="flex flex-col items-center py-16 text-center">
          <div className="grid size-14 place-items-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow">
            <PlusCircle />
          </div>
          <h2 className="mt-5 text-xl font-semibold">No study sessions yet</h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Add what you studied, for how long, and how confident you feel. We'll show you where to
            focus.
          </p>
          <Button asChild className="mt-6 bg-gradient-primary shadow-glow">
            <Link to="/add">Add your first session</Link>
          </Button>
        </Panel>
      </>
    );

  return (
    <>
      <PageHeader
        title="Your study week"
        subtitle="Here's how your sprint is going."
        action={
          <Button asChild className="bg-gradient-primary shadow-glow">
            <Link to="/add">
              <PlusCircle /> Add session
            </Link>
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat
          icon={Clock}
          label="Last 7 days"
          value={fmtMinutes(week)}
          hint="today + previous 6 days"
        />
        <Stat
          icon={Target}
          label="Weekly target"
          value={`${settings.weeklyGoalHours}h`}
          hint={`${pct}% complete`}
        />
        <Stat
          icon={Hourglass}
          label="Remaining"
          value={achieved ? "Done" : fmtMinutes(remaining)}
          hint={achieved ? "target reached" : "to hit your target"}
        />
        <Stat
          icon={TrendingDown}
          label="Weakest subject"
          value={weak[0]?.subject ?? "—"}
          hint={weak[0] ? `avg ${weak[0].avgConfidence.toFixed(1)} / 5` : undefined}
        />
        <Stat icon={Layers} label="Total sessions" value={String(entries.length)} hint="all time" />
        <Stat
          icon={Star}
          label="Avg confidence"
          value={avgConf === null ? "—" : `${avgConf.toFixed(1)} / 5`}
          hint="all sessions"
        />
        <Stat
          icon={Flame}
          label="Day streak"
          value={String(streak(entries, today))}
          hint="days in a row"
        />
        <Stat
          icon={CalendarClock}
          label={settings.examName || "Exam countdown"}
          value={
            examIn === null
              ? "—"
              : examIn < 0
                ? "Passed"
                : examIn === 0
                  ? "Today"
                  : `${examIn} days`
          }
          hint={examIn === null ? "set it in Goals" : undefined}
        />
      </div>

      <Panel className="mt-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <BellRing className="size-4 text-primary" /> Smart alerts
        </h2>
        <ul className="mt-3 grid gap-2" aria-live="polite">
          {alerts.slice(0, 5).map((a) => (
            <li
              key={a.message}
              className={`flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm ${a.kind === "achieved" ? "bg-success/10 text-success" : a.kind === "short" ? "bg-accent text-accent-foreground" : "bg-warning/10 text-foreground"}`}
            >
              {a.kind === "achieved" ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              ) : (
                <AlertTriangle
                  className={`mt-0.5 size-4 shrink-0 ${a.kind === "short" ? "" : "text-warning"}`}
                />
              )}
              <span>{a.message}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel className="mt-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">Weekly goal progress · {pct}%</h2>
          <span className="text-sm text-muted-foreground">
            {fmtMinutes(week)} / {settings.weeklyGoalHours}h
          </span>
        </div>
        <div
          className="mt-3 h-3 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Weekly goal progress"
        >
          <div
            className="h-full rounded-full bg-gradient-primary transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {pct >= 100
            ? "Goal reached — brilliant work! 🎉"
            : `${fmtMinutes(remaining)} to go in this 7-day window.`}
        </p>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <Panel className="lg:col-span-3">
          <h2 className="font-semibold">Last 7 days, day by day</h2>
          <p className="text-xs text-muted-foreground">Minutes studied per day</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer>
              <BarChart data={daily}>
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} width={32} />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  formatter={(v: number) => [fmtMinutes(v), "Studied"]}
                  labelFormatter={(l, p) =>
                    p?.[0]?.payload?.day ? `${l} · ${p[0].payload.day}` : l
                  }
                  contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }}
                />
                <Bar dataKey="minutes" radius={[8, 8, 0, 0]} fill="var(--primary)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel className="lg:col-span-2">
          <h2 className="font-semibold">Subject distribution</h2>
          <p className="text-xs text-muted-foreground">Last 7 days</p>
          {stats.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">No sessions in the last 7 days.</p>
          ) : (
            <>
              <div className="mt-2 h-40">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={stats}
                      dataKey="minutes"
                      nameKey="subject"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={stats.length > 1 ? 3 : 0}
                    >
                      {stats.map((s, i) => (
                        <Cell key={s.subject} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) => fmtMinutes(v)}
                      contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 grid gap-1.5 text-sm">
                {stats.map((s, i) => (
                  <li key={s.subject} className="flex items-center gap-2">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ background: COLORS[i % COLORS.length] }}
                    />
                    <span className="flex-1 truncate">{s.subject}</span>
                    <span className="text-muted-foreground">
                      {fmtMinutes(s.minutes)} · {week ? Math.round((s.minutes / week) * 100) : 0}%
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="flex items-center gap-2 font-semibold">
            <TrendingDown className="size-4 text-primary" /> Weakest subjects
          </h2>
          <p className="text-xs text-muted-foreground">Lowest average confidence</p>
          <ul className="mt-4 grid gap-3">
            {weak.map((s) => (
              <li key={s.subject}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{s.subject}</span>
                  <span className="text-muted-foreground">{s.avgConfidence.toFixed(1)} / 5</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary-glow"
                    style={{ width: `${(s.avgConfidence / 5) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <h2 className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="size-4 text-warning" /> Neglected subjects
          </h2>
          <p className="text-xs text-muted-foreground">
            Not studied in {settings.neglectDays}+ days
          </p>
          {neglected.length === 0 ? (
            <p className="mt-4 text-sm text-success">
              Every subject is getting attention. Nice balance!
            </p>
          ) : (
            <ul className="mt-4 grid gap-2">
              {neglected.map((n) => (
                <li
                  key={n.subject}
                  className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-sm"
                >
                  <span className="font-medium">{n.subject}</span>
                  <span className="text-muted-foreground">
                    {n.daysSince === null ? "Never studied" : `${n.daysSince} days ago`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  hint?: string | undefined;
}) {
  return (
    <Panel>
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="truncate">{label}</span>
        <span className="hidden size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground sm:grid">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-2 truncate font-display text-xl font-semibold sm:text-2xl" title={value}>
        {value}
      </p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </Panel>
  );
}
