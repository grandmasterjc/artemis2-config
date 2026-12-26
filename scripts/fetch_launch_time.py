"""Saves the Artemis III launch time from Launch Library 2 for the telemetry server.

Launch Library's free limit is per address, and the server shares its addresses
with other Cloudflare customers, so it is often refused. GitHub's addresses
change from run to run. See worker/telemetry/README.md.

    python scripts/fetch_launch_time.py state/launch-artemis-3.json
    python scripts/fetch_launch_time.py --check   # only try, save nothing
    python scripts/fetch_launch_time.py --near state/launch-artemis-3.json

One attempt per run. The file is rewritten when the launch changes, and
otherwise once a day (every hour near the launch) so its age shows that the job
works. `--near` succeeds from two days before the launch to one day after it. A refusal is only an
error when the saved file is more than three days old.
"""
import json
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

WRANGLER = Path(__file__).parent.parent / "worker/telemetry/wrangler.jsonc"
REFRESH_AFTER = timedelta(hours=20)
REFRESH_NEAR = timedelta(minutes=55)
TOO_OLD = timedelta(days=3)
HOUR_PRECISION = 2  # 0 second, 1 minute, 2 hour


def launch_url():
    """The same launch as the server follows, so the address is kept in one place."""
    return re.search(r'"LAUNCH_URL":\s*"([^"]+)"', WRANGLER.read_text()).group(1)


def pick(launch):
    """The fields the server reads. Raises when one is missing or unreadable."""
    datetime.fromisoformat(launch["net"].replace("Z", "+00:00"))
    return {
        "id": launch["id"],
        "name": launch["name"],
        "net": launch["net"],
        "net_precision": {k: launch["net_precision"][k] for k in ("id", "name")},
        "status": {k: launch["status"][k] for k in ("id", "name")},
        "last_updated": launch["last_updated"],
    }


def is_near(launch, now):
    if launch["net_precision"]["id"] > HOUR_PRECISION:
        return False
    left = datetime.fromisoformat(launch["net"].replace("Z", "+00:00")) - now
    return timedelta(days=-1) < left < timedelta(days=2)


def next_file(saved, launch, now):
    """What to write, or None when the saved file is still good."""
    if saved:
        same = {k: v for k, v in saved.items() if k not in ("checked_at", "source")} == launch
        wait = REFRESH_NEAR if is_near(launch, now) else REFRESH_AFTER
        if same and now - datetime.fromisoformat(saved["checked_at"]) < wait:
            return None
    return {**launch, "checked_at": now.isoformat(timespec="seconds"), "source": "Launch Library 2"}


def main(target):
    now = datetime.now(timezone.utc)
    path = None if target == "--check" else Path(target)
    saved = json.loads(path.read_text()) if path and path.exists() else None
    request = urllib.request.Request(launch_url(), headers={"User-Agent": "launch-time-job"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            launch = pick(json.load(response))
    except (urllib.error.URLError, TimeoutError) as error:
        age = now - datetime.fromisoformat(saved["checked_at"]) if saved else None
        print(f"::warning::Launch Library did not answer: {error}. Saved file: {age or 'none'} old")
        return 1 if path is None or age is None or age > TOO_OLD else 0
    print(f"{launch['name']}: {launch['net']} ({launch['net_precision']['name']}), {launch['status']['name']}")
    new = next_file(saved, launch, now)
    if path and new:
        path.write_text(json.dumps(new, indent=2) + "\n")
        print(f"Wrote {path}")
    return 0


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--near":
        saved_file = Path(sys.argv[2])
        near = saved_file.exists() and is_near(json.loads(saved_file.read_text()), datetime.now(timezone.utc))
        sys.exit(0 if near else 1)
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    sys.exit(main(sys.argv[1]))
