"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MockConnectNotice } from "./MockConnectNotice";

const TABS = [
  { href: "/", key: "room" as const, label: "Control room" },
  { href: "/setup/project", key: "project" as const, label: "Project" },
  { href: "/setup/repos", key: "repos" as const, label: "Git repos" },
  { href: "/setup/thinking", key: "thinking" as const, label: "Thinking" },
];

export type SetupTab = "project" | "repos" | "room" | "thinking";

export function tabFromPath(pathname: string): SetupTab {
  if (pathname.startsWith("/setup/project")) return "project";
  if (pathname.startsWith("/setup/repos") || pathname.startsWith("/setup/git")) return "repos";
  if (pathname.startsWith("/setup/thinking")) return "thinking";
  return "room";
}

export function SetupNav({
  current,
  mock = false,
}: {
  current?: SetupTab;
  mock?: boolean;
}) {
  const pathname = usePathname();
  const active = current ?? tabFromPath(pathname);

  return (
    <nav className="setup-nav" aria-label="Setup">
      <div className="setup-nav-tabs">
        {TABS.map(({ href, key, label }) => (
          <Link
            key={key}
            href={href}
            className={`setup-nav-tab${active === key ? " is-current" : ""}`}
            aria-current={active === key ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </div>
      {mock ? <MockConnectNotice /> : null}
    </nav>
  );
}
