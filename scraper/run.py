"""Do a whole scrape run: capture, extract and deliver.

Usage:
    python scraper/run.py                 # every account in the list
    python scraper/run.py --limit 3       # posts per profile
    python scraper/run.py --dry-run       # capture and extract, deliver nothing

This is the one command for a manual run. It chains the three steps that each
leave a file behind, so a failure in the middle keeps what came before and can
be retried without touching Instagram again:

    capture.py  -> scraper/output/capture-*.json
    extract.py  -> scraper/output/offers-*.json
    deliver.py  -> POST /api/ingest

Nothing runs on a schedule: the run happens when this is started.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

SCRAPER_DIR = Path(__file__).resolve().parent
if str(SCRAPER_DIR) not in sys.path:
    sys.path.insert(0, str(SCRAPER_DIR))

import capture  # noqa: E402 (path has to be set first)
import deliver  # noqa: E402
import extract  # noqa: E402

DEFAULT_OUTPUT_DIR = SCRAPER_DIR / "output"


def latest(pattern: str, directory: Path) -> Path | None:
    """Newest file matching a glob, or None when there is nothing yet."""
    files = sorted(directory.glob(pattern))
    return files[-1] if files else None


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Capture, extract and deliver in one run."
    )
    parser.add_argument("accounts", nargs="*", help="Accounts (default: the list file)")
    parser.add_argument("--users", type=Path, help="List file of accounts")
    parser.add_argument("--limit", type=int, default=capture.DEFAULT_LIMIT)
    parser.add_argument(
        "--pause-min", type=float, default=capture.PAUSE_MIN_SECONDS
    )
    parser.add_argument(
        "--pause-max", type=float, default=capture.PAUSE_MAX_SECONDS
    )
    parser.add_argument(
        "--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR, help="Where runs are written"
    )
    parser.add_argument(
        "--env-file", type=Path, default=deliver.DEFAULT_ENV_FILE, help="Env file to read from"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Capture and extract, but do not deliver",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    args.output_dir.mkdir(parents=True, exist_ok=True)

    print("== capture ==")
    capture_argv = [
        *args.accounts,
        "--limit",
        str(args.limit),
        "--pause-min",
        str(args.pause_min),
        "--pause-max",
        str(args.pause_max),
        "--output-dir",
        str(args.output_dir),
    ]
    if args.users is not None:
        capture_argv += ["--users", str(args.users)]

    code = capture.main(capture_argv)
    capture_file = latest("capture-*.json", args.output_dir)
    if code == capture.EXIT_RATE_LIMITED:
        print(
            "\nInstagram rate limited this IP. What was captured so far is on disk; "
            "the run stops here on purpose.",
        )
    if capture_file is None:
        print("No capture was written, nothing to extract.", file=sys.stderr)
        return code or capture.EXIT_BAD_INPUT

    print("\n== extract ==")
    if extract.main([str(capture_file), "--output-dir", str(args.output_dir)]) != 0:
        return capture.EXIT_BAD_INPUT
    offers_file = latest(f"offers-{capture_file.stem}.json", args.output_dir)
    if offers_file is None:
        print("No extraction was written.", file=sys.stderr)
        return capture.EXIT_BAD_INPUT

    print("\n== deliver ==")
    deliver_argv = [str(offers_file), "--env-file", str(args.env_file)]
    if args.dry_run:
        deliver_argv.append("--dry-run")
    return deliver.main(deliver_argv)


if __name__ == "__main__":
    sys.exit(main())
