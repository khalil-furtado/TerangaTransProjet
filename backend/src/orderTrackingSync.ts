import { db } from './db.js';

export type OrderStatus = 'pending' | 'confirmed' | 'in_transit' | 'delivered' | 'cancelled';

function lastDoneIndex(status: OrderStatus): number {
  switch (status) {
    case 'pending':
      return 0;
    case 'confirmed':
      return 1;
    case 'in_transit':
      return 2;
    case 'delivered':
      return 4;
    case 'cancelled':
      return -1;
  }
}

export function syncTrackingEventsForStatus(orderId: string, status: OrderStatus) {
  const maxIdx = lastDoneIndex(status);
  const now = new Date().toISOString();

  if (status === 'cancelled') {
    db.prepare(`UPDATE tracking_events SET done = 0, occurred_at = NULL WHERE order_id = ?`).run(orderId);
    return;
  }

  const rows = db
    .prepare(`SELECT id, sort_index FROM tracking_events WHERE order_id = ? ORDER BY sort_index ASC`)
    .all(orderId) as { id: string; sort_index: number }[];

  const setDone = db.prepare(
    `UPDATE tracking_events SET done = 1, occurred_at = COALESCE(occurred_at, ?) WHERE id = ?`
  );
  const setUndone = db.prepare(`UPDATE tracking_events SET done = 0, occurred_at = NULL WHERE id = ?`);

  for (const row of rows) {
    if (row.sort_index <= maxIdx) setDone.run(now, row.id);
    else setUndone.run(row.id);
  }
}
