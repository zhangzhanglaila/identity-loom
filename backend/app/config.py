from functools import lru_cache
import os
from pathlib import Path


class Settings:
    def __init__(self) -> None:
        # 私有数据目录：JSON/CSV 种子 + SQLite 数据库都放这里（gitignore 区域）
        self.private_data_dir = os.getenv("PRIVATE_DATA_DIR", "../data/private")
        # 存储：SQLite 单文件，零守护进程；换机器/备份就是拷这一个文件
        self.sqlite_path = os.getenv(
            "SQLITE_PATH",
            str(Path(self.private_data_dir) / "identity-loom.sqlite3"),
        )
        self.api_cors_origins = [
            origin.strip()
            for origin in os.getenv(
                "API_CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173",
            ).split(",")
            if origin.strip()
        ]
        # 默认只绑回环地址：身份数据不该在局域网里裸奔
        self.api_host = os.getenv("API_HOST", "127.0.0.1")
        self.api_port = int(os.getenv("API_PORT", "8000"))
        # 本地 LLM（隐私红线：默认仅允许本机地址，远程需显式 LLM_ALLOW_REMOTE=true）
        self.llm_base_url = os.getenv("LLM_BASE_URL", "http://localhost:11434/v1")
        self.llm_model = os.getenv("LLM_MODEL", "qwen2.5:7b")
        self.llm_timeout = float(os.getenv("LLM_TIMEOUT", "60"))
        self.llm_allow_remote = os.getenv("LLM_ALLOW_REMOTE", "").lower() in ("1", "true", "yes")


@lru_cache
def get_settings() -> Settings:
    return Settings()
