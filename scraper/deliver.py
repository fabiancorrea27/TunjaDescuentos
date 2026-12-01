"""Deliver an extraction to the app through POST /api/ingest.

Usage:
    python scraper/deliver.py scraper/output/offers-capture-20261201-190159.json
    python scraper/deliver.py <file> --dry-run

The app is the only source of truth: this sends the offers and reports what was
accepted and what was rejected. The raw file stays where it is, so a failed
delivery is retried without hitting Instagram again.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

from dotenv import dotenv_values

SCRAPER_DIR = Path(__file__).resolve().parent
ROOT_DIR = SCRAPER_DIR.parent
DEFAULT_ENV_FILE = ROOT_DIR / ".env"

TOKEN_ENV = "INGEST_TOKEN"
URL_ENV = "INGEST_URL"
DEFAULT_URL = "http://localhost:3000/api/ingest"

EXIT_OK = 0
EXIT_BAD_INPUT = 2
EXIT_DELIVERY_FAILED = 4


def setting(env_file: Path, name: str, default: str | None = None) -> str | None:
    """Real environment first, then the file; dotenv_values leaves os.environ alone."""
    configured = os.environ.get(name)
    if configured:
        return configured
    try:
        configured = dotenv_values(env_file, encoding="utf-8-sig").get(name)
    except OSError:
        configured = None
    return configured or default


def payload_from(result: dict) -> dict:
    """Every offer in the extraction goes: the queue is where drafts wait."""
    return {"offers": result.get("offers", [])}


def post_offers(url: str, token: str, payload: dict) -> tuple[int, dict]:
    """Send the payload and return the status with the decoded body."""
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    request = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "Authorization": f"Bearer {token}",
        },
    )

    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, json.loads(response.read().decode("utf-8") or "{}")
    except urllib.error.HTTPError as error:
        raw = error.read().decode("utf-8", errors="replace")
        try:
            return error.code, json.loads(raw or "{}")
        except json.JSONDecodeError:
            return error.code, {"error": raw[:300]}


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Deliver an extraction to the app.")
    parser.add_argument("file", nargs="?", type=Path, help="Extraction JSON to send")
    parser.add_argument(
        "--env-file", type=Path, default=DEFAULT_ENV_FILE, help="Env file to read from"
    )
    parser.add_argument("--dry-run", action="store_true", help="Print, send nothing")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except AttributeError:
            pass

    args = parse_args(argv)
    if args.file is None:
        print("No extraction file given.", file=sys.stderr)
        return EXIT_BAD_INPUT
    if not args.file.is_file():
        print(f"{args.file} does not exist.", file=sys.stderr)
        return EXIT_BAD_INPUT

    try:
        result = json.loads(args.file.read_text(encoding="utf-8-sig"))
    except json.JSONDecodeError as error:
        print(f"{args.file} is not valid JSON: {error}", file=sys.stderr)
        return EXIT_BAD_INPUT

    if not isinstance(result, dict):
        print(
            f"{args.file} is not an extraction: expected an object with offers.",
            file=sys.stderr,
        )
        return EXIT_BAD_INPUT

    payload = payload_from(result)
    url = setting(args.env_file, URL_ENV, DEFAULT_URL)

    if not payload["offers"]:
        print("  nothing to deliver: the extraction found no offers")
        return EXIT_OK

    if args.dry_run:
        print(json.dumps(payload, indent=2, ensure_ascii=False)[:2000])
        return EXIT_OK

    token = setting(args.env_file, TOKEN_ENV)
    if not token:
        print(
            f"No {TOKEN_ENV} configured: set it in {args.env_file}, see .env.example.",
            file=sys.stderr,
        )
        return EXIT_BAD_INPUT

    status, body = post_offers(url, token, payload)

    if status == 202:
        print(
            f"  accepted {body.get('accepted', 0)}, "
            f"rejected {body.get('rejected', 0)} of {len(payload['offers'])}"
        )
        return EXIT_OK

    print(f"  delivery failed with {status}: {body}", file=sys.stderr)
    print(
        "  the raw file is still on disk: fix the problem and run this again "
        "without capturing again.",
        file=sys.stderr,
    )
    return EXIT_DELIVERY_FAILED


if __name__ == "__main__":
    sys.exit(main())
