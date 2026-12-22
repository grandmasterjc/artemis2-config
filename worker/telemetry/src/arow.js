import { AROW_FORMAT } from './missions.js';

/** "2026:092:08:43:33.769" (year, day of year, UTC) to milliseconds. */
export function parseArowTime(text) {
  const m = /^(\d{4}):(\d{3}):(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)$/.exec(text ?? '');
  if (!m) return null;
  const [year, day, hour, minute, second] = m.slice(1).map(Number);
  if (day < 1 || day > 366 || hour > 23 || minute > 59 || second >= 61) return null;
  return Date.UTC(year, 0, day, hour, minute) + second * 1000;
}

/**
 * Reads one AROW file. Returns { sample } or { problem }.
 * A sample carries the time NASA measured it, never the time we fetched it.
 */
export function parseArow(text, format = AROW_FORMAT) {
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    return { problem: 'unreadable_file' };
  }
  // SIM and TST are NASA rehearsals. Type 255 means the stream is paused.
  if (json?.File?.Activity !== 'MIS') return { problem: 'not_a_real_mission' };
  if (json.File.Type !== 4) return { problem: 'nasa_paused_the_feed' };

  const values = [];
  const times = [];
  for (const number of [...format.position, ...format.velocity]) {
    const p = json[`Parameter_${number}`];
    if (!p) return { problem: 'position_or_speed_missing' };
    if (p.Status !== 'Good') return { problem: 'nasa_marked_data_as_bad' };
    const value = typeof p.Value === 'string' && p.Value.trim() !== '' ? Number(p.Value) : NaN;
    const time = parseArowTime(p.Time);
    if (!Number.isFinite(value) || time === null) return { problem: 'unreadable_value' };
    values.push(value * format.kmPerUnit);
    times.push(time);
  }
  if (Math.max(...times) - Math.min(...times) > 1000) return { problem: 'values_from_different_times' };
  return { sample: { measuredAt: times[0], position: values.slice(0, 3), velocity: values.slice(3) } };
}
