"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Bell, Globe, Save, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import type { UserSettings } from "@/types";

export default function SettingsPage() {
  const [settings, setSettings] = React.useState<UserSettings>({
    email: "",
    full_name: "",
    default_timezone: "Asia/Kolkata",
    email_on_publish: true,
    email_on_failure: true
  });
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) setSettings(d.settings);
      })
      .catch(() => undefined);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          default_timezone: settings.default_timezone,
          email_on_publish: settings.email_on_publish,
          email_on_failure: settings.email_on_failure
        })
      });
      if (!res.ok) throw new Error("Failed to save settings");
      toast.success("Settings saved!");
    } catch (err: any) {
      toast.error(err.message || "Error saving settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage timezone defaults, email alerts, appearance, and PWA installability.
          </p>
        </div>

        <div className="glass-card p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Theme Appearance</p>
              <p className="text-xs text-muted-foreground">Dark theme by default with light mode toggle</p>
            </div>
            <ThemeToggle />
          </div>

          <div className="border-t border-border/60 pt-4">
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
              <Globe className="h-4 w-4 text-purple-400" />
              Default Scheduling Timezone
            </label>
            <select
              value={settings.default_timezone}
              onChange={(e) => setSettings({ ...settings, default_timezone: e.target.value })}
              className="flex h-10 w-full rounded-xl border border-input bg-background/60 px-3 text-sm"
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York</option>
              <option value="America/Los_Angeles">America/Los_Angeles</option>
              <option value="Europe/London">Europe/London</option>
              <option value="Asia/Dubai">Asia/Dubai</option>
            </select>
          </div>

          <div className="border-t border-border/60 pt-4 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Bell className="h-4 w-4 text-pink-400" />
              Email Notifications ({settings.email || "signed-in email"})
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Post Published</p>
                <p className="text-xs text-muted-foreground">Email me with live YouTube & Instagram links</p>
              </div>
              <Switch
                checked={settings.email_on_publish}
                onCheckedChange={(v) => setSettings({ ...settings, email_on_publish: v })}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Post Failed</p>
                <p className="text-xs text-muted-foreground">Alert me if publishing fails after 3 retries</p>
              </div>
              <Switch
                checked={settings.email_on_failure}
                onCheckedChange={(v) => setSettings({ ...settings, email_on_failure: v })}
              />
            </div>
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Preferences"}
          </Button>
        </div>

        <div className="glass-card flex items-start gap-3 p-4 text-xs text-muted-foreground">
          <Smartphone className="h-5 w-5 shrink-0 text-orange-400" />
          <p>
            <strong>Installable PWA:</strong> Open PostFlow in Chrome, Safari, or Edge on mobile/desktop and
            choose <em>Add to Home Screen</em> / <em>Install App</em> for an app-like experience.
          </p>
        </div>
      </motion.div>
    </AppShell>
  );
}
