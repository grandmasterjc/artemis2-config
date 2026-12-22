"""Builds test/fixtures/artemis-2.json from real Artemis II data.

  python3 -I tools/make_fixture.py ARCHIVE_DIR TRAJECTORY.oem test/fixtures/artemis-2.json

ARCHIVE_DIR     github.com/JCodesMore/artemis-2-arow-data, NASA's live AROW files
TRAJECTORY.oem  naif.jpl.nasa.gov/pub/naif/ARTEMIS/kernels/spk/, NASA's final trajectory
"""
import bisect, datetime as dt, glob, json, os, re, sys

UTC = dt.timezone.utc
NUMBERS = (2003, 2004, 2005, 2009, 2010, 2011)


def read_trajectory(path):
    times, states, in_covariance = [], [], False
    for line in open(path):
        if line.startswith("COVARIANCE_"):
            in_covariance = line.startswith("COVARIANCE_START")
        elif not in_covariance and re.match(r"\d{4}-\d\d-\d\dT", line):
            stamp, *numbers = line.split()
            if len(numbers) >= 6:
                times.append(dt.datetime.fromisoformat(stamp).replace(tzinfo=UTC).timestamp())
                states.append([float(n) for n in numbers[:6]])
    return times, states


def position_at(trajectory, t):
    times, states = trajectory
    i = bisect.bisect(times, t) - 1
    if i < 0 or i + 1 >= len(times) or times[i + 1] - times[i] > 400:
        return None
    h = times[i + 1] - times[i]
    u = (t - times[i]) / h
    a, b = states[i], states[i + 1]
    return [
        round((2*u**3 - 3*u*u + 1) * a[k] + (u**3 - 2*u*u + u) * h * a[k+3]
              + (3*u*u - 2*u**3) * b[k] + (u**3 - u*u) * h * b[k+3], 3)
        for k in range(3)
    ]


def measured(text):
    y, d, h, m, s = re.match(r"(\d+):(\d+):(\d+):(\d+):([\d.]+)", text).groups()
    return dt.datetime(int(y), 1, 1, tzinfo=UTC).timestamp() + (int(d)-1)*86400 + int(h)*3600 + int(m)*60 + float(s)


def main(archive, oem, target):
    trajectory = read_trajectory(oem)
    rows, previous = [], None
    for path in sorted(glob.glob(os.path.join(archive, "gcs", "*.txt"))):
        fetched = dt.datetime.strptime(os.path.basename(path)[9:25], "%Y%m%dT%H%M%SZ").replace(tzinfo=UTC)
        data = json.load(open(path))
        params = [data.get(f"Parameter_{n}") for n in NUMBERS]
        complete = all(params)
        key = params[0]["Time"] if complete else (data["File"]["Type"], "incomplete")
        if key == previous:
            continue
        previous = key
        row = {"fetched": int(fetched.timestamp() * 1000), "type": data["File"]["Type"], "activity": data["File"]["Activity"]}
        if complete:
            assert len({p["Time"] for p in params}) == 1 and {p["Status"] for p in params} == {"Good"}
            row |= {"time": key, "values": [p["Value"] for p in params], "truth": position_at(trajectory, measured(key))}
        rows.append(row)
    with open(target, "w") as out:
        out.write('{"about":"Real NASA AROW values from Artemis II, with NASA\'s final trajectory as truth. See tools/make_fixture.py.","rows":[\n')
        out.write(",\n".join(json.dumps(r, separators=(",", ":")) for r in rows) + "\n]}\n")
    print(len(rows), "rows")


main(*sys.argv[1:])
