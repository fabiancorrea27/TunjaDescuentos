# Scraper

Captures the latest posts of the Instagram accounts in your local list and
writes them as JSON for the future `POST /api/ingest`.

Runs on the PC, not in the cloud: Instagram rate limits datacenter IPs almost
immediately, and a residential IP is what makes anonymous access viable.

## Install

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r scraper/requirements.txt
```

## The account list

The list is yours, not the repository's, so it is named from `.env` and stays
ignored by git. Create `accounts.local.txt` at the repo root:

```text
# one account per line, without the @
la_moncha_com
papapaaytunja
papasburguertunja

# comments start with #; blanks and repeats are ignored
```

Then point `.env` at it (`.env.example` carries this line already):

```dotenv
SCRAPER_ACCOUNTS_FILE="accounts.local.txt"
```

A relative path is read from the repo root; an absolute one also works. If the
variable is missing, the script says which one it expects and exits with code 2
instead of guessing.

The `.env` is parsed with `python-dotenv`, so quotes, `export` and multi-line
values behave as you would expect. The real environment wins over the file, so a
scheduled run can point somewhere else without editing anything.

## Run

One command does the whole run: capture, extract and deliver.

```powershell
python scraper/run.py                       # every account in the list
python scraper/run.py --limit 3             # posts per profile
python scraper/run.py --dry-run             # capture and extract, deliver nothing
python scraper/run.py tiger_food_colombia   # only one account
```

Nothing runs on a schedule: the run happens when it is started. Instagram limits
anonymous access per IP, and leaving a task waking the PC up by itself is not
something this project depends on.

Each step leaves its file in `scraper/output/`, so a failure halfway through is
retried from that file instead of going back to Instagram:

| Step | Reads | Writes |
|---|---|---|
| `capture.py` | the account list | `capture-*.json` |
| `extract.py` | a capture | `offers-*.json` |
| `deliver.py` | an extraction | `POST /api/ingest` |

Each still runs alone, which is what to do when only the delivery failed.

## Capture alone

```powershell
python scraper/capture.py                          # every account in the list
python scraper/capture.py tiger_food_colombia      # only one
python scraper/capture.py --users otra-lista.txt   # a different list
python scraper/capture.py --limit 3                # posts per profile (default 3)
```

Accounts passed as arguments and `--users` win over the `.env`, so a one-off run
never depends on editing files.

Every run writes `scraper/output/capture-YYYYMMDD-HHMMSS.json`, ignored by git
because it is evidence of one run. A failed delivery to the app can be retried
from that file without touching Instagram again.

## Output

```json
[
  {
    "username": "tiger_food_colombia",
    "shortcode": "DW99McJjokR",
    "date": "2026-11-06",
    "caption": "Combo para dos con bebida",
    "keywords": ["combo"],
    "url": "https://www.instagram.com/p/DW99McJjokR/"
  }
]
```

`keywords` are the offer signals found in the caption. Match is by whole word,
so `promo` fires on "promo" but not on "promoción"; `%` is matched literally.

## Extract offers

`extract.py` reads a capture and turns it into offers, following
`PROPUESTA.md` §3.3: normalise the text, look for offer signals, read the
conditions and the validity, and score the result.

```powershell
python scraper/extract.py scraper/output/capture-20261201-190159.json
python scraper/extract.py <file> --dry-run     # print, write nothing
```

It writes `scraper/output/offers-<capture>.json` with one list, `offers`:

- Every entry keeps its evidence — `shortcode`, `caption`, the signals found —
  and a `confidence` from 0 to 1.
- `needsReview` says whether the extraction could finish it. `true` means a
  draft: the post mentioned something offer-like but not enough to fill every
  field, so a moderator has to complete it before approving.

Everything in the list goes to the app, drafts included. There is no second
file: a draft waits in `/admin` in the same queue as a submission from a
restaurant, marked so the moderator can tell the two apart. Nothing reaches the
public catalogue until someone approves it.

Signals are weighted, because a word alone proves nothing. `2x1`, a percentage
or `gratis` are worth 3; `promo` or `descuento` 2; `combo` only 1, since the
viability test found it in "junto al combo de La Moncha", a rap crew. Urgency
(`hoy`, `hasta agotar`) never becomes an offer on its own: six of twenty real
captions said "hoy" and offered nothing.

Only explicit dates set the validity. A caption that says "lunes a viernes"
describes which days apply, not until when it lasts, so it gets the default
seven-day window instead; "solo hoy" and "solo dos días" do shorten it.

## Deliver

```powershell
python scraper/deliver.py scraper/output/offers-capture-20261201-190159.json
```

Sends the file to `POST /api/ingest` with `INGEST_TOKEN` from `.env`. The
response says how many were accepted and how many rejected — a rejection means
the account is not in the catalogue, so the offer has no restaurant to belong
to. Repeating a delivery is safe: the upsert is keyed on `shortcode` and never
clears a decision a moderator already made.

## The shared contract

`ingest-contract.json` holds the length limits of the fields that cross from
this side to the app. The scraper truncates to them and
`src/lib/offers/ingest-payload.ts` validates against the same file, so a title
the scraper cuts at 120 cannot be rejected by the endpoint for exceeding a
different 120. Changing a limit means editing one file; tests on both sides
fail if the sides disagree.

## Tests

No network, no Instaloader: the pure parts (account list, `.env` reading,
capture signals, record shape, file writing, argument validation, and the whole
extraction) are covered directly.

```powershell
python -m unittest discover -s scraper -p "test_*.py"
```

## Rate limits

Anonymous access is rate limited per IP. On `TooManyRequestsException` the run
stops on purpose, keeps what it already captured and exits with code 3. Wait for
the next window before running again; the pause between profiles (25 to 35
seconds by default, `--pause-min` / `--pause-max`) is what keeps a normal run
under the limit.
