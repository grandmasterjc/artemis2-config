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
  };
}

/** "30 June, month" is a placeholder, not a time to count down to. */
export const isExact = (launch) => launch?.precisionId != null && launch.precisionId <= EXACT;
export const hasLaunched = (launch, now) => isExact(launch) && LAUNCHED.has(launch.statusId) && now >= launch.net;

/** The free Launch Library tier allows 15 calls an hour. */
export function launchPollSeconds(launch, now) {
  const near = isExact(launch) && Math.abs(launch.net - now) < 24 * 3600e3;
  return near ? 300 : 900;
}
