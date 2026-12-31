import type { TarotTikTokGift } from '../../../shared/types.js';

type Fields = Record<string, unknown>;
function fields(value: unknown): Fields {
  return value !== null && typeof value === 'object' ? value as Fields : {};
}
function first(...values: unknown[]): unknown {
  return values.find(v => v !== undefined && v !== null && v !== '');
}
function integer(value: unknown): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value) : NaN;
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}
function stableId(...values: unknown[]): string | null {
  for (const value of values) {
    const id = typeof value === 'string' ? value.trim() : typeof value === 'bigint' ? String(value) : typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? String(value) : '';
    if (id && !/^0+$/.test(id) && id.length <= 200) return id;
  }
  return null;
}
function label(...values: unknown[]): string | null {
  for (const v of values) if (typeof v === 'string' && v.trim()) return v.trim().slice(0, 80);
  return null;
}
export interface NormalizedTikTokGift {
  gift: TarotTikTokGift;
  incomplete: boolean;
  stableKey: string | null;
  invalidReason: string | null;
}

/** Normalize the pinned connector's v3 payload and known legacy variants.
 * Unknown price, type or repeat count is not an authorization to credit a gift.
 * Streaks use a stable group ID; independent gifts use message ID, not group ID.
 */
export function normalizeTikTokGift(value: unknown): NormalizedTikTokGift {
  const p = fields(value), d = fields(p.giftDetails), g = fields(p.gift), e = fields(p.extendedGiftInfo), c = fields(p.common);
  const type = integer(first(d.giftType, d.gift_type, g.type, g.giftType, g.gift_type, p.giftType, p.gift_type));
  const end = first(p.repeatEnd, p.repeat_end, g.repeatEnd, g.repeat_end);
  const final = end === true || end === 1 || end === '1' || end === 'true';
  const giftId = stableId(p.giftId, p.gift_id, d.giftId, d.gift_id, g.id, g.giftId, g.gift_id);
  const name = label(d.giftName, d.gift_name, g.name, g.giftName, p.giftName, e.name, e.giftName) ?? (giftId ? ('Quà ' + giftId).slice(0, 80) : 'Quà TikTok');
  const repeat = integer(first(p.repeatCount, p.repeat_count, p.comboCount, p.combo_count, g.repeatCount, g.repeat_count));
  const diamonds = integer(first(d.diamondCount, d.diamond_count, g.diamondCount, g.diamond_count, p.diamondCount, p.diamond_count, e.diamondCount, e.diamond_count));
  const total = repeat !== null && repeat > 0 && repeat <= 100000 && diamonds !== null && diamonds > 0 && Number.isSafeInteger(repeat * diamonds) ? repeat * diamonds : null;
  const groupId = stableId(p.groupId, p.group_id, g.groupId, g.group_id);
  const msgId = stableId(c.msgId, c.msg_id, p.msgId, p.msg_id);
  const stableKey = type === 1 ? (groupId ? 'group:' + groupId : null) : (msgId ? 'msg:' + msgId : null);
  const invalidReason = type === null ? 'Thiếu loại quà để xác định combo.'
    : !giftId ? 'Thiếu mã quà.'
    : total === null ? 'Thiếu hoặc sai giá trị quà / số lượng.'
    : !stableKey ? 'Thiếu mã combo hoặc message ID ổn định.'
    : null;
  return { gift: { giftId, name, diamondCount: diamonds, repeatCount: repeat, totalDiamonds: total }, incomplete: type === 1 && !final, stableKey, invalidReason };
}
