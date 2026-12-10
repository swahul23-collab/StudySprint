import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/AppShell";
import { SessionForm } from "@/components/SessionForm";
import { actions } from "@/lib/study";

export const Route = createFileRoute("/add")({
  head: () => ({
    meta: [
      { title: "Add study session — StudySprint" },
      {
        name: "description",
        content: "Log the date, subject, minutes and confidence of a study session.",
      },
      { property: "og:title", content: "Add study session — StudySprint" },
      {
        property: "og:description",
        content: "Log the date, subject, minutes and confidence of a study session.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AddPage,
});
function AddPage() {
  const nav = useNavigate();
  return (
    <>
      <PageHeader
        title="Add a study session"
        subtitle="Every logged minute sharpens your insights."
      />
      <Panel className="max-w-2xl">
        <SessionForm
          onDone={(e) => {
            actions.add(e);
            toast.success("Session saved");
            void nav({ to: "/history" });
          }}
        />
      </Panel>
    </>
  );
}
