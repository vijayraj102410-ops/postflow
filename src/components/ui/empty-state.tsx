import * as React from "react";

export function EmptyState({
  title,
  description,
  action
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <svg className="mb-4 h-20 w-20" viewBox="0 0 96 96" fill="none">
        <defs>
          <linearGradient id="emptyGrad" x1="0" y1="0" x2="96" y2="96">
            <stop offset="0%" stopColor="#9333ea" />
            <stop offset="50%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
        </defs>
        <rect x="12" y="16" width="72" height="64" rx="18" fill="url(#emptyGrad)" fillOpacity="0.14" stroke="url(#emptyGrad)" strokeWidth="2" />
        <path d="M40 36L62 48L40 60V36Z" fill="url(#emptyGrad)" />
      </svg>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
