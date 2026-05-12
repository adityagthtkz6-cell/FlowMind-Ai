"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  User, Lock, Bell, Palette, Key, Save, Eye, EyeOff, Trash2, AlertTriangle,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authApi, getApiError } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useTheme } from "next-themes";
import toast from "react-hot-toast";

const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Security", icon: Lock },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "api", label: "API Keys", icon: Key },
];

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const [tab, setTab] = useState("profile");

  const [profile, setProfile] = useState({
    full_name: user?.full_name || "",
    username: user?.username || "",
    email: user?.email || "",
  });

  const [passwords, setPasswords] = useState({ current: "", new_: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleProfileSave = async () => {
    setSaving(true);
    try {
      const res = await authApi.updateProfile(profile);
      updateUser(res.data);
      toast.success("Profile updated!");
    } catch (e) {
      toast.error(getApiError(e));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    if (passwords.new_ !== passwords.confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setSaving(true);
    try {
      await authApi.changePassword({ current_password: passwords.current, new_password: passwords.new_ });
      toast.success("Password changed successfully!");
      setPasswords({ current: "", new_: "", confirm: "" });
    } catch (e) {
      toast.error(getApiError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Settings">
      <div className="flex flex-col lg:flex-row gap-6 max-w-4xl">
        {/* Sidebar */}
        <nav className="lg:w-48 shrink-0">
          <div className="space-y-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  tab === t.id
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>
        </nav>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {tab === "profile" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <User className="w-4 h-4 text-primary" />
                    Profile Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold">
                      {user?.full_name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold">{user?.full_name}</p>
                      <p className="text-sm text-muted-foreground">@{user?.username}</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1.5">Full Name</label>
                    <Input
                      value={profile.full_name}
                      onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Username</label>
                    <Input
                      value={profile.username}
                      onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                      placeholder="username"
                      leftIcon={<span className="text-sm">@</span>}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Email</label>
                    <Input
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      type="email"
                      placeholder="email@example.com"
                    />
                  </div>
                  <Button onClick={handleProfileSave} loading={saving} className="gap-2">
                    <Save className="w-4 h-4" />
                    Save Changes
                  </Button>
                </CardContent>
              </Card>
            )}

            {tab === "security" && (
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Lock className="w-4 h-4 text-primary" />
                      Change Password
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Current Password</label>
                      <Input
                        type={showPw ? "text" : "password"}
                        value={passwords.current}
                        onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                        placeholder="••••••••"
                        rightIcon={
                          <button type="button" onClick={() => setShowPw(!showPw)}>
                            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">New Password</label>
                      <Input
                        type={showPw ? "text" : "password"}
                        value={passwords.new_}
                        onChange={(e) => setPasswords({ ...passwords, new_: e.target.value })}
                        placeholder="Min 8 characters"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">Confirm New Password</label>
                      <Input
                        type={showPw ? "text" : "password"}
                        value={passwords.confirm}
                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                        placeholder="Repeat new password"
                      />
                    </div>
                    <Button onClick={handlePasswordChange} loading={saving} className="gap-2">
                      <Save className="w-4 h-4" />
                      Update Password
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border-destructive/20 bg-destructive/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base text-destructive">
                      <AlertTriangle className="w-4 h-4" />
                      Danger Zone
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Permanently delete your account and all associated data. This action cannot be undone.
                    </p>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        if (confirm("Are you absolutely sure? This will delete your account permanently.")) {
                          logout();
                        }
                      }}
                      className="gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete Account
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}

            {tab === "appearance" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Palette className="w-4 h-4 text-primary" />
                    Appearance
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">Choose your preferred theme.</p>
                  <div className="flex gap-3">
                    {["light", "dark", "system"].map((t) => (
                      <button
                        key={t}
                        onClick={() => setTheme(t)}
                        className={`flex-1 py-3 rounded-xl border-2 text-sm font-medium capitalize transition-all ${
                          theme === t
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:border-primary/40"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {tab === "notifications" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Bell className="w-4 h-4 text-primary" />
                    Notification Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {[
                    { label: "Workflow execution completed", key: "exec_complete" },
                    { label: "Workflow execution failed", key: "exec_failed" },
                    { label: "Team member invited", key: "team_invite" },
                    { label: "Weekly summary report", key: "weekly_report" },
                  ].map((pref) => (
                    <label key={pref.key} className="flex items-center justify-between cursor-pointer group">
                      <span className="text-sm">{pref.label}</span>
                      <div className="relative">
                        <input type="checkbox" defaultChecked className="sr-only peer" />
                        <div className="w-10 h-6 bg-accent rounded-full peer-checked:bg-primary transition-colors" />
                        <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow transition-transform peer-checked:translate-x-4" />
                      </div>
                    </label>
                  ))}
                  <Button className="mt-2 gap-2">
                    <Save className="w-4 h-4" />
                    Save Preferences
                  </Button>
                </CardContent>
              </Card>
            )}

            {tab === "api" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Key className="w-4 h-4 text-primary" />
                    API Keys
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Use API keys to authenticate programmatic access to FlowMind AI.
                  </p>
                  <div className="p-4 rounded-xl bg-accent/50 border border-border font-mono text-xs text-muted-foreground select-all">
                    Bearer {user?.id ? `fm_sk_${user.id.replace(/-/g, "").slice(0, 32)}` : "..."}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Keep this key secret. Regenerate it if compromised.
                  </p>
                  <Button variant="outline" size="sm" className="mt-4">
                    Regenerate Key
                  </Button>
                </CardContent>
              </Card>
            )}
          </motion.div>
        </div>
      </div>
    </DashboardLayout>
  );
}
