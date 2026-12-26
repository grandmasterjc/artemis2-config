const MU = 398600.4418; // km^3/s^2
const RE = 6378.137; // km, equator
const J2 = 1.08262668e-3;
const E2 = 6.69437999014e-3; // WGS84 eccentricity squared

export const norm = (v) => Math.hypot(v[0], v[1], v[2]);
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * Height above the real, slightly flattened Earth. A perfectly round Earth
 * would be up to about 15 km wrong, which matters at 440 km.
 */
export function altitudeKm([x, y, z]) {
  const p = Math.hypot(x, y);
  let lat = Math.atan2(z, p * (1 - E2));
  for (let i = 0; i < 6; i++) {
    const n = RE / Math.sqrt(1 - E2 * Math.sin(lat) ** 2);
    lat = Math.atan2(z + E2 * n * Math.sin(lat), p);
  }
  const n = RE / Math.sqrt(1 - E2 * Math.sin(lat) ** 2);
  return p * Math.cos(lat) + z * Math.sin(lat) - n * (1 - E2 * Math.sin(lat) ** 2);
}

function acceleration([x, y, z]) {
  const r2 = x * x + y * y + z * z;
  const r = Math.sqrt(r2);
  const k = -MU / (r2 * r);
  const j = 1.5 * J2 * (RE * RE) / r2;
  const zz = (5 * z * z) / r2;
  return [k * x * (1 + j * (1 - zz)), k * y * (1 + j * (1 - zz)), k * z * (1 + j * (3 - zz))];
}

/** Where gravity alone would take the spacecraft. Used to check, never to show. */
export function coast(position, velocity, seconds) {
  let r = position;
  let v = velocity;
  const steps = Math.max(1, Math.ceil(Math.abs(seconds) / 10));
  const h = seconds / steps;
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  for (let i = 0; i < steps; i++) {
    const a1 = acceleration(r);
    const v2 = add(v, a1, h / 2);
    const a2 = acceleration(add(r, v, h / 2));
    const v3 = add(v, a2, h / 2);
    const a3 = acceleration(add(r, v2, h / 2));
    const v4 = add(v, a3, h);
    const a4 = acceleration(add(r, v3, h));
    r = r.map((x, k) => x + (h / 6) * (v[k] + 2 * v2[k] + 2 * v3[k] + v4[k]));
    v = v.map((x, k) => x + (h / 6) * (a1[k] + 2 * a2[k] + 2 * a3[k] + a4[k]));
  }
  return { position: r, velocity: v };
}
