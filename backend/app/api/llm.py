from fastapi import APIRouter, HTTPException

from app.models.llm_schemas import (
    LLMApplyRequest,
    LLMApplyResponse,
    LLMExtractRequest,
    LLMExtractResponse,
    LLMSettingsIn,
    LLMSettingsOut,
    LLMSettingsTestOut,
    LLMStatusResponse,
)
from app.services import llm_settings as settings_store
from app.services.local_llm import LocalLLMClient, LocalLLMError


def build_llm_router(service) -> APIRouter:
    """service 常驻构造（不为 None）；地址越权在调用点动态返回失败原因。"""
    router = APIRouter(prefix="/api/llm", tags=["llm-import"])

    @router.get("/status", response_model=LLMStatusResponse)
    def status():
        if service is None:
            return LLMStatusResponse(
                available=False,
                reason="本地 LLM 地址不在本机白名单内，已按隐私红线拒绝连接",
            )
        return service.status()

    # -- 模型设置（运行时配置） ------------------------------------------------
    @router.get("/settings", response_model=LLMSettingsOut)
    def get_settings():
        return settings_store.masked(settings_store.load_settings())

    @router.put("/settings", response_model=LLMSettingsOut)
    def put_settings(payload: LLMSettingsIn):
        try:
            saved = settings_store.save_settings(payload.model_dump())
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        return settings_store.masked(saved)

    @router.post("/settings/test", response_model=LLMSettingsTestOut)
    def test_settings(payload: LLMSettingsIn):
        """用表单当前值（未保存）探测连通性；api_key 留空时沿用已保存的 Key。"""
        cfg = settings_store.load_settings()
        patch = {k: v for k, v in payload.model_dump().items() if v is not None}
        if not str(patch.get("api_key") or "").strip():
            patch.pop("api_key", None)
        cfg.update(patch)
        client = LocalLLMClient(cfg)
        try:
            info = client.available()
            if not info["available"]:
                return LLMSettingsTestOut(
                    ok=False, message=info.get("reason") or "服务不可达", models=[]
                )
            reply = client.chat(
                [{"role": "user", "content": "ping"}],
                timeout=min(float(cfg.get("timeout") or 60), 20),
            )
            if reply.strip():
                return LLMSettingsTestOut(ok=True, message="连接成功", models=info.get("models", []))
            return LLMSettingsTestOut(ok=False, message="服务在线但未返回内容", models=info.get("models", []))
        except LocalLLMError as exc:
            return LLMSettingsTestOut(ok=False, message=str(exc), models=[])

    @router.post("/extract", response_model=LLMExtractResponse)
    def extract(payload: LLMExtractRequest):
        if service is None:
            raise HTTPException(status_code=503, detail="本地 LLM 未配置，无法抽取")
        return service.extract(payload.text)

    @router.post("/apply", response_model=LLMApplyResponse)
    def apply(payload: LLMApplyRequest):
        if service is None:
            raise HTTPException(status_code=503, detail="本地 LLM 未配置，无法写入")
        try:
            result = service.apply(payload.nodes, payload.relationships)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        return LLMApplyResponse(**result)

    return router
