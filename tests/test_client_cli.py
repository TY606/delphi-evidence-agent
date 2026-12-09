"""Client/CLI wiring tests. Run: python -m unittest discover -s tests"""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "src"))

import main as entry  # noqa: E402
from delphi_agent.cli import build_parser  # noqa: E402
from delphi_agent.client import EvidenceItem  # noqa: E402


class ClientCliTest(unittest.TestCase):
    def test_entry_reexports_public_api(self):
        self.assertTrue(hasattr(entry, "DelphiEvidenceClient"))
        self.assertTrue(hasattr(entry, "main"))

    def test_parser_has_all_commands(self):
        parser = build_parser()
        help_text = parser.format_help()
        for command in ("markets", "market", "create-task", "task", "submit", "result", "evidence"):
            self.assertIn(command, help_text)

    def test_evidence_item_validation(self):
        EvidenceItem(source_url="https://example.com/a", confidence=0.9).validate()
        with self.assertRaises(ValueError):
            EvidenceItem(source_url="not-a-url").validate()


if __name__ == "__main__":
    unittest.main()
