import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  allSubjects,
  todayISO,
  useStudy,
  validateEntry,
  actions,
  type Entry,
  type FormErrors,
} from "@/lib/study";
import { Star } from "lucide-react";

const CONF = ["", "Lost", "Shaky", "Okay", "Good", "Mastered"];

export function SessionForm({
  initial,
  onDone,
  submitLabel = "Save session",
}: {
  initial?: Entry;
  onDone: (e: Omit<Entry, "id">) => void;
  submitLabel?: string;
}) {
  const { settings, entries } = useStudy();
  const subjects = allSubjects(settings, entries);
  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [custom, setCustom] = useState("");
  const [minutes, setMinutes] = useState(initial ? String(initial.minutes) : "");
  const [confidence, setConfidence] = useState(initial?.confidence ?? 0);
  const [errors, setErrors] = useState<FormErrors>({});

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const finalSubject = subject === "__new" ? custom.trim().slice(0, 40) : subject;
    const errs = validateEntry({ date, subject: finalSubject, minutes, confidence });
    if (subject === "__new" && !finalSubject) errs.subject = "Type a name for your new subject.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (subject === "__new" && !subjects.includes(finalSubject))
      actions.settings({ customSubjects: [...settings.customSubjects, finalSubject] });
    onDone({ date, subject: finalSubject, minutes: Number(minutes), confidence });
    if (!initial) {
      setMinutes("");
      setConfidence(0);
      setSubject("");
      setCustom("");
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Date" error={errors.date}>
          <Input
            type="date"
            value={date}
            max={todayISO()}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={!!errors.date}
          />
        </Field>
        <Field label="Minutes studied" error={errors.minutes}>
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            placeholder="e.g. 45"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            aria-invalid={!!errors.minutes}
          />
        </Field>
      </div>
      <Field label="Subject" error={errors.subject}>
        <Select value={subject} onValueChange={setSubject}>
          <SelectTrigger aria-invalid={!!errors.subject}>
            <SelectValue placeholder="Choose a subject" />
          </SelectTrigger>
          <SelectContent>
            {subjects.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
            <SelectItem value="__new">+ Add a new subject…</SelectItem>
          </SelectContent>
        </Select>
        {subject === "__new" && (
          <Input
            className="mt-2"
            autoFocus
            maxLength={40}
            placeholder="New subject name"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
        )}
      </Field>
      <Field label="How confident do you feel?" error={errors.confidence}>
        <div className="flex flex-wrap items-center gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => setConfidence(n)}
              aria-label={`Confidence ${n}`}
              aria-pressed={confidence === n}
              className={`flex items-center gap-1 rounded-xl border px-3 py-2 text-sm font-medium transition-all ${confidence >= n ? "border-primary bg-accent text-accent-foreground" : "border-input text-muted-foreground hover:border-primary/40"}`}
            >
              <Star className={`size-4 ${confidence >= n ? "fill-current" : ""}`} /> {n}
            </button>
          ))}
          <span className="ml-1 text-sm text-muted-foreground">{CONF[confidence]}</span>
        </div>
      </Field>
      <Button type="submit" size="lg" className="bg-gradient-primary shadow-glow hover:opacity-95">
        {submitLabel}
      </Button>
    </form>
  );
}
function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      {children}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
