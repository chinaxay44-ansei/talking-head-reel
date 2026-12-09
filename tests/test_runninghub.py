"""Offline tests: python -m unittest discover -s tests -p test_runninghub.py"""
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest import mock
import urllib.error

MODULE = Path(__file__).resolve().parents[1] / "scripts" / "runninghub_image.py"
spec = importlib.util.spec_from_file_location("runninghub_image", MODULE)
rh = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rh)


class RunningHubTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="rh-client-test-")
        self.root = Path(self.temporary.name)
        self.client = rh.Client(self.root, api_key="unit-test-placeholder")
        self.endpoint = rh.ENDPOINTS["text"]
        self.payload = {"prompt": "A blue ceramic piggy bank", "resolution": "1k", "aspectRatio": "1:1"}
        self.record = {**self.payload, "endpoint": self.endpoint}
        self.silence = mock.patch.object(rh, "emit")
        self.silence.start()

    def tearDown(self):
        self.silence.stop()
        self.temporary.cleanup()

    def submit_ready(self):
        with mock.patch.object(self.client, "post", return_value={"taskId": "test-task", "status": "QUEUED"}):
            self.client.submit(self.endpoint, self.payload, self.record)

    def final_ready(self):
        self.submit_ready()
        rh.atomic_json(self.root / "final-response.json", {
            "taskId": "test-task", "status": "SUCCESS", "usage": {"thirdPartyConsumeMoney": "0.015"},
            "results": [{"url": "https://test-bucket-123.cos.ap-hongkong.myqcloud.com/path/image.png?signature=keep%2Bthis"}]})

    def test_submit_state_is_durable_before_post_and_timeout_is_not_retried(self):
        def timeout(endpoint, payload):
            self.assertEqual(self.client.state()["status"], "submitting")
            raise TimeoutError("response lost")
        with mock.patch.object(self.client, "post", side_effect=timeout) as post:
            with self.assertRaises(rh.JobError) as captured:
                self.client.submit(self.endpoint, self.payload, self.record)
            self.assertEqual(captured.exception.code, "SUBMISSION_AMBIGUOUS")
            self.assertEqual(post.call_count, 1)
            with self.assertRaises(rh.JobError):
                self.client.submit(self.endpoint, self.payload, self.record)
            self.assertEqual(post.call_count, 1)
        self.assertEqual(self.client.state()["status"], "ambiguous")

    def test_reentry_returns_same_task_without_second_submission(self):
        self.submit_ready()
        with mock.patch.object(self.client, "post") as post:
            result = self.client.submit(self.endpoint, self.payload, self.record)
            self.assertEqual(result["taskId"], "test-task")
            post.assert_not_called()

    def test_changed_request_never_reuses_paid_job_directory(self):
        self.submit_ready()
        with mock.patch.object(self.client, "post") as post:
            with self.assertRaises(rh.JobError) as captured:
                self.client.submit(self.endpoint, {**self.payload, "prompt": "Different picture"}, self.record)
            self.assertEqual(captured.exception.code, "INPUT_CHANGED")
            post.assert_not_called()

    def test_query_interruption_then_recovery_only_posts_query(self):
        self.submit_ready()
        with mock.patch.object(self.client, "post", side_effect=TimeoutError("offline")) as post, mock.patch.object(rh.time, "sleep"):
            with self.assertRaises(rh.JobError) as captured:
                self.client.resume(max_wait=60, interval=0)
            self.assertEqual(captured.exception.code, "QUERY_INTERRUPTED")
            self.assertEqual(post.call_count, 3)
            self.assertTrue(all(call.args[0] == "query" for call in post.call_args_list))
        success = {"taskId": "test-task", "status": "SUCCESS", "results": [{"url": "https://example.com/image.png"}]}
        with mock.patch.object(self.client, "post", return_value=success) as post:
            result = self.client.resume(max_wait=0, interval=0)
            self.assertEqual(result, success)
            post.assert_called_once_with("query", {"taskId": "test-task"})
        self.assertTrue((self.root / "final-response.json").exists())

    def test_adopt_task_id_recovers_lost_response_without_generation(self):
        rh.atomic_json(self.root / "state.json", {"schemaVersion": 1, "status": "ambiguous", "request": {}})
        with mock.patch.object(self.client, "post") as post:
            self.client.adopt("known-provider-task")
            post.assert_not_called()
        self.assertEqual(self.client.state()["taskId"], "known-provider-task")

    def test_acceleration_url_preserves_exact_path_and_query(self):
        original = "https://test-bucket-123.cos.ap-hongkong.myqcloud.com/a%20b/c.png?sign=a%2Bb&x=1#fragment"
        accelerated = rh.accelerate_url(original)
        self.assertEqual(accelerated, "https://test-bucket-123.cos.accelerate.myqcloud.com/a%20b/c.png?sign=a%2Bb&x=1#fragment")
        self.assertIsNone(rh.accelerate_url("https://example.com/c.png"))
        self.assertIsNone(rh.accelerate_url("http://test-bucket-123.cos.ap-hongkong.myqcloud.com/c.png"))

    def test_corrupt_download_is_not_promoted_to_image(self):
        self.final_ready()
        def corrupt(url, path): path.write_text("<html>bad gateway</html>", encoding="utf-8")
        with mock.patch.object(self.client, "fetch_to", side_effect=corrupt) as fetch, mock.patch.object(rh.time, "sleep"):
            with self.assertRaises(rh.JobError) as captured:
                self.client.download()
            self.assertEqual(captured.exception.code, "DOWNLOAD_INTERRUPTED")
            self.assertEqual(fetch.call_count, 4)
        self.assertFalse((self.root / "image-0.png").exists())

        self.assertTrue((self.root / "final-response.json").exists())

    def test_opaque_rgba_fails_require_alpha_without_regeneration(self):
        from PIL import Image
        self.final_ready()
        def opaque(url, path): Image.new("RGBA", (16, 16), (0, 0, 255, 255)).save(path, format="PNG")
        with mock.patch.object(self.client, "fetch_to", side_effect=opaque) as fetch, mock.patch.object(self.client, "post") as post:
            with self.assertRaises(rh.JobError) as captured:
                self.client.download(require_alpha=True)
            self.assertEqual(captured.exception.code, "ALPHA_REQUIRED")
            fetch.assert_called_once()
            post.assert_not_called()
        self.assertFalse((self.root / "image-0.png").exists())
        self.assertTrue((self.root / "rejected-image-0.png").exists())
        self.assertFalse((self.root / "image-0.partial").exists())
        rejection = rh.read_json(self.root / "rejected-image-0.json")
        self.assertEqual(rejection["alphaRange"], [255, 255])
        self.assertFalse(rejection["hasTransparentPixels"])
        self.assertTrue(rejection["hasVisiblePixels"])
        with mock.patch.object(self.client, "fetch_to") as fetch:
            with self.assertRaises(rh.JobError) as captured:
                self.client.download(require_alpha=True)
            self.assertEqual(captured.exception.code, "ALPHA_REQUIRED")
            fetch.assert_not_called()

    def test_fully_transparent_empty_image_is_not_accepted(self):
        from PIL import Image
        self.final_ready()
        def empty(url, path): Image.new("RGBA", (16, 16), (0, 0, 0, 0)).save(path, format="PNG")
        with mock.patch.object(self.client, "fetch_to", side_effect=empty) as fetch:
            with self.assertRaises(rh.JobError) as captured:
                self.client.download(require_alpha=True)
            self.assertEqual(captured.exception.code, "ALPHA_REQUIRED")
            self.assertEqual(captured.exception.details["alphaRange"], [0, 0])
            self.assertFalse(captured.exception.details["hasVisiblePixels"])
            fetch.assert_called_once()
        self.assertFalse((self.root / "image-0.png").exists())
        self.assertTrue((self.root / "rejected-image-0.png").exists())
        self.assertFalse((self.root / "image-0.partial").exists())

    def test_saved_output_metadata_cannot_escape_workdir(self):
        self.final_ready()
        for filename in ("../outside.png", "..\\outside.png", "C:\\outside.png", "/tmp/outside.png"):
            with self.subTest(filename=filename):
                rh.atomic_json(self.root / "image-0.json", {"file": filename})
                with mock.patch.object(self.client, "fetch_to") as fetch:
                    with self.assertRaises(rh.JobError) as captured:
                        self.client.download()
                    self.assertEqual(captured.exception.code, "INVALID_METADATA")
                    fetch.assert_not_called()

    def test_result_url_with_embedded_credentials_is_rejected(self):
        self.final_ready()
        response = rh.read_json(self.root / "final-response.json")
        response["results"][0]["url"] = "https://username:password@example.com/image.png"
        rh.atomic_json(self.root / "final-response.json", response)
        with mock.patch.object(self.client, "fetch_to") as fetch:
            with self.assertRaises(rh.JobError) as captured:
                self.client.download()
            self.assertEqual(captured.exception.code, "INVALID_RESULT_URL")
            fetch.assert_not_called()

    def test_successful_fallback_validates_png_and_download_needs_no_key(self):
        from PIL import Image
        self.final_ready()
        self.client.api_key = ""
        def fallback(url, path):
            if ".cos.accelerate." not in url: raise urllib.error.URLError("TLS EOF")
            Image.new("RGBA", (20, 30), (0, 0, 255, 120)).save(path, format="PNG")
        with mock.patch.object(self.client, "fetch_to", side_effect=fallback), mock.patch.object(rh.time, "sleep"), mock.patch.object(self.client, "post") as post:
            metadata = self.client.download(require_alpha=True)
            post.assert_not_called()
        self.assertEqual(metadata["route"], "cos.accelerate")
        self.assertEqual((metadata["width"], metadata["height"]), (20, 30))
        self.assertTrue(metadata["hasTransparentPixels"])
        self.assertEqual(metadata["alphaRange"], [120, 120])
        self.assertTrue((self.root / "image-0.png").exists())
        self.assertFalse((self.root / "image-0.partial").exists())
        with mock.patch.object(self.client, "fetch_to") as fetch:
            self.client.download(require_alpha=True)
            fetch.assert_not_called()

    def test_active_job_lock_stops_second_process(self):
        with rh.directory_lock(self.root):
            with self.assertRaises(rh.JobError) as captured:
                self.client.submit(self.endpoint, self.payload, self.record)
            self.assertEqual(captured.exception.code, "JOB_LOCKED")

    def test_refresh_queries_same_finished_task_instead_of_reusing_expired_url(self):
        self.final_ready()
        fresh = {"status": "SUCCESS", "results": [{"url": "https://example.com/new.png"}]}
        with mock.patch.object(self.client, "post", return_value=fresh) as post:
            self.client.resume(max_wait=0, refresh=True)
            post.assert_called_once_with("query", {"taskId": "test-task"})
        self.assertEqual(rh.read_json(self.root / "final-response.json"), fresh)

    def test_post_redirect_and_https_downgrade_are_not_followed(self):
        handler = rh.VerifiedRedirect()
        request = rh.urllib.request.Request("https://www.runninghub.ai/openapi/v2/query", data=b"{}")
        with self.assertRaises(urllib.error.HTTPError) as captured:
            handler.redirect_request(request, None, 307, "temporary redirect", {}, "https://other.example/api")
        captured.exception.close()
        request = rh.urllib.request.Request("https://example.com/image.png")
        with self.assertRaises(urllib.error.HTTPError) as captured:
            handler.redirect_request(request, None, 302, "redirect", {}, "http://example.com/image.png")
        captured.exception.close()


if __name__ == "__main__":
    unittest.main()
