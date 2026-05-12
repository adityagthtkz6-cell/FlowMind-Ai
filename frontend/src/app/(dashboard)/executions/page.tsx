"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Zap, RefreshCw, ChevronRight } from "lucide-react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { analyticsApi, getApiError } from "@/lib/api";
import { formatRelativeTime, formatDuration, getStatusBg } from "@/lib/utils";
import toast from "react-hot-toast";

const STATUS_FILTERS = ["all", "success", "failed", "running", "pending"];

export default function ExecutionsPage() {
  const [executions, setExecutions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const res = await analyticsApi.getExecutions({
        page,
        limit: 25,
        status: statusFilter !== "all" ? statusFilter : undefined,
      });
      setExecutions(res.data.executions || []);
      setTotalPages(res.data.pages || 1);
    } catch (e) {
      toast.error(getApiError(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, statusFilter]);

  useEffect(() => {
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, [page, statusFilter]);

  return (
    <DashboardLayout title="Executions">
      <div className="space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          {STATUS_FILTERS.map((s) => (
            <Button
              key={s}
              size="sm"
              variant={statusFilter === s ? "default" : "outline"}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className="capitalize"
            >
              {s}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={load} className="ml-auto gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              Execution History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(8)].map((_, i) => <div key={i} className="h-12 rounded-xl shimmer" />)}
              </div>
            ) : executions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No executions found
              </div>
            ) : (
              <div className="space-y-1">
                {executions.map((exec, i) => (
                  <motion.div
                    key={exec.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.02 }}
                    className="flex items-center gap-4 p-3 rounded-xl hover:bg-accent/50 transition-colors text-sm group"
                  >
                    <Badge className={getStatusBg(exec.status)} variant="outline">
                      {exec.status}
                    </Badge>
                    <Link
                      href={`/workflows/${exec.workflow_id}/builder`}
                      className="flex-1 font-medium truncate hover:text-primary transition-colors"
                    >
                      {exec.workflow_name || exec.workflow_id}
                    </Link>
                    {exec.duration_ms != null && (
                      <span className="text-muted-foreground shrink-0 text-xs">
                        {formatDuration(exec.duration_ms)}
                      </span>
                    )}
                    <span className="text-muted-foreground text-xs shrink-0 hidden sm:block">
                      {exec.created_at ? formatRelativeTime(exec.created_at) : "—"}
                    </span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </motion.div>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-6">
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
