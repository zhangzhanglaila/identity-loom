from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.graph import build_graph_router
from app.api.llm import build_llm_router
from app.config import get_settings
from app.db.sqlite import SQLiteStore
from app.services.graph_service import GraphService
from app.services.llm_import_service import LLMImportService
from app.services.private_loader import load_private_data


settings = get_settings()

# SQLite 是进程内文件库：建表毫秒级，不再需要旧实现的 30 次 × 2s 连接重试
store = SQLiteStore(settings.sqlite_path)
store.ensure_schema()

service = GraphService(store)

# LLM 服务常驻构造：配置在每次调用时动态读取（模型设置页修改后立即生效），
# 地址越权（非本机且未开 allow_remote）在调用点返回失败原因，不再阻断启动
llm_service = LLMImportService(store)

# 只在空库时用 data/private/*.json|*.csv 做种子。
# 旧实现每次启动都 upsert 一遍，会把界面里改过的字段悄悄回滚成文件快照值。
if store.stats()["nodes"] == 0:
    try:
        load_private_data(store, settings.private_data_dir)
    except Exception:
        # 私有数据加载失败不应阻断服务启动
        pass


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    store.close()


app = FastAPI(title="Identity Web API", version="0.2.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.api_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(build_graph_router(service))
app.include_router(build_llm_router(llm_service))


@app.get("/health")
def health():
    return {"status": "ok", "storage": "sqlite", "database": store.path}
