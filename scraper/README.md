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

## Tests

No network, no Instaloader: the pure parts (account list, `.env` reading,
signals, record shape, file writing, argument validation) are covered directly.

```powershell
python -m unittest discover -s scraper -p "test_*.py"
```

## Rate limits

Anonymous access is rate limited per IP. On `TooManyRequestsException` the run
stops on purpose, keeps what it already captured and exits with code 3. Wait for
the next window before running again; the pause between profiles (25 to 35
seconds by default, `--pause-min` / `--pause-max`) is what keeps a normal run
under the limit.
