"""Tests for the pure parts of the capture, without hitting Instagram.

Run with: python -m unittest discover -s scraper -p "test_*.py"
"""

from __future__ import annotations

import contextlib
import io
import json
import os
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path

import capture


class ReadAccountsTest(unittest.TestCase):
    def write(self, text: str) -> Path:
        directory = tempfile.mkdtemp()
        path = Path(directory) / "accounts.txt"
        path.write_text(text, encoding="utf-8")
        self.addCleanup(lambda: path.unlink(missing_ok=True))
        return path

    def test_skips_comments_and_blanks_and_strips_at(self):
        path = self.write("# comentario\n\n@Tiger_Food_Colombia\n la_moncha_com \n")
        self.assertEqual(
            capture.read_accounts(path),
            ["tiger_food_colombia", "la_moncha_com"],
        )

    def test_keeps_the_first_occurrence_of_a_repeated_account(self):
        path = self.write("wokandinotunja\nWOKANDINOTUNJA\n")
        self.assertEqual(capture.read_accounts(path), ["wokandinotunja"])

    def test_ignores_a_byte_order_mark_written_by_the_editor(self):
        path = self.write("\ufeff# comentario\npapapaaytunja\n")
        self.assertEqual(capture.read_accounts(path), ["papapaaytunja"])


class KeywordsTest(unittest.TestCase):
    def test_finds_signals_in_order(self):
        self.assertEqual(
            capture.keywords_in("2x1 en hamburguesas, OFERTA por hoy"),
            ["oferta", "2x1"],
        )

    def test_matches_whole_words_only(self):
        self.assertEqual(capture.keywords_in("junto al combo de La Moncha"), ["combo"])
        self.assertEqual(capture.keywords_in("promoción de temporada"), [])
        self.assertEqual(capture.keywords_in("10x1 no es lo mismo que 2x1"), ["2x1"])

    def test_finds_the_percent_sign(self):
        self.assertEqual(capture.keywords_in("20% de descuento"), ["descuento", "%"])

    def test_accepts_an_empty_caption(self):
        self.assertEqual(capture.keywords_in(None), [])
        self.assertEqual(capture.keywords_in(""), [])


class PostRecordTest(unittest.TestCase):
    def test_builds_the_ingest_contract(self):
        record = capture.post_record(
            "tiger_food_colombia",
            "DW99McJjokR",
            datetime(2026, 11, 6, 15, 30, tzinfo=timezone.utc),
            "  Combo   para dos\ncon bebida ",
        )

        self.assertEqual(
            record,
            {
                "username": "tiger_food_colombia",
                "shortcode": "DW99McJjokR",
                "date": "2026-11-06",
                "caption": "Combo para dos con bebida",
                "keywords": ["combo"],
                "url": "https://www.instagram.com/p/DW99McJjokR/",
            },
        )

    def test_collapses_whitespace_before_looking_for_signals(self):
        record = capture.post_record(
            "la_moncha_com", "ABC123", datetime(2026, 11, 6), "2x1\tdescuento"
        )
        self.assertEqual(record["keywords"], ["2x1", "descuento"])

    def test_keeps_a_post_without_caption(self):
        record = capture.post_record(
            "cowfish_tunja", "REEL1", datetime(2026, 11, 6), None
        )
        self.assertEqual(record["caption"], "")
        self.assertEqual(record["keywords"], [])


