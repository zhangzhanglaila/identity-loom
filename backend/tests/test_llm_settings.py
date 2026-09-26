"""模型设置（llm_settings + LocalLLMClient 动态配置）单元测试。

不依赖 Neo4j / Ollama；不发起任何外部网络请求（本机不可达端口仅用于验证报错路径）。
"""
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from app.services import llm_settings
from app.services.local_llm import LocalLLMClient, LocalLLMError


class LlmSettingsTestBase(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.path = Path(self._tmp.name) / "llm_settings.json"
        self.addCleanup(self._tmp.cleanup)

    def patch_env(self, **env):
        p = mock.patch.dict("os.environ", env, clear=False)
        p.start()
        self.addCleanup(p.stop)


class TestSaveLoad(LlmSettingsTestBase):
    def test_defaults_from_env(self):
        self.patch_env(
            LLM_BASE_URL="http://localhost:11434/v1",
            LLM_MODEL="qwen2.5:7b",
            LLM_TIMEOUT="60",
            LLM_ALLOW_REMOTE="",
        )
        cfg = llm_settings.load_settings(self.path)
        self.assertEqual(cfg["base_url"], "http://localhost:11434/v1")
        self.assertEqual(cfg["model"], "qwen2.5:7b")
        self.assertFalse(cfg["allow_remote"])
        self.assertFalse(self.path.exists())  # 只读不落盘

    def test_file_overrides_env(self):
        self.path.write_text(
            json.dumps({"base_url": "http://localhost:1234/v1", "model": "foo"}),
            encoding="utf-8",
        )
        self.patch_env(LLM_BASE_URL="http://localhost:11434/v1", LLM_MODEL="qwen2.5:7b")
        cfg = llm_settings.load_settings(self.path)
        self.assertEqual(cfg["base_url"], "http://localhost:1234/v1")
        self.assertEqual(cfg["model"], "foo")
        self.assertEqual(cfg["timeout"], 60.0)  # 未配置的键回落 env 默认

    def test_save_roundtrip_and_merge(self):
        self.patch_env(LLM_BASE_URL="http://localhost:11434/v1", LLM_MODEL="qwen2.5:7b")
        llm_settings.save_settings(
            {"base_url": "http://127.0.0.1:1234/v1", "api_key": "sk-test-1234"}, self.path
        )
        cfg = llm_settings.load_settings(self.path)
        self.assertEqual(cfg["base_url"], "http://127.0.0.1:1234/v1")
        self.assertEqual(cfg["model"], "qwen2.5:7b")  # 未提交的键保留
        self.assertEqual(cfg["api_key"], "sk-test-1234")
        # api_key=None 保留，"" 清除
        llm_settings.save_settings({"api_key": None}, self.path)
        self.assertEqual(llm_settings.load_settings(self.path)["api_key"], "sk-test-1234")
        llm_settings.save_settings({"api_key": ""}, self.path)
        self.assertEqual(llm_settings.load_settings(self.path)["api_key"], "")

    def test_validation_errors(self):
        cases = [
            {"base_url": "ftp://x.com/v1"},
            {"base_url": "not-a-url"},
            {"base_url": "http:///no-host"},
            {"model": "  "},
            {"timeout": 1},
            {"timeout": 999},
            {"timeout": "abc"},
        ]
        for patch in cases:
            with self.assertRaises(ValueError, msg=patch):
                llm_settings.save_settings(patch, self.path)
        self.assertFalse(self.path.exists())  # 校验失败不落盘

    def test_masked_never_leaks_key(self):
        saved = llm_settings.save_settings({"api_key": "sk-abcdef123456"}, self.path)
        out = llm_settings.masked(saved)
        self.assertNotIn("sk-abcdef123456", json.dumps(out))
        self.assertTrue(out["api_key_set"])
        self.assertTrue(out["api_key_hint"].endswith("3456"))
        self.assertTrue(out["is_local"])
        self.assertFalse(out["remote_blocked"])

    def test_masked_remote_flags(self):
        out = llm_settings.masked({"base_url": "https://api.deepseek.com/v1", "model": "m", "allow_remote": False})
        self.assertTrue(out["remote_blocked"])
        out = llm_settings.masked({"base_url": "https://api.deepseek.com/v1", "model": "m", "allow_remote": True})
        self.assertFalse(out["remote_blocked"])
        self.assertFalse(out["is_local"])


class TestLocalGuard(LlmSettingsTestBase):
    def test_remote_rejected_by_default(self):
        client = LocalLLMClient({"base_url": "https://api.deepseek.com/v1", "model": "m", "allow_remote": False, "timeout": 5})
        info = client.available()
        self.assertFalse(info["available"])
        self.assertTrue(info["remote_blocked"])
        self.assertIn("拒绝", info["reason"])
        with self.assertRaises(LocalLLMError):
            client.chat([{"role": "user", "content": "hi"}])

    def test_remote_allowed_when_opted_in(self):
        client = LocalLLMClient({"base_url": "https://api.deepseek.com/v1", "model": "m", "allow_remote": True, "timeout": 5})
        # 只验证不再被本机白名单拦截（网络错误走 LocalLLMError，而非"拒绝"）
        with self.assertRaises(LocalLLMError) as ctx:
            client.chat([{"role": "user", "content": "hi"}], timeout=3)
        self.assertNotIn("拒绝", str(ctx.exception))

    def test_local_unreachable_port_raises(self):
        client = LocalLLMClient({"base_url": "http://127.0.0.1:9/v1", "model": "m", "allow_remote": False, "timeout": 3})
        self.assertFalse(client.available()["available"])
        with self.assertRaises(LocalLLMError):
            client.chat([{"role": "user", "content": "hi"}])

    def test_auth_header_from_api_key(self):
        cfg = {"base_url": "http://localhost:11434/v1", "model": "m", "api_key": "sk-x", "allow_remote": False}
        self.assertEqual(LocalLLMClient._headers(cfg), {"Authorization": "Bearer sk-x"})
        self.assertEqual(LocalLLMClient._headers({"api_key": ""}), {})

    def test_model_name_dynamic(self):
        client = LocalLLMClient({"base_url": "http://localhost:11434/v1", "model": "a:7b", "allow_remote": False})
        self.assertEqual(client.model_name(), "a:7b")


if __name__ == "__main__":
    unittest.main()
