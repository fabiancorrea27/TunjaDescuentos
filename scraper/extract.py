"""Turn captured Instagram posts into offers, or send them to review.

Usage:
    python scraper/extract.py scraper/output/capture-20261201-190159.json
    python scraper/extract.py --output-dir scraper/output

The input is the JSON that ``capture.py`` writes. The output is one object with
two lists: ``offers`` (posts with enough signal to be published) and ``review``
(posts that mention something offer-like but not enough to publish). Every offer
keeps its evidence — shortcode, caption and the signals found — plus a
``confidence``, so a person can audit why the machine decided what it did.

Rules come from PROPUESTA.md section 3.3: normalise, look for offer signals,
extract conditions and validity, and score the result.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from datetime import date, timedelta
from pathlib import Path

DEFAULT_VALID_DAYS = 7
SCRAPER_DIR = Path(__file__).resolve().parent
DEFAULT_OUTPUT_DIR = SCRAPER_DIR / "output"

# Shared with src/lib/offers/ingest-payload.ts: the scraper truncates to these
# limits and the endpoint validates against the same file, so the two cannot
# drift into a payload that is fine here and rejected there.
CONTRACT_PATH = SCRAPER_DIR / "ingest-contract.json"
LIMITS = json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))["maxLength"]

EXIT_OK = 0
EXIT_BAD_INPUT = 2

# Weight 3 is an explicit offer, 2 is a likely one, 1 is a phrase that usually
# rides along with a real offer. "combo" stays at 1 on purpose: the viability
# test found it in "junto al combo de La Moncha", a rap crew, not a meal.
SIGNAL_WEIGHTS = {
    "2x1": 3,
    "porcentaje": 3,
    "descuento": 3,
    "promocion": 2,
    "promo": 2,
    "gratis": 3,
    "cortesia": 3,
    "rebaja": 2,
    "precio": 2,
    "combo": 1,
}

# Markers that bound how long an offer lasts. On their own they publish nothing,
# they only widen the validity window of an offer that already exists.
URGENCY_WEIGHTS = {
    "hoy": 0.5,
    "solo hoy": 1.0,
    "hasta agotar": 1.0,
    "solo dos dias": 1.0,
    "ultimos dias": 1.0,
}

MIN_PUBLISHABLE_WEIGHT = 2
CONFIDENCE_SCALE = 4.0

_SIGNAL_PATTERNS = {
    "2x1": re.compile(r"\b2\s*x\s*1\b"),
    "porcentaje": re.compile(r"\d+\s?%"),
    "descuento": re.compile(r"\bdescuento"),
    "promocion": re.compile(r"\bpromocion"),
    "promo": re.compile(r"\bpromo\b"),
    "gratis": re.compile(r"\bgratis\b"),
    "cortesia": re.compile(r"\bcortesia"),
    "rebaja": re.compile(r"\brebaja"),
    "precio": re.compile(r"\$\s?\d|\b\d{1,3}(?:[.,]\d{3})+\b"),
    "combo": re.compile(r"\bcombo\b"),
    "hoy": re.compile(r"\bhoy\b"),
    "solo hoy": re.compile(r"\bsolo hoy\b"),
    "hasta agotar": re.compile(r"hasta agotar"),
    "solo dos dias": re.compile(r"\bsolo (?:dos|2) dias\b"),
    "ultimos dias": re.compile(r"ultimos dias"),
}

MONTHS = {
    "enero": 1,
    "febrero": 2,
    "marzo": 3,
    "abril": 4,
    "mayo": 5,
    "junio": 6,
    "julio": 7,
    "agosto": 8,
    "septiembre": 9,
    "setiembre": 9,
    "octubre": 10,
    "noviembre": 11,
    "diciembre": 12,
}

DAYS = (
    "lunes",
    "martes",
    "miercoles",
    "jueves",
    "viernes",
    "sabado",
    "domingo",
)

OFFER_TYPES = {
    "2x1": "two_for_one",
    "gratis": "freebie",
    "cortesia": "freebie",
    "combo": "combo",
    "porcentaje": "discount",
    "descuento": "discount",
    "promocion": "discount",
    "promo": "discount",
    "rebaja": "discount",
    "precio": "discount",
}


def normalise(text: str) -> str:
    """Lowercase, no accents, no emojis, single spaces (PROPUESTA.md 3.3.1)."""
    decomposed = unicodedata.normalize("NFD", text or "")
    without_accents = "".join(
        char for char in decomposed if unicodedata.category(char) != "Mn"
    )
    plain = "".join(
        char
        for char in without_accents
        if char.isprintable() and unicodedata.category(char)[0] not in ("S", "C")
    )
    return " ".join(plain.lower().split())


def signals_in(text: str) -> dict[str, float]:
    """Signals present in already normalised text, with their weight."""
    found: dict[str, float] = {}
    for name, pattern in _SIGNAL_PATTERNS.items():
        if pattern.search(text):
            found[name] = SIGNAL_WEIGHTS.get(name) or URGENCY_WEIGHTS.get(name, 0.0)
    return found


def confidence(signals: dict[str, float]) -> float:
    """How sure the extraction is, 0 to 1."""
    return round(min(1.0, sum(signals.values()) / CONFIDENCE_SCALE), 2)


def is_publishable(signals: dict[str, float]) -> bool:
    """A lone weak marker is not an offer: it needs one real signal behind it."""
    strong = max(
        (weight for name, weight in signals.items() if name in SIGNAL_WEIGHTS),
        default=0.0,
    )
    return strong >= MIN_PUBLISHABLE_WEIGHT


def offer_type(signals: dict[str, float]) -> str:
    for name in ("2x1", "gratis", "cortesia", "combo", "porcentaje", "descuento"):
        if name in signals:
            return OFFER_TYPES[name]
    for name in ("promocion", "promo", "rebaja", "precio"):
        if name in signals:
            return OFFER_TYPES[name]
    return "discount"


def offer_value(text: str, signals: dict[str, float]) -> str:
    """The shortest phrase that states the deal, in the reader's words."""
    two_for_one = _SIGNAL_PATTERNS["2x1"].search(text)
    if two_for_one:
        return "2x1"

    percent = _SIGNAL_PATTERNS["porcentaje"].search(text)
    if percent:
        return percent.group(0).replace(" ", "")

    price = _SIGNAL_PATTERNS["precio"].search(text)
    if price:
        return price.group(0)

    if "gratis" in signals or "cortesia" in signals:
        return "Gratis"

    return "Promoción"


