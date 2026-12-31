# Artemis telemetry server

Fetches Orion's position and speed from NASA and the launch time from Launch
Library 2, checks the numbers, and gives the apps one small answer. Phones never
contact NASA directly, so a change on NASA's side is fixed here, without an app
update.

**Status: in operation since 26 December 2026, without telemetry.** NASA has not
announced a data feed for Artemis III, so `AROW_URL` is empty and the server
answers `not_connected`. The iOS app reads it from version 2.8.0, which is not
released yet. The Android app does not read it.

## What the app gets

`GET https://api.artemistracker.app/v1/telemetry/artemis-3`

```json
{
  "mission": "Artemis III",
  "server_time": "2027-06-30T19:00:05.000Z",
  "phase": "in_flight",
  "launch": { "time": "2027-06-30T14:00:00.000Z", "time_is_exact": true, "status": "Launch in Flight" },
  "telemetry": {
    "status": "live",
    "measurement": {
      "measured_at": "2027-06-30T18:59:20.000Z",
      "valid_until": "2027-06-30T19:04:20.000Z",
      "altitude_km": 441.2,
      "speed_km_s": 7.646,
      "frame": "J2000",
      "position_km": [6819.337, 0, 0],
      "velocity_km_s": [0, 6.412405, 4.164294],
      "source": "NASA AROW"
    },
    "last_measured_at": "2027-06-30T18:59:20.000Z"
  }
}
```

(Example values.) Rules for the app:

- Show `measured_at`, not the current time, next to the numbers.
- Show dashes when `measurement` is null or `valid_until` has passed.
- Between measurements, the app may calculate where Orion is from `position_km`
  and `velocity_km_s` (kilometers from the center of the Earth, J2000 axes), and
  must say that it does. Never past `valid_until`. Without them, show the
  measured numbers as they are.
- Count down to `launch.time` only when `time_is_exact` is true.

| `status` | Meaning |
|---|---|
| `not_connected` | No NASA source is configured |
| `waiting` | Source configured, no approved measurement yet |
| `live` | Measured within the last 2 minutes |
| `delayed` | 2 to 5 minutes old, still shown |
| `unavailable` | Older than 5 minutes, hidden |
| `ended` | Mission is over |

`/health` on the same address tells us why numbers are missing.

## When is a number shown?

1. The file is from the real mission, not a NASA rehearsal, and not paused.
2. NASA marks every value as good, and all are measured at the same time.
3. It is measured after launch, less than 5 minutes ago.
4. Altitude and speed are possible for this orbit (`src/missions.js`).
5. An earlier measurement agrees with it, allowing for engine burns.

Ascent and re-entry are outside the limits, so those minutes show dashes.

## Where the launch time comes from

Without an exact launch time no numbers are approved, so there are four sources:

1. **Launch Library 2.** Free use is limited per address, and Cloudflare's
   addresses are shared, so we are often refused (`http_429`). The server then
   tries again every 5 minutes, and remembers the last answer. An `LL2_API_KEY`
   secret would give us our own limit.
2. **RocketLaunch.Live**, when Launch Library has been silent for an hour. It
   lists only the next five launches, so it helps in the last days. They ask for
   the text "Data by RocketLaunch.Live" wherever their data is displayed. The
   iOS app does not display the launch time from this server.
3. **`state/launch-artemis-3.json`**, saved from Launch Library by the GitHub job
   `launch-time.yml` every hour, and every ten minutes from two days before the
   launch to one day after it. GitHub's addresses change from run to run, so it
   is refused less often. It never replaces newer data. The job fails,
   and GitHub sends an email, when the file is more than three days old.
4. **`LAUNCH_TIME`** in `wrangler.jsonc`, set by hand. It wins over all. Empty it
   again after the flight, and update it if the launch slips.

`/health` shows which one is in use as `launch_source`.

## What Artemis II taught us

Measured on 5,255 real AROW files from the first two days of the flight,
compared with NASA's final trajectory:

- NASA's numbers were good: never more than 11 km off.
- The file changed only about once a minute, and paused for up to 5 minutes.
- Every value carries NASA's own time stamp. The app did not use it.
- The app added 85 % of the speed to the altitude between updates. In a 440 km
  orbit that would show about 840 km after one minute.

## Tests

```bash
npm install
npm test
```

They replay the real flight, simulate an Artemis III orbit, feed the server
broken data and run it in Cloudflare's own runtime. `tools/make_fixture.py`
rebuilds the real test data from its two public sources.

## Dress rehearsal

`src/rehearsal.js` is the same server with a pretend NASA. It is a worker of its
own (`artemis-rehearsal`, `wrangler.rehearsal.jsonc`), so the real server and its
users never notice it. Open https://api.artemistracker.app/v1/rehearsal to see
what should be on the phone right now.

It plays a real half hour of Artemis II data as if it were measured now, and
starts again every hour and half hour. On the way NASA hangs, sends wrong
numbers, disappears, comes back, and the flight ends
(`src/rehearsal-script.js`). Numbers are marked `Rehearsal`, and the answer has
`rehearsal: true`.

The app reads `/v1/rehearsal/telemetry`. Only debug builds can choose that
address, in the settings under "Telemetry". Never put it in the app's remote
config: that would show old numbers to everyone.

It goes to sleep ten minutes after the last visitor. The first numbers after a
sleep take one to two minutes.

## Before Artemis III

- [ ] NASA's address, and check that parameter numbers and units are unchanged
      (`AROW_FORMAT` in `src/missions.js`)
- [ ] Narrow the altitude limits when the flight plan is published
- [ ] Release iOS 2.8.0, and make the Android app read this server
- [ ] In spring 2027, check whether the GitHub job keeps the launch time fresh. If
      not, get an `LL2_API_KEY`. The server's own lookups were all refused or
      timed out in the first 40 minutes of operation (26 December 2026)
- [ ] In the launch week, check in `/health` that the launch time is exact and
      correct. If not, set `LAUNCH_TIME`
- [ ] Workers Paid plan. The free plan's 100,000 requests a day is about 35
      phones asking every 30 seconds around the clock
- [ ] After splashdown: set `endedAt` in `src/missions.js` and deploy

## Operation

- Worker `artemis-telemetry`, route `api.artemistracker.app/v1/telemetry/*`. All
  other addresses on `api.artemistracker.app` belong to other workers.
- Merging does not deploy. Deploying is done by hand, only after the owner's
  go-ahead: `npx wrangler deploy`.
- To take it out of operation, remove the route. The app then shows dashes.
