# -*- coding: utf-8 -*-
"""把密码 / 令牌 / 恢复码从图谱里移除，并把备注中被压成 "?" 的换行还原。

用法（项目根目录）：
    python tools/cleanup_graph.py            # 只预览，不写库
    python tools/cleanup_graph.py --apply    # 真正写库

只做通用脱敏，脚本里不含任何个人数据：
具体的邮箱修正、补节点这类一次性操作，请按当时的数据单独处理，不要写进仓库。
"""
import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.db.sqlite import SQLiteStore  # noqa: E402

# 默认库路径按仓库根目录解析，不依赖当前工作目录
DEFAULT_DB = ROOT / "data" / "private" / "identity-loom.sqlite3"

# 脱敏后留下的指针，指向你自己的密码文档（不要在这里写出文档的真实文件名）
POINTER = "〔见密码文档〕"

# ---- 名称里的敏感片段 -----------------------------------------------------
NAME_RULES = [
    (re.compile(r"[（(]\s*服务密码[^）)]*[）)]"), ""),
]

# ---- 正文里的敏感片段（顺序重要：先具体，后通用）--------------------------
TEXT_RULES = [
    # 注意：分隔符只用 [ \t]，不要用 \s —— 否则 "密码" 独占一行时会把下一行整个吃掉
    (re.compile(r"服务密码[ \t]*[:：]?[ \t]*(?!〔)[0-9]{4,8}"), f"服务密码{POINTER}"),
    (re.compile(r"(?i)authtoken[ \t]+(?!〔)[A-Za-z0-9+/=_\-]{8,}"), f"Authtoken{POINTER}"),
    (re.compile(r"恢复码[ \t]*[:：]?[ \t]*(?!〔)(?:[0-9a-f]{5}-[0-9a-f]{5}[\s,，]*)+", re.I), f"恢复码{POINTER}"),
    # "账号 user / pass" —— 保留用户名，抹掉斜杠后的那一半
    (re.compile(r"(账号[ \t]*[^\s/；;?]+)[ \t]*/[ \t]*(?!〔)[^\s；;?]+"), rf"\1 / {POINTER}"),
    # API Key / token：key: xxx、api_key=xxx、token: xxx
    (
        re.compile(
            r"(?i)\b(api[_-]?key|key|token|secret)\b[ \t]*[:：=][ \t]*(?!〔)[A-Za-z0-9_\-./+]{8,}"
        ),
        rf"\1: {POINTER}",
    ),
    # JSON 风格："password":"xxx"
    (
        re.compile(r"(?i)(\"?(?:password|passwd|pwd)\"?[ \t]*[:：=][ \t]*\")(?!〔)[^\"]{1,80}(\")"),
        rf"\1{POINTER}\2",
    ),
    # 手势密码（必须带分隔符，否则会把 "gesture:" 后面的词整个吃掉）
    (
        re.compile(r"(?i)\bgesture[ \t]*[:：=][ \t]*[^\s,，;；?]{1,40}"),
        f"gesture: {POINTER}",
    ),
    # 裸令牌：sk-xxxx / k2a_xxxx 这类
    (re.compile(r"\b(?:sk|k2a)[-_][A-Za-z0-9]{16,}"), POINTER),
    (re.compile(r"密码[ \t]*[:：]?[ \t]*(?!〔)[^\s?，,；;（）()]{2,60}"), f"密码{POINTER}"),
]


def _sub_safe(pattern: re.Pattern, replacement: str, text: str) -> str:
    """替换时跳过"落在已有指针内部"的片段，避免把 〔见密码文档〕 再套一层。"""
    pointer_spans = [m.span() for m in re.finditer(r"〔[^〕]*〕", text)]

    def substitute(match: re.Match) -> str:
        start, end = match.span()
        if any(start < span_end and span_start < end for span_start, span_end in pointer_spans):
            return match.group(0)
        return match.expand(replacement)

    return pattern.sub(substitute, text)


def redact_name(value: str) -> str:
    out = value
    for pattern, replacement in NAME_RULES:
        out = _sub_safe(pattern, replacement, out)
    return re.sub(r"\s+", " ", out).strip()


def redact_text(value: str) -> str:
    out = value
    for pattern, replacement in TEXT_RULES:
        out = _sub_safe(pattern, replacement, out)
    return out


def restore_newlines(value: str) -> str:
    """导入时换行被替换成了 '?'，这里还原成换行并收拾空白。"""
    if "?" not in value:
        return value
    lines = [line.strip() for line in value.replace("?", "\n").splitlines()]
    return "\n".join(line for line in lines if line)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="真正写库（默认只预览）")
    parser.add_argument("--db", default=None, help="数据库路径")
    args = parser.parse_args()

    store = SQLiteStore(str(args.db or DEFAULT_DB))
    store.ensure_schema()
    nodes = store.export_all()["nodes"]

    changes = []
    for node in nodes:
        if node.get("name"):
            new_name = redact_name(node["name"])
            if new_name != node["name"]:
                changes.append((node["id"], "name", node["name"], new_name))
                node["name"] = new_name
        if node.get("notes"):
            new_notes = redact_text(node["notes"])
            if new_notes != node["notes"]:
                changes.append((node["id"], "notes", node["notes"], new_notes))
                node["notes"] = new_notes
            # 脱敏之后再还原换行，避免把指针文本拆开
            restored = restore_newlines(node["notes"])
            if restored != node["notes"]:
                changes.append((node["id"], "notes", node["notes"], restored))
                node["notes"] = restored

    print(f"待修改字段: {len(changes)} 处")
    for node_id, field, old, new in changes:
        before = (old or "").replace("\n", "\\n")
        after = (new or "").replace("\n", "\\n")
        print(f"  {node_id:<20} {field:<6} {before[:52]!r} -> {after[:52]!r}")

    if not args.apply:
        print("\n[dry-run] 没有写库。加 --apply 执行。")
        return

    for node_id, field, _old, new in changes:
        store.update_node(node_id, {field: new})
    print(f"\n[applied] 更新 {len(changes)} 处，库内统计: {store.stats()}")


if __name__ == "__main__":
    main()
