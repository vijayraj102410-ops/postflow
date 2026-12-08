"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, LayoutDashboard, Link2, PlusSquare, Settings, Sparkles } from "lucide-react";
import { cn, isDemoMode } from "@/lib/utils";
import { ThemeToggle } from "./ThemeToggle";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/create", label: "Create", icon: PlusSquare },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/accounts", label: "Accounts", icon: Link2 },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-border/60 bg-background/80 backdrop-blur-xl z-30">
      <div className="flex h-16 items-center justify-between px-5 border-b border-border/50">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-lg shadow-pink-500/25">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight brand-text-gradient">PostFlow</span>
        </Link>
        <ThemeToggle />
      </div>

      <nav className="flex-1 space-y-1.5 p-3">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-brand-gradient text-white shadow-md shadow-pink-500/20"
                  : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border/50">
        <div className="rounded-2xl bg-brand-subtle p-3.5 border border-purple-500/20">
          <p className="text-xs font-semibold text-foreground">
            {isDemoMode() ? "Demo Preview Mode" : "Live Workspace"}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
            {isDemoMode()
              ? "Exploring with seed data. Add API keys in .env.local to publish live."
              : "Connected to Supabase & background scheduler."}
          </p>
        </div>
      </div>
    </aside>
  );
}
