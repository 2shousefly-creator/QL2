import { sieged } from './goals';
import type { Enemy } from './enemy';

// A commander without a base is sent his army. Every so often the next draft
// is a larger one that comes sooner. There is no last one. Whoever has a base
// pays for everything himself, see steward.ts.
export function mobilise(e: Enemy) {
  const {b} = e;
  if (b.time < e.nextDraft) return;
  e.drafts++;
  e.nextDraft = b.time+b.tempo.draft/b.ai.ease;
  if (!sieged(b.goal)) b.notify('⚠ Địch nhận thêm viện trợ · Cấp '+e.drafts,3);
}
