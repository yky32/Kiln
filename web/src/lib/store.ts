import Database from "better-sqlite3";
import * as path from "node:path";
import * as fs from "node:fs";
import type { Evidence, LoopEvent, WorkItem, WorkItemStatus } from "./types";

/**
 * SQLite store — one file, append-only event log + projection (ADR-007).
 * The projection is disposable; the event log is not.
 */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS work_items (
  id TEXT PRIMARY KEY,
  repo TEXT NOT NULL,
  pr_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  branch TEXT NOT NULL,
  status TEXT NOT NULL,
  loop_count INTEGER NOT NULL DEFAULT 0,
  last_fix_reason TEXT,
  blockers TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  green_at TEXT,
  UNIQUE(repo, pr_number)
);
CREATE INDEX IF NOT EXISTS idx_items_status ON work_items(status);

CREATE TABLE IF NOT EXISTS loop_events (
  id TEXT PRIMARY KEY,
  work_item_id TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  fix_reason TEXT,
  evidence_id TEXT,
  note TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_item ON loop_events(work_item_id, created_at);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  work_item_id TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  summary TEXT NOT NULL,
  link TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_evidence_item ON evidence(work_item_id, created_at);
`;

type ItemRow = {
  id: string; repo: string; pr_number: number; title: string; branch: string; status: WorkItemStatus;
  loop_count: number; last_fix_reason: string | null; blockers: string; created_at: string; updated_at: string; green_at: string | null;
};

export class KilnStore {
  private db: Database.Database;

  constructor(dbPath: string) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.db.exec(SCHEMA);
  }

  close() { this.db.close(); }

  // ---- Work items ----

  getItem(id: string): WorkItem | null {
    const row = this.db.prepare("SELECT * FROM work_items WHERE id = ?").get(id) as ItemRow | undefined;
    return row ? rowToItem(row) : null;
  }

  getItemByPr(repo: string, prNumber: number): WorkItem | null {
    const row = this.db.prepare("SELECT * FROM work_items WHERE repo = ? AND pr_number = ?").get(repo, prNumber) as ItemRow | undefined;
    return row ? rowToItem(row) : null;
  }

  listItems(status?: WorkItemStatus): WorkItem[] {
    const sql = status
      ? "SELECT * FROM work_items WHERE status = ? ORDER BY updated_at DESC"
      : "SELECT * FROM work_items ORDER BY updated_at DESC";
    const rows = (status ? this.db.prepare(sql).all(status) : this.db.prepare(sql).all()) as ItemRow[];
    return rows.map(rowToItem);
  }

  upsertItem(item: WorkItem): void {
    this.db.prepare(`
      INSERT INTO work_items (id, repo, pr_number, title, branch, status, loop_count, last_fix_reason, blockers, created_at, updated_at, green_at)
      VALUES (@id, @repo, @prNumber, @title, @branch, @status, @loopCount, @lastFixReason, @blockers, @createdAt, @updatedAt, @greenAt)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title, branch = excluded.branch, status = excluded.status, loop_count = excluded.loop_count,
        last_fix_reason = excluded.last_fix_reason, blockers = excluded.blockers, updated_at = excluded.updated_at, green_at = excluded.green_at
    `).run({ ...item, blockers: JSON.stringify(item.blockers) });
  }

  // ---- Events (append-only) ----

  appendEvent(e: Omit<LoopEvent, "id">): LoopEvent {
    const full: LoopEvent = { ...e, id: `evt_${e.workItemId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}` };
    this.db.prepare(`
      INSERT INTO loop_events (id, work_item_id, from_status, to_status, actor_role, fix_reason, evidence_id, note, created_at)
      VALUES (@id, @workItemId, @fromStatus, @toStatus, @actorRole, @fixReason, @evidenceId, @note, @createdAt)
    `).run({ ...full, fromStatus: full.fromStatus ?? null, fixReason: full.fixReason ?? null, evidenceId: full.evidenceId ?? null, note: full.note ?? null });
    return full;
  }

  listEvents(workItemId?: string, limit = 100): LoopEvent[] {
    const sql = workItemId
      ? "SELECT * FROM loop_events WHERE work_item_id = ? ORDER BY created_at DESC LIMIT ?"
      : "SELECT * FROM loop_events ORDER BY created_at DESC LIMIT ?";
    const rows = (workItemId ? this.db.prepare(sql).all(workItemId, limit) : this.db.prepare(sql).all(limit)) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: r.id as string, workItemId: r.work_item_id as string, fromStatus: r.from_status as WorkItemStatus | null,
      toStatus: r.to_status as WorkItemStatus, actorRole: r.actor_role as LoopEvent["actorRole"],
      ...(r.fix_reason ? { fixReason: r.fix_reason as LoopEvent["fixReason"] } : {}),
      ...(r.evidence_id ? { evidenceId: r.evidence_id as string } : {}),
      ...(r.note ? { note: r.note as string } : {}),
      createdAt: r.created_at as string,
    }));
  }

  // ---- Evidence ----

  addEvidence(e: Omit<Evidence, "id">): Evidence {
    const full: Evidence = { ...e, id: `ev_${e.workItemId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
    this.db.prepare("INSERT INTO evidence (id, work_item_id, type, status, summary, link, created_at) VALUES (@id, @workItemId, @type, @status, @summary, @link, @createdAt)")
      .run({ ...full, link: full.link ?? null });
    return full;
  }

  listEvidence(workItemId: string): Evidence[] {
    const rows = this.db.prepare("SELECT * FROM evidence WHERE work_item_id = ? ORDER BY created_at DESC").all(workItemId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: r.id as string, workItemId: r.work_item_id as string, type: r.type as Evidence["type"], status: r.status as Evidence["status"],
      summary: r.summary as string, ...(r.link ? { link: r.link as string } : {}), createdAt: r.created_at as string,
    }));
  }

  latestEvidence(workItemId: string, type: Evidence["type"]): Evidence | null {
    const r = this.db.prepare("SELECT * FROM evidence WHERE work_item_id = ? AND type = ? AND status != 'pending' ORDER BY created_at DESC LIMIT 1").get(workItemId, type) as Record<string, unknown> | undefined;
    return r ? { id: r.id as string, workItemId, type, status: r.status as Evidence["status"], summary: r.summary as string, createdAt: r.created_at as string } : null;
  }
}

function rowToItem(r: ItemRow): WorkItem {
  return {
    id: r.id, repo: r.repo, prNumber: r.pr_number, title: r.title, branch: r.branch, status: r.status,
    loopCount: r.loop_count, lastFixReason: (r.last_fix_reason as "ci" | "review" | null) ?? null,
    blockers: JSON.parse(r.blockers || "[]"), createdAt: r.created_at, updatedAt: r.updated_at, greenAt: r.green_at,
  };
}

let _store: KilnStore | null = null;
export function getStore(): KilnStore {
  if (!_store) _store = new KilnStore(process.env.KILN_DB_PATH ?? path.join(process.cwd(), ".kiln", "kiln.db"));
  return _store;
}
