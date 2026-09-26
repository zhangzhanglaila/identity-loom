"""LLM 运行时配置（模型设置页的后端存储）。

- 持久化到 data/private/llm_settings.json（gitignore 区域，API Key 不入库不提交）；
- 环境变量（config.py）作为默认值，文件配置覆盖；
- 保存时校验，非法值抛 ValueError（API 层转 400）；
- GET 接口只返回掩码（api_key_set + 末 4 位提示），明文 Key 永不出后端。

隐私红线约定：base_url 默认只允许本机地址；连接远程必须在「模型设置」里
显式开启 allow_remote（UI 会有数据出本机的明确警告）。
"""
import json
import os
from pathlib import Path
from typing import Any, Dict, Optional
from urllib.parse import urlparse

from app.config import get_settings

ALLOWED_KEYS = {"base_url", "model", "api_key", "allow_remote", "timeout"}

_LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1", "0.0.0.0", "[::1]"}


def is_local_url(url: str) -> bool:
    host = (urlparse(str(url or "")).hostname or "").strip("[]").lower()
    return host in _LOCAL_HOSTS


def default_settings_path() -> Path:
    # 容器里 private_data_dir 是只读挂载，可用 LLM_SETTINGS_FILE 指到可写位置；
    # 本机直跑时默认落在 data/private/ 下（gitignore 区域，Key 不入库）
    override = os.getenv("LLM_SETTINGS_FILE", "").strip()
    if override:
        return Path(override)
    return Path(get_settings().private_data_dir) / "llm_settings.json"


def env_defaults() -> Dict[str, Any]:
    s = get_settings()
    return {
        "base_url": s.llm_base_url,
        "model": s.llm_model,
        "api_key": "",
        "allow_remote": s.llm_allow_remote,
        "timeout": s.llm_timeout,
    }


def load_settings(path: Optional[Path] = None) -> Dict[str, Any]:
    cfg = env_defaults()
    p = path or default_settings_path()
    if p.exists():
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
        except Exception:
            data = {}
        if isinstance(data, dict):
            for k in ALLOWED_KEYS:
                if k in data and data[k] is not None:
                    cfg[k] = data[k]
    try:
        cfg["timeout"] = float(cfg.get("timeout") or 60)
    except (TypeError, ValueError):
        cfg["timeout"] = 60.0
    cfg["allow_remote"] = bool(cfg.get("allow_remote"))
    return cfg


def _validate(patch: Dict[str, Any]) -> None:
    if "base_url" in patch:
        u = str(patch["base_url"] or "").strip()
        parsed = urlparse(u)
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            raise ValueError(f"接口地址不合法：{u!r}（需要 http(s)://host[:port]/... 形式）")
    if "model" in patch and not str(patch["model"] or "").strip():
        raise ValueError("模型名称不能为空")
    if "timeout" in patch:
        try:
            t = float(patch["timeout"])
        except (TypeError, ValueError) as exc:
            raise ValueError(f"超时时间不合法：{patch['timeout']!r}") from exc
        if not 5 <= t <= 300:
            raise ValueError("超时时间需在 5~300 秒之间")


def save_settings(patch: Dict[str, Any], path: Optional[Path] = None) -> Dict[str, Any]:
    p = path or default_settings_path()
    patch = {k: v for k, v in (patch or {}).items() if k in ALLOWED_KEYS}
    _validate(patch)
    current = load_settings(p)
    # api_key 语义：None/缺省 = 保留已存值；空字符串 = 清除
    if "api_key" in patch and patch["api_key"] is None:
        patch.pop("api_key")
    merged = {**current, **patch}
    _validate({"base_url": merged.get("base_url"), "model": merged.get("model"), "timeout": merged.get("timeout")})
    merged["timeout"] = float(merged.get("timeout") or 60)
    merged["allow_remote"] = bool(merged.get("allow_remote"))
    merged["base_url"] = str(merged.get("base_url") or "").strip()
    merged["model"] = str(merged.get("model") or "").strip()
    merged["api_key"] = str(merged.get("api_key") or "")
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(merged, ensure_ascii=False, indent=2), encoding="utf-8")
    return merged


def masked(settings: Dict[str, Any]) -> Dict[str, Any]:
    """对外只回掩码，明文 Key 永不出后端。"""
    key = str(settings.get("api_key") or "")
    base_url = str(settings.get("base_url") or "")
    is_local = is_local_url(base_url)
    return {
        "base_url": base_url,
        "model": str(settings.get("model") or ""),
        "allow_remote": bool(settings.get("allow_remote")),
        "timeout": float(settings.get("timeout") or 60),
        "api_key_set": bool(key),
        "api_key_hint": ("····" + key[-4:]) if len(key) >= 4 else ("····" if key else ""),
        "is_local": is_local,
        "remote_blocked": (not is_local) and (not settings.get("allow_remote")),
    }
