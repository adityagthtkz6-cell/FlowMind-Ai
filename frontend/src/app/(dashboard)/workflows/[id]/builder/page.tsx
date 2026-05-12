"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import ReactFlow, {
  Background, Controls, MiniMap, Panel,
  addEdge, useNodesState, useEdgesState,
  Handle, Position,
  type Connection, type Edge, type Node,
  BackgroundVariant,
} from "reactflow";
import "reactflow/dist/style.css";
import { motion, AnimatePresence } from "framer-motion";
import {
  Save, Play, ArrowLeft, Settings2, Sparkles, Plus,
  ChevronRight, Zap, Bot, Globe, Mail, MessageCircle,
  Clock, GitBranch, Database, Webhook, Table, Shuffle,
  X, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { workflowApi, aiApi, getApiError } from "@/lib/api";
import { useWorkflowStore } from "@/stores/workflowStore";
import { NODE_COLORS } from "@/lib/utils";
import toast from "react-hot-toast";

const nodeTypes_config = [
  { type: "trigger", label: "Trigger", icon: Zap, description: "Start the workflow" },
  { type: "http_request", label: "HTTP Request", icon: Globe, description: "Call any REST API" },
  { type: "ai_agent", label: "AI Agent", icon: Bot, description: "Use Claude or GPT-4" },
  { type: "email", label: "Send Email", icon: Mail, description: "Send email via Resend" },
  { type: "whatsapp", label: "WhatsApp", icon: MessageCircle, description: "Send WhatsApp message" },
  { type: "delay", label: "Delay", icon: Clock, description: "Wait for a duration" },
  { type: "condition", label: "Condition", icon: GitBranch, description: "Branch based on logic" },
  { type: "database", label: "Database", icon: Database, description: "Query PostgreSQL" },
  { type: "webhook", label: "Webhook", icon: Webhook, description: "Send webhook request" },
  { type: "google_sheets", label: "Google Sheets", icon: Table, description: "Read/write sheets" },
  { type: "transform", label: "Transform", icon: Shuffle, description: "Transform data" },
];

function WorkflowNode({ data }: { data: { label: string; type: string; config: Record<string, unknown> } }) {
  const nodeConf = nodeTypes_config.find((n) => n.type === data.type);
  const Icon = nodeConf?.icon || Zap;
  const color = NODE_COLORS[data.type] || "#8b5cf6";
  const isTrigger = data.type === "trigger" || data.type === "webhook";
  const isCondition = data.type === "condition";

  return (
    <div
      className="rounded-xl border-2 bg-card shadow-card min-w-[180px] cursor-pointer select-none relative"
      style={{ borderColor: color + "60" }}
    >
      {/* Target handle — top (all nodes except triggers) */}
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Top}
          className="!w-3 !h-3 !border-2 !border-background"
          style={{ background: color }}
        />
      )}

      <div className="px-3 py-2 flex items-center gap-2 border-b border-border/50">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ backgroundColor: color + "20" }}
        >
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
        <span className="text-sm font-medium truncate">{data.label}</span>
      </div>
      <div className="px-3 py-2">
        <p className="text-xs text-muted-foreground">{nodeConf?.description || data.type}</p>
      </div>

      {/* Source handle — bottom (true branch for condition) */}
      <Handle
        type="source"
        position={Position.Bottom}
        id={isCondition ? "true" : undefined}
        className="!w-3 !h-3 !border-2 !border-background"
        style={{ background: color, left: isCondition ? "35%" : "50%" }}
      />

      {/* False branch handle for condition nodes */}
      {isCondition && (
        <Handle
          type="source"
          position={Position.Bottom}
          id="false"
          className="!w-3 !h-3 !border-2 !border-background"
          style={{ background: "#ef4444", left: "65%" }}
        />
      )}
    </div>
  );
}

const customNodeTypes = { workflowNode: WorkflowNode };

