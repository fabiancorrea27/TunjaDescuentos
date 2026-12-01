"""Tests for the delivery step, against a throwaway local HTTP server.

Run with: python -m unittest discover -s scraper -p "test_*.py"
"""

from __future__ import annotations

import contextlib
import io
import json
import os
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import deliver


class FakeIngest(BaseHTTPRequestHandler):
    """Stands in for POST /api/ingest and records what it received."""

    status = 202
    body: dict = {"accepted": 1, "rejected": 0}
    seen: dict = {}

    def do_POST(self) -> None:  # noqa: N802 (http.server's own naming)
        length = int(self.headers.get("content-length", 0))
        FakeIngest.seen = {
            "path": self.path,
            "authorization": self.headers.get("authorization"),
            "payload": json.loads(self.rfile.read(length)),
        }
        raw = json.dumps(FakeIngest.body).encode("utf-8")
        self.send_response(FakeIngest.status)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def log_message(self, *args) -> None:
        pass


def serve() -> tuple[HTTPServer, str]:
    server = HTTPServer(("127.0.0.1", 0), FakeIngest)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}/api/ingest"


class DeliverTest(unittest.TestCase):
    def setUp(self):
        self.saved = {name: os.environ.pop(name, None) for name in (deliver.TOKEN_ENV, deliver.URL_ENV)}
        self.addCleanup(self.restore)

        self.server, self.url = serve()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

        self.saved_status, self.saved_body = FakeIngest.status, FakeIngest.body
        self.addCleanup(self.restore_fake)

        self.env_file = Path(tempfile.mkdtemp()) / ".env"
        self.addCleanup(lambda: self.env_file.unlink(missing_ok=True))
        self.env_file.write_text(
            f'{deliver.TOKEN_ENV}="a-token-long-enough-to-send"\n'
            f'{deliver.URL_ENV}="{self.url}"\n',
            encoding="utf-8",
        )

    def restore(self):
        for name, value in self.saved.items():
            os.environ.pop(name, None)
            if value is not None:
                os.environ[name] = value

    def restore_fake(self):
        FakeIngest.status, FakeIngest.body = self.saved_status, self.saved_body
        FakeIngest.seen = {}

    def extraction(self, offers: list[dict]) -> Path:
        path = Path(tempfile.mkdtemp()) / "offers.json"
        path.write_text(
            json.dumps({"offers": offers, "review": []}), encoding="utf-8"
        )
        self.addCleanup(lambda: path.unlink(missing_ok=True))
        return path

    def run_main(self, path: Path, *extra: str) -> tuple[int, str]:
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(
            io.StringIO()
        ) as error:
            code = deliver.main([str(path), "--env-file", str(self.env_file), *extra])
        return code, error.getvalue()

    def test_sends_the_offers_and_reports_the_counts(self):
        code, _ = self.run_main(self.extraction([{"shortcode": "SC1"}]))

        self.assertEqual(code, deliver.EXIT_OK)
        self.assertEqual(FakeIngest.seen["payload"], {"offers": [{"shortcode": "SC1"}]})

    def test_sends_the_token_in_the_authorization_header(self):
        self.run_main(self.extraction([{"shortcode": "SC1"}]))

        self.assertEqual(
            FakeIngest.seen["authorization"], "Bearer a-token-long-enough-to-send"
        )

    def test_sends_every_offer_including_the_drafts(self):
        # A draft waits in the queue, so it has to reach the app: leaving it in
        # the file would mean nobody ever sees it.
        path = Path(tempfile.mkdtemp()) / "offers.json"
        path.write_text(
            json.dumps(
                {
                    "offers": [
                        {"shortcode": "READY", "needsReview": False},
                        {"shortcode": "DRAFT", "needsReview": True},
                    ]
                }
            ),
            encoding="utf-8",
        )
        self.addCleanup(lambda: path.unlink(missing_ok=True))

        self.run_main(path)

        self.assertEqual(
            [offer["shortcode"] for offer in FakeIngest.seen["payload"]["offers"]],
            ["READY", "DRAFT"],
        )

    def test_does_nothing_when_the_extraction_is_empty(self):
        code, _ = self.run_main(self.extraction([]))

        self.assertEqual(code, deliver.EXIT_OK)
        self.assertEqual(FakeIngest.seen, {})

    def test_dry_run_sends_nothing(self):
        code, _ = self.run_main(self.extraction([{"shortcode": "SC1"}]), "--dry-run")

        self.assertEqual(code, deliver.EXIT_OK)
        self.assertEqual(FakeIngest.seen, {})

    def test_a_rejected_delivery_keeps_the_file_and_fails_loudly(self):
        FakeIngest.status, FakeIngest.body = 401, {"error": "Unauthorized."}

        code, error = self.run_main(self.extraction([{"shortcode": "SC1"}]))

        self.assertEqual(code, deliver.EXIT_DELIVERY_FAILED)
        self.assertIn("401", error)
        self.assertIn("still on disk", error)

    def test_names_the_missing_token_instead_of_sending_nothing(self):
        self.env_file.write_text(f'{deliver.URL_ENV}="{self.url}"\n', encoding="utf-8")

        code, error = self.run_main(self.extraction([{"shortcode": "SC1"}]))

        self.assertEqual(code, deliver.EXIT_BAD_INPUT)
        self.assertIn(deliver.TOKEN_ENV, error)
        self.assertEqual(FakeIngest.seen, {})

    def test_explains_a_file_that_is_not_an_extraction(self):
        path = Path(tempfile.mkdtemp()) / "list.json"
        path.write_text("[]", encoding="utf-8")
        self.addCleanup(lambda: path.unlink(missing_ok=True))

        code, error = self.run_main(path)

        self.assertEqual(code, deliver.EXIT_BAD_INPUT)
        self.assertIn("not an extraction", error)


class PayloadTest(unittest.TestCase):
    def test_keeps_only_the_offers(self):
        self.assertEqual(
            deliver.payload_from({"offers": [1], "review": [2]}), {"offers": [1]}
        )

    def test_survives_a_file_without_offers(self):
        self.assertEqual(deliver.payload_from({}), {"offers": []})


if __name__ == "__main__":
    unittest.main()
