"use client";

import * as React from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths
} from "date-fns";
import { ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InstagramIcon, YouTubeIcon } from "@/components/ui/platform-icons";
import { cn } from "@/lib/utils";
import type { PostRecord } from "@/types";

interface Props {
  posts: PostRecord[];
  onReschedule: (postId: string, newIso: string) => Promise<void>;
}

export function ContentCalendar({ posts, onReschedule }: Props) {
  const [cursor, setCursor] = React.useState(new Date());
  const [view, setView] = React.useState<"month" | "week">("month");
  const [draggedPostId, setDraggedPostId] = React.useState<string | null>(null);

  const days = React.useMemo(() => {
    if (view === "week") {
      const start = startOfWeek(cursor, { weekStartsOn: 1 });
      return Array.from({ length: 7 }, (_, i) => addDays(start, i));
    }
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    const arr: Date[] = [];
    let d = start;
    while (d <= end) {
      arr.push(d);
      d = addDays(d, 1);
    }
    return arr;
  }, [cursor, view]);

  const handleDropOnDay = async (targetDay: Date) => {
    if (!draggedPostId) return;
    const post = posts.find((p) => p.id === draggedPostId);
    setDraggedPostId(null);
    if (!post) return;

    const oldDate = post.scheduled_at ? new Date(post.scheduled_at) : new Date();
    const nextDate = new Date(targetDay);
    nextDate.setHours(oldDate.getHours(), oldDate.getMinutes(), 0, 0);

    await onReschedule(post.id, nextDate.toISOString());
    toast.success(`Rescheduled to ${format(nextDate, "dd MMM, hh:mm a")}`);
  };

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCursor(view === "month" ? subMonths(cursor, 1) : addDays(cursor, -7))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="min-w-[150px] text-center text-base font-bold">
            {format(cursor, "MMMM yyyy")}
          </h2>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCursor(view === "month" ? addMonths(cursor, 1) : addDays(cursor, 7))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="inline-flex rounded-xl bg-secondary/60 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setView("month")}
            className={cn("rounded-lg px-3 py-1.5", view === "month" && "bg-background shadow-sm")}
          >
            Month
          </button>
          <button
            type="button"
            onClick={() => setView("week")}
            className={cn("rounded-lg px-3 py-1.5", view === "week" && "bg-background shadow-sm")}
          >
            Week
          </button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Tip: Drag any scheduled post chip onto another date cell to reschedule it automatically.
      </p>

      <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-muted-foreground">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const dayPosts = posts.filter((p) => p.scheduled_at && isSameDay(new Date(p.scheduled_at), day));
          const isToday = isSameDay(day, new Date());
          const inMonth = view === "week" || isSameMonth(day, cursor);

          return (
            <div
              key={day.toISOString()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropOnDay(day)}
              className={cn(
                "min-h-[96px] rounded-xl border border-border/60 p-2 transition-colors",
                inMonth ? "bg-background/40" : "bg-secondary/20 opacity-45",
                isToday && "border-pink-500/60 bg-pink-500/5"
              )}
            >
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                <span className={cn(isToday && "text-pink-400")}>{format(day, "d")}</span>
              </div>

              <div className="space-y-1">
                {dayPosts.map((p) => (
                  <div
                    key={p.id}
                    draggable
                    onDragStart={() => setDraggedPostId(p.id)}
                    className="group flex cursor-grab items-center gap-1 rounded-lg bg-brand-subtle border border-purple-500/25 px-1.5 py-1 text-[11px] font-medium active:cursor-grabbing"
                  >
                    <GripVertical className="h-3 w-3 shrink-0 text-muted-foreground" />
                    {p.platforms.includes("youtube") && <YouTubeIcon className="h-3 w-3 shrink-0" />}
                    {p.platforms.includes("instagram") && <InstagramIcon className="h-3 w-3 shrink-0" />}
                    <span className="truncate">{p.youtube_config?.title || p.base_caption}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
