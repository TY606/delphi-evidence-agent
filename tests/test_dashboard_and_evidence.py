"""Structure and evidence-payload tests. Run: python -m unittest discover -s tests"""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from evidence import build_evidence_payload, validate_evidence_item  # noqa: E402


class DashboardStructureTest(unittest.TestCase):
    def test_dashboard_references_external_assets(self):
        html = (ROOT / "dashboard.html").read_text(encoding="utf-8")
        self.assertIn('href="css/dashboard.css"', html)
        self.assertIn('src="js/dashboard.js"', html)
        self.assertNotIn("<style>", html)

    def test_asset_files_exist_and_keep_features(self):
        css = (ROOT / "css" / "dashboard.css").read_text(encoding="utf-8")
        js = (ROOT / "js" / "dashboard.js").read_text(encoding="utf-8")
        self.assertIn(".open-btn", css)
        for marker in (
            "competition.delphi.fyi/markets.json",
            "Open market",
            "delphi-dashboard-favorites",
            "delphi-dashboard-probability-history",
            "submitEvidence",
            "renderModal",
        ):
            self.assertIn(marker, js)

    def test_structured_directories_exist(self):
        for name in ("css", "js", "src", "tests", "docs"):
            self.assertTrue((ROOT / name).is_dir(), name)


class EvidencePayloadTest(unittest.TestCase):
    def test_build_payload(self):
        payload = build_evidence_payload(
            market_id="0xabc",
            conclusion="Yes",
            summary="Official announcement confirms it.",
            evidence=[{"source_url": "https://example.com/a", "confidence": 0.9}],
        )
        self.assertEqual(payload["conclusion"], "Yes")
        self.assertEqual(payload["evidence"][0]["confidence"], 0.9)
        self.assertIn("created_at", payload)

    def test_rejects_bad_url_and_confidence(self):
        with self.assertRaises(ValueError):
            validate_evidence_item({"source_url": "not-a-url"})
        with self.assertRaises(ValueError):
            validate_evidence_item({"source_url": "https://example.com", "confidence": 2})


if __name__ == "__main__":
    unittest.main()