class AccountsPathTest(unittest.TestCase):
    def setUp(self):
        self.saved = os.environ.pop(capture.ACCOUNTS_ENV, None)
        self.addCleanup(self.restore)

    def restore(self):
        os.environ.pop(capture.ACCOUNTS_ENV, None)
        if self.saved is not None:
            os.environ[capture.ACCOUNTS_ENV] = self.saved

    def write(self, text: str) -> Path:
        path = Path(tempfile.mkdtemp()) / ".env"
        path.write_text(text, encoding="utf-8")
        self.addCleanup(lambda: path.unlink(missing_ok=True))
        return path

    def test_reads_a_plain_value(self):
        env_file = self.write(f"{capture.ACCOUNTS_ENV}=accounts.local.txt\n")
        self.assertEqual(capture.accounts_path(env_file), Path("accounts.local.txt"))

    def test_strips_quotes(self):
        for raw in ('"accounts.local.txt"', "'accounts.local.txt'"):
            with self.subTest(raw=raw):
                env_file = self.write(f"{capture.ACCOUNTS_ENV}={raw}\n")
                self.assertEqual(
                    capture.accounts_path(env_file), Path("accounts.local.txt")
                )

    def test_ignores_commented_keys(self):
        env_file = self.write(f"# {capture.ACCOUNTS_ENV}=ignored.txt\n")
        self.assertIsNone(capture.accounts_path(env_file))

    def test_ignores_a_key_that_only_ends_with_the_name(self):
        env_file = self.write(f"MY_{capture.ACCOUNTS_ENV}=other.txt\n")
        self.assertIsNone(capture.accounts_path(env_file))

    def test_tolerates_a_byte_order_mark_in_the_env_file(self):
        env_file = self.write(f"\ufeff{capture.ACCOUNTS_ENV}=accounts.local.txt\n")
        self.assertEqual(capture.accounts_path(env_file), Path("accounts.local.txt"))

    def test_returns_none_when_nothing_is_configured(self):
        self.assertIsNone(capture.accounts_path(Path("does-not-exist.env")))

    def test_returns_none_for_an_empty_value(self):
        env_file = self.write(f'{capture.ACCOUNTS_ENV}=""\n')
        self.assertIsNone(capture.accounts_path(env_file))

    def test_the_real_environment_wins_over_the_file(self):
        env_file = self.write(f"{capture.ACCOUNTS_ENV}=from-file.txt\n")
        os.environ[capture.ACCOUNTS_ENV] = "from-env.txt"

        self.assertEqual(capture.accounts_path(env_file), Path("from-env.txt"))

    def test_does_not_leak_the_file_into_the_process_environment(self):
        env_file = self.write(f"{capture.ACCOUNTS_ENV}=accounts.local.txt\n")

        capture.accounts_path(env_file)

        self.assertNotIn(capture.ACCOUNTS_ENV, os.environ)


class MainWithoutAccountsTest(unittest.TestCase):
    def test_fails_naming_the_variable_when_no_path_is_configured(self):
        saved = os.environ.pop(capture.ACCOUNTS_ENV, None)
        self.addCleanup(
            lambda: saved is not None
            and os.environ.__setitem__(capture.ACCOUNTS_ENV, saved)
        )
        missing = Path(tempfile.mkdtemp()) / "missing.env"

        with contextlib.redirect_stderr(io.StringIO()) as error:
            code = capture.main(["--env-file", str(missing)])

        self.assertEqual(code, capture.EXIT_BAD_INPUT)
        self.assertIn(capture.ACCOUNTS_ENV, error.getvalue())


class RecordsFromProfileTest(unittest.TestCase):
    class FakePost:
        def __init__(self, shortcode, caption):
            self.shortcode = shortcode
            self.caption = caption
            self.date_utc = datetime(2026, 11, 6, 12, 0, tzinfo=timezone.utc)

    class FakeProfile:
        def __init__(self, posts):
            self._posts = posts

        def get_posts(self):
            return iter(self._posts)

    def test_stops_at_the_limit(self):
        profile = self.FakeProfile(
            [self.FakePost(f"SC{i}", "oferta") for i in range(10)]
        )

        rows = capture.records_from_profile(profile, "tiger_food_colombia", 3)

        self.assertEqual([row["shortcode"] for row in rows], ["SC0", "SC1", "SC2"])

    def test_returns_what_exists_when_the_profile_has_less(self):
        profile = self.FakeProfile([self.FakePost("SC0", None)])

        rows = capture.records_from_profile(profile, "cowfish_tunja", 5)

        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["keywords"], [])


class WriteRunTest(unittest.TestCase):
    def test_writes_valid_json_and_leaves_no_temporary_file(self):
        directory = Path(tempfile.mkdtemp())
        self.addCleanup(lambda: [p.unlink() for p in directory.glob("*")])

        path = capture.write_run(directory, [{"shortcode": "A1"}])

        self.assertTrue(path.name.startswith("capture-"))
        self.assertEqual(path.suffix, ".json")
        self.assertEqual(json.loads(path.read_text(encoding="utf-8")), [{"shortcode": "A1"}])
        self.assertEqual(list(directory.glob("*.tmp")), [])

    def test_creates_the_output_directory(self):
        directory = Path(tempfile.mkdtemp()) / "output"
        self.addCleanup(lambda: [p.unlink() for p in directory.glob("*")])

        path = capture.write_run(directory, [])

        self.assertTrue(path.is_file())


class ParseArgsTest(unittest.TestCase):
    def rejected(self, argv: list[str]) -> None:
        with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
            capture.parse_args(argv)

    def test_rejects_a_limit_below_one(self):
        self.rejected(["--limit", "0"])

    def test_rejects_a_pause_window_that_is_inverted(self):
        self.rejected(["--pause-min", "35", "--pause-max", "25"])

    def test_defaults_match_the_documented_window(self):
        args = capture.parse_args([])
        self.assertEqual(args.limit, 3)
        self.assertEqual((args.pause_min, args.pause_max), (25.0, 35.0))


if __name__ == "__main__":
    unittest.main()
