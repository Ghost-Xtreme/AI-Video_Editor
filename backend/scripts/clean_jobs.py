"""Remove abandoned job folders after confirming their exact age."""

from __future__ import annotations

import argparse
from datetime import datetime, timedelta, timezone
from pathlib import Path
import shutil

from app.config import settings


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--older-than-hours",
        type=float,
        default=24.0,
        help="Only target job directories older than this many hours.",
    )
    parser.add_argument(
        "--delete",
        action="store_true",
        help="Actually remove targets. Without this flag, only list them.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    jobs_root = settings.jobs_root.resolve()
    jobs_root.mkdir(parents=True, exist_ok=True)
    cutoff = datetime.now(timezone.utc) - timedelta(hours=args.older_than_hours)
    targets: list[Path] = []

    for candidate in jobs_root.iterdir():
        if not candidate.is_dir():
            continue
        modified = datetime.fromtimestamp(candidate.stat().st_mtime, timezone.utc)
        if modified < cutoff:
            targets.append(candidate)

    if not targets:
        print("No abandoned job directories matched.")
        return 0

    for target in sorted(targets):
        if args.delete:
            shutil.rmtree(target)
            print(f"Removed: {target}")
        else:
            print(f"Would remove: {target}")

    if not args.delete:
        print("Dry run only. Add --delete to remove these exact directories.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

