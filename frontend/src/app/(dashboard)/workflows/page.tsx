"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Plus, Search, Filter, Play, Pause, Copy, Trash2,
  Workflow, Zap, Clock, MoreHorizontal, RefreshCw,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { workflowApi, getApiError } from "@/lib/api";
import { formatRelativeTime, getStatusBg, truncate } from "@/lib/utils";
import toast from "react-hot-toast";
import type { Workflow as WorkflowType } from "@/stores/workflowStore";

const TRIGGER_LABELS: Record<string, string> = {
  manual: "Manual", webhook: "Webhook", schedule: "Schedule", event: "Event",
};

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<WorkflowType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const load = async () => {
    setLoading(true);
    try {
      const res = await workflowApi.list({ search: search || undefined, status: statusFilter !== "all" ? statusFilter : undefined });
      setWorkflows(Array.isArray(res.data) ? res.data : (res.data.workflows || []));
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [search, statusFilter]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await workflowApi.delete(id);
      setWorkflows((prev) => prev.filter((w) => w.id !== id));
      toast.success("Workflow deleted");
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleClone = async (id: string) => {
    try {
      const res = await workflowApi.clone(id);
      setWorkflows((prev) => [res.data, ...prev]);
      toast.success("Workflow cloned");
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    try {
      await workflowApi.update(id, { status: newStatus });
      setWorkflows((prev) => prev.map((w) => w.id === id ? { ...w, status: newStatus } : w));
      toast.success(`Workflow ${newStatus === "active" ? "activated" : "deactivated"}`);
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleExecute = async (id: string) => {
    try {
      await workflowApi.execute(id, { test_mode: false });
      toast.success("Workflow execution started");
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const filtered = workflows.filter((w) =>
    w.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout title="Workflows">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div>
            <p className="text-muted-foreground">Build and manage your automated workflows</p>
          </div>
          <Link href="/workflows/new/builder">
            <Button variant="gradient" className="gap-2">
              <Plus className="w-4 h-4" />
              New Workflow
            </Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Input
            placeholder="Search workflows..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
            className="sm:max-w-xs"
          />
          <div className="flex gap-2">
            {["all", "active", "inactive", "draft"].map((s) => (
              <Button
                key={s}
                size="sm"
                variant={statusFilter === s ? "default" : "outline"}
                onClick={() => setStatusFilter(s)}
                className="capitalize"
              >
                {s}
              </Button>
            ))}
          </div>
          <Button variant="ghost" size="icon" onClick={load} title="Refresh">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        {/* Workflow Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-52 rounded-2xl shimmer" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Workflow className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No workflows found</h3>
            <p className="text-muted-foreground mb-6">
              {search ? "Try a different search term" : "Create your first workflow to get started"}
            </p>
            <Link href="/workflows/new/builder">
              <Button variant="gradient" className="gap-2">
                <Plus className="w-4 h-4" />
                Create Workflow
              </Button>
            </Link>
          </div>
        ) : (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {filtered.map((workflow, i) => (
              <motion.div
                key={workflow.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="hover:border-primary/30 transition-all group">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <Link href={`/workflows/${workflow.id}/builder`}>
                          <h3 className="font-semibold truncate hover:text-primary transition-colors cursor-pointer">
                            {workflow.name}
                          </h3>
                        </Link>
                        {workflow.description && (
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {truncate(workflow.description, 60)}
                          </p>
                        )}
                      </div>
                      <Badge className={getStatusBg(workflow.status)} variant="outline">
                        {workflow.status}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
                      <div className="flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5" />
                        <span>{TRIGGER_LABELS[workflow.trigger_type] || workflow.trigger_type}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Play className="w-3.5 h-3.5" />
                        <span>{workflow.execution_count} runs</span>
                      </div>
                      {workflow.last_executed_at && (
                        <div className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{formatRelativeTime(workflow.last_executed_at)}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-border">
                      <Link href={`/workflows/${workflow.id}/builder`} className="flex-1">
                        <Button size="sm" variant="outline" className="w-full gap-1.5">
                          Open Builder
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleStatus(workflow.id, workflow.status)}
                        title={workflow.status === "active" ? "Deactivate" : "Activate"}
                      >
                        {workflow.status === "active" ? <Pause className="w-4 h-4 text-yellow-500" /> : <Play className="w-4 h-4 text-green-500" />}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleClone(workflow.id)}
                        title="Clone"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(workflow.id, workflow.name)}
                        title="Delete"
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
