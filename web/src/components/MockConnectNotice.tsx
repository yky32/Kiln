"use client";

import { useState } from "react";
import { probeCore } from "../lib/core";

export function MockConnectNotice({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function connect() {
    setBusy(true);
    setStatus("Checking…");
    const options = await probeCore();
    if (options) {
      window.location.reload();
      return;
    }
    setStatus("Still offline");
    setBusy(false);
  }

  return (
    <div id="connect-core" className={`mock-status mb-4${compact ? " is-compact" : ""}`}>
      <span className="station-chip chip-gold">Mock</span>
      <span className="mock-status-dot" aria-hidden="true" />
      <span className="text-sm font-semibold">kiln-core offline</span>
      <button type="button" className="btn-navy px-3 py-1.5 text-xs" onClick={() => void connect()} disabled={busy}>
        {busy ? "Checking…" : "Connect kiln-core"}
      </button>
      {status && (
        <span className={`text-xs ${busy ? "text-[var(--ink-muted)]" : "text-[var(--route-gold)]"}`} role="status">
          {status}
        </span>
      )}
    </div>
  );
}

export function MockDisabledNote({ children }: { children: string }) {
  return (
    <p className="mb-4 text-sm text-[var(--ink-muted)]">
      {children}{" "}
      <a href="#connect-core" className="text-[var(--route-blue)]">
        Connect kiln-core
      </a>
    </p>
  );
}
