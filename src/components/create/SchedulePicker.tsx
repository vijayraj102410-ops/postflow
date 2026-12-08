"use client";

import * as React from "react";
import { Clock, Globe, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";

const TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Dubai",
  "Asia/Singapore"
];

interface Props {
  scheduledLocal: string;
  onScheduledLocalChange: (val: string) => void;
  timezone: string;
  onTimezoneChange: (tz: string) => void;
}

export function SchedulePicker({
  scheduledLocal,
  onScheduledLocalChange,
  timezone,
  onTimezoneChange
}: Props) {
  const applySuggestion = (daysOffset: number, hour: number, minute: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    d.setHours(hour, minute, 0, 0);
    if (d.getTime() <= Date.now()) {
      d.setDate(d.getDate() + 1);
    }
    const pad = (n: number) => String(n).padStart(2, "0");
    const formatted = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}`;
    onScheduledLocalChange(formatted);
  };

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-orange-400" />
          <h3 className="text-sm font-semibold">Schedule Date & Time</h3>
        </div>
        <span className="text-[11px] text-muted-foreground">Auto-retries 3x on failure</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs text-muted-foreground">Publish Date & Time</label>
          <Input
            type="datetime-local"
            value={scheduledLocal}
            onChange={(e) => onScheduledLocalChange(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1.5 flex items-center gap-1 text-xs text-muted-foreground">
            <Globe className="h-3 w-3" /> Timezone
          </label>
          <select
            value={timezone}
            onChange={(e) => onTimezoneChange(e.target.value)}
            className="flex h-10 w-full rounded-xl border border-input bg-background/60 px-3 text-sm"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          Best Time Suggestions (Peak Reels & Shorts Engagement)
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applySuggestion(0, 19, 0)}
            className="rounded-xl border border-border bg-secondary/50 px-3 py-1.5 text-xs font-medium hover:border-pink-500/50 transition-colors"
          >
            Today 7:00 PM
          </button>
          <button
            type="button"
            onClick={() => applySuggestion(1, 12, 30)}
            className="rounded-xl border border-border bg-secondary/50 px-3 py-1.5 text-xs font-medium hover:border-pink-500/50 transition-colors"
          >
            Tomorrow 12:30 PM
          </button>
          <button
            type="button"
            onClick={() => applySuggestion(1, 20, 30)}
            className="rounded-xl border border-border bg-secondary/50 px-3 py-1.5 text-xs font-medium hover:border-pink-500/50 transition-colors"
          >
            Tomorrow 8:30 PM
          </button>
        </div>
      </div>
    </div>
  );
}
