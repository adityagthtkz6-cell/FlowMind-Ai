"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Users, UserPlus, Trash2, Shield, Mail } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { teamApi, getApiError } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import toast from "react-hot-toast";

const ROLE_COLORS: Record<string, string> = {
  owner: "border-violet-500/20 bg-violet-500/10 text-violet-400",
  admin: "border-blue-500/20 bg-blue-500/10 text-blue-400",
  member: "border-slate-500/20 bg-slate-500/10 text-slate-400",
};

export default function TeamPage() {
  const { user } = useAuthStore();
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    teamApi.getMembers()
      .then((r) => setMembers(r.data.members || []))
      .catch((e) => toast.error(getApiError(e)))
      .finally(() => setLoading(false));
  }, []);

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      await teamApi.invite({ email: inviteEmail, role: inviteRole });
      toast.success(`Invitation sent to ${inviteEmail}`);
      setInviteEmail("");
    } catch (e) {
      toast.error(getApiError(e));
    } finally {
      setInviting(false);
    }
  };

  const handleRemove = async (memberId: string, name: string) => {
    if (!confirm(`Remove ${name} from the team?`)) return;
    try {
      await teamApi.removeMember(memberId);
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      toast.success("Member removed");
    } catch (e) {
      toast.error(getApiError(e));
    }
  };

  return (
    <DashboardLayout title="Team">
      <div className="space-y-6 max-w-3xl">
        {/* Invite */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-primary" />
              Invite Team Member
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                placeholder="teammate@company.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4" />}
                className="flex-1"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="px-3 text-sm bg-accent border border-border rounded-lg outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <Button onClick={handleInvite} loading={inviting} className="gap-2">
                <UserPlus className="w-4 h-4" />
                Invite
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Members list */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              Team Members ({members.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => <div key={i} className="h-14 rounded-xl shimmer" />)}
              </div>
            ) : members.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground text-sm">
                No team members yet. Invite someone!
              </p>
            ) : (
              <div className="space-y-2">
                {members.map((member) => (
                  <motion.div
                    key={member.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-4 p-3 rounded-xl hover:bg-accent/50 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm shrink-0">
                      {member.full_name?.[0]?.toUpperCase() || member.email?.[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{member.full_name || member.email}</p>
                      <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                    </div>
                    <Badge variant="outline" className={ROLE_COLORS[member.role] || ROLE_COLORS.member}>
                      <Shield className="w-3 h-3 mr-1" />
                      {member.role}
                    </Badge>
                    {member.id !== user?.id && member.role !== "owner" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRemove(member.id, member.full_name || member.email)}
                        className="text-destructive hover:text-destructive shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
