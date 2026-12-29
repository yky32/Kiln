"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function ControlRoomIcon() {
  return (
    <svg className="setup-nav-icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3 13.5h14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="4.5" cy="13.5" r="2.1" fill="#fff" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="10" cy="13.5" r="2.1" fill="currentColor" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="15.5" cy="13.5" r="2.1" fill="#fff" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function ProjectIcon() {
  return (
    <svg className="setup-nav-icon" viewBox="0 0 20 20" aria-hidden="true">
      <rect x="3.2" y="4.2" width="13.6" height="11.6" rx="1.4" fill="#fff" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.2 8h13.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="10" cy="12.2" r="2" fill="#fff" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function GitReposIcon() {
  return (
    <svg className="setup-nav-icon" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="6" cy="5.2" r="2" fill="#fff" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="6" cy="14.8" r="2" fill="#fff" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="14.2" cy="10" r="2" fill="#fff" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6 7.2v5.6M7.8 5.8c3.2 0 4.4 1.6 4.6 2.6M7.8 14.2c3.2 0 4.4-1.6 4.6-2.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function ThinkingIcon() {
  return (
    <svg className="setup-nav-icon" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="7.2" fill="#fff" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 5.4v4.2l2.8 1.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const TABS = [
  { href: "/", key: "room" as const, label: "Control room", Icon: ControlRoomIcon },
  { href: "/setup/project", key: "project" as const, label: "Project", Icon: ProjectIcon },
  { href: "/setup/repos", key: "repos" as const, label: "Git repos", Icon: GitReposIcon },
  { href: "/setup/thinking", key: "thinking" as const, label: "Thinking", Icon: ThinkingIcon },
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
      {TABS.map(({ href, key, label, Icon }) => (
        <Link
          key={key}
          href={href}
          className={`setup-nav-tab${active === key ? " is-current" : ""}`}
          aria-current={active === key ? "page" : undefined}
        >
          <Icon />
          <span>{label}</span>
        </Link>
      ))}
      {mock ? <span className="station-chip chip-gold setup-nav-mock">Mock</span> : null}
    </nav>
  );
}
