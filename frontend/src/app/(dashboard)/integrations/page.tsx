"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Puzzle, Check, Loader2, Link2, Unlink } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { integrationApi, getApiError } from "@/lib/api";
import toast from "react-hot-toast";

export default function IntegrationsPage() {
  const [available, setAvailable] = useState<any[]>([]);
  const [connected, setConnected] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([integrationApi.getAvailable(), integrationApi.list()])
      .then(([avRes, conRes]) => {
        setAvailable(avRes.data.integrations || []);
        setConnected(conRes.data.integrations || []);
      })
      .catch((e) => toast.error(getApiError(e)))
      .finally(() => setLoading(false));
  }, []);

  const isConnected = (name: string) =>
    connected.some((c) => c.service_name === name);

  const handleConnect = async (service: any) => {
    setConnecting(service.name);
    try {
      await integrationApi.connect({
        service_name: service.name,
        credentials: {},
        config: {},
      });
      const res = await integrationApi.list();
      setConnected(res.data.integrations || []);
      toast.success(`${service.display_name} connected!`);
    } catch (e) {
      toast.error(getApiError(e));
    } finally {
      setConnecting(null);
    }
  };

  const handleDisconnect = async (name: string) => {
    const integration = connected.find((c) => c.service_name === name);
    if (!integration) return;
    try {
      await integrationApi.disconnect(integration.id);
      setConnected((prev) => prev.filter((c) => c.service_name !== name));
      toast.success("Integration disconnected");
    } catch (e) {
      toast.error(getApiError(e));
    }
  };

  return (
    <DashboardLayout title="Integrations">
      <div className="space-y-6">
        <div>
          <p className="text-muted-foreground">
            Connect your favorite tools and services to use in workflows.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => <div key={i} className="h-36 rounded-2xl shimmer" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {available.map((service, i) => {
              const conn = isConnected(service.name);
              return (
                <motion.div
                  key={service.name}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <Card className={`hover:border-primary/30 transition-all ${conn ? "border-emerald-500/30 bg-emerald-500/5" : ""}`}>
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-xl">
                          {service.icon || "🔌"}
                        </div>
                        {conn && (
                          <Badge variant="outline" className="border-emerald-500/20 bg-emerald-500/10 text-emerald-500 text-xs">
                            <Check className="w-3 h-3 mr-1" />
                            Connected
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-semibold text-sm mb-1">{service.display_name}</h3>
                      <p className="text-xs text-muted-foreground mb-4 line-clamp-2">
                        {service.description || `Connect to ${service.display_name}`}
                      </p>
                      <Button
                        size="sm"
                        variant={conn ? "outline" : "default"}
                        className="w-full gap-1.5"
                        onClick={() => conn ? handleDisconnect(service.name) : handleConnect(service)}
                        loading={connecting === service.name}
                      >
                        {conn ? (
                          <><Unlink className="w-3.5 h-3.5" />Disconnect</>
                        ) : (
                          <><Link2 className="w-3.5 h-3.5" />Connect</>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}

        {!loading && available.length === 0 && (
          <div className="text-center py-20">
            <Puzzle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No integrations available</h3>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
