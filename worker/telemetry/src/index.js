/**
 * Artemis telemetry server, a Cloudflare Worker.
 *
 *   GET /v1/telemetry/artemis-3         what the app shows
 *   GET /v1/telemetry/artemis-3/health  why it shows that, for us
 *
 * One Durable Object per mission fetches from NASA and Launch Library, checks
 * the numbers and remembers the last good one. Phones never contact NASA.
 */
import { DurableObject } from 'cloudflare:workers';
import { emptyState, ingest, publicView, telemetryPollSeconds } from './feed.js';
import { launchPollSeconds, needsBackup, parseBackup, parseLaunch, parseManual, parseSaved } from './launch.js';
import { MISSIONS } from './missions.js';

const MAX_BYTES = 1_000_000;

async function fetchText(url, headers = {}) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`http_${response.status}`);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) throw new Error('file_too_large');
    chunks.push(chunk);
  }
  return new Blob(chunks).text();
}

const reason = (error) =>
  error?.name === 'TimeoutError' ? 'timeout' : /^(http_\d+|file_too_large)$/.test(error?.message) ? error.message : 'no_contact';

export class MissionFeed extends DurableObject {
  load() {
    return this.ctx.storage.kv.get('state') ?? { ...emptyState(), launchTriedAt: 0, launchProblem: null };
  }

  async start(id) {
    if (this.ctx.storage.kv.get('id') !== id) this.ctx.storage.kv.put('id', id);
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now());
  }

  async alarm() {
    const mission = MISSIONS[this.ctx.storage.kv.get('id')];
    if (!mission) return;
    let wait = 300;
    try {
      let state = await this.updateLaunch(this.load(), mission);
      if (this.env.AROW_URL && !(mission.endedAt && Date.now() >= Date.parse(mission.endedAt))) {
        state = await this.updateTelemetry(state, mission);
        wait = telemetryPollSeconds(state, Date.now(), this.env.POLL_SECONDS);
      }
      this.ctx.storage.kv.put('state', state);
    } catch (error) {
      console.error(JSON.stringify({ event: 'poll_failed', error: String(error) }));
    } finally {
      // Whatever happened, there is always a next attempt.
      await this.ctx.storage.setAlarm(Date.now() + wait * 1000);
    }
  }

  async updateLaunch(state, mission) {
    const now = Date.now();
    const manual = parseManual(this.env.LAUNCH_TIME, now);
    if (manual) return { ...state, launch: manual, launchProblem: null };
    const failed = Boolean(state.launchProblem);
    if (now - state.launchTriedAt < launchPollSeconds(state.launch, now, failed) * 1000) return state;
    const next = { ...state, launchTriedAt: now };
    try {
      const key = this.env.LL2_API_KEY;
      const text = await fetchText(this.env.LAUNCH_URL, key ? { Authorization: `Token ${key}` } : {});
      const launch = parseLaunch(JSON.parse(text), now);
      if (!launch) throw new Error('unreadable launch');
      return { ...next, launch, launchProblem: null };
    } catch (error) {
      console.warn(JSON.stringify({ event: 'launch_failed', problem: reason(error) }));
      const backup = needsBackup(state.launch, now) ? await this.backupLaunch(state.launch, mission, now) : null;
      // Without a backup, keep the last known time. checked_at tells how old it is.
      return { ...next, launch: backup ?? state.launch, launchProblem: reason(error) };
    }
  }

  /** RocketLaunch.Live is fresher, but only knows the last days before launch. */
  async backupLaunch(current, mission, now) {
    const ask = async (url, read) => {
      try {
        return read(JSON.parse(await fetchText(url)));
      } catch (error) {
        console.warn(JSON.stringify({ event: 'backup_launch_failed', url, problem: reason(error) }));
        return null;
      }
    };
    return (
      (await ask(this.env.BACKUP_LAUNCH_URL, (json) => parseBackup(json, mission.name, now))) ??
      (await ask(this.env.SAVED_LAUNCH_URL, (json) => parseSaved(json, current, now)))
    );
  }

  async updateTelemetry(state, mission) {
    let next;
    try {
      const url = new URL(this.env.AROW_URL);
      url.searchParams.set('t', String(Date.now())); // skip NASA's cache
      next = ingest(state, await fetchText(url), mission, Date.now());
    } catch (error) {
      next = { ...state, polledAt: Date.now(), problem: reason(error) };
    }
    if (next.problem !== state.problem) {
      console.log(JSON.stringify({ event: 'telemetry_changed', from: state.problem, to: next.problem }));
    }
    return next;
  }

  async view(id) {
    await this.start(id);
    return publicView(this.load(), MISSIONS[id], Date.now(), Boolean(this.env.AROW_URL));
  }

  async health(id) {
    await this.start(id);
    const s = this.load();
    const iso = (ms) => (ms ? new Date(ms).toISOString() : null);
    return {
      connected: Boolean(this.env.AROW_URL),
      telemetry_problem: s.problem,
      telemetry_polled_at: iso(s.polledAt),
      telemetry_accepted_at: iso(s.acceptedAt),
      telemetry_rejected: s.rejected,
      launch_problem: s.launchProblem,
      launch_checked_at: iso(s.launch?.checkedAt),
      launch_source: s.launch?.source ?? null,
    };
  }
}

const reply = (body, status, maxAge) =>
  Response.json(body, {
    status,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': maxAge ? `public, max-age=${maxAge}` : 'no-store',
    },
  });

export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return reply({ error: 'method_not_allowed' }, 405);
    const match = /^\/v1\/telemetry\/([a-z0-9-]+)(\/health)?$/.exec(new URL(request.url).pathname);
    const id = match?.[1];
    if (!id || !Object.hasOwn(MISSIONS, id)) return reply({ error: 'not_found' }, 404);
    try {
      const feed = env.FEED.getByName(id);
      return match[2] ? reply(await feed.health(id), 200) : reply(await feed.view(id), 200, 10);
    } catch (error) {
      console.error(JSON.stringify({ event: 'request_failed', error: String(error) }));
      return reply({ error: 'temporarily_unavailable' }, 503);
    }
  },

  async scheduled(_event, env) {
    await Promise.all(Object.keys(MISSIONS).map((id) => env.FEED.getByName(id).start(id)));
  },
};
