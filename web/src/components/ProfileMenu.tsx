"use client";

import { useEffect, useId, useRef, useState } from "react";
import { githubAvatarUrl, initialsFromName } from "../lib/avatar";
import { clearSession, type StoredSession } from "../lib/session";

function ProfileAvatar({
  session,
  size = "header",
}: {
  session: StoredSession;
  size?: "header" | "menu";
}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const login = session.githubLogin?.trim() || null;
  const showPhoto = Boolean(login) && !photoFailed;
  const className = size === "menu" ? "profile-avatar profile-avatar-menu" : "profile-avatar";

  return (
    <span className={className} aria-hidden="true">
      {showPhoto && login ? (
        <img
          src={githubAvatarUrl(login)}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setPhotoFailed(true)}
        />
      ) : (
        initialsFromName(session.displayName)
      )}
    </span>
  );
}

export function ProfileMenu({ session }: { session: StoredSession }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function logout() {
    clearSession();
    window.location.assign("/");
  }

  return (
    <div className="profile-menu" ref={rootRef}>
      <button
        type="button"
        className="profile-menu-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${session.displayName} profile menu`}
        onClick={() => setOpen((current) => !current)}
      >
        <ProfileAvatar session={session} />
      </button>
      {open ? (
        <div className="profile-panel" id={menuId} role="menu" aria-label="Profile">
          <div className="profile-identity">
            <ProfileAvatar session={session} size="menu" />
            <div className="profile-copy min-w-0">
              <div className="truncate font-semibold">{session.displayName}</div>
              {session.githubLogin ? (
                <div className="truncate text-xs text-[var(--ink-muted)]">@{session.githubLogin}</div>
              ) : (
                <div className="truncate text-xs text-[var(--ink-muted)]">Signed in</div>
              )}
            </div>
          </div>
          <button type="button" className="profile-item" role="menuitem" onClick={logout}>
            Logout
          </button>
        </div>
      ) : null}
    </div>
  );
}
