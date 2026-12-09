"""Dashboard structure tests. Run: python -m unittest discover -s tests"""

import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSS = ["base", "analytics", "charts", "dashboard-grid", "layout", "compact", "views"]
JS = [
    "core/config", "core/i18n", "core/state",
    "features/history", "features/language",
    "views/overview", "views/markets", "features/modal-evidence",
    "views/analytics", "core/data", "app",
]


class DashboardStructureTest(unittest.TestCase):
    def test_dashboard_references_split_assets_in_order(self):
        html = (ROOT / "dashboard.html").read_text(encoding="utf-8")
        self.assertNotIn("<style>", html)
        css_pos = [html.index(f"assets/css/{name}.css") for name in CSS]
        js_pos = [html.index(f"assets/js/{name}.js") for name in JS]
        self.assertEqual(css_pos, sorted(css_pos))
        self.assertEqual(js_pos, sorted(js_pos))

    def test_asset_files_exist_and_keep_features(self):
        css = "".join((ROOT / "assets/css" / f"{n}.css").read_text(encoding="utf-8") for n in CSS)
        js = "".join((ROOT / "assets/js" / f"{n}.js").read_text(encoding="utf-8") for n in JS)
        self.assertIn(".open-btn", css)
        for marker in (
            "competition.delphi.fyi/markets.json",
            "data/markets.json",
            "Open market",
            "delphi-dashboard-favorites",
            "delphi-dashboard-probability-history",
            "submitEvidence",
            "renderModal",
            "showView",
        ):
            self.assertIn(marker, js)

    def test_views_and_data_snapshot_exist(self):
        html = (ROOT / "dashboard.html").read_text(encoding="utf-8")
        for view in ("view-overview", "view-analytics", "view-markets"):
            self.assertIn(view, html)
        self.assertTrue((ROOT / "data/markets.json").is_file())


if __name__ == "__main__":
    unittest.main()
