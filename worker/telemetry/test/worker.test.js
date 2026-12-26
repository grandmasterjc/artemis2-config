/** Runs the whole server in Cloudflare's own runtime against a pretend NASA. */
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { convertV4MiniflareOptions, Miniflare, Response } from 'miniflare';
import { orbitFile } from './helpers.js';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const BASE = 'https://api.artemistracker.app/v1/telemetry/artemis-3';

function server(t, { nasa, launch = inFlight, backup = () => Response.json({ result: [] }), saved = () => new Response('', { status: 404 }), launchTime = '', connected = true }) {
  const calls = { nasa: 0, launch: 0, backup: 0, saved: 0 };
  const mf = new Miniflare(convertV4MiniflareOptions({
    modulesRoot: root,
    modules: ['index.js', ...readdirSync(root).filter((f) => f !== 'index.js')].map((f) => ({ type: 'ESModule', path: root + f })),
    compatibilityDate: '2026-12-16',
    durableObjects: { FEED: { className: 'MissionFeed', useSQLite: true } },
    bindings: { POLL_SECONDS: 1, AROW_URL: connected ? 'https://nasa.test/file.txt' : '', LAUNCH_URL: 'https://launch.test/a3', BACKUP_LAUNCH_URL: 'https://backup.test/next', SAVED_LAUNCH_URL: 'https://saved.test/a3', LAUNCH_TIME: launchTime },
    outboundService: (request) => {
      const who = new URL(request.url).hostname.split('.')[0];
      calls[who]++;
      return { nasa, launch, backup, saved }[who](calls[who]);
    },
  }));
  t.after(() => mf.dispose());
  const get = async (path = '') => {
    const response = await mf.dispatchFetch(BASE + path);
    return { code: response.status, headers: response.headers, body: await response.json() };
  };
  const until = async (check, seconds = 5) => {
    for (const end = Date.now() + seconds * 1000; ; await sleep(200)) {
      const { body } = await get();
      if (check(body)) return body;
      assert.ok(Date.now() < end, JSON.stringify(body));
    }
  };
  return { mf, get, until, calls };
}

const inFlight = () => Response.json({
  net: new Date(Date.now() - 2 * 3600e3).toISOString(), last_updated: new Date().toISOString(),
  net_precision: { id: 0, name: 'Second' }, status: { id: 6, name: 'Launch in Flight' },
});

describe('the running server', { concurrency: true }, () => {
  test('shows a real measurement, and many phones do not mean many NASA requests', async (t) => {
    const { get, until, calls } = server(t, { nasa: () => new Response(orbitFile(Date.now() - 4000)) });
    const body = await until((b) => b.telemetry.status === 'live');
    assert.equal(body.phase, 'in_flight');
    assert.ok(Math.abs(body.telemetry.measurement.altitude_km - 442) < 8);
    const before = calls.nasa;
    await Promise.all(Array.from({ length: 100 }, () => get()));
    assert.ok(calls.nasa - before <= 2, `${calls.nasa - before} NASA requests`);
    assert.equal(calls.launch, 1);
    const { headers } = await get();
    assert.equal(headers.get('cache-control'), 'public, max-age=10');
    assert.equal((await get('/health')).body.telemetry_problem, null);
  });

  test('recovers by itself after NASA has been down', async (t) => {
    const { get, until } = server(t, {
      nasa: (n) => (n <= 3 ? new Response('no', { status: 403 }) : new Response(orbitFile(Date.now()))),
    });
    const first = await until((b) => b.launch);
    assert.deepEqual([first.telemetry.status, first.telemetry.measurement], ['waiting', null]);
    assert.equal((await get('/health')).body.telemetry_problem, 'http_403');
    await until((b) => b.telemetry.status === 'live', 15);
  });

  test('without a NASA address it says so and asks no one', async (t) => {
    const { until, calls } = server(t, { nasa: () => assert.fail(), connected: false });
    const body = await until((b) => b.launch);
    assert.deepEqual([body.telemetry.status, body.telemetry.measurement], ['not_connected', null]);
    assert.equal(calls.nasa, 0);
  });

  test('a huge file and a broken launch service are survived', async (t) => {
    const { get, until } = server(t, {
      nasa: () => new Response('x'.repeat(1_500_000)), launch: () => new Response('<html>'),
    });
    await get();
    await sleep(1500);
    const { body } = await get('/health');
    assert.equal(body.telemetry_problem, 'file_too_large');
    assert.equal(body.launch_problem, 'no_contact');
    assert.equal((await until(() => true)).launch, null);
  });

  const refused = () => new Response('slow down', { status: 429 });
  const minutesAgo = (n) => new Date(Date.now() - n * 60e3).toISOString();

  test('when Launch Library refuses us, the backup time is used and numbers are shown', async (t) => {
    const { get, until } = server(t, {
      nasa: () => new Response(orbitFile(Date.now() - 4000)), launch: refused,
      backup: () => Response.json({ result: [{ name: 'Artemis III', provider: { slug: 'nasa' }, t0: minutesAgo(120) }] }),
    });
    const body = await until((b) => b.telemetry.status === 'live');
    assert.equal(body.launch.source, 'RocketLaunch.Live');
    assert.equal((await get('/health')).body.launch_problem, 'http_429');
  });

  test('when both launch services refuse us, the file from GitHub is used', async (t) => {
    const { until } = server(t, {
      nasa: () => new Response(orbitFile(Date.now() - 4000)), launch: refused, backup: refused,
      saved: async () => Response.json({ ...(await inFlight().json()), checked_at: minutesAgo(200) }),
    });
    const body = await until((b) => b.telemetry.status === 'live');
    assert.equal(body.launch.source, 'Launch Library 2 via GitHub');
  });

  test('a time set by hand works when both launch services are down', async (t) => {
    const { until, calls } = server(t, {
      nasa: () => new Response(orbitFile(Date.now() - 4000)), launch: refused, backup: refused, launchTime: minutesAgo(120),
    });
    const body = await until((b) => b.telemetry.status === 'live');
    assert.equal(body.launch.source, 'Set by hand');
    assert.deepEqual([calls.launch, calls.backup], [0, 0]);
  });

  test('without any launch time no number is shown', async (t) => {
    const { get, until } = server(t, { nasa: () => new Response(orbitFile(Date.now() - 4000)), launch: refused, backup: refused });
    await until((b) => b.telemetry.status === 'waiting');
    await sleep(2500);
    const { body } = await get('/health');
    assert.deepEqual([body.telemetry_problem, body.telemetry_accepted_at], ['launch_time_unknown', null]);
  });

  test('unknown addresses and methods are refused', async (t) => {
    const { mf } = server(t, { nasa: () => new Response('') });
    for (const path of ['/', '/v1/telemetry/artemis-9', '/v1/telemetry/constructor']) {
      assert.equal((await mf.dispatchFetch(`https://api.artemistracker.app${path}`)).status, 404);
    }
    assert.equal((await mf.dispatchFetch(BASE, { method: 'POST' })).status, 405);
  });
});
