"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import type { AttentionInbox as Inbox } from "@/lib/attention/inbox";
import { ThemeToggle } from "./theme-toggle";
import { SettingsMenu } from "./settings-menu";
import { AttentionInbox } from "./attention-inbox";

const NAV = [
  { href: "/", label: "Studio" },
  { href: "/projects", label: "Products" },
  { href: "/roadmaps", label: "Roadmap" },
  { href: "/decisions", label: "Decisions" },
  { href: "/signals", label: "Signals" },
  { href: "/review", label: "Review" },
  { href: "/money", label: "Money" },
];

/**
 * Live wall clock for the header. Renders nothing until mounted so the
 * server/client markup matches, then ticks once a minute.
 *
 * The rest of the studio uses the same live clock for activity and review data.
 */
let currentClock = new Date();
const getClockSnapshot = () => currentClock;
const getServerClockSnapshot = () => null;
const subscribeClock = (onStoreChange: () => void) => {
  currentClock = new Date();
  const t = setInterval(() => {
    currentClock = new Date();
    onStoreChange();
  }, 30_000);
  return () => clearInterval(t);
};

function useClock() {
  return useSyncExternalStore(subscribeClock, getClockSnapshot, getServerClockSnapshot);
}

export function AppHeader({
  inbox,
}: {
  inbox: Inbox;
}) {
  const pathname = usePathname();
  const now = useClock();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-bg-elevated focus:px-3 focus:py-2 focus:text-sm focus:font-semibold">
        Skip to content
      </a>
      <div className="mx-auto flex h-[68px] w-full max-w-[1400px] items-center gap-2 px-3 lg:gap-6 lg:px-6">
        {/* Logo */}
        <Link
          href="/"
          className="brand-mark relative isolate flex shrink-0 items-center gap-1.5 lg:gap-3"
          aria-label="Noah Glushien Product Studio home"
        >
          <Image
            src="/images/ng-studio-cards.png"
            alt=""
            width={530}
            height={600}
            loading="eager"
            unoptimized
            className="h-10 w-auto lg:h-[60px]"
          />
          <span className="brand-divider h-7 w-px shrink-0 lg:h-10" aria-hidden="true" />
          <span className="flex flex-col leading-none">
            <span className="brand-name text-[15px] font-extrabold tracking-tight lg:text-[19px]">
              Noah Glushien
            </span>
            <span className="brand-subtitle mt-1 text-[8px] font-bold tracking-[0.22em] lg:mt-1.5 lg:text-[10px] lg:tracking-[0.27em]">
              PRODUCT STUDIO
            </span>
          </span>
        </Link>

        <AppNavigation pathname={pathname} className="mx-auto hidden items-center md:flex xl:gap-1" />

        {/* Right cluster */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:gap-3">
          <div className="hidden text-right leading-tight xl:block">
            <div className="text-sm font-medium text-fg">
              {now
                ? now.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
                : " "}
            </div>
            <div className="text-xs text-muted">
              {now
                ? now.toLocaleTimeString("en-US", {
                    weekday: "short",
                    hour: "numeric",
                    minute: "2-digit",
                  })
                : " "}
            </div>
          </div>
          <ThemeToggle />
          <SettingsMenu />
          <AttentionInbox inbox={inbox} />
        </div>
      </div>
      <AppNavigation pathname={pathname} className="grid grid-cols-4 items-center border-t border-line px-2 pb-1 min-[380px]:flex min-[380px]:justify-between min-[380px]:px-1.5 md:hidden" />
    </header>
  );
}

function AppNavigation({ pathname, className }: { pathname: string; className: string }) {
  return (
    <nav aria-label="Main navigation" className={className}>
      {NAV.map(({ href, label }) => {
        const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative whitespace-nowrap rounded-lg px-[3px] py-2 text-xs font-medium md:px-1.5 md:text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-accent xl:px-3.5 xl:text-sm",
              active ? "text-fg" : "text-muted hover:text-fg"
            )}
          >
            {label}
            {active && <span className="absolute inset-x-1 -bottom-px md:inset-x-1.5 h-0.5 rounded-full bg-accent xl:inset-x-3" />}
          </Link>
        );
      })}
    </nav>
  );
}
