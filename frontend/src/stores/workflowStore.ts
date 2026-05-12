import { create } from "zustand";

export interface WorkflowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: {
    label: string;
    type: string;
    config: Record<string, unknown>;
    description?: string;
  };
  width?: number;
  height?: number;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  label?: string;
  type?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  status: "active" | "inactive" | "draft" | "archived";
  trigger_type: "manual" | "webhook" | "schedule" | "event";
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  settings: Record<string, unknown>;
  version: number;
  is_template: boolean;
  tags: string[];
  execution_count: number;
  last_executed_at?: string;
  owner_id: string;
  workspace_id?: string;
  created_at: string;
  updated_at: string;
  webhook_id?: string;
}

interface WorkflowState {
  workflows: Workflow[];
  currentWorkflow: Workflow | null;
  isLoading: boolean;
  isSaving: boolean;
  hasUnsavedChanges: boolean;

  setWorkflows: (workflows: Workflow[]) => void;
  setCurrentWorkflow: (workflow: Workflow | null) => void;
  updateCurrentNodes: (nodes: WorkflowNode[]) => void;
  updateCurrentEdges: (edges: WorkflowEdge[]) => void;
  setLoading: (loading: boolean) => void;
  setSaving: (saving: boolean) => void;
  setUnsavedChanges: (changed: boolean) => void;
  removeWorkflow: (id: string) => void;
  updateWorkflowInList: (id: string, updates: Partial<Workflow>) => void;
}

export const useWorkflowStore = create<WorkflowState>((set) => ({
  workflows: [],
  currentWorkflow: null,
  isLoading: false,
  isSaving: false,
  hasUnsavedChanges: false,

  setWorkflows: (workflows) => set({ workflows }),
  setCurrentWorkflow: (workflow) => set({ currentWorkflow: workflow, hasUnsavedChanges: false }),
  updateCurrentNodes: (nodes) =>
    set((state) => ({
      currentWorkflow: state.currentWorkflow
        ? { ...state.currentWorkflow, nodes }
        : null,
      hasUnsavedChanges: true,
    })),
  updateCurrentEdges: (edges) =>
    set((state) => ({
      currentWorkflow: state.currentWorkflow
        ? { ...state.currentWorkflow, edges }
        : null,
      hasUnsavedChanges: true,
    })),
  setLoading: (isLoading) => set({ isLoading }),
  setSaving: (isSaving) => set({ isSaving }),
  setUnsavedChanges: (hasUnsavedChanges) => set({ hasUnsavedChanges }),
  removeWorkflow: (id) =>
    set((state) => ({ workflows: state.workflows.filter((w) => w.id !== id) })),
  updateWorkflowInList: (id, updates) =>
    set((state) => ({
      workflows: state.workflows.map((w) => (w.id === id ? { ...w, ...updates } : w)),
    })),
}));
