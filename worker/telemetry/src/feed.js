import { hasLaunched, isExact } from './launch.js';
import { LIVE_FOR_S, SHOW_FOR_S } from './missions.js';
import { altitudeKm, coast, distance, norm } from './physics.js';
import { parseArow } from './arow.js';

/**
 * How far from a free fall a measurement may be, in km: 20 km for NASA's own
 * corrections, plus an engine burning at 5 m/s2 the whole time in between.
 */
const allowedJumpKm = (seconds) => 20 + 0.0025 * seconds ** 2;
/** Two measurements further apart than this cannot vouch for each other. */
const COMPARE_WITHIN_MS = 15 * 60e3;

export const emptyState = () => ({
  launch: null, last: null, pending: null, problem: null,
  polledAt: null, acceptedAt: null, rejected: 0,
});

/** True when `to` is where the spacecraft should be, judging by `from`. */
function follows(from, to) {
  const ms = to.measuredAt - from.measuredAt;
  if (ms <= 0 || ms > COMPARE_WITHIN_MS) return false;
  const expected = coast(from.position, from.velocity, ms / 1000).position;
  return distance(expected, to.position) <= allowedJumpKm(ms / 1000);
}

/** Checks one measurement on its own. Returns null when it is possible. */
export function findProblem(sample, state, mission, now) {
  const { launch, last } = state;
  if (sample.measuredAt > now + 5000) return 'time_in_the_future';
  if (now - sample.measuredAt > SHOW_FOR_S * 1000) return 'old_data';
  if (!isExact(launch)) return 'launch_time_unknown';
  if (sample.measuredAt < launch.net - 60e3) return 'before_launch';
  if (last && sample.measuredAt < last.measuredAt) return 'older_than_previous';

  const altitude = altitudeKm(sample.position);
  const speed = norm(sample.velocity);
  if (altitude < mission.altitudeKm[0] || altitude > mission.altitudeKm[1]) return 'impossible_altitude';
  if (speed < mission.speedKmS[0] || speed > mission.speedKmS[1]) return 'impossible_speed';
  return null;
}

/** Takes one fetched file and returns the new state. Never throws on bad data. */
export function ingest(state, text, mission, now) {
  const next = { ...state, polledAt: now };
  const { sample, problem: unreadable } = parseArow(text);
  if (unreadable) return { ...next, problem: unreadable };
  // The same measurement again is normal. It must not look newer than it is.
  if (state.last?.measuredAt === sample.measuredAt) {
    return { ...next, problem: now - sample.measuredAt > SHOW_FOR_S * 1000 ? 'old_data' : null };
  }

  const problem = findProblem(sample, state, mission, now);
  if (problem) return { ...next, problem, rejected: state.rejected + 1 };

  // A number is shown only when an earlier measurement agrees with it. That
  // stops a single wild value, also at the start and after a long silence, and
  // lets the server recover if the last shown one was the odd one out.
  const { last, pending } = state;
  if ((last && follows(last, sample)) || (pending && follows(pending, sample))) {
    return { ...next, last: sample, pending: null, problem: null, acceptedAt: now };
  }
  const comparable = last && sample.measuredAt - last.measuredAt <= COMPARE_WITHIN_MS;
  const isNew = pending?.measuredAt !== sample.measuredAt;
  return {
    ...next,
    pending: sample,
    problem: comparable ? 'impossible_jump' : 'waiting_for_second_measurement',
    rejected: state.rejected + (comparable && isNew ? 1 : 0),
  };
}

const iso = (ms) => (ms == null ? null : new Date(ms).toISOString());
const round = (x, digits) => Number(x.toFixed(digits));

/** What the app gets. Numbers are only ever real measurements, or null. */
export function publicView(state, mission, now, connected) {
  const { launch, last } = state;
  const ended = mission.endedAt != null && now >= Date.parse(mission.endedAt);
  const age = last ? (now - last.measuredAt) / 1000 : Infinity;

  let status = 'waiting';
  if (ended) status = 'ended';
  else if (!connected) status = 'not_connected';
  else if (age <= LIVE_FOR_S) status = 'live';
  else if (age <= SHOW_FOR_S) status = 'delayed';
  else if (last) status = 'unavailable';
  const show = status === 'live' || status === 'delayed';

  return {
    mission: mission.name,
    server_time: iso(now),
    phase: ended ? 'ended' : last || hasLaunched(launch, now) ? 'in_flight' : 'before_launch',
    launch: launch && {
      time: iso(launch.net),
      time_is_exact: isExact(launch),
      precision: launch.precision,
      status: launch.status,
      checked_at: iso(launch.checkedAt),
      source: launch.source,
    },
    telemetry: {
      status,
      measurement: show
        ? {
            measured_at: iso(last.measuredAt),
            // The app must hide the numbers after this, also when offline.
            valid_until: iso(last.measuredAt + SHOW_FOR_S * 1000),
            altitude_km: round(altitudeKm(last.position), 1),
            speed_km_s: round(norm(last.velocity), 3),
            // As NASA measured it, from the center of the Earth. The app works
            // out where Orion is until the next measurement.
            frame: 'J2000',
            position_km: last.position.map((n) => round(n, 3)),
            velocity_km_s: last.velocity.map((n) => round(n, 6)),
            source: 'NASA AROW',
          }
        : null,
      last_measured_at: iso(last?.measuredAt),
    },
  };
}

/** Every 20 seconds around and during flight, otherwise every five minutes. */
export function telemetryPollSeconds(state, now, fast = 20) {
  const nearLaunch = isExact(state.launch) && now > state.launch.net - 3600e3;
  return nearLaunch ? fast : 300;
}
