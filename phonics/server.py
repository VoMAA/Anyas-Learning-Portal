"""Bofur's Phonics: project's own static server (stdlib only, no dependencies)."""
import http.server
import functools
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # repo root: the app uses ../shared and ../assets

class BofurHandler(http.server.SimpleHTTPRequestHandler):
    """Same static files, but HTML/CSS/JS are never cached.

    The family tablet held onto a stale styles.css across cache-buster
    bumps (it caches index.html itself), so every home-page tweak looked
    ignored. No-store on markup/code forces a fresh fetch on each load;
    images and audio stay cacheable for offline speed.
    """

    def end_headers(self):
        # "/" serves index.html with no extension, so match it too —
        # otherwise the one file that pins every ?v= asset URL stays
        # cached and no later fix can ever reach the tablet.
        path = self.path.split("?", 1)[0]
        ext = path.rsplit(".", 1)[-1] if "." in path.rsplit("/", 1)[-1] else ""
        if path.endswith("/") or ext in ("", "html", "css", "js"):
            self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()


Handler = functools.partial(BofurHandler, directory=ROOT)

# Allow the port to be reused quickly between restarts.
http.server.ThreadingHTTPServer.allow_reuse_address = True

for attempt in range(5):
    port = PORT + attempt
    try:
        with http.server.ThreadingHTTPServer(("0.0.0.0", port), Handler) as httpd:
            print(f"Bofur's Phonics serving {ROOT} at http://0.0.0.0:{port}/phonics/")
            httpd.serve_forever()
        break
    except OSError as exc:
        print(f"Port {port} unavailable ({exc}); trying next.")
else:
    sys.exit("No free port found.")
