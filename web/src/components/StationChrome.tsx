import type { StoredSession } from "../lib/session";
import { ProfileMenu } from "./ProfileMenu";

export function StationHeader({
  eyebrow,
  trailing,
  session = null,
  mock = false,
}: {
  eyebrow: string;
  trailing?: string;
  session?: StoredSession | null;
  mock?: boolean;
}) {
  return (
    <>
      <header className="station-header">
        <div className="station-header-bar">
          <div className="station-brand">
            <span className="station-mark">Kiln</span>
            <span className="station-eyebrow">{eyebrow}</span>
            {mock ? <span className="station-chip chip-gold">Mock</span> : null}
          </div>
          {session ? (
            <ProfileMenu session={session} />
          ) : trailing ? (
            <div className="station-trailing">{trailing}</div>
          ) : null}
        </div>
      </header>
      <div className="route-strip" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
    </>
  );
}

export const FACTORY_STATIONS = ["Request", "Build", "CI", "Review", "Green", "Merge"] as const;

export function FactoryLine({
  currentIndex = null,
  failed = false,
  caption,
}: {
  currentIndex?: number | null;
  failed?: boolean;
  caption?: string;
}) {
  return (
    <div>
      <div className="factory-line" role="list" aria-label="Factory line">
        {FACTORY_STATIONS.map((name, index) => {
          const done = currentIndex !== null && index < currentIndex;
          const current = currentIndex !== null && index === currentIndex;
          return (
            <div
              key={name}
              role="listitem"
              className={`factory-station${current ? " is-current" : ""}`}
            >
              <span
                className={`station-dot${done ? " done" : ""}${current && !failed ? " current" : ""}${current && failed ? " failed" : ""}`}
              />
              <span className="station-name">{name}</span>
            </div>
          );
        })}
      </div>
      {caption && <p className="mt-3 text-xs text-[var(--ink-muted)]">{caption}</p>}
    </div>
  );
}

export function stationIndexForUseCase(status: string, stage: string): number {
  if (status === "failed") {
    if (stage.includes("test") || stage === "testing") return 2;
    if (stage.includes("pr") || stage === "opening_pr") return 3;
    if (stage === "queued") return 0;
    return 1;
  }
  if (status === "queued") return 0;
  if (status === "starting" || status === "building") return 1;
  if (status === "testing") return 2;
  if (status === "opening_pr") return 3;
  if (status === "pr_open") return 4;
  return 1;
}
