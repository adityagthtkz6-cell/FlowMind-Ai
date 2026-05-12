"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Workflow, Zap, Bot, TrendingUp, TrendingDown, Play,
  Plus, ArrowRight, Clock, CheckCircle2, XCircle, AlertCircle,
  BarChart3, Users, Sparkles,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { workflowApi, analyticsApi, getApiError } from "@/lib/api";
import { formatRelativeTime, formatDuration, getStatusBg, formatNumber } from "@/lib/utils";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import toast from "react-hot-toast";
import { useAuthStore } from "@/stores/authStore";

interface Stats {
  total_workflows: number;
  active_workflows: number;
  total_executions: number;
  successful_executions: number;
  failed_executions: number;
  total_tokens: number;
  avg_success_rate: number;
  executions_by_day: Array<{ date: string; total: number; success: number; failed: number }>;
  top_workflows: Array<{ id: string; name: string; executions: number; status: string }>;
}

const statCards = (stats: Stats) => [
  {
    title: "Active Workflows", value: stats.active_workflows, total: stats.total_workflows,
    icon: Workflow, color: "text-violet-400", bg: "bg-violet-500/10",
    trend: `${stats.total_workflows} total`,
  },
  {
    title: "Total Executions", value: formatNumber(stats.total_executions), total: null,
    icon: Zap, color: "text-blue-400", bg: "bg-blue-500/10",
    trend: `${stats.avg_success_rate}% success rate`,
  },
  {
    title: "AI Tokens Used", value: formatNumber(stats.total_tokens), total: null,
    icon: Bot, color: "text-amber-400", bg: "bg-amber-500/10",
    trend: "This month",
  },
  {
    title: "Success Rate", value: `${stats.avg_success_rate}%`, total: null,
    icon: TrendingUp, color: "text-emerald-400", bg: "bg-emerald-500/10",
    trend: `${stats.failed_executions} failed`,
  },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};
const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentExecutions, setRecentExecutions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, execRes] = await Promise.all([
          analyticsApi.getOverview(30),
          analyticsApi.getExecutions({ limit: 8 }),
        ]);
        setStats(statsRes.data);
        setRecentExecutions(execRes.data.executions || []);
      } catch (err) {
        toast.error(getApiError(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  };

  if (loading) return (
    <DashboardLayout title="Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 rounded-2xl shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-2xl shimmer" />
          <div className="h-64 rounded-2xl shimmer" />
        </div>
      </div>
    </DashboardLayout>
  );

  const s = stats || { total_workflows: 0, active_workflows: 0, total_executions: 0, successful_executions: 0, failed_executions: 0, total_tokens: 0, avg_success_rate: 0, executions_by_day: [], top_workflows: [] };

  return (
    <DashboardLayout title="Dashboard">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="space-y-6"
      >
        {/* Greeting */}
        <motion.div variants={item} className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">
              {greeting()}, {user?.full_name?.split(" ")[0]} 👋
            </h2>
            <p className="text-muted-foreground mt-1">
              Here&apos;s what&apos;s happening with your automations today.
            </p>
          </div>
          <Link href="/workflows/new">
            <Button variant="gradient" className="gap-2">
              <Plus className="w-4 h-4" />
              New Workflow
            </Button>
          </Link>
        </motion.div>

        {/* Stats Cards */}
        <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards(s).map((card) => (
            <Card key={card.title} className="relative overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center`}>
                    <card.icon className={`w-5 h-5 ${card.color}`} />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">{card.title}</p>
                  <p className="text-2xl font-bold">{card.value}</p>
                  <p className="text-xs text-muted-foreground">{card.trend}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Executions Chart */}
          <motion.div variants={item} className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  Executions (Last 30 days)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {s.executions_by_day.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={s.executions_by_day}>
                      <defs>
                        <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorFailed" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                      <Area type="monotone" dataKey="success" stroke="#8b5cf6" fill="url(#colorSuccess)" strokeWidth={2} />
                      <Area type="monotone" dataKey="failed" stroke="#ef4444" fill="url(#colorFailed)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
                    No execution data yet. Run your first workflow!
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Top Workflows */}
          <motion.div variants={item}>
            <Card className="h-full">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="w-4 h-4 text-primary" />
                  Top Workflows
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {s.top_workflows.length > 0 ? s.top_workflows.map((wf, i) => (
                  <Link key={wf.id} href={`/workflows/${wf.id}`}>
                    <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent transition-colors cursor-pointer">
                      <span className="text-sm font-bold text-muted-foreground w-5">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{wf.name}</p>
                        <p className="text-xs text-muted-foreground">{wf.executions} runs</p>
                      </div>
                      <Badge className={getStatusBg(wf.status)} variant="outline">
                        {wf.status}
                      </Badge>
                    </div>
                  </Link>
                )) : (
                  <div className="text-center py-8">
                    <Workflow className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No workflows yet</p>
                    <Link href="/workflows/new" className="mt-2 inline-block">
                      <Button size="sm" variant="outline" className="mt-2">Create one</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Recent Executions */}
        <motion.div variants={item}>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" />
                  Recent Executions
                </CardTitle>
                <Link href="/executions">
                  <Button variant="ghost" size="sm" className="gap-1 text-xs">
                    View all <ArrowRight className="w-3 h-3" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {recentExecutions.length > 0 ? (
                <div className="space-y-2">
                  {recentExecutions.map((exec) => (
                    <div key={exec.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-accent/50 transition-colors">
                      <div className="shrink-0">
                        {exec.status === "success" && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                        {exec.status === "failed" && <XCircle className="w-5 h-5 text-red-500" />}
                        {exec.status === "running" && <Play className="w-5 h-5 text-blue-500 animate-pulse" />}
                        {exec.status === "pending" && <AlertCircle className="w-5 h-5 text-yellow-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{exec.workflow_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {exec.created_at ? formatRelativeTime(exec.created_at) : "Just now"}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <Badge className={getStatusBg(exec.status)} variant="outline">
                          {exec.status}
                        </Badge>
                        {exec.duration_ms && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDuration(exec.duration_ms)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10">
                  <Zap className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground font-medium">No executions yet</p>
                  <p className="text-sm text-muted-foreground mt-1">Run a workflow to see execution history here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
