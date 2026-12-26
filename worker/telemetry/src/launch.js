/** Launch Library 2: how exactly the launch time is known. 0 second, 1 minute, 2 hour. */
const EXACT = 1;
const LAUNCHED = new Set([3, 6, 9]); // successful, in flight, payload deployed

export function parseLaunch(json, now) {
  const net = Date.parse(json?.net);
  const status = json?.status?.id;
  if (!Number.isFinite(net) || !Number.isInteger(status)) return null;
  return {
    net,
    precisionId: Number.isInteger(json.net_precision?.id) ? json.net_precision.id : null,
    precision: json.net_precision?.name ?? null,
    statusId: status,
    status: json.status.name ?? null,
    updatedAt: Date.parse(json.last_updated) || null,
    checkedAt: now,
    source: 'Launch Library 2',
  };
}

const exactTime = (net, source, now) =>
  Number.isFinite(net)
    ? { net, precisionId: EXACT, precision: 'Minute', statusId: null, status: null, updatedAt: null, checkedAt: now, source }
    : null;

/**
 * RocketLaunch.Live lists the next five launches for free. Only a planned
 * T-0 (`t0`) counts: `win_open` can be a placeholder.
 */
export function parseBackup(json, name, now) {
  const found = json?.result?.find?.((l) => l?.provider?.slug === 'nasa' && l.name?.trim() === name);
  return found?.t0 ? exactTime(Date.parse(found.t0), 'RocketLaunch.Live', now) : null;
}

/**
 * The file our own GitHub job saves from Launch Library. It can be some hours
 * old, so it never replaces newer data, or an exact time with a vague one.
 */
export function parseSaved(json, current, now) {
  const checkedAt = Date.parse(json?.checked_at);
  const saved = parseLaunch(json, checkedAt);
  if (!saved || !Number.isFinite(checkedAt) || checkedAt > now + 300e3) return null;
  if (isExact(current) && !isExact(saved)) return null;
  if (current?.updatedAt && !(saved.updatedAt >= current.updatedAt)) return null;
  return { ...saved, source: 'Launch Library 2 via GitHub' };
}

/** The time the owner has set by hand. It wins over every other source. */
export const parseManual = (text, now) => (text ? exactTime(Date.parse(text), 'Set by hand', now) : null);

/** After this long without Launch Library, ask the backup too. */
const BACKUP_AFTER_MS = 3600e3;
export const needsBackup = (launch, now) =>
  !launch || launch.source !== 'Launch Library 2' || now - launch.checkedAt > BACKUP_AFTER_MS;

/** "30 June, month" is a placeholder, not a time to count down to. */
export const isExact = (launch) => launch?.precisionId != null && launch.precisionId <= EXACT;
export const hasLaunched = (launch, now) => isExact(launch) && LAUNCHED.has(launch.statusId) && now >= launch.net;

/**
 * The free Launch Library tier allows 15 calls an hour and address. Cloudflare
 * shares its addresses, so we are often refused, and then try again sooner.
 */
export function launchPollSeconds(launch, now, failed = false) {
  const near = isExact(launch) && Math.abs(launch.net - now) < 24 * 3600e3;
  return near || failed ? 300 : 900;
}
