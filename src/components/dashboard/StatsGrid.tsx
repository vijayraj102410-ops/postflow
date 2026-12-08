import { CalendarClock, CheckCircle2, AlertTriangle, TrendingUp } from "lucide-react";
import type { PostRecord } from "@/types";

export function StatsGrid({ posts }: { posts: PostRecord[] }) {
  const published = posts.filter((p) => p.status === "published" || p.status === "partial").length;
  const scheduled = posts.filter((p) => p.status === "scheduled").length;
  const failed = posts.filter((p) => p.status === "failed").length;
  const rate = published + failed > 0 ? Math.round((published / (published + failed)) * 100) : 100;

  const cards = [
    { label: "Published", value: published, icon: CheckCircle2, color: "text-emerald-400" },
    { label: "Scheduled", value: scheduled, icon: CalendarClock, color: "text-purple-400" },
    { label: "Failed", value: failed, icon: AlertTriangle, color: "text-rose-400" },
    { label: "Success Rate", value: `${rate}%`, icon: TrendingUp, color: "text-orange-400" }
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div key={c.label} className="glass-card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">{c.label}</span>
              <Icon className={`h-4 w-4 ${c.color}`} />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight">{c.value}</p>
          </div>
        );
      })}
    </div>
  );
}
