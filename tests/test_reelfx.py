import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import captions  # noqa: E402

SRT = "1\n00:00:00,000 --> 00:00:02,000\n高收入 ≠ **真财富**\n\n2\n00:00:02,000 --> 00:00:03,500\nplain line\n"


class ReelFxTests(unittest.TestCase):
    def test_shared_module_copies_identical(self):
        copies = sorted(ROOT.glob("assets/*/src/fx/reelfx.tsx"))
        self.assertGreaterEqual(len(copies), 3, "starter, premium-finance and collage-starter all ship reelfx.tsx")
        first = copies[0].read_bytes()
        for other in copies[1:]:
            self.assertEqual(first, other.read_bytes(), f"{other} drifted from {copies[0]}")

    def test_srt_emphasis_markup(self):
        caps = captions.parse_srt(SRT)
        self.assertEqual(caps[0]["text"], "高收入 ≠ 真财富")
        self.assertEqual(caps[0]["emphasis"], ["真财富"])
        self.assertNotIn("emphasis", caps[1])
        captions.validate(caps)

    def test_unbalanced_emphasis_rejected(self):
        with self.assertRaises(captions.CaptionError):
            captions.parse_srt("1\n00:00:00,000 --> 00:00:01,000\n**半个标记\n")

    def test_validate_rejects_emphasis_not_in_text(self):
        caps = captions.parse_srt(SRT)
        caps[0]["emphasis"] = ["不存在"]
        with self.assertRaises(captions.CaptionError):
            captions.validate(caps)

    def test_load_speech(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "speech-timing.json"
            path.write_text(json.dumps([{"text": "a", "startMs": 0, "endMs": 300}, {"startMs": 310.4, "endMs": 600}]), encoding="utf-8")
            speech = captions.load_speech(path, 1000)
            self.assertEqual(speech[1], {"startMs": 310, "endMs": 600})
            path.write_text(json.dumps([{"startMs": 500, "endMs": 600}, {"startMs": 100, "endMs": 200}]), encoding="utf-8")
            with self.assertRaises(captions.CaptionError):
                captions.load_speech(path)

    def test_templates_use_word_captions_and_camera(self):
        for rel in ("assets/starter/src/Video.tsx", "assets/premium-finance/src/Stage.tsx", "assets/collage-starter/src/reel.tsx"):
            src = (ROOT / rel).read_text(encoding="utf-8")
            for symbol in ("WordCaption", "planCamera", "cameraScale", "gradeFilter"):
                self.assertIn(symbol, src, f"{rel} should use {symbol}")


class VisualReviewTests(unittest.TestCase):
    def setUp(self):
        try:
            from PIL import Image  # noqa: F401
        except ImportError:
            self.skipTest("Pillow missing")
        import visual_review
        self.vr = visual_review

    def test_empty_ratio_flat_vs_detailed(self):
        from PIL import Image, ImageDraw
        flat = Image.new("RGB", (360, 640), "#101418")
        busy = Image.new("RGB", (360, 640), "#101418")
        d = ImageDraw.Draw(busy)
        for x in range(0, 360, 6):
            d.line((x, 0, x, 640), fill="#e0e0e0", width=2)
        self.assertGreater(self.vr.empty_ratio(flat), 0.95)
        self.assertLess(self.vr.empty_ratio(busy), 0.05)

    def test_flagged_runs_respect_min_seconds(self):
        samples = [{"t": i * 0.5, "empty": e} for i, e in enumerate([0.2, 0.7, 0.7, 0.7, 0.2, 0.9, 0.2])]
        runs = self.vr.flagged_runs(samples, 0.5, 0.6, 1.0)
        self.assertEqual(len(runs), 1)
        self.assertEqual((runs[0]["start"], runs[0]["end"]), (0.5, 2.0))


class FontDefaultTests(unittest.TestCase):
    def test_default_chinese_font_bundled(self):
        font = ROOT / "styles" / "premium-finance" / "fonts" / "NotoSansSC.ttf"
        self.assertTrue(font.is_file())
        src = (ROOT / "scripts" / "chinese_variant.py").read_text(encoding="utf-8")
        self.assertIn("NotoSansSC.ttf", src)


if __name__ == "__main__":
    unittest.main()
