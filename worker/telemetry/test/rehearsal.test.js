import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { convertV4MiniflareOptions, Miniflare } from 'miniflare';
import { emptyState, ingest, publicView } from '../src/feed.js';
import { parseLaunch } from '../src/launch.js';
import { CYCLE_MS, REHEARSAL, STEPS, launchAnswer, nasaAnswer, stepAt } from '../src/rehearsal-script.js';

const START = Date.UTC(2027, 0, 5, 12, 0);
const MINUTE = 60e3;

test('half an hour of rehearsal shows every state of the panel, and never a wrong number', () => {
  const mission = { ...REHEARSAL, endedAt: new Date(START + 27 * MINUTE).toISOString() };
  let state = { ...emptyState(), launch: parseLaunch(launchAnswer(START), START) };
  const seen = {};
  const problems = new Set();
  let previous = null;
  for (let now = START + 7000; now < START + CYCLE_MS; now += 20e3) {
    const { status, body } = nasaAnswer(now);
    state = status === 200 ? ingest(state, body, mission, now) : { ...state, problem: `http_${status}` };
    if (state.problem) problems.add(state.problem);
    const { telemetry } = publicView(state, mission, now, true);
    (seen[stepAt(now).from] ??= new Set()).add(telemetry.status);
    const m = telemetry.measurement;
    if (!m) continue;
    assert.ok(m.altitude_km > 15000 && m.altitude_km < 26000 && m.speed_km_s > 4.7 && m.speed_km_s < 5.9, JSON.stringify(m));
    if (previous) assert.ok(m.altitude_km >= previous, 'Orion climbs all the way');
    previous = m.altitude_km;
  }
  const states = Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, [...v]]));
  assert.deepEqual(states, {
    0: ['waiting'], 2: ['waiting', 'live'], 6: ['live', 'delayed'], 10: ['live'], 12: ['live', 'delayed'],
    15: ['live'], 17: ['live', 'delayed', 'unavailable'], 24: ['live'], 27: ['ended'],
  });
  for (const p of ['impossible_jump', 'nasa_marked_data_as_bad', 'not_a_real_mission', 'http_403', 'position_or_speed_missing']) {
    assert.ok(problems.has(p), `${p} was never tried`);
  }
});

test('the rehearsal server runs, reads its own pretend NASA, and says that it is a rehearsal', async (t) => {
  const root = fileURLToPath(new URL('../src/', import.meta.url));
  const base = 'https://api.artemistracker.app/v1/rehearsal';
  const asked = new Set();
  const mf = new Miniflare(convertV4MiniflareOptions({
    modulesRoot: root,
    modules: ['rehearsal.js', ...readdirSync(root).filter((f) => f !== 'rehearsal.js')].map((f) => ({ type: 'ESModule', path: root + f })),
    compatibilityDate: '2026-12-16',
    durableObjects: { FEED: { className: 'RehearsalFeed', useSQLite: true } },
    bindings: { POLL_SECONDS: 1, AROW_URL: `${base}/nasa.txt`, LAUNCH_URL: `${base}/launch` },
    outboundService: (request) => {
      asked.add(new URL(request.url).pathname);
      return mf.dispatchFetch(request.url);
    },
  }));
  t.after(() => mf.dispose());
  const first = await (await mf.dispatchFetch(`${base}/telemetry`)).json();
  assert.equal(first.rehearsal, true);
  await sleep(1500);
  const { launch } = await (await mf.dispatchFetch(`${base}/telemetry`)).json();
  assert.equal(Date.parse(launch.time) % CYCLE_MS, 0);
  assert.ok(asked.has('/v1/rehearsal/launch'));
  if (stepAt(Date.now()).from < 27) assert.ok(asked.has('/v1/rehearsal/nasa.txt'));
  const html = await (await mf.dispatchFetch(base)).text();
  assert.ok(STEPS.every((s) => html.includes(s.title)) && html.includes('ikke en ekte ferd'));
  assert.equal((await mf.dispatchFetch(`${base}/other`)).status, 404);
  assert.equal((await mf.dispatchFetch(base, { method: 'POST' })).status, 405);
});
