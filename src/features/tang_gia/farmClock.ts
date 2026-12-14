import { UTC7_OFFSET_MS } from './weatherEngine';

const pad = (value: number) => String(value).padStart(2, '0');

// Same timestamp and calendar as weather, independent of the device timezone.
export function farmClock(now: number) {
  const clock = new Date(now + UTC7_OFFSET_MS);
  return [clock.getUTCHours(), clock.getUTCMinutes(), clock.getUTCSeconds()].map(pad).join(':');
}

// Keep elapsed hours beyond midnight (some animals live for hundreds of hours).
// Positive fractions still have one second to go. Only a completed event reads 00.
export function farmCountdown(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return '—';
  const total = Math.max(0, Math.ceil(ms / 1000));
  const seconds = pad(total % 60);
  if (total < 60) return seconds;
  const minutes = pad(Math.floor(total / 60) % 60) + ':' + seconds;
  return total < 3600 ? minutes : pad(Math.floor(total / 3600)) + ':' + minutes;
}
