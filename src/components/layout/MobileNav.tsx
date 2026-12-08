"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./Sidebar";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 flex md:hidden items-center justify-around border-t border-border/60 bg-background/90 backdrop-blur-xl px-2 py-2 pb-safe">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition-colors",
              active ? "text-pink-500" : "text-muted-foreground"
            )}
          >
            <Icon className={cn("h-5 w-5", active && "scale-110 transition-transform")} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
