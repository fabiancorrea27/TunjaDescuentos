"""Capture the latest posts of the listed Instagram accounts into JSON.

Usage:
    python scraper/capture.py
    python scraper/capture.py tiger_food_colombia la_moncha_com
    python scraper/capture.py --limit 3 --pause-min 25 --pause-max 35

The accounts come from the file named by ``SCRAPER_ACCOUNTS_FILE`` in the repo
``.env``, so the list stays local and never enters the repository. Passing
accounts as arguments or ``--users`` overrides that path.

The output is a JSON array of records shaped like the ingest contract:
``username``, ``shortcode``, ``date``, ``caption``, ``keywords`` and ``url``.
Every run writes its own file under ``scraper/output/`` so a failed delivery
can be retried without touching Instagram again.

No login: anonymous access is rate limited per IP, so the run stops on the
first 429 and leaves the captures it already had on disk.
"""

from __future__ import annotations

import argparse
import json
import os
import random
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from dotenv import dotenv_values

SCRAPER_DIR = Path(__file__).resolve().parent
ROOT_DIR = SCRAPER_DIR.parent
DEFAULT_ENV_FILE = ROOT_DIR / ".env"
DEFAULT_OUTPUT_DIR = SCRAPER_DIR / "output"

ACCOUNTS_ENV = "SCRAPER_ACCOUNTS_FILE"

DEFAULT_LIMIT = 3
PAUSE_MIN_SECONDS = 25.0
PAUSE_MAX_SECONDS = 35.0

EXIT_OK = 0
EXIT_BAD_INPUT = 2
EXIT_RATE_LIMITED = 3

SIGNALS = ("oferta", "promo", "2x1", "descuento", "combo", "gratis", "rebaja", "%")

# Word boundaries so "promo" does not fire inside "promoción" and "2x1" does not
# fire inside a longer code. Symbols like "%" have no boundary to anchor on.
_SIGNAL_PATTERNS = {
    signal: re.compile(
        rf"\b{re.escape(signal)}\b" if signal.isalnum() else re.escape(signal),
        re.IGNORECASE,
    )
    for signal in SIGNALS
}


def accounts_path(env_file: Path) -> Path | None:
    """Name of the accounts file, if one is configured.

    The real environment wins over the file. ``dotenv_values`` only parses it
    and leaves ``os.environ`` alone, so that precedence is explicit here
    instead of relying on ``override=False``.
    """
    configured = os.environ.get(ACCOUNTS_ENV)
    if not configured:
        try:
            configured = dotenv_values(env_file, encoding="utf-8-sig").get(ACCOUNTS_ENV)
        except OSError:
            configured = None
    return Path(configured).expanduser() if configured else None


def read_accounts(path: Path) -> list[str]:
    """Read with ``utf-8-sig``: an editor that saves a byte order mark would
    otherwise turn the first line into ``\\ufeffuser``, and for a comment that
    means sending the comment text to Instagram as an account name.
    """
    accounts: list[str] = []
    for line in Path(path).read_text(encoding="utf-8-sig").splitlines():
        account = line.strip().lstrip("@").lower()
        if account and not account.startswith("#") and account not in accounts:
            accounts.append(account)
    return accounts


def keywords_in(caption: str | None) -> list[str]:
    if not caption:
        return []
    return [
        signal
        for signal, pattern in _SIGNAL_PATTERNS.items()
        if pattern.search(caption)
    ]


def post_record(
    username: str,
    shortcode: str,
    published: datetime,
    caption: str | None,
) -> dict[str, object]:
    """The whole caption is kept, not truncated: US-4.2 needs it to read the
    conditions and the validity out of the text."""
    text = " ".join((caption or "").split())
    return {
        "username": username,
        "shortcode": shortcode,
        "date": published.strftime("%Y-%m-%d"),
        "caption": text,
        "keywords": keywords_in(text),
        "url": f"https://www.instagram.com/p/{shortcode}/",
    }


def records_from_profile(profile, username: str, limit: int) -> list[dict[str, object]]:
    rows: list[dict[str, object]] = []
    for post in profile.get_posts():
        if len(rows) >= limit:
            break
        rows.append(
            post_record(username, post.shortcode, post.date_utc, post.caption)
        )
    return rows


