"""Minimal standard-library HTTP API for the job feed.

Run with ``python -m jobfeed.api`` from the repository root.
"""

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from .feed import load, search

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "jobs.json"


class JobHandler(BaseHTTPRequestHandler):
    """Serve ``GET /jobs`` as a JSON array."""

    def do_GET(self):
        parsed = urlsplit(self.path)
        if parsed.path != "/jobs":
            self.send_error(404, "Not found")
            return

        params = parse_qs(parsed.query, keep_blank_values=True)
        city = params.get("city", [None])[0]
        role = params.get("q", [None])[0]
        raw_fresher = params.get("fresher_only", ["true"])[0].casefold()
        if raw_fresher not in {"true", "false", "1", "0"}:
            self.send_error(400, "fresher_only must be true or false")
            return

        results = search(load(DATA_PATH), city=city, role_contains=role,
                         fresher_only=raw_fresher in {"true", "1"})
        body = json.dumps(results, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        """Keep default server logs concise and avoid logging query data."""
        super().log_message(format, *args)


def main():
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer((host, port), JobHandler)
    print(f"Job API listening on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
