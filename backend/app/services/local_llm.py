"""LLM 客户端（隐私红线：默认只允许连接本机服务）。

身份数据（手机号、邮箱、账号）永不离开机器：
- base_url 默认必须解析为 localhost / 127.0.0.1 / ::1 / 0.0.0.0；
- 连接远程需在「模型设置」（llm_settings）中显式开启 allow_remote（不推荐）。

对接 OpenAI 兼容接口：GET /models、POST /chat/completions（Ollama / LM Studio /
DeepSeek / 智谱 / Kimi / OpenAI 均兼容）。配置每次调用时读取，运行时改设置立即生效。
仅使用标准库 urllib，不引入额外依赖。
"""
import json
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

from app.services.llm_settings import is_local_url, load_settings


class LocalLLMError(RuntimeError):
    """LLM 调用失败（不可用、超时、响应异常、地址越权）。"""


class LocalLLMClient:
    """config 参数仅供测试注入固定配置；正常运行时每次调用读取运行时设置。"""

    def __init__(self, config: Optional[Dict[str, Any]] = None) -> None:
        self._fixed = dict(config) if config else None

    def _config(self) -> Dict[str, Any]:
        return dict(self._fixed) if self._fixed else load_settings()

    def model_name(self) -> str:
        return str(self._config().get("model") or "")

    @staticmethod
    def _assert_allowed(cfg: Dict[str, Any]) -> None:
        if cfg.get("allow_remote"):
            return
        base_url = str(cfg.get("base_url") or "")
        if not is_local_url(base_url):
            host = (urlparse(base_url).hostname or "").strip("[]").lower() or "未知主机"
            raise LocalLLMError(
                f"拒绝连接非本机 LLM 服务（{host}）：身份数据不能离开本机。"
                "如确需远程，请在「模型设置」中显式开启允许云端（不推荐）。"
            )

    @staticmethod
    def _headers(cfg: Dict[str, Any]) -> Dict[str, str]:
        key = str(cfg.get("api_key") or "").strip()
        if key:
            return {"Authorization": f"Bearer {key}"}
        return {}

    def available(self) -> Dict[str, Any]:
        """探测模型服务是否在线。地址越权不抛异常，返回 available=False + 原因。"""
        cfg = self._config()
        model = str(cfg.get("model") or "")
        try:
            self._assert_allowed(cfg)
        except LocalLLMError as exc:
            return {
                "available": False,
                "model": model,
                "base_url": str(cfg.get("base_url") or ""),
                "models": [],
                "reason": str(exc),
                "remote_blocked": True,
            }
        try:
            req = urllib.request.Request(
                f"{str(cfg['base_url']).rstrip('/')}/models", headers=self._headers(cfg)
            )
            with urllib.request.urlopen(req, timeout=min(float(cfg.get("timeout") or 60), 5)) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            models = [
                str(m.get("name") or m.get("id"))
                for m in (body.get("data") or [])
                if m.get("name") or m.get("id")
            ]
            return {
                "available": True,
                "model": model,
                "base_url": str(cfg.get("base_url") or ""),
                "models": models,
                "reason": "",
                "remote_blocked": False,
            }
        except Exception as exc:  # 探测失败只影响状态展示，不阻断
            return {
                "available": False,
                "model": model,
                "base_url": str(cfg.get("base_url") or ""),
                "models": [],
                "reason": str(exc),
                "remote_blocked": False,
            }

    def chat(self, messages: List[Dict[str, str]], timeout: Optional[float] = None) -> str:
        """调用 chat/completions，返回消息内容文本。temperature=0 保证抽取确定性。"""
        cfg = self._config()
        self._assert_allowed(cfg)
        eff_timeout = float(timeout if timeout is not None else cfg.get("timeout") or 60)
        payload = {
            "model": cfg["model"],
            "messages": messages,
            "stream": False,
            "temperature": 0.0,
        }
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        req = urllib.request.Request(
            f"{str(cfg['base_url']).rstrip('/')}/chat/completions",
            data=data,
            headers={"Content-Type": "application/json", **self._headers(cfg)},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=eff_timeout) as resp:
                body = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", "ignore")[:300]
            raise LocalLLMError(f"模型请求失败 HTTP {exc.code}: {detail}") from exc
        except Exception as exc:
            raise LocalLLMError(f"模型请求失败: {exc}") from exc
        try:
            return str(body["choices"][0]["message"]["content"])
        except (KeyError, IndexError, TypeError) as exc:
            raise LocalLLMError(f"模型响应格式异常: {str(body)[:300]}") from exc
