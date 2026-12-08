"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { CheckCircle2, ExternalLink, ShieldCheck, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { InstagramIcon, YouTubeIcon } from "@/components/ui/platform-icons";
import { formatInTimezone } from "@/lib/utils";
import type { ConnectedAccount } from "@/types";

export default function AccountsPage() {
  const [accounts, setAccounts] = React.useState<ConnectedAccount[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadAccounts = React.useCallback(async () => {
    try {
      const res = await fetch("/api/accounts");
      const data = await res.json();
      setAccounts(data.accounts || []);
    } catch {
      toast.error("Could not load connected accounts");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadAccounts();
    const params = new URLSearchParams(window.location.search);
    if (params.get("connected")) {
      toast.success(`Connected ${params.get("connected")} successfully!`);
    } else if (params.get("demo_connected")) {
      toast.info(`Demo Mode: ${params.get("demo_connected")} simulated connection active.`);
    } else if (params.get("error")) {
      toast.error(`Connection error: ${params.get("error")}`);
    }
  }, [loadAccounts]);

  const disconnect = async (id: string) => {
    const res = await fetch(`/api/accounts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setAccounts((prev) => prev.filter((a) => a.id !== id));
      toast.success("Account disconnected.");
    }
  };

  const yt = accounts.find((a) => a.platform === "youtube");
  const ig = accounts.find((a) => a.platform === "instagram");

  return (
    <AppShell>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Connected Accounts</h1>
          <p className="text-sm text-muted-foreground">
            OAuth tokens are encrypted at rest with AES-256-GCM and refreshed automatically.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {/* YouTube Card */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15">
                  <YouTubeIcon className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-bold">YouTube</h2>
                  <p className="text-xs text-muted-foreground">YouTube Data API v3 • Resumable Upload</p>
                </div>
              </div>
              {yt ? (
                <Badge variant={yt.status === "connected" ? "success" : "destructive"}>
                  {yt.status === "connected" ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                  {yt.status}
                </Badge>
              ) : (
                <Badge variant="secondary">Not connected</Badge>
              )}
            </div>

            {loading ? (
              <Skeleton className="h-16" />
            ) : yt ? (
              <div className="rounded-xl bg-secondary/40 p-3.5 text-xs space-y-1">
                <p className="font-semibold text-sm">{yt.account_name}</p>
                <p className="text-muted-foreground">{yt.account_handle || yt.platform_account_id}</p>
                {yt.token_expires_at && (
                  <p className="text-muted-foreground">
                    Token auto-refreshes • Expires {formatInTimezone(yt.token_expires_at)}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Connect your Google account to upload YouTube Shorts and long-form videos directly.
              </p>
            )}

            <div className="flex items-center gap-2">
              <Button asChild className="flex-1">
                <a href="/api/auth/youtube">
                  {yt ? "Reconnect YouTube" : "Connect YouTube"}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
              {yt && (
                <Button variant="outline" size="icon" onClick={() => disconnect(yt.id)}>
                  <Trash2 className="h-4 w-4 text-rose-400" />
                </Button>
              )}
            </div>
          </div>

          {/* Instagram Card */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-500/15">
                  <InstagramIcon className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-bold">Instagram</h2>
                  <p className="text-xs text-muted-foreground">Instagram Graph API • Business / Creator</p>
                </div>
              </div>
              {ig ? (
                <Badge variant={ig.status === "connected" ? "success" : "destructive"}>
                  {ig.status === "connected" ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                  {ig.status}
                </Badge>
              ) : (
                <Badge variant="secondary">Not connected</Badge>
              )}
            </div>

            {loading ? (
              <Skeleton className="h-16" />
            ) : ig ? (
              <div className="rounded-xl bg-secondary/40 p-3.5 text-xs space-y-1">
                <p className="font-semibold text-sm">{ig.account_name}</p>
                <p className="text-muted-foreground">{ig.account_handle || ig.platform_account_id}</p>
                {ig.token_expires_at && (
                  <p className="text-muted-foreground">
                    60-day token • Auto-refreshes before {formatInTimezone(ig.token_expires_at)}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Requires an Instagram Business or Creator account linked to a Facebook Page.
              </p>
            )}

            <div className="flex items-center gap-2">
              <Button asChild className="flex-1">
                <a href="/api/auth/instagram">
                  {ig ? "Reconnect Instagram" : "Connect Instagram"}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
              {ig && (
                <Button variant="outline" size="icon" onClick={() => disconnect(ig.id)}>
                  <Trash2 className="h-4 w-4 text-rose-400" />
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="glass-card flex items-start gap-3 p-4 text-xs text-muted-foreground">
          <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
          <p>
            All access and refresh tokens are encrypted with <strong>AES-256-GCM</strong> before storing in
            Supabase Postgres and never returned to the browser.
          </p>
        </div>
      </motion.div>
    </AppShell>
  );
}
