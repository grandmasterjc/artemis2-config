const pad = (n, width = 2) => String(n).padStart(width, '0');

export function arowTime(ms) {
  const d = new Date(ms);
  const day = Math.floor((ms - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400e3) + 1;
  return `${d.getUTCFullYear()}:${pad(day, 3)}:${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}.${pad(d.getUTCMilliseconds(), 3)}`;
}

/** A file in NASA's AROW format. */
export function arowFile({ time, values, type = 4, activity = 'MIS', status = 'Good' }) {
  const file = { File: { Date: '2026/04/02 03:43:35', Activity: activity, Type: type } };
  ['2003', '2004', '2005', '2009', '2010', '2011'].forEach((n, i) => {
    if (values) file[`Parameter_${n}`] = { Number: n, Length: '8', Status: status, Time: time, Type: '2', Value: values[i] };
  });
  return JSON.stringify(file);
}

const EPOCH = Date.UTC(2026, 0, 1);

/**
 * A made-up Artemis III: a circle 440 km up, tilted 33 degrees. Written as
 * plain geometry so it does not lean on the code it tests.
 */
export function orbit(ms, { altitude = 440 } = {}) {
  const r = 6378.137 + altitude;
  const v = Math.sqrt(398600.4418 / r);
  const a = ((v / r) * (ms - EPOCH)) / 1000;
  const [c, s, ci, si] = [Math.cos(a), Math.sin(a), Math.cos(0.576), Math.sin(0.576)];
  const km = [r * c, r * s * ci, r * s * si, -v * s, v * c * ci, v * c * si];
  return km.map((x) => (x / 0.0003048).toFixed(5));
}

export const orbitFile = (ms, extra) => arowFile({ time: arowTime(ms), values: orbit(ms), ...extra });
