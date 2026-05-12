"use client";

// Thin wrapper — mounts the builder with id="new" for new workflow creation
import WorkflowBuilderPage from "../../[id]/builder/page";

export default function NewWorkflowBuilderPage() {
  return <WorkflowBuilderPage params={{ id: "new" }} />;
}
