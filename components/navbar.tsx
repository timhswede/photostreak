"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, UserRound, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs: {
  href: string;
  label: string;
  icon: LucideIcon;
  matches: string[];
}[] = [
  { href: "/", label: "Today", icon: House, matches: ["/", "/dashboard"] },
  { href: "/account", label: "Profile", icon: UserRound, matches: ["/account"] },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="sticky bottom-0 z-100 mt-auto w-full border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-xl">
        {tabs.map(({ href, label, icon: Icon, matches }) => {
          const active = matches.includes(pathname);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-xs transition-colors outline-none focus-visible:text-foreground",
                  active
                    ? "font-semibold text-brand"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon
                  aria-hidden
                  className="size-6"
                  strokeWidth={active ? 2.25 : 1.75}
                />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
