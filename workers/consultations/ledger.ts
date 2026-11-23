import {
  CONSULTATION_WINDOW_MS,
  CONSULTATION_LIMIT,
} from '../../app/consultation.ts'

export type ConsultationInput = {
  id: string
  fingerprint: string
  payload: string
}
type Entry = ConsultationInput & { reserved_at: number; accepted: number }
export type Reservation =
  | { status: 'reserved'; payload: string }
  | { status: 'conflict' }
  | { status: 'limited'; retryAt: string }

/** 동기 SQL 구간에서 검사와 예약을 함께 처리합니다. / Atomically checks and reserves one browser's admission. */
export class ConsultationLedger {
  private sql: SqlStorage

  constructor(sql: SqlStorage) {
    this.sql = sql
    sql.exec(`CREATE TABLE IF NOT EXISTS consultations (
      id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, payload TEXT NOT NULL,
      reserved_at INTEGER NOT NULL, accepted INTEGER NOT NULL DEFAULT 0,
      inflight INTEGER NOT NULL DEFAULT 1
    )`)
  }

  reserve(input: ConsultationInput, now = Date.now()): Reservation {
    const previous = this.sql
      .exec<Entry>('SELECT * FROM consultations WHERE id = ?', input.id)
      .toArray()[0]

    if (previous && previous.fingerprint !== input.fingerprint)
      return { status: 'conflict' }

    if (
      previous &&
      (previous.accepted || previous.reserved_at > now - CONSULTATION_WINDOW_MS)
    ) {
      this.sql.exec(
        'UPDATE consultations SET inflight = inflight + 1 WHERE id = ?',
        input.id,
      )

      return { status: 'reserved', payload: previous.payload }
    }

    const active = this.sql
      .exec<{ reserved_at: number }>(
        'SELECT reserved_at FROM consultations WHERE reserved_at > ? ORDER BY reserved_at',
        now - CONSULTATION_WINDOW_MS,
      )
      .toArray()

    if (active.length >= CONSULTATION_LIMIT)
      return {
        status: 'limited',
        retryAt: new Date(
          active[0].reserved_at + CONSULTATION_WINDOW_MS,
        ).toISOString(),
      }

    this.sql.exec(
      `INSERT INTO consultations (id, fingerprint, payload, reserved_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET reserved_at = excluded.reserved_at, inflight = inflight + 1`,
      input.id,
      input.fingerprint,
      input.payload,
      now,
    )

    return { status: 'reserved', payload: previous?.payload ?? input.payload }
  }

  accept(id: string) {
    this.sql.exec(
      'UPDATE consultations SET accepted = 1, inflight = MAX(0, inflight - 1) WHERE id = ?',
      id,
    )
  }

  reject(id: string) {
    // A concurrent successful replay must never be refunded.
    this.sql.exec(
      'UPDATE consultations SET inflight = MAX(0, inflight - 1) WHERE id = ?',
      id,
    )
    this.sql.exec(
      'DELETE FROM consultations WHERE id = ? AND accepted = 0 AND inflight = 0',
      id,
    )
  }
}
