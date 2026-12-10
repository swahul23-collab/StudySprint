import { Link } from "@tanstack/react-router";
import { LayoutDashboard, PlusCircle, History, Target, Zap } from "lucide-react";
import type { ReactNode } from "react";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/add", label: "Add session", icon: PlusCircle },
  { to: "/history", label: "History", icon: History },
  { to: "/settings", label: "Goals", icon: Target },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar p-5 md:flex">
        <Brand />
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground"
            >
              <Icon className="size-4" /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-gradient-primary p-4 text-primary-foreground shadow-glow">
          <p className="text-sm font-semibold">Small sprints win.</p>
          <p className="mt-1 text-xs opacity-80">Log every session — even 15 minutes counts.</p>
        </div>
      </aside>
      <header className="sticky top-0 z-20 flex items-center border-b border-border bg-card/90 px-4 py-3 backdrop-blur md:hidden">
        <Brand />
      </header>
      <main className="md:pl-64">
        <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 md:px-10 md:pb-12 md:pt-10">
          {children}
        </div>
      </main>
      <nav className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-4 rounded-2xl border border-border bg-card/95 p-1.5 shadow-card backdrop-blur md:hidden">
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true }}
            className="flex flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-medium text-muted-foreground data-[status=active]:bg-accent data-[status=active]:text-accent-foreground"
          >
            <Icon className="size-5" /> {label.split(" ")[0]}
          </Link>
        ))}
      </nav>
    </div>
  );
}
function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
        <Zap className="size-5" />
      </span>
      <span className="font-display text-lg font-semibold tracking-tight">StudySprint</span>
    </Link>
  );
}
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 animate-rise">
      <div>
        <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-2xl border border-border bg-card p-5 shadow-card animate-rise ${className}`}
    >
      {children}
    </section>
  );
}
