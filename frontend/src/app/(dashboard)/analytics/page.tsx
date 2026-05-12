"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3, TrendingUp, Zap, CheckCircle2, XCircle,
  Clock, Activity, Calendar,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { analyticsApi, getApiError } from "@/lib/api";
import { formatRelativeTime, formatDuration, getStatusBg, formatNumber } from "@/lib/utils";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import toast from "react-hot-toast";

const DAYS_OPTIONS = [7, 14, 30, 90];

export default function AnalyticsPage() {
  const [stats, setStats] = useState<any>(null);
  const [executions, setExecutions] = useState<any[]>([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const [statsRes, execRes] = await Promise.all([
        analyticsApi.getOverview(days),
        analyticsApi.getExecutions({ page, limit: 20 }),
      ]);
      setStats(statsRes.data);
      setExecutions(execRes.data.executions || []);
      setTotalPages(execRes.data.pages || 1);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [days, page]);

  const tooltipStyle = {
    background: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "8px",
    fontSize: "12px",
  };

  return (
    <DashboardLayout title="Analytics">
      <div className="space-y-6">
        {/* Period selector */}
        <div className="flex items-center gap-2">
          {DAYS_OPTIONS.map((d) => (
            <Button
              key={d}
              size="sm"
              variant={days === d ? "default" : "outline"}
              onClick={() => setDays(d)}
            >
              {d}d
            </Button>
          ))}
        </div>

        {/* Summary cards */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-28 rounded-2xl shimmer" />)}
          </div>
        ) : stats && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {[
              { icon: Zap, label: "Total Executions", value: formatNumber(stats.total_executions), color: "text-blue-400", bg: "bg-blue-500/10" },
              { icon: CheckCircle2, label: "Successful", value: formatNumber(stats.successful_executions), color: "text-emerald-400", bg: "bg-emerald-500/10" },
              { icon: XCircle, label: "Failed", value: formatNumber(stats.failed_executions), color: "text-red-400", bg: "bg-red-500/10" },
              { icon: TrendingUp, label: "Success Rate", value: `${stats.avg_success_rate}%`, color: "text-violet-400", bg: "bg-violet-500/10" },
            ].map((s) => (
              <Card key={s.label}>
                <CardContent className="p-5">
                  <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center mb-3`}>
                    <s.icon className={`w-5 h-5 ${s.color}`} />
                  </div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-2xl font-bold mt-0.5">{s.value}</p>
                </CardContent>
              </Card>
            ))}
          </motion.div>
        )}

        {/* Charts */}
        {stats && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  Execution Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={stats.executions_by_day}>
                    <defs>
                      <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gf" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Area type="monotone" dataKey="success" name="Success" stroke="#8b5cf6" fill="url(#gs)" strokeWidth={2} />
                    <Area type="monotone" dataKey="failed" name="Failed" stroke="#ef4444" fill="url(#gf)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  Daily Volume
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={stats.executions_by_day}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="total" name="Total" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Execution log */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              Execution Log
            </CardTitle>
          </CardHeader>
          <CardContent>
            {executions.length === 0 && !loading ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                No executions yet
              </div>
            ) : (
              <div className="space-y-2">
                {executions.map((exec) => (
                  <div
                    key={exec.id}
                    className="flex items-center gap-4 p-3 rounded-xl hover:bg-accent/50 transition-colors text-sm"
                  >
                    <Badge className={getStatusBg(exec.status)} variant="outline">
                      {exec.status}
                    </Badge>
                    <span className="flex-1 font-medium truncate">{exec.workflow_name}</span>
                    {exec.duration_ms != null && (
                      <span className="text-muted-foreground shrink-0">
                        {formatDuration(exec.duration_ms)}
                      </span>
                    )}
                    <span className="text-muted-foreground text-xs shrink-0">
                      {exec.created_at ? formatRelativeTime(exec.created_at) : "—"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</Button>
                <span className="flex items-center text-sm text-muted-foreground px-2">{page} / {totalPages}</span>
                <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
