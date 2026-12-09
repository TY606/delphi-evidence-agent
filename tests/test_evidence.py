"""Evidence payload tests. Run: python -m unittest discover -s tests"""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from delphi_agent.evidence import build_evidence_payload, validate_evidence_item  # noqa: E402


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