def conditions_in(text: str) -> str:
    """Days, hours, minimum spend and where it applies, as found in the text."""
    found: list[str] = []

    for day in DAYS:
        match = re.search(rf"\b{day}s?\b", text)
        if match:
            found.append(match.group(0))
            break
    span = re.search(rf"\b({'|'.join(DAYS)})\s+a\s+({'|'.join(DAYS)})\b", text)
    if span:
        found = [phrase for phrase in found if phrase not in span.group(0)]
        found.insert(0, span.group(0))

    hour = re.search(r"\b\d{1,2}(?::\d{2})?\s?(?:am|pm|a\.\s?m\.|p\.\s?m\.)", text)
    if hour:
        found.append(f"a las {hour.group(0)}")
    until = re.search(r"\bhasta las (\d{1,2}(?::\d{2})?)\s?(am|pm)?", text)
    if until:
        found.append(f"hasta las {until.group(1)} {until.group(2) or ''}".strip())

    minimum = re.search(r"(?:minimo|min\.)\s*(?:de\s*)?\$?\s?[\d.,]+", text)
    if minimum:
        found.append(minimum.group(0))

    if re.search(r"para llevar", text):
        found.append("para llevar")
    if re.search(r"en el local|para consumir", text):
        found.append("para consumir en el local")
    if re.search(r"no acumulable", text):
        found.append("no acumulable")

    return ", ".join(dict.fromkeys(found))


def dates_in(text: str, published: date) -> list[date]:
    """Explicit dates in the caption, in the order they appear.

    The caption rarely carries a year, so the publication year is assumed; a
    date that would land more than two months before the post belongs to the
    next one.
    """
    found: list[date] = []
    pattern = re.compile(r"\b(\d{1,2})\s+de\s+([a-z]+)")
    for match in pattern.finditer(text):
        month = MONTHS.get(match.group(2))
        if month is None:
            continue
        try:
            candidate = date(published.year, month, int(match.group(1)))
        except ValueError:
            continue
        if candidate < published - timedelta(days=60):
            candidate = candidate.replace(year=published.year + 1)
        found.append(candidate)
    return sorted(set(found))


def validity_in(
    text: str, published: date, signals: dict[str, float] | None = None
) -> tuple[date, date]:
    """Window the caption states, or the default one after the publication.

    Only explicit dates count. A caption that says "lunes a viernes" describes
    which days the deal applies, not until when it lasts, so it gets the default
    window instead of a made-up end date. An urgency phrase does shorten that
    window: "solo hoy" cannot run for a week.
    """
    dates = dates_in(text, published)
    if len(dates) >= 2:
        return dates[0], dates[-1]
    if len(dates) == 1:
        return dates[0], dates[0]

    signals = signals or {}
    if "solo hoy" in signals:
        return published, published
    if "solo dos dias" in signals:
        return published, published + timedelta(days=1)
    return published, published + timedelta(days=DEFAULT_VALID_DAYS)


def title_in(text: str) -> str:
    """First sentence that states the deal; the caller caps its length.

    The caption arrives with its emojis; the normalised text is what gets
    scanned, but the title is cut from the original so it reads as written.
    """
    plain = "".join(
        char for char in text if unicodedata.category(char)[0] not in ("S", "C")
    )
    for sentence in re.split(r"(?<=[.!?])\s+|[\n|•]", plain):
        cleaned = sentence.strip(" -—:•🔝🔥")
        if not cleaned:
            continue
        if any(pattern.search(normalise(cleaned)) for pattern in _SIGNAL_PATTERNS.values()):
            return cleaned.strip()
    return " ".join(plain.split()).strip()