export default function WorkflowBuilderPage() {
  const routeParams = useParams();
  const router = useRouter();
  const id = routeParams?.id as string;
  const isNew = id === "new" || !id || id === "undefined";

  useEffect(() => {
    if (!id || id === "undefined") {
      router.replace("/workflows/new/builder");
    }
  }, [id, router]);

  const { currentWorkflow, setCurrentWorkflow, isSaving, setSaving } = useWorkflowStore();

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [workflowName, setWorkflowName] = useState("Untitled Workflow");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [aiSuggesting, setAiSuggesting] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");

  useEffect(() => {
    if (id && !isNew && id !== "undefined") {
      workflowApi.get(id).then((res) => {
        const wf = res.data;
        setCurrentWorkflow(wf);
        setWorkflowName(wf.name);
        if (wf.nodes?.length) {
          setNodes(wf.nodes.map((n: Node) => ({ ...n, type: "workflowNode" })));
        }
        if (wf.edges?.length) {
          setEdges(wf.edges);
        }
      }).catch(() => toast.error("Failed to load workflow"));
    }
  }, [id, isNew]);

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge({ ...connection, type: "smoothstep" }, eds)),
    [setEdges]
  );

  const addNode = useCallback((type: string, label: string) => {
    setNodes((nds) => {
      const count = nds.length;
      const col = count % 3;
      const row = Math.floor(count / 3);
      const newNode: Node = {
        id: `${type}-${Date.now()}`,
        type: "workflowNode",
        position: { x: 80 + col * 280, y: 80 + row * 160 },
        data: { label, type, config: {} },
      };
      return [...nds, newNode];
    });
  }, [setNodes]);

  const handleSave = async (): Promise<string | null> => {
    setSaving(true);
    try {
      const cleanNodes = nodes.map((n) => ({
        id: n.id,
        type: n.data?.type || "trigger",
        position: n.position,
        data: {
          label: n.data?.label || "",
          type: n.data?.type || "trigger",
          config: n.data?.config || {},
        },
      }));
      const cleanEdges = edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
        targetHandle: e.targetHandle ?? null,
        type: e.type || "smoothstep",
      }));
      const payload = {
        name: workflowName,
        nodes: cleanNodes,
        edges: cleanEdges,
      };
      if (isNew) {
        const res = await workflowApi.create({ ...payload, trigger_type: "manual" });
        const newId = res.data?.id;
        if (!newId) throw new Error("Save failed: no ID returned");
        toast.success("Workflow created!");
        router.replace(`/workflows/${newId}/builder`);
        return newId as string;
      } else {
        await workflowApi.update(id, payload);
        toast.success("Workflow saved!");
        return id;
      }
    } catch (err) {
      toast.error(getApiError(err));
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleRun = async () => {
    try {
      const runId = isNew ? await handleSave() : id;
      if (!runId) return;
      await workflowApi.execute(runId, { test_mode: true });
      toast.success("Test execution started!");
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleAiSuggest = async () => {
    if (!aiPrompt.trim()) return;
    setAiSuggesting(true);
    try {
      const res = await aiApi.suggestWorkflow({ description: aiPrompt });
      const suggestion = res.data;
      if (suggestion.nodes?.length) {
        const mapped = suggestion.nodes.map((n: Node) => ({ ...n, type: "workflowNode" }));
        setNodes(mapped);
        setEdges(suggestion.edges || []);
        setWorkflowName(suggestion.name || "AI Suggested Workflow");
        toast.success("AI workflow applied!");
        setAiPrompt("");
      }
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setAiSuggesting(false);
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Left Sidebar – Node Palette */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="shrink-0 border-r border-border bg-card flex flex-col overflow-hidden"
          >
            {/* Back + Name */}
            <div className="p-4 border-b border-border">
              <button
                onClick={() => router.push("/workflows")}
                className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-3 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                All Workflows
              </button>
              <input
                value={workflowName}
                onChange={(e) => setWorkflowName(e.target.value)}
                className="w-full text-sm font-semibold bg-transparent border-none outline-none focus:ring-2 focus:ring-primary/40 rounded px-1 py-0.5 truncate"
                placeholder="Workflow name..."
              />
            </div>

            {/* AI Suggest */}
            <div className="p-4 border-b border-border">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                AI Generate
              </p>
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Describe your automation..."
                className="w-full text-xs bg-accent/50 border border-border rounded-lg p-2.5 resize-none outline-none focus:ring-2 focus:ring-primary/40 h-16"
              />
              <Button
                size="sm"
                variant="gradient"
                className="w-full mt-2 gap-1.5"
                onClick={handleAiSuggest}
                loading={aiSuggesting}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Generate Workflow
              </Button>
            </div>

            {/* Node Types */}
            <div className="flex-1 overflow-y-auto p-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 px-1">
                Nodes
              </p>
              <div className="space-y-1">
                {nodeTypes_config.map(({ type, label, icon: Icon, description }) => (
                  <button
                    key={type}
                    onClick={() => addNode(type, label)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-accent transition-colors text-left group"
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: (NODE_COLORS[type] || "#8b5cf6") + "20" }}
                    >
                      <Icon className="w-4 h-4" style={{ color: NODE_COLORS[type] || "#8b5cf6" }} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{label}</p>
                      <p className="text-xs text-muted-foreground truncate">{description}</p>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Canvas */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="h-14 border-b border-border bg-card/80 backdrop-blur-sm flex items-center gap-3 px-4 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </Button>

          <div className="h-5 w-px bg-border" />

          <div className="flex items-center gap-2 flex-1">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-sm font-medium text-muted-foreground">FlowMind Builder</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {nodes.length} nodes · {edges.length} connections
            </span>
            {nodes.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => { setNodes([]); setEdges([]); }} className="gap-1.5 text-muted-foreground hover:text-destructive">
                <X className="w-3.5 h-3.5" />
                Clear
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleRun} className="gap-1.5">
              <Play className="w-4 h-4" />
              Test Run
            </Button>
            <Button variant="gradient" size="sm" onClick={handleSave} loading={isSaving} className="gap-1.5">
              <Save className="w-4 h-4" />
              Save
            </Button>
          </div>
        </div>

        {/* React Flow Canvas */}
        <div className="flex-1 relative">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={customNodeTypes}
            onNodeClick={(_, node) => setSelectedNode(node)}
            fitView
            className="bg-background"
            defaultEdgeOptions={{ type: "smoothstep", style: { stroke: "#8b5cf6", strokeWidth: 2 } }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1}
              color="hsl(var(--border))"
            />
            <Controls className="!bottom-6 !left-6" />
            <MiniMap
              className="!bottom-6 !right-6 !rounded-xl overflow-hidden"
              nodeColor={(n) => NODE_COLORS[n.data?.type] || "#8b5cf6"}
              maskColor="hsl(var(--background) / 0.8)"
            />

            {nodes.length === 0 && (
              <Panel position="top-center">
                <div className="mt-20 text-center pointer-events-none">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 border border-violet-500/20 flex items-center justify-center mx-auto mb-4">
                    <Zap className="w-8 h-8 text-violet-400" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">Start Building</h3>
                  <p className="text-muted-foreground text-sm max-w-xs">
                    Drag nodes from the left panel, or use AI to generate a workflow automatically.
                  </p>
                </div>
              </Panel>
            )}
          </ReactFlow>
        </div>
      </div>

      {/* Right Config Panel */}
      <AnimatePresence>
        {selectedNode && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="shrink-0 border-l border-border bg-card flex flex-col overflow-hidden"
          >
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold">Node Config</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setSelectedNode(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Node Label
                </label>
                <input
                  value={selectedNode.data.label as string}
                  onChange={(e) => {
                    setNodes((nds) =>
                      nds.map((n) =>
                        n.id === selectedNode.id
                          ? { ...n, data: { ...n.data, label: e.target.value } }
                          : n
                      )
                    );
                    setSelectedNode((prev) =>
                      prev ? { ...prev, data: { ...prev.data, label: e.target.value } } : null
                    );
                  }}
                  className="w-full text-sm bg-accent/50 border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Type
                </label>
                <div className="text-sm font-medium px-3 py-2 bg-accent/30 rounded-lg">
                  {selectedNode.data.type as string}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Node ID
                </label>
                <div className="text-xs text-muted-foreground px-3 py-2 bg-accent/30 rounded-lg font-mono truncate">
                  {selectedNode.id}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Configuration (JSON)
                </label>
                <textarea
                  value={JSON.stringify(selectedNode.data.config || {}, null, 2)}
                  onChange={(e) => {
                    try {
                      const cfg = JSON.parse(e.target.value);
                      setNodes((nds) =>
                        nds.map((n) =>
                          n.id === selectedNode.id
                            ? { ...n, data: { ...n.data, config: cfg } }
                            : n
                        )
                      );
                    } catch {}
                  }}
                  className="w-full text-xs font-mono bg-accent/50 border border-border rounded-lg p-2.5 resize-none outline-none focus:ring-2 focus:ring-primary/40 h-40"
                />
              </div>

              <Button
                variant="destructive"
                size="sm"
                className="w-full"
                onClick={() => {
                  setNodes((nds) => nds.filter((n) => n.id !== selectedNode.id));
                  setSelectedNode(null);
                }}
              >
                <X className="w-4 h-4 mr-2" />
                Remove Node
              </Button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
