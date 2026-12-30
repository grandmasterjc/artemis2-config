"""Replace the pictures on the Google Play store page with those in play_images/.

  play_images/phone/*.jpg          phone screenshots, in file name order
  play_images/tablet/*.jpg         7-inch and 10-inch tablet screenshots
  play_images/feature-graphic.jpg  the feature graphic

Modes:
  --show    : list how many pictures there are now, change nothing
  --dry-run : upload to an edit, let Google validate it, then throw it away
  --apply   : upload, save and send for review. Google does not let this app
              save without sending. With managed publishing on, nothing goes
              live until someone publishes it in Play Console.

--with-text also puts in the title and descriptions from play_metadata.json,
in the same change.

The app icon is never touched. Needs GOOGLE_PLAY_SERVICE_ACCOUNT_JSON, and
for --apply the "Manage store presence" permission in Play Console.
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request

from update_play_metadata import (
    METADATA_FILE, PLAY_BASE, REPO_ROOT, create_edit, delete_edit, get_access_token, list_listings,
    patch_listing, play_request,
)

UPLOAD_BASE = PLAY_BASE.replace("googleapis.com/", "googleapis.com/upload/")
IMAGES = REPO_ROOT / "play_images"
MAX_SCREENSHOTS = 8


def pictures() -> dict[str, list]:
    phone = sorted((IMAGES / "phone").glob("*.jpg"))
    tablet = sorted((IMAGES / "tablet").glob("*.jpg"))
    found = {
        "phoneScreenshots": phone,
        "sevenInchScreenshots": tablet,
        "tenInchScreenshots": tablet,
        "featureGraphic": [IMAGES / "feature-graphic.jpg"],
    }
    for kind, files in found.items():
        if not files or len(files) > MAX_SCREENSHOTS or not all(f.is_file() for f in files):
            raise RuntimeError(f"{kind}: expected 1 to {MAX_SCREENSHOTS} pictures, found {len(files)}")
    return found


def upload(token: str, path: str, file) -> dict:
    request = urllib.request.Request(
        f"{UPLOAD_BASE}{path}?uploadType=media", data=file.read_bytes(), method="POST",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "image/jpeg"},
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return json.loads(response.read())["image"]
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{file.name} -> HTTP {e.code}\n{e.read().decode('utf-8', 'replace')}") from e


def main() -> int:
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    for name in ("--show", "--dry-run", "--apply"):
        mode.add_argument(name, action="store_true")
    parser.add_argument("--with-text", action="store_true")
    args = parser.parse_args()

    meta = json.loads(METADATA_FILE.read_text())
    package, language = meta["package_name"], meta["default_language"]
    new = pictures()
    token = get_access_token()
    edit = create_edit(token, package)
    base = f"/applications/{package}/edits/{edit}"
    committed = False
    try:
        print("Languages:", ", ".join(l["language"] for l in list_listings(token, package, edit)))
        if args.with_text and not args.show:
            for lang, fields in meta["listings"].items():
                patch_listing(token, package, edit, lang, fields)
                print(f"Text for {lang}: {len(fields['fullDescription'])} characters")
        for kind, files in new.items():
            path = f"{base}/listings/{language}/{kind}"
            now = play_request(token, "GET", path).get("images", [])
            print(f"{kind}: {len(now)} now")
            if args.show:
                continue
            play_request(token, "DELETE", path)
            for file in files:
                upload(token, path, file)
            after = play_request(token, "GET", path).get("images", [])
            print(f"{kind}: {len(after)} in the edit")
            if len(after) != len(files):
                raise RuntimeError(f"{kind}: {len(files)} uploaded, {len(after)} there")
        # Saving makes Google check the change too, so only the dry run asks for it.
        if args.dry_run:
            play_request(token, "POST", f"{base}:validate")
            print("Google accepts the change.")
        if args.apply:
            play_request(token, "POST", f"{base}:commit")
            committed = True
            print("Saved and sent for review.")
    finally:
        if not committed:
            delete_edit(token, package, edit)
            print("Nothing is changed in Google Play.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
