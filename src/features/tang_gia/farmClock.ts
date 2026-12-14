// One wall timestamp is shared with settlement and saves. Only Tăng Gia converts
// intervals to farm units. A persisted deadline is never scaled or shifted.
export const FARM_TIME_RATE = 2;
export const FARM_TICK_MS = 1000 / FARM_TIME_RATE;
export const REAL_MS_PER_FARM_HOUR = 3600 * FARM_TICK_MS;
export const UTC7_OFFSET_MS = 7 * 3_600_000;
const DAY = 24 * REAL_MS_PER_FARM_HOUR;
const pad = (value: number) => String(value).padStart(2, '0');

// Midnight UTC+7 was the start of a night slot. Anchor it at 18:00 on
// the farm, preserving every existing daylight, weather and offline boundary.
const offset = UTC7_OFFSET_MS + 18 * REAL_MS_PER_FARM_HOUR;
const withinDay = (at: number) => (((at + offset) % DAY) + DAY) % DAY;
export const farmHour = (at: number) => withinDay(at) / REAL_MS_PER_FARM_HOUR;
export const farmHours = (elapsedMs: number) => elapsedMs / REAL_MS_PER_FARM_HOUR;

export function farmClock(at: number): string {
  const seconds = Math.floor(withinDay(at) / FARM_TICK_MS);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(pad).join(':');
}

// Distinguish repeated times of day in payroll and the activity log.
export function farmTimestamp(at: number, now: number): string {
  const days = Math.floor((at + offset) / DAY) - Math.floor((now + offset) / DAY);
  const day = days === 0 ? 'Hôm nay' : days < 0 ? `${-days} ngày trước` : `${days} ngày sau`;
  return day + ' · ' + farmClock(at);
}

// Catalog durations use whole hours/minutes. Do not wrap hours after a day.
export function farmDuration(elapsedMs: number): string {
  const minutes = Math.round(farmHours(elapsedMs) * 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return rest + ' phút';
  return hours + ' giờ' + (rest ? ' ' + rest + ' phút' : '');
}

// Positive fractions still have one second to go. Only a completed event reads 00.
export function farmCountdown(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return '—';
  const total = Math.max(0, Math.ceil(ms / FARM_TICK_MS));
  const seconds = pad(total % 60);
  if (total < 60) return seconds;
  const minutes = pad(Math.floor(total / 60) % 60) + ':' + seconds;
  return total < 3600 ? minutes : pad(Math.floor(total / 3600)) + ':' + minutes;
}
