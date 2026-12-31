import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, chmodSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { TarotSessionOperationResult } from '../../../shared/tarot-types.js';
import type { TarotMutation, TarotPersistence, TarotSessionCheckpoint } from './TarotSession.js';

type Mode = 'AUTO' | 'MANUAL';

/** Local single-operator database. Checkpoint and accepted-event journal commit together. */
export class TarotSqliteStore implements TarotPersistence {
  private readonly db: DatabaseSync;
  private revision = 0;
  constructor(path: string) {
    const filename = path === ':memory:' ? path : resolve(path);
    if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(filename);
    try {
      if (filename !== ':memory:' && process.platform !== 'win32') chmodSync(filename, 0o600);
      this.db.exec('PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
      const version = Number(this.db.prepare('PRAGMA user_version').get()?.user_version);
      if (version !== 0 && version !== 1) throw Error('Unsupported Tarot database schema');
      this.db.exec(`
        BEGIN IMMEDIATE;
        CREATE TABLE IF NOT EXISTS checkpoint (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, body TEXT) STRICT;
        INSERT OR IGNORE INTO checkpoint(id,revision,body) VALUES(1,0,NULL);
        CREATE TABLE IF NOT EXISTS viewers (user_id TEXT PRIMARY KEY, nickname TEXT NOT NULL, last_seen INTEGER NOT NULL) STRICT;
        CREATE TABLE IF NOT EXISTS accepted_events (event_id TEXT PRIMARY KEY, kind TEXT NOT NULL, user_id TEXT NOT NULL, created_at INTEGER NOT NULL) STRICT;
        CREATE TABLE IF NOT EXISTS gifts (event_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, gift_name TEXT NOT NULL, unit_value INTEGER NOT NULL, quantity INTEGER NOT NULL, total INTEGER NOT NULL, ticket_id TEXT, created_at INTEGER NOT NULL) STRICT;
        CREATE TABLE IF NOT EXISTS readings (reading_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, body TEXT NOT NULL, completed_at INTEGER NOT NULL) STRICT;
        CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), mode TEXT NOT NULL CHECK(mode IN ('MANUAL','AUTO'))) STRICT;
        INSERT OR IGNORE INTO settings(id,mode) VALUES(1,'MANUAL');
        PRAGMA user_version=1;
        COMMIT;
      `);
      this.revision = Number(this.db.prepare('SELECT revision FROM checkpoint WHERE id=1').get()?.revision);
    } catch (error) { this.db.close(); throw error; }
  }

  load(): TarotSessionCheckpoint | null {
    const row = this.db.prepare('SELECT revision, body FROM checkpoint WHERE id=1').get();
    if (!row || Number(row.revision) !== this.revision) throw Error('Tarot checkpoint changed; restart with only one writer');
    if (row.body === null) return null;
    if (typeof row.body !== 'string') throw Error('Invalid Tarot checkpoint');
    const state = JSON.parse(row.body) as TarotSessionCheckpoint;
    const q = state.queue;
    const safe = (n: number, min = 0) => Number.isSafeInteger(n) && n >= min;
    if (state.version !== 1 || !q || !Array.isArray(q.freeQueue) || !Array.isArray(q.paidQueue)
      || !Array.isArray(q.processedEventIds) || !Array.isArray(q.pendingGiftBalances)
      || !safe(q.nextTicketNumber,1) || !safe(q.nextSequence,1) || !safe(q.nextQueueSequence,1)
      || !safe(q.consecutivePaidReadings) || !safe(state.completedCount) || !safe(state.revealedCardCount)
      || Boolean(q.activeTicket) !== Boolean(state.activeReading)
      || (state.activeReading && (state.activeReading.ticketId !== q.activeTicket?.id ||
        ![3,5].includes(state.activeReading.cardCount) || state.activeReading.cards.length !== state.activeReading.cardCount))
      || state.revealedCardCount > (state.activeReading?.cardCount ?? 0)) throw Error('Invalid Tarot checkpoint; restore a known good backup');
    return state;
  }

  save(state: TarotSessionCheckpoint, mutation: TarotMutation, result: TarotSessionOperationResult): void {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const updated = this.db.prepare('UPDATE checkpoint SET revision=revision+1,body=? WHERE id=1 AND revision=?').run(JSON.stringify(state), this.revision);
      if (Number(updated.changes) !== 1) throw Error('Concurrent Tarot database writer');
      const now = Date.now();
      if (mutation.kind === 'COMMENT' || mutation.kind === 'GIFT') {
        const input = mutation.input;
        this.db.prepare('INSERT INTO accepted_events VALUES(?,?,?,?)').run(input.eventId.trim(), mutation.kind, input.userId.trim(), now);
        this.db.prepare('INSERT INTO viewers VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET nickname=excluded.nickname,last_seen=excluded.last_seen').run(input.userId.trim(), input.displayName.trim(), now);
        if (mutation.kind === 'GIFT') {
          const quantity = mutation.input.repeatCount ?? 1;
          this.db.prepare('INSERT INTO gifts VALUES(?,?,?,?,?,?,?,?)').run(input.eventId.trim(), input.userId.trim(), mutation.input.giftName.trim(), mutation.input.coinValue, quantity, mutation.input.coinValue*quantity, result.ticket?.id ?? null, now);
        }
      }
      if (mutation.kind === 'FINISH' && result.reading) this.db.prepare('INSERT INTO readings VALUES(?,?,?,?)').run(result.reading.id,result.reading.userId,JSON.stringify(result.reading),now);
      this.db.exec('COMMIT');
      this.revision++;
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }

  getMode(): Mode {
    return this.db.prepare('SELECT mode FROM settings WHERE id=1').get()?.mode === 'AUTO' ? 'AUTO' : 'MANUAL';
  }
  setMode(mode: Mode): void {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const changed = this.db.prepare('UPDATE checkpoint SET revision=revision+1 WHERE id=1 AND revision=?').run(this.revision);
      if (Number(changed.changes) !== 1) throw Error('Concurrent Tarot database writer');
      this.db.prepare('UPDATE settings SET mode=? WHERE id=1').run(mode);
      this.db.exec('COMMIT'); this.revision++;
    } catch(error) { this.db.exec('ROLLBACK'); throw error; }
  }
  getHistory() {
    const total = (table: 'viewers' | 'gifts' | 'readings' | 'accepted_events') => Number(this.db.prepare('SELECT count(*) AS n FROM '+table).get()?.n);
    return { viewers: total('viewers'), gifts: total('gifts'), readings: total('readings'), acceptedEvents: total('accepted_events'),
      recentReadings: this.db.prepare('SELECT body, completed_at FROM readings ORDER BY completed_at DESC, rowid DESC LIMIT 20').all().map(row=>({ reading: JSON.parse(String(row.body)), completedAt: row.completed_at })),
      recentGifts: this.db.prepare('SELECT event_id,user_id,gift_name,unit_value,quantity,total,ticket_id,created_at FROM gifts ORDER BY created_at DESC,rowid DESC LIMIT 20').all() };
  }
  close(): void { this.db.close(); }
}
