import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";
import { PageHeader, Panel } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  actions,
  DEFAULT_SUBJECTS,
  MAX_WEEKLY_GOAL_HOURS,
  MIN_WEEKLY_GOAL_HOURS,
  useStudy,
  validateSettings,
  type SettingsErrors,
} from "@/lib/study";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Goals and settings — StudySprint" },
      {
        name: "description",
        content: "Set your weekly study-hours goal, neglect alert window and custom subjects.",
      },
      { property: "og:title", content: "Goals and settings — StudySprint" },
      {
        property: "og:description",
        content: "Set your weekly study-hours goal, neglect alert window and custom subjects.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});
function SettingsPage() {
  const { settings, ready } = useStudy();
  const [goal, setGoal] = useState("");
  const [days, setDays] = useState("");
  const [sub, setSub] = useState("");
  const [examName, setExamName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [err, setErr] = useState<SettingsErrors>({});
  useEffect(() => {
    if (ready) {
      setGoal(String(settings.weeklyGoalHours));
      setDays(String(settings.neglectDays));
      setExamName(settings.examName ?? "");
      setExamDate(settings.examDate ?? "");
    }
  }, [ready]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const g = Number(goal);
    const d = Number(days);
    const er = validateSettings({ weeklyGoalHours: goal, neglectDays: days, examDate });
    setErr(er);
    if (Object.keys(er).length) return;
    actions.settings({
      weeklyGoalHours: g,
      neglectDays: d,
      examName: examName.trim().slice(0, 60),
      examDate,
    });
    toast.success("Goals saved");
  };
  const addSub = () => {
    const s = sub.trim().slice(0, 40);
    if (!s) return;
    if (
      [...DEFAULT_SUBJECTS, ...settings.customSubjects].some(
        (x) => x.toLowerCase() === s.toLowerCase(),
      )
    ) {
      toast.error("That subject already exists");
      return;
    }
    actions.settings({ customSubjects: [...settings.customSubjects, s] });
    setSub("");
  };

  return (
    <>
      <PageHeader title="Goals & settings" subtitle="Tune StudySprint to your routine." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="font-semibold">Weekly goal</h2>
          <form onSubmit={save} noValidate className="mt-4 grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="weekly-goal">Study hours per week</Label>
              <Input
                id="weekly-goal"
                type="number"
                step="0.5"
                min={MIN_WEEKLY_GOAL_HOURS}
                max={MAX_WEEKLY_GOAL_HOURS}
                required
                value={goal}
                onChange={(e) => {
                  setGoal(e.target.value);
                  setErr((prev) => ({ ...prev, goal: undefined }));
                }}
              />
              {err.goal && <p className="text-sm text-destructive">{err.goal}</p>}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="neglect-days">Flag a subject as neglected after (days)</Label>
              <Input
                id="neglect-days"
                type="number"
                min={1}
                max={60}
                step={1}
                required
                value={days}
                onChange={(e) => {
                  setDays(e.target.value);
                  setErr((prev) => ({ ...prev, days: undefined }));
                }}
              />
              {err.days && <p className="text-sm text-destructive">{err.days}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="exam-name">Exam name (optional)</Label>
                <Input
                  id="exam-name"
                  maxLength={60}
                  placeholder="e.g. Board exams"
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="exam-date">Exam date (optional)</Label>
                <Input
                  id="exam-date"
                  type="date"
                  value={examDate}
                  onChange={(e) => {
                    setExamDate(e.target.value);
                    setErr((prev) => ({ ...prev, examDate: undefined }));
                  }}
                  aria-invalid={!!err.examDate}
                />
                {err.examDate && <p className="text-sm text-destructive">{err.examDate}</p>}
              </div>
            </div>
            <Button type="submit" className="bg-gradient-primary shadow-glow">
              Save goals
            </Button>
          </form>
        </Panel>
        <Panel>
          <h2 className="font-semibold">Subjects</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {DEFAULT_SUBJECTS.map((s) => (
              <span key={s} className="rounded-full bg-muted px-3 py-1 text-sm">
                {s}
              </span>
            ))}
            {settings.customSubjects.map((s) => (
              <span
                key={s}
                className="flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-sm text-accent-foreground"
              >
                {s}
                <button
                  aria-label={`Remove ${s}`}
                  onClick={() =>
                    actions.settings({
                      customSubjects: settings.customSubjects.filter((x) => x !== s),
                    })
                  }
                >
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Input
              maxLength={40}
              placeholder="Add a custom subject"
              value={sub}
              onChange={(e) => setSub(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSub()}
            />
            <Button variant="secondary" onClick={addSub}>
              Add
            </Button>
          </div>
          <div className="mt-8 border-t border-border pt-5">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="text-destructive">
                  Clear all sessions
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear all study history?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently deletes every session saved in this browser.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={() => {
                      actions.clearAll();
                      toast.success("History cleared");
                    }}
                  >
                    Clear all
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </Panel>
      </div>
    </>
  );
}
