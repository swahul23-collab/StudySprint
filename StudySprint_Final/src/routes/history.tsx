import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Search, Star, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, Panel } from "@/components/AppShell";
import { SessionForm } from "@/components/SessionForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { actions, fmtMinutes, filterHistory, useStudy, type Entry } from "@/lib/study";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Study history — StudySprint" },
      {
        name: "description",
        content: "Every study session you've logged, newest first — edit or delete any record.",
      },
      { property: "og:title", content: "Study history — StudySprint" },
      {
        property: "og:description",
        content: "Every study session you've logged, newest first — edit or delete any record.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});
const fmtDate = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function HistoryPage() {
  const { entries } = useStudy();
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const subjects = [...new Set(entries.map((e) => e.subject))].sort();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const list = filterHistory(entries, { subject: filter, from, to, q });
  const active = filter !== "all" || from || to || q;
  const reset = () => {
    setFilter("all");
    setFrom("");
    setTo("");
    setQ("");
  };

  return (
    <>
      <PageHeader
        title="Study history"
        subtitle={
          active
            ? `${list.length} of ${entries.length} sessions`
            : `${entries.length} sessions logged · newest first`
        }
      />
      {entries.length > 0 && (
        <Panel className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] lg:items-end">
          <div className="grid gap-1.5">
            <Label htmlFor="h-q">Search</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="h-q"
                className="pl-9"
                placeholder="Subject, date or minutes"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label>Subject</Label>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger aria-label="Subject filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All subjects</SelectItem>
                {subjects.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="h-from">From</Label>
            <Input
              id="h-from"
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="h-to">To</Label>
            <Input
              id="h-to"
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <Button variant="ghost" disabled={!active} onClick={reset}>
            <X /> Clear
          </Button>
        </Panel>
      )}
      {list.length === 0 ? (
        <Panel className="py-12 text-center">
          <p className="text-muted-foreground">
            {entries.length ? "No sessions match these filters." : "No sessions yet."}
          </p>
          <Button asChild className="mt-4 bg-gradient-primary">
            <Link to="/add">Add a session</Link>
          </Button>
        </Panel>
      ) : (
        <Panel className="p-0">
          <ul className="divide-y divide-border">
            {list.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{e.subject}</p>
                  <p className="text-sm text-muted-foreground">{fmtDate(e.date)}</p>
                </div>
                <span className="rounded-lg bg-accent px-2.5 py-1 text-sm font-medium text-accent-foreground">
                  {fmtMinutes(e.minutes)}
                </span>
                <span
                  className="flex items-center gap-0.5"
                  aria-label={`Confidence ${e.confidence} of 5`}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`size-4 ${n <= e.confidence ? "fill-primary text-primary" : "text-border"}`}
                    />
                  ))}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Edit"
                    onClick={() => setEditing(e)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setDeleting(e)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit session</DialogTitle>
          </DialogHeader>
          {editing && (
            <SessionForm
              initial={editing}
              submitLabel="Save changes"
              onDone={(v) => {
                actions.update(editing.id, v);
                setEditing(null);
                toast.success("Session updated");
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this session?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting &&
                `${deleting.subject} · ${fmtMinutes(deleting.minutes)} on ${fmtDate(deleting.date)}. This can't be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleting) actions.remove(deleting.id);
                setDeleting(null);
                toast.success("Session deleted");
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
