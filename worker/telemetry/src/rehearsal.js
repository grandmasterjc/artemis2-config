/**
 * The dress rehearsal: the real server code, with a pretend NASA. A worker of
 * its own, so the real server and its users never notice it.
 *
 *   GET /v1/rehearsal            what should happen now, for the owner
 *   GET /v1/rehearsal/telemetry  what the app reads, in the real format
 *   GET /v1/rehearsal/health     why it shows that
 *   GET /v1/rehearsal/nasa.txt   the pretend NASA, in NASA's format
 *   GET /v1/rehearsal/launch     the pretend Launch Library
 */
import { emptyState } from './feed.js';
import { MissionFeed } from './index.js';
import { MISSIONS } from './missions.js';
import { CYCLE_MS, REHEARSAL, STEPS, cycleStart, launchAnswer, nasaAnswer, stepAt } from './rehearsal-script.js';

const ID = 'rehearsal';
MISSIONS[ID] = REHEARSAL;
/** Stops asking when nobody has looked for this long. */
const SLEEP_AFTER_MS = 10 * 60e3;

export class RehearsalFeed extends MissionFeed {
  /** Every half hour is a new flight, so nothing is remembered from the last. */
  load() {
    const cycle = cycleStart(Date.now());
    if (this.ctx.storage.kv.get('cycle') !== cycle) {
      this.ctx.storage.kv.put('cycle', cycle);
      this.ctx.storage.kv.put('state', { ...emptyState(), launchTriedAt: 0, launchProblem: null });
    }
    return super.load();
  }

  async start(id) {
    this.ctx.storage.kv.put('seen', Date.now());
    await super.start(id);
  }

  async alarm() {
    await super.alarm();
    if (Date.now() - this.ctx.storage.kv.get('seen') > SLEEP_AFTER_MS) await this.ctx.storage.deleteAlarm();
  }

  async view(id) {
    const answer = await super.view(id);
    // Nobody may mistake these numbers for a flight in progress.
    if (answer.telemetry.measurement) answer.telemetry.measurement.source = 'Rehearsal';
    return { ...answer, rehearsal: true };
  }
}

const clock = (ms) =>
  new Date(ms).toLocaleTimeString('nb-NO', { timeZone: 'Europe/Oslo', hour: '2-digit', minute: '2-digit' });
const number = (n, digits) => n.toLocaleString('nb-NO', { minimumFractionDigits: digits, maximumFractionDigits: digits });

function page(answer, now) {
  const start = cycleStart(now);
  const current = stepAt(now);
  const { status, measurement } = answer.telemetry;
  const shown = measurement
    ? `${number(measurement.altitude_km, 0)} km over bakken, ${number(measurement.speed_km_s, 2)} km/s. Målt kl. ${clock(measurement.measured_at)}.`
    : 'Ingen tall, altså streker i appen.';
  const rows = STEPS.map((s) =>
    `<tr${s === current ? ' class="now"' : ''}><td>${clock(start + s.from * 60e3)}</td><td><b>${s.title}</b><br>${s.app}</td></tr>`).join('');
  return `<!DOCTYPE html><html lang="nb"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex"><meta http-equiv="refresh" content="15"><title>Generalprøve</title>
<style>body{font:17px/1.5 system-ui;max-width:640px;margin:auto;padding:20px;background:#0b1220;color:#e8edf5}
table{border-collapse:collapse}td{padding:10px;border-top:1px solid #2a3650;vertical-align:top}.now{background:#1d3a66}
.box{background:#16203a;border-radius:12px;padding:16px}</style>
<h1>Generalprøve</h1><p>Opptak fra Artemis II, spilt av som om ferden skjer nå. Dette er ikke en ekte ferd.</p>
<div class="box"><b>Nå: ${current.title}</b><br>Appen skal vise: ${current.app}<br><br><b>Serveren sier akkurat nå (${status}):</b><br>${shown}</div>
<p>Prøven starter på nytt kl. ${clock(start + CYCLE_MS)}. Appen kan ligge et halvt minutt etter.</p><table>${rows}</table></html>`;
}

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export default {
  async fetch(request, env) {
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
    const now = Date.now();
    const feed = env.FEED.getByName(ID);
    switch (new URL(request.url).pathname) {
      case '/v1/rehearsal':
        return new Response(page(await feed.view(ID), now), {
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
        });
      case '/v1/rehearsal/telemetry': return json(await feed.view(ID));
      case '/v1/rehearsal/health': return json(await feed.health(ID));
      case '/v1/rehearsal/launch': return json(launchAnswer(now));
      case '/v1/rehearsal/nasa.txt': {
        const { status, body } = nasaAnswer(now);
        return new Response(body, { status, headers: { 'Cache-Control': 'no-store' } });
      }
      default: return json({ error: 'not_found' }, 404);
    }
  },
};
