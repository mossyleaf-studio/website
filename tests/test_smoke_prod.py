import os
import subprocess
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SCRIPT = Path(__file__).parents[1] / "bin" / "smoke-prod"
ENTRYPOINTS = '{"entrypoints": {"app": {"js": ["/build/app.js"], "css": ["/build/app.css"]}}}'


def healthy_routes(base):
    return {
        "/login": (302, "https://accounts.example.test/application/o/authorize/?client_id=x", ""),
        "/": (302, base + "/en/", ""),
        "/en/": (200, None, ""),
        "/build/.vite/entrypoints.json": (200, None, ENTRYPOINTS),
        "/build/app.js": (200, None, "js"),
        "/build/app.css": (200, None, "css"),
    }


class StubServer:
    def __init__(self, override):
        self.override = override
        self.requests = []

    def __enter__(self):
        stub = self

        class Handler(BaseHTTPRequestHandler):
            def parse_request(self):
                parsed = super().parse_request()
                if parsed:
                    stub.requests.append((self.command, self.path))
                return parsed

            def do_GET(self):
                status, location, body = stub.routes.get(self.path, (404, None, ""))
                self.send_response(status)
                if location:
                    self.send_header("Location", location)
                self.end_headers()
                self.wfile.write(body.encode())

            def log_message(self, *args):
                pass

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.base = "http://127.0.0.1:%d" % self.server.server_port
        self.routes = {**healthy_routes(self.base), **self.override}
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        return self

    def __exit__(self, *exc):
        self.server.shutdown()
        self.server.server_close()


def smoke(base):
    env = {**os.environ, "SMOKE_TRIES": "2", "SMOKE_DELAY": "0"}
    return subprocess.run([str(SCRIPT), base], capture_output=True, text=True, env=env, timeout=60)


class SmokeProdTest(unittest.TestCase):
    def test_passes_when_every_check_passes(self):
        with StubServer({}) as stub:
            result = smoke(stub.base)
        self.assertEqual(0, result.returncode, result.stdout)
        self.assertIn("smoke-prod passed", result.stdout)
        self.assertTrue(all(method == "GET" for method, _ in stub.requests))

    def test_passes_while_the_shop_is_closed(self):
        with StubServer({"/": (200, None, "")}) as stub:
            self.assertEqual(0, smoke(stub.base).returncode)

    def test_names_the_check_that_fails(self):
        for path, answer, expected in (
            ("/", (500, None, ""), "FAIL GET / shows the note or the shop: answered 500"),
            ("/", (302, "https://elsewhere.test/", ""), "FAIL GET / shows the note or the shop: redirects to 'https://elsewhere.test/'"),
            ("/en/", (500, None, ""), "/en/ answered 500, expected 200"),
        ):
            with self.subTest(expected), StubServer({path: answer}) as stub:
                result = smoke(stub.base)
                self.assertNotEqual(0, result.returncode)
                self.assertIn(expected, result.stdout)
                self.assertIn("make deploy TAG=", result.stdout)

    def test_fails_when_login_stays_on_the_app(self):
        with StubServer({}) as stub:
            stub.routes["/login"] = (302, stub.base + "/elsewhere", "")
            result = smoke(stub.base)
        self.assertNotEqual(0, result.returncode)
        self.assertIn("FAIL GET /login redirects to the accounts sign-in", result.stdout)

    def test_fails_when_an_entry_asset_is_missing(self):
        with StubServer({"/build/app.css": (404, None, "")}) as stub:
            result = smoke(stub.base)
        self.assertNotEqual(0, result.returncode)
        self.assertIn("/build/app.css answered 404", result.stdout)

    def test_retries_until_the_container_is_up(self):
        with StubServer({"/": (503, None, "")}) as stub:
            result = smoke(stub.base)
            self.assertEqual(2, sum(path == "/" for _, path in stub.requests))
        self.assertNotEqual(0, result.returncode)


if __name__ == "__main__":
    unittest.main()
