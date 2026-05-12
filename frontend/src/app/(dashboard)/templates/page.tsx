"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, FileText, Zap, Play, Tag, Sparkles } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { templateApi, getApiError } from "@/lib/api";
import toast from "react-hot-toast";

const CATEGORIES = ["All", "Marketing", "Sales", "HR", "Finance", "DevOps", "Support", "AI"];

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    templateApi.list({ category: category !== "All" ? category.toLowerCase() : undefined, search: search || undefined })
      .then((r) => setTemplates(Array.isArray(r.data) ? r.data : (r.data.templates || [])))
      .catch((e) => toast.error(getApiError(e)))
      .finally(() => setLoading(false));
  }, [search, category]);

  const handleUse = async (id: string) => {
    try {
      const res = await templateApi.use(id);
      toast.success("Template applied! Opening builder...");
      router.push(`/workflows/${res.data.id}/builder`);
    } catch (e) {
      toast.error(getApiError(e));
    }
  };

  return (
    <DashboardLayout title="Templates">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <Input
            placeholder="Search templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
            className="sm:max-w-xs"
          />
          <div className="flex gap-2 flex-wrap">
            {CATEGORIES.map((c) => (
              <Button
                key={c}
                size="sm"
                variant={category === c ? "default" : "outline"}
                onClick={() => setCategory(c)}
              >
                {c}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <div key={i} className="h-48 rounded-2xl shimmer" />)}
          </div>
        ) : templates.length === 0 ? (
          <div className="text-center py-20">
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No templates found</h3>
            <p className="text-muted-foreground">Try a different search or category</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map((t, i) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Card className="hover:border-primary/30 transition-all group h-full flex flex-col">
                  <CardContent className="p-5 flex flex-col flex-1">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-600/20 flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5 text-violet-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm truncate">{t.name}</h3>
                        {t.category && (
                          <Badge variant="secondary" className="mt-1 text-xs">{t.category}</Badge>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground flex-1 mb-4 line-clamp-2">
                      {t.description || "AI-powered workflow template"}
                    </p>

                    <div className="flex items-center justify-between pt-3 border-t border-border">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Zap className="w-3.5 h-3.5" />
                        <span>{t.node_count || (t.nodes?.length ?? 0)} nodes</span>
                      </div>
                      <Button size="sm" variant="gradient" onClick={() => handleUse(t.id)} className="gap-1.5">
                        <Play className="w-3.5 h-3.5" />
                        Use Template
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