def run_path(output_dir: Path, now: datetime) -> Path:
    return Path(output_dir) / f"capture-{now.strftime('%Y%m%d-%H%M%S')}.json"


def write_run(output_dir: Path, records: list[dict[str, object]]) -> Path:
    """Write the whole capture atomically, so a reader never sees half a file."""
    now = datetime.now(timezone.utc)
    path = run_path(output_dir, now)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.write_text(
        json.dumps(records, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    temporary.replace(path)
    return path


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Capture recent posts of public Instagram accounts."
    )
    parser.add_argument(
        "accounts", nargs="*", help="Accounts to capture (default: the ones in the list file)"
    )
    parser.add_argument(
        "--users",
        type=Path,
        help=f"List file of accounts (default: {ACCOUNTS_ENV} from the .env)",
    )
    parser.add_argument(
        "--env-file", type=Path, default=DEFAULT_ENV_FILE, help="Env file to read the path from"
    )
    parser.add_argument(
        "--limit", type=int, default=DEFAULT_LIMIT, help="Posts per profile"
    )
    parser.add_argument(
        "--pause-min", type=float, default=PAUSE_MIN_SECONDS, help="Shortest wait between profiles"
    )
    parser.add_argument(
        "--pause-max", type=float, default=PAUSE_MAX_SECONDS, help="Longest wait between profiles"
    )
    parser.add_argument(
        "--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR, help="Where the runs are written"
    )
    args = parser.parse_args(argv)
    if args.limit < 1:
        parser.error("--limit must be at least 1")
    if args.pause_max < args.pause_min:
        parser.error("--pause-max must not be shorter than --pause-min")
    return args


def main(argv: list[str] | None = None) -> int:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except AttributeError:
            pass

    args = parse_args(argv)
    accounts = [account.strip().lstrip("@").lower() for account in args.accounts]
    if not accounts:
        users = args.users or accounts_path(args.env_file)
        if users is None:
            print(
                f"No accounts file configured: set {ACCOUNTS_ENV} in {args.env_file} "
                f"or pass --users, see .env.example.",
                file=sys.stderr,
            )
            return EXIT_BAD_INPUT
        if not users.is_file():
            print(
                f"{ACCOUNTS_ENV} points at {users}, which does not exist.",
                file=sys.stderr,
            )
            return EXIT_BAD_INPUT
        accounts = read_accounts(users)
        if not accounts:
            print(f"No accounts to capture in {users}", file=sys.stderr)
            return EXIT_BAD_INPUT

    from instaloader import Instaloader, Profile
    from instaloader.exceptions import (
        ConnectionException,
        LoginRequiredException,
        ProfileNotExistsException,
        TooManyRequestsException,
    )

    loader = Instaloader(
        quiet=True,
        download_pictures=False,
        download_videos=False,
        max_connection_attempts=1,
        request_timeout=30,
    )

    records: list[dict[str, object]] = []
    summary: list[tuple[str, str]] = []
    rate_limited = False
    output: Path | None = None

    try:
        for index, username in enumerate(accounts):
            if index:
                time.sleep(random.uniform(args.pause_min, args.pause_max))
            try:
                profile = Profile.from_username(loader.context, username)
                if profile.is_private:
                    summary.append((username, "private"))
                    continue
                rows = records_from_profile(profile, username, args.limit)
            except TooManyRequestsException:
                summary.append((username, "rate limited"))
                rate_limited = True
                break
            except (
                ProfileNotExistsException,
                LoginRequiredException,
                ConnectionException,
            ) as error:
                summary.append((username, type(error).__name__))
                continue

            records.extend(rows)
            summary.append((username, f"{len(rows)} posts"))
            output = write_run(args.output_dir, records)
    finally:
        if output is None:
            output = write_run(args.output_dir, records)

    print("\n--- summary ---")
    for username, state in summary:
        print(f"  {username:<26} {state}")
    with_signals = [record for record in records if record["keywords"]]
    print(
        f"  {len(records)} posts captured, "
        f"{len(with_signals)} with offer signals"
    )
    print(f"  raw capture: {output}")

    if rate_limited:
        print(
            "  Instagram rate limited this IP. Stopped here on purpose: "
            "wait for the next window before running again.",
            file=sys.stderr,
        )
        return EXIT_RATE_LIMITED
    return EXIT_OK


if __name__ == "__main__":
    sys.exit(main())
