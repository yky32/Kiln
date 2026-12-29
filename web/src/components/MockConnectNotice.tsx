"use client";

import { useState } from "react";
import { probeCore } from "../lib/core";

export function MockConnectNotice() {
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
    <div id="connect-core" className="mock-line">
      <span>Mock</span>
      <span>kiln-core offline</span>
      <button type="button" className="mock-line-connect" onClick={() => void connect()} disabled={busy}>
        {busy ? "Checking…" : "Connect"}
      </button>
      {status && (
        <span className={busy ? "text-[var(--ink-muted)]" : "text-[var(--route-gold)]"} role="status">
          {status}
        </span>
      )}
    </div>
  );
}

export function MockDisabledNote({ children }: { children: string }) {
  return <p className="quiet-note">{children}</p>;
}
