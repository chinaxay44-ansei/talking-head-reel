import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import urllib.error

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"


def load(name):
    spec = importlib.util.spec_from_file_location(name, SCRIPTS / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


media = load("media_assets")
captions = load("captions")


class Response(io.BytesIO):
    status = 200


class CaptionTests(unittest.TestCase):
    def test_bom_multiline_arabic_roundtrip(self):
        text = "\ufeff1\r\n00:00:00,123 --> 00:00:01,900\r\nراتبك مرتفع\r\nالثروة الحقيقية\r\n\r\n2\r\n00:00:02,000 --> 00:00:03,800\r\n资产 − 负债\r\n"
        result = captions.parse_srt(text)
        self.assertEqual(result[0]["text"], "راتبك مرتفع\nالثروة الحقيقية")
        self.assertEqual(result[0]["startMs"], 123)
        self.assertEqual(result[1]["endMs"], 3800)
        self.assertIsNone(result[0]["timestampMs"])
        self.assertIsNone(result[0]["confidence"])
        self.assertEqual(json.loads(json.dumps(result, ensure_ascii=False)), result)

    def test_rejects_overlap_invalid_duration_and_encoding(self):
        original = {"text": "你好", "startMs": 0, "endMs": 1000}
        with self.assertRaises(captions.CaptionError):
            captions.validate([original, dict(original, startMs=500, endMs=1500)])
        with self.assertRaises(captions.CaptionError):
            captions.validate([original], duration_ms=900)
        with self.assertRaises(captions.CaptionError):
            captions.validate([dict(original, text="你\ufffd")])

    def test_repeated_phrase_reported_not_deleted(self):
        data = [{"text": "财富", "startMs": 0, "endMs": 500}, {"text": "财富", "startMs": 600, "endMs": 1000}]
        report = captions.validate(data)
        self.assertEqual(report["count"], 2)
        self.assertEqual(len(report["repeatedTextForReview"]), 1)
        self.assertEqual(len(data), 2)

    def test_import_reentry_preserves_existing_different_translation(self):
        with tempfile.TemporaryDirectory() as tmp:
            source, out = Path(tmp) / "source.srt", Path(tmp) / "captions.json"
            source.write_text("1\n00:00:00,000 --> 00:00:01,000\n你好\n", encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()):
                captions.main(["import-srt", "--input", str(source), "--out", str(out)])
                captions.main(["import-srt", "--input", str(source), "--out", str(out)])
            existing = json.loads(out.read_text(encoding="utf-8"))
            existing["captions"][0]["text"] = "Different translation"
            out.write_text(json.dumps(existing), encoding="utf-8")
            with self.assertRaises(captions.CaptionError):
                captions.main(["import-srt", "--input", str(source), "--out", str(out)])
            self.assertEqual(json.loads(out.read_text())["captions"][0]["text"], "Different translation")


class MediaTests(unittest.TestCase):
    def png(self, rgba=(10, 20, 30, 255)):
        from PIL import Image
        data = io.BytesIO()
        Image.new("RGBA", (12, 15), rgba).save(data, format="PNG")
        return data.getvalue()

    def test_404_leaves_no_html_or_partial_and_no_retry(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "failure.gif"
            error = urllib.error.HTTPError("https://fonts.gstatic.com/test", 404, "Not found", {}, None)
            with patch.object(media, "_open", side_effect=error) as call:
                with self.assertRaises(media.AssetError):
                    media.download("https://fonts.gstatic.com/test", out)
                self.assertEqual(call.call_count, 1)
            self.assertFalse(out.exists())
            self.assertFalse(out.with_name(out.name + ".partial").exists())
            self.assertFalse((Path(tmp) / "sources.json").exists())

    def test_html_200_does_not_overwrite_valid_existing_asset(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "image.png"
            out.write_bytes(self.png())
            before = out.read_bytes()
            with patch.object(media, "_open", return_value=Response(b"<!doctype html><h1>Blocked</h1>")):
                with self.assertRaises(media.AssetError):
                    media.download("https://pixabay.com/test.png", out, overwrite=True)
            self.assertEqual(out.read_bytes(), before)
            self.assertFalse(out.with_name(out.name + ".partial").exists())

    def test_valid_download_manifest_and_reuse(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "image.png"
            with patch.object(media, "_open", return_value=Response(self.png((0, 0, 0, 0)))) as call:
                result = media.download("https://pixabay.com/test.png", out, author="Example")
                self.assertTrue(result["hasTransparentPixels"])
                self.assertEqual(result["width"], 12)
                reused = media.download("https://pixabay.com/test.png", out, author="Example")
                self.assertEqual(reused["status"], "reused")
                self.assertEqual(call.call_count, 1)
            manifest = json.loads((Path(tmp) / "sources.json").read_text())
            self.assertEqual(len(manifest), 1)
            self.assertEqual(manifest[0]["author"], "Example")
            self.assertEqual(manifest[0]["sha256"], media.sha256_file(out))

    def test_pixabay_cache_never_persists_key_or_requests_again(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "candidates.json"
            content = json.dumps({"hits": [{"id": 1, "pageURL": "https://pixabay.com/photos/one/"}], "totalHits": 1}).encode()
            with patch.dict(os.environ, {"PIXABAY_API_KEY": "SECRET_EXAMPLE_TEST_KEY"}), patch.object(media, "_open", return_value=Response(content)) as call:
                first = media.pixabay_search("office", "photo", out)
                second = media.pixabay_search("office", "photo", out)
                self.assertFalse(first["cached"])
                self.assertTrue(second["cached"])
                self.assertEqual(call.call_count, 1)
            for file in Path(tmp).rglob("*"):
                if file.is_file():
                    self.assertNotIn("SECRET_EXAMPLE_TEST_KEY", file.read_text())

    def test_noto_requires_index_and_uses_only_explicit_fallback(self):
        index = {"icons": [{"codepoint": "1f911"}]}
        with patch.object(media, "cached_json", return_value=(index, False)), patch.object(media, "download", return_value={"status": "downloaded"}) as dl:
            with self.assertRaises(media.AssetError):
                media.noto("💰", None, "lottie", Path("unused.json"))
            dl.assert_not_called()
            result = media.noto("💰", None, "lottie", Path("unused.json"), fallback=["1f911"])
            self.assertTrue(result["fallbackUsed"])
            self.assertEqual(result["selectedCodepoint"], "1f911")

    def test_emoji_variation_selector_normalized_without_splitting_joiner(self):
        self.assertEqual(media.normalize_codepoint("❤️", emoji=True), "2764_fe0f")
        self.assertEqual(media.normalize_codepoint("U+2764 FE0F"), "2764_fe0f")
        self.assertEqual(media.normalize_codepoint("👩‍💻", emoji=True), "1f469_200d_1f4bb")

    def test_png_has_alpha_channel_is_not_enough_for_transparency(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "opaque.png"
            out.write_bytes(self.png())
            self.assertFalse(media.inspect_media(out)["hasTransparentPixels"])

    def test_corrupted_image_and_fake_lottie_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "bad.png"
            out.write_bytes(b"\x89PNG\r\n\x1a\ntruncated")
            with self.assertRaises(media.AssetError):
                media.inspect_media(out)
            out.write_text('{"status":"error"}', encoding="utf-8")
            with self.assertRaises(media.AssetError):
                media.inspect_media(out)


if __name__ == "__main__":
    unittest.main()
