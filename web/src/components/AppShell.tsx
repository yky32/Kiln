"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { loadRoom, trainsOf } from "../lib/factory";
import type { StoredSession } from "../lib/session";
import { MockConnectNotice } from "./MockConnectNotice";
import { ProfileMenu } from "./ProfileMenu";

type NavItem = { href: string; label: string; icon: string; badge?: number };

function icon(path: string) {
  return (
    <svg className="mf-nav-icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const ICONS = {
  home: "M4 9.5 10 4l6 5.5V16H4z",
  inbox: "M4 5h12v10H4z M4 8h12",
  jobs: "M4 6h12 M4 10h12 M4 14h8",
  spend: "M5 14V8 M10 14V5 M15 14v-4",
  health: "M10 16s-5-3.2-5-7a3 3 0 0 1 5-2 3 3 0 0 1 5 2c0 3.8-5 7-5 7z",
  repos: "M5 5h10v10H5z M8 5v10",
  project: "M4 6h12v9H4z",
  thinking: "M10 4v6l3 2",
};

export function AppShell({
  session,
  mock = false,
  title,
  rail = false,
  action,
  children,
}: {
  session: StoredSession;
  mock?: boolean;
  title: string;
  rail?: boolean;
  action?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [inboxCount, setInboxCount] = useState(0);
  const [running, setRunning] = useState(0);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void loadRoom(session, mock)
        .then((loaded) => {
          if (!alive) return;
          const trains = trainsOf(loaded.room);
          setInboxCount(trains.filter((train) => train.waitingOnYou).length);
          setRunning(trains.filter((train) => train.motion === "moving").length);
        })
        .catch(() => undefined);
    };
    refresh();
    window.addEventListener("kiln-room", refresh);
    return () => {
      alive = false;
      window.removeEventListener("kiln-room", refresh);
    };
  }, [session, mock, pathname]);

  const work: NavItem[] = [
    { href: "/", label: "Home", icon: ICONS.home },
    { href: "/inbox", label: "Inbox", icon: ICONS.inbox, badge: inboxCount },
    { href: "/jobs", label: "Jobs", icon: ICONS.jobs },
  ];
  const insight: NavItem[] = [
    { href: "/spend", label: "Spend", icon: ICONS.spend },
    { href: "/health", label: "Health", icon: ICONS.health },
  ];
  const configure: NavItem[] = [
    { href: "/setup/repos", label: "Repositories", icon: ICONS.repos },
    { href: "/setup/project", label: "Project", icon: ICONS.project },
    { href: "/setup/thinking", label: "Thinking", icon: ICONS.thinking },
  ];

  function current(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderItems(items: NavItem[]) {
    return items.map((item) => (
      <Link key={item.href} href={item.href} className={`mf-nav-item${current(item.href) ? " is-current" : ""}`}>
        <span className="mf-nav-left">
          {icon(item.icon)}
          <span>{item.label}</span>
        </span>
        {item.badge ? <span className="mf-badge">{item.badge}</span> : null}
      </Link>
    ));
  }

  return (
    <div className={`mf-shell${rail ? " is-rail" : ""}`}>
      <aside className="mf-sidebar">
        <div className="mf-brand">
          <span className="mf-brand-mark">K</span>
          <span>Kiln</span>
        </div>
        <div className="mf-search">
          <span>Search</span>
          <span>Ctrl K</span>
        </div>
        <nav className="mf-nav-group" aria-label="Work">
          <div className="mf-nav-label">Work</div>
          {renderItems(work)}
        </nav>
        <nav className="mf-nav-group" aria-label="Insight">
          <div className="mf-nav-label">Insight</div>
          {renderItems(insight)}
        </nav>
        <nav className="mf-nav-group" aria-label="Configure">
          <div className="mf-nav-label">Configure</div>
          {renderItems(configure)}
        </nav>
        <div className="mf-sidebar-foot">
          <div className="mf-user">
            <ProfileMenu session={session} />
            <span>{session.displayName}</span>
          </div>
        </div>
      </aside>
      <div className="mf-main">
        <header className="mf-top">
          <h1>{title}</h1>
          <div className="mf-top-actions">
            {mock ? <MockConnectNotice /> : null}
            {action}
          </div>
        </header>
        <div className="mf-content">{children}</div>
        <footer className="mf-status">
          <span className={`mf-status-dot${mock ? " is-mock" : ""}`} />
          <span>{mock ? "Mock · kiln-core offline" : "Live"}</span>
          <span>{running} running</span>
        </footer>
      </div>
    </div>
  );
}