def is_worth_reviewing(signals: dict[str, float]) -> bool:
    """Whether this post states anything worth an offer at all.

    A weak signal qualifies, because a half-formed draft a moderator can finish
    beats a caption nobody looks at. Urgency alone does not: six of twenty real
    captions said "hoy" and none of them offered anything, so turning them into
    drafts would bury the one that matters. An urgency phrase that announces the
    end of a deal ("hasta agotar", "solo dos días") does qualify.
    """
    if any(name in SIGNAL_WEIGHTS for name in signals):
        return True
    return any(weight >= 1.0 for weight in signals.values())


def extract_post(post: dict[str, object]) -> list[dict[str, object]]:
    """Offers this post states, one per paragraph that carries enough signal.

    Paragraphs are the only split the text offers without guessing: a caption
    that runs two promotions in one block yields one offer, not two invented
    ones. A paragraph with a weak signal still becomes an offer, flagged for
    review: it is cheaper to fix a draft than to write one from the caption.
    """
    caption = str(post.get("caption") or "")
    published = date.fromisoformat(str(post["date"]))
    offers: list[dict[str, object]] = []

    for block in re.split(r"\n\s*\n", caption) or [caption]:
        text = normalise(block)
        if not text:
            continue
        signals = signals_in(text)
        if not is_worth_reviewing(signals):
            continue
        valid_from, valid_to = validity_in(text, published, signals)
        offers.append(
            {
                "username": post["username"],
                "shortcode": post["shortcode"],
                "url": post["url"],
                "title": title_in(block.strip())[: LIMITS["title"]],
                "description": " ".join(block.split())[: LIMITS["description"]],
                "conditions": (
                    conditions_in(text) or "La publicación no anuncia condiciones."
                )[: LIMITS["conditions"]],
                "type": offer_type(signals),
                "value": offer_value(text, signals)[: LIMITS["value"]],
                "validFrom": valid_from.isoformat(),
                "validTo": valid_to.isoformat(),
                "publishedAt": published.isoformat(),
                "confidence": confidence(signals),
                "source": "instagram",
                "moderation": "pending",
                "needsReview": not is_publishable(signals),
                "evidence": {
                    "shortcode": post["shortcode"],
                    "caption": caption[: LIMITS["caption"]],
                    "signals": sorted(signals),
                },
            }
        )
    return offers


def extract_run(posts: list[dict[str, object]]) -> dict[str, list[dict[str, object]]]:
    """Every offer the capture states, in one list.

    There is no separate review list: an offer that cannot be published as it
    stands arrives with ``needsReview`` true and its evidence, so it waits in the
    moderation queue like any other instead of sitting in a file nobody opens.
    """
    offers: list[dict[str, object]] = []
    for post in posts:
        offers.extend(extract_post(post))
    return {"offers": offers}


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Turn captured Instagram posts into offers."
    )
    parser.add_argument("capture", nargs="?", type=Path, help="Capture JSON to read")
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help="Where the offers file is written",
    )
    parser.add_argument(
        "--dry-run", action="store_true", help="Print the result without writing it"
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except AttributeError:
            pass

    args = parse_args(argv)
    if args.capture is None:
        print("No capture file given.", file=sys.stderr)
        return EXIT_BAD_INPUT
    if not args.capture.is_file():
        print(f"{args.capture} does not exist.", file=sys.stderr)
        return EXIT_BAD_INPUT

    try:
        posts = json.loads(args.capture.read_text(encoding="utf-8-sig"))
    except json.JSONDecodeError as error:
        print(f"{args.capture} is not valid JSON: {error}", file=sys.stderr)
        return EXIT_BAD_INPUT

    if not isinstance(posts, list):
        print(
            f"{args.capture} does not hold a capture: expected a JSON array of posts.",
            file=sys.stderr,
        )
        return EXIT_BAD_INPUT
    result = extract_run(posts)

    for offer in result["offers"]:
        flag = "draft " if offer["needsReview"] else "       "
        print(
            f"  {flag} {offer['shortcode']:<16} {offer['type']:<12} "
            f"conf {offer['confidence']:.2f}  {offer['title']}"
        )
    drafts = sum(1 for offer in result["offers"] if offer["needsReview"])
    print(
        f"\n  {len(result['offers'])} offers ({drafts} to finish by hand), "
        f"{len(posts)} posts read"
    )

    if args.dry_run:
        return EXIT_OK

    target = args.output_dir / f"offers-{args.capture.stem}.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(
        json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"  written to {target}")
    return EXIT_OK


if __name__ == "__main__":
    sys.exit(main())
