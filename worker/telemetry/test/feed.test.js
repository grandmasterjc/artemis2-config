import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseArow, parseArowTime } from '../src/arow.js';
import { emptyState, ingest, publicView, telemetryPollSeconds } from '../src/feed.js';
import { launchPollSeconds, needsBackup, parseBackup, parseLaunch, parseSaved } from '../src/launch.js';
import { MISSIONS } from '../src/missions.js';
import { altitudeKm, distance, norm } from '../src/physics.js';
import { arowFile, arowTime, orbit, orbitFile } from './helpers.js';

const A3 = MISSIONS['artemis-3'];
const LAUNCH = Date.UTC(2027, 5, 30, 14, 0);
const T = LAUNCH + 5 * 3600e3;
const MINUTE = 60e3;
const flying = (net = LAUNCH) => ({
  ...emptyState(),
  launch: { net, precisionId: 0, precision: 'Second', statusId: 6, status: 'Launch in Flight', checkedAt: net },
});
/** In flight, with two agreeing measurements, the newest from `t`. */
const tracking = (t = T) => ingest(ingest(flying(), orbitFile(t - MINUTE), A3, t - MINUTE), orbitFile(t), A3, t);
const shown = (state, now, mission = A3) => publicView(state, mission, now, true).telemetry;

test('real Artemis II flight: every number shown matches NASA\'s final trajectory', () => {
  const { rows } = JSON.parse(readFileSync(new URL('./fixtures/artemis-2.json', import.meta.url)));
  const mission = { name: 'Artemis II', altitudeKm: [120, 420000], speedKmS: [0.05, 11.2], endedAt: null };
  let state = flying(Date.UTC(2026, 3, 1, 22, 35, 12));
  let compared = 0;
  let measured = 0;
  let starts = 0;
  for (const row of rows) {
    state = ingest(state, arowFile(row), mission, row.fetched);
    if (!row.values) {
      assert.notEqual(state.problem, null, 'a pause must be noticed');
      continue;
    }
    measured++;
    if (state.problem === 'waiting_for_second_measurement') {
      starts++;
      continue;
    }
    assert.equal(state.problem, null, `real data was rejected at ${row.time}`);
    const view = shown(state, row.fetched, mission);
    assert.equal(view.status, 'live');
    if (!row.truth) continue; // the final trajectory starts at stage separation
    compared++;
    assert.ok(distance(state.last.position, row.truth) < 12, row.time);
    assert.ok(Math.abs(view.measurement.altitude_km - altitudeKm(row.truth)) < 12, row.time);
  }
  assert.ok(starts <= 3, `had to start over ${starts} times`);
  assert.ok(measured > 550 && compared > 500, `${measured} measured, ${compared} compared`);
});

test('altitude uses the real shape of the Earth', () => {
  assert.ok(Math.abs(altitudeKm([6378.137 + 440, 0, 0]) - 440) < 1e-6);
  assert.ok(Math.abs(altitudeKm([0, 0, 6356.752314 + 440]) - 440) < 1e-5);
});

test('a low Earth orbit stays steady for a whole day', () => {
  let state = tracking(T - MINUTE);
  for (let now = T; now < T + 24 * 3600e3; now += MINUTE) {
    state = ingest(state, orbitFile(now - 5000), A3, now);
    assert.equal(state.problem, null);
    const { altitude_km, speed_km_s, frame, position_km, velocity_km_s } = shown(state, now).measurement;
    assert.ok(altitude_km > 435 && altitude_km < 450, String(altitude_km));
    assert.ok(speed_km_s > 7.6 && speed_km_s < 7.7);
    // The position belongs to the same measurement as the other numbers.
    assert.equal(frame, 'J2000');
    assert.ok(Math.abs(altitudeKm(position_km) - altitude_km) < 0.1);
    assert.ok(Math.abs(Math.hypot(...velocity_km_s) - speed_km_s) < 0.001);
  }
});

test('an unchanged file grows old instead of looking fresh', () => {
  let state = tracking();
  const file = orbitFile(T);
  const statusAfter = (seconds) => {
    state = ingest(state, file, A3, T + seconds * 1000);
    return shown(state, T + seconds * 1000);
  };
  assert.equal(statusAfter(119).status, 'live');
  assert.equal(statusAfter(121).status, 'delayed');
  assert.equal(statusAfter(121).measurement.measured_at, new Date(T).toISOString());
  assert.equal(statusAfter(301).status, 'unavailable');
  assert.equal(statusAfter(301).measurement, null);
  assert.equal(state.problem, 'old_data');
  assert.equal(statusAfter(301).last_measured_at, new Date(T).toISOString());
});

