"""Check the tracked Vite output without installing frontend dependencies."""

import json
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin

DIST = Path(__file__).resolve().parents[1] / "dist"
BASE = "https://thedevhub.santiagof.dev/proyectos/2026-2027/billar/web/"


class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "link"):
            url = dict(attrs)["src" if tag == "script" else "href"]
            if not url.startswith("data:"):
                self.urls.append(url)


class DistributionTests(unittest.TestCase):
    def check_asset(self, ref):
        url = urljoin(BASE, ref)
        self.assertTrue(url.startswith(BASE), ref)
        self.assertTrue((DIST / url[len(BASE):]).is_file(), ref)

    def test_entries(self):
        for entry in ("index.html", "debug.html"):
            with self.subTest(entry=entry):
                assets = Assets()
                assets.feed((DIST / entry).read_text(encoding="utf-8"))
                for suffix in (".js", ".css", "manifest.webmanifest"):
                    self.assertTrue(any(url.endswith(suffix) for url in assets.urls))
                for ref in assets.urls:
                    self.check_asset(ref)

    def test_manifest(self):
        manifest = json.loads((DIST / "manifest.webmanifest").read_text(encoding="utf-8"))
        for key in ("scope", "start_url"):
            self.assertEqual(urljoin(BASE, manifest[key]), BASE)
        for icon in manifest["icons"]:
            self.check_asset(icon["src"])
        self.assertTrue((DIST / "sw.js").is_file())
