import unittest
from unittest.mock import Mock, call

from app.services.model_loader import load_model


class ModelLoaderTests(unittest.TestCase):
    def test_cached_model_needs_no_download(self):
        factory = Mock()
        result = load_model(factory, "model", device="cpu")
        self.assertIs(result, factory.return_value)
        factory.assert_called_once_with("model", local_files_only=True, device="cpu")

    def test_missing_cache_allows_initial_download(self):
        factory = Mock(side_effect=[FileNotFoundError(), "downloaded"])
        result = load_model(factory, "model", max_length=512)
        self.assertEqual(result, "downloaded")
        self.assertEqual(factory.call_args_list, [
            call("model", local_files_only=True, max_length=512),
            call("model", max_length=512),
        ])

    def test_runtime_failure_is_not_retried_as_download(self):
        factory = Mock(side_effect=RuntimeError("model failed"))
        with self.assertRaises(RuntimeError):
            load_model(factory, "model")
        self.assertEqual(factory.call_count, 1)