test('bad files never change what is shown', () => {
  const good = tracking();
  const now = T + MINUTE;
  const broken = {
    unreadable_file: '<html>Access denied</html>',
    not_a_real_mission: orbitFile(now, { activity: 'SIM' }),
    nasa_paused_the_feed: orbitFile(now, { type: 255 }),
    position_or_speed_missing: arowFile({}),
    nasa_marked_data_as_bad: orbitFile(now, { status: 'Bad' }),
    unreadable_value: orbitFile(now, { values: ['', '1', '1', '1', '1', '1'] }),
    time_in_the_future: orbitFile(now + 3600e3),
    old_data: orbitFile(now - 3600e3),
    impossible_altitude: orbitFile(now, { values: ['0', '0', '0', '0', '25000', '0'] }),
    impossible_speed: orbitFile(now, { values: [...orbit(now).slice(0, 3), '0', '0', '0'] }),
    impossible_jump: orbitFile(now, { values: orbit(now + 10 * MINUTE) }),
  };
  for (const [expected, text] of Object.entries(broken)) {
    const next = ingest(good, text, A3, now);
    assert.equal(next.problem, expected);
    assert.deepEqual(next.last, good.last, expected);
  }
  for (const text of ['null', '[]', '"x"', '{}', '']) assert.deepEqual(ingest(good, text, A3, now).last, good.last);
});

test('metres instead of feet, or a changed frame, is caught', () => {
  const metres = orbit(T).map((v) => String(Number(v) * 0.3048));
  assert.equal(ingest(flying(), orbitFile(T, { values: metres }), A3, T).problem, 'impossible_altitude');
});

test('values measured at different times are not mixed', () => {
  const file = JSON.parse(orbitFile(T));
  file.Parameter_2009.Time = arowTime(T - 30e3);
  assert.equal(ingest(flying(), JSON.stringify(file), A3, T).problem, 'values_from_different_times');
});

test('the first number needs a second measurement that agrees', () => {
  let state = ingest(flying(), orbitFile(T), A3, T);
  assert.equal(state.problem, 'waiting_for_second_measurement');
  assert.equal(shown(state, T).measurement, null);
  // The same file fetched again is not a second opinion.
  state = ingest(state, orbitFile(T), A3, T + 20e3);
  assert.equal(state.last, null);
  state = ingest(state, orbitFile(T + MINUTE), A3, T + MINUTE);
  assert.equal(shown(state, T + MINUTE).status, 'live');
});

test('a wild value right after a long silence is not shown', () => {
  const later = T + 3 * 3600e3;
  let state = ingest(tracking(), orbitFile(later, { values: orbit(later + 20 * MINUTE) }), A3, later);
  assert.equal(shown(state, later).measurement, null);
  for (const n of [1, 2]) state = ingest(state, orbitFile(later + n * MINUTE), A3, later + n * MINUTE);
  assert.equal(state.last.measuredAt, later + 2 * MINUTE);
});

test('one wild value is dropped and the next good one is shown at once', () => {
  let state = ingest(tracking(), orbitFile(T + MINUTE, { values: orbit(T + 20 * MINUTE) }), A3, T + MINUTE);
  assert.equal(state.problem, 'impossible_jump');
  assert.equal(state.rejected, 1);
  state = ingest(state, orbitFile(T + 2 * MINUTE), A3, T + 2 * MINUTE);
  assert.equal(state.problem, null);
  assert.equal(state.last.measuredAt, T + 2 * MINUTE);
});

test('nothing is shown before launch or without a real launch time', () => {
  const early = LAUNCH - 10 * MINUTE;
  assert.equal(ingest(flying(), orbitFile(early), A3, early).problem, 'before_launch');
  const month = { ...flying(), launch: { ...flying().launch, precisionId: 7 } };
  assert.equal(ingest(month, orbitFile(T), A3, T).problem, 'launch_time_unknown');
  assert.equal(ingest(emptyState(), orbitFile(T), A3, T).problem, 'launch_time_unknown');
  const view = publicView(month, A3, T, true);
  assert.equal(view.phase, 'before_launch');
  assert.equal(view.launch.time_is_exact, false);
});

test('not connected and ended never show numbers', () => {
  const state = tracking();
  const off = publicView(state, A3, T, false).telemetry;
  assert.deepEqual([off.status, off.measurement], ['not_connected', null]);
  const over = publicView(state, { ...A3, endedAt: new Date(T - 1).toISOString() }, T, true);
  assert.deepEqual([over.phase, over.telemetry.status, over.telemetry.measurement], ['ended', 'ended', null]);
});

test('launch data is read strictly', () => {
  const entry = {
    net: '2027-06-30T00:00:00Z', last_updated: '2026-08-22T00:03:40Z',
    net_precision: { id: 7, name: 'Month' }, status: { id: 2, name: 'To Be Determined' },
  };
  assert.equal(parseLaunch(entry, T).precision, 'Month');
  for (const bad of [null, {}, { ...entry, net: 'soon' }, { ...entry, status: null }]) assert.equal(parseLaunch(bad, T), null);
});

test('polling stays within limits', () => {
  assert.equal(telemetryPollSeconds(emptyState(), T), 300);
  assert.equal(telemetryPollSeconds(flying(), LAUNCH - 2 * 3600e3), 300);
  assert.equal(telemetryPollSeconds(flying(), T), 20);
  assert.ok(3600 / launchPollSeconds(flying().launch, T) <= 15);
  assert.equal(launchPollSeconds(null, T), 900);
});

test('NASA time stamps', () => {
  assert.equal(parseArowTime('2026:092:08:43:33.769'), Date.UTC(2026, 3, 2, 8, 43, 33, 769));
  assert.equal(parseArowTime(arowTime(T)), T);
  for (const bad of ['', undefined, '2026-04-02', '2026:000:00:00:00', '2026:092:25:00:00']) assert.equal(parseArowTime(bad), null);
  assert.ok(norm(parseArow(orbitFile(T)).sample.position) > 6800);
});

test('the backup launch source is only trusted with an exact time for the right mission', () => {
  const now = Date.parse('2027-06-29T12:00:00Z');
  const list = (l) => ({ result: [{ name: 'Starlink', provider: { slug: 'spacex' }, t0: '2027-06-29T14:00Z' }, l] });
  const artemis = { name: 'Artemis III', provider: { slug: 'nasa' }, t0: '2027-06-30T14:00Z' };
  assert.equal(parseBackup(list(artemis), 'Artemis III', now).net, Date.parse('2027-06-30T14:00:00Z'));
  for (const bad of [
    { ...artemis, t0: null, win_open: '2027-06-30T00:00Z' }, { ...artemis, t0: 'soon' },
    { ...artemis, name: 'Artemis IV' }, { ...artemis, provider: { slug: 'spacex' } }, null,
  ]) assert.equal(parseBackup(list(bad), 'Artemis III', now), null);
  for (const bad of [null, {}, { result: 'no' }]) assert.equal(parseBackup(bad, 'Artemis III', now), null);
});

test('launch lookups: sooner after a refusal, and the backup only when Launch Library is silent', () => {
  const now = Date.parse('2027-01-01T00:00:00Z');
  const launch = { net: Date.parse('2027-06-30T00:00:00Z'), precisionId: 7, source: 'Launch Library 2', checkedAt: now - 60e3 };
  assert.deepEqual([launchPollSeconds(launch, now), launchPollSeconds(launch, now, true)], [900, 300]);
  assert.equal(needsBackup(launch, now), false);
  assert.equal(needsBackup({ ...launch, checkedAt: now - 2 * 3600e3 }, now), true);
  assert.equal(needsBackup(null, now), true);
});

test('the file from GitHub never replaces newer data, or an exact time with a vague one', () => {
  const now = Date.parse('2027-06-29T12:00:00Z');
  const file = (precision, updated) => ({
    net: '2027-06-30T14:00:00Z', net_precision: { id: precision, name: 'x' }, status: { id: 1, name: 'Go' },
    last_updated: updated, checked_at: '2027-06-29T09:00:00+00:00',
  });
  const known = (precisionId, updated) => ({ net: 0, precisionId, updatedAt: updated && Date.parse(updated) });
  const exact = file(1, '2027-06-29T08:00:00Z');
  assert.equal(parseSaved(exact, null, now).checkedAt, Date.parse('2027-06-29T09:00:00Z'));
  assert.ok(parseSaved(exact, known(7, '2027-06-01T00:00:00Z'), now));
  assert.ok(parseSaved(exact, known(1, null), now));
  assert.equal(parseSaved(exact, known(1, '2027-06-29T10:00:00Z'), now), null);
  assert.equal(parseSaved(file(7, '2027-06-29T08:00:00Z'), known(1, null), now), null);
  for (const bad of [null, {}, { ...exact, checked_at: undefined }, { ...exact, checked_at: '2028-01-01T00:00:00Z' }]) {
    assert.equal(parseSaved(bad, null, now), null);
  }
});
