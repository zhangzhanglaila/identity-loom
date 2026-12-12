# -*- coding: utf-8 -*-
"""一次性数据清理：把密码/令牌/恢复码从图谱移除，修正 2736 邮箱，还原 notes 换行，补齐文档里缺的条目。

用法（项目根目录）：
    python tools/cleanup_graph.py            # 只预览，不写库
    python tools/cleanup_graph.py --apply    # 真正写库

不读取、不修改 密码文档 的内容，只按已知事实操作。
"""
import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.db.sqlite import SQLiteStore  # noqa: E402

# 默认库路径按仓库根目录解析，不依赖当前工作目录
# （曾经因为从仓库根跑、而配置里是相对 backend/ 的 ../data/... 而建出一个空库）
DEFAULT_DB = ROOT / "data" / "private" / "identity-loom.sqlite3"

POINTER = "〔见 密码文档〕"

# ---- A. 敏感片段（顺序重要：先具体，后通用）------------------------------
NAME_RULES = [
    (re.compile(r"[（(]\s*服务密码[^）)]*[）)]"), ""),
]
TEXT_RULES = [
    (re.compile(r"服务密码\s*[:：]?\s*(?!〔)[0-9]{4,8}"), f"服务密码{POINTER}"),
    (re.compile(r"(?i)authtoken\s+(?!〔)[A-Za-z0-9+/=_\-]{8,}"), f"Authtoken{POINTER}"),
    (re.compile(r"恢复码\s*[:：]?\s*(?!〔)(?:[0-9a-f]{5}-[0-9a-f]{5}[\s,，]*)+", re.I), f"恢复码{POINTER}"),
    # "账号 user / pass" —— 保留用户名，抹掉斜杠后的那一半
    (re.compile(r"(账号\s*[^\s/；;?]+)\s*/\s*(?!〔)[^\s；;?]+"), rf"\1 / {POINTER}"),
    # API Key / token：key: xxx、api_key=xxx、token: xxx
    (
        re.compile(
            r"(?i)\b(api[_-]?key|key|token|secret)\b\s*[:：=]\s*(?!〔)[A-Za-z0-9_\-./+]{8,}"
        ),
        rf"\1: {POINTER}",
    ),
    # JSON 风格："password":"xxx"
    (
        re.compile(r"(?i)(\"?(?:password|passwd|pwd)\"?\s*[:：=]\s*\")(?!〔)[^\"]{1,80}(\")"),
        rf"\1{POINTER}\2",
    ),
    # 手势密码
    (
        re.compile(r"(?i)\bgesture\b\s*[:：=]?\s*(?!〔)[^\s,，;；?]{1,40}"),
        f"gesture: {POINTER}",
    ),
    # 裸令牌：sk-xxxx / k2a_xxxx
    (re.compile(r"\b(?:sk|k2a)[-_][A-Za-z0-9]{16,}"), POINTER),
    (re.compile(r"密码\s*[:：]?\s*(?!〔)[^\s?，,；;（）()]{2,60}"), f"密码{POINTER}"),
]

BAD_EMAIL = "bad@example.com"
GOOD_EMAIL = "demo@example.com"
PASSWORD_LIKE_USERNAME = "example-password"

# ---- C2. 文档里存在、图谱里缺失的条目 --------------------------------------
NEW_NODES = [
    {"id": "prov_SQLark", "kind": "provider", "name": "SQLark"},
    {"id": "sqlark", "kind": "account", "name": "SQLark", "platform": "SQLark"},
    {"id": "prov_Muse", "kind": "provider", "name": "Muse"},
    {"id": "muse", "kind": "account", "name": "Muse", "platform": "Muse"},
    {"id": "apple_oversea", "kind": "account", "name": "Apple 海外账户", "platform": "Apple"},
    {
        "id": "email_gmail_secondary",
        "kind": "identifier",
        "name": "Gmail(secondary)",
        "email": "demo2@example.com",
    },
]
NEW_RELATIONS = [
    ("you", "sqlark", "owns"),
    ("sqlark", "prov_SQLark", "belongs_to"),
    ("sqlark", "email_qq", "binds"),
    ("sqlark", "phone_180", "binds"),
    ("you", "muse", "owns"),
    ("muse", "prov_Muse", "belongs_to"),
    ("muse", "email_gmail", "binds"),
    ("you", "apple_oversea", "owns"),
    ("apple_oversea", "prov_Apple", "belongs_to"),
    ("apple_oversea", "email_gmail", "binds"),
    ("google_main", "email_gmail_secondary", "binds"),
]


def redact_name(value: str) -> str:
    out = value
    for pat, repl in NAME_RULES:
        out = pat.sub(repl, out)
    return re.sub(r"\s+", " ", out).strip()


def redact_text(value: str) -> str:
    out = value
    for pat, repl in TEXT_RULES:
        out = pat.sub(repl, out)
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
    data = store.export_all()
    nodes = {n["id"]: n for n in data["nodes"]}
    relations = data["relationships"]

    ident_email = {
        (n.get("email") or "").strip().lower(): n["id"]
        for n in data["nodes"]
        if n.get("kind") == "identifier" and (n.get("email") or "").strip()
    }
    linked = set()
    for r in relations:
        linked.add((r["source"], r["target"]))
        linked.add((r["target"], r["source"]))

    changes = []

    def push(node_id, field, old, new):
        if old != new:
            changes.append((node_id, field, old, new))

    # ---- A: 敏感信息 ----
    for node in data["nodes"]:
        if node.get("name"):
            new = redact_name(node["name"])
            if new != node["name"]:
                push(node["id"], "name", node["name"], new)
                node["name"] = new
        if node.get("notes"):
            new = redact_text(node["notes"])
            if new != node["notes"]:
                push(node["id"], "notes", node["notes"], new)
                node["notes"] = new

    # ---- B: 2736 邮箱 / 密码当用户名 ----
    for node in data["nodes"]:
        user = node.get("username") or ""
        if BAD_EMAIL in user:
            new = user.replace(BAD_EMAIL, GOOD_EMAIL)
            push(node["id"], "username", user, new)
            node["username"] = new
            user = new
        if user.strip() == PASSWORD_LIKE_USERNAME:
            push(node["id"], "username", user, "")
            node["username"] = ""
            user = ""

    # ---- B2: 同一邮箱既有标识节点、又抄在账号字段里 → 清掉字段（关系已存在）----
    for node in data["nodes"]:
        if node.get("kind") != "account":
            continue
        for field in ("email", "username"):
            value = (node.get(field) or "").strip()
            if not value:
                continue
            key = value.lower()
            ident = ident_email.get(key)
            if not ident or ident == node["id"]:
                continue
            if (node["id"], ident) not in linked:
                continue
            push(node["id"], field, node.get(field), "")
            node[field] = ""

    # ---- C1: 还原换行（放在脱敏之后，避免把指针文本再拆开）----
    for node in data["nodes"]:
        if node.get("notes"):
            new = restore_newlines(node["notes"])
            if new != node["notes"]:
                push(node["id"], "notes", node["notes"], new)
                node["notes"] = new

    # ---- C2: 补齐缺失条目 ----
    existing_ids = {n["id"] for n in data["nodes"]}
    add_nodes = [n for n in NEW_NODES if n["id"] not in existing_ids]
    existing_rel_keys = {(r["source"], r["target"], r["relation_type"]) for r in relations}
    add_rels = [r for r in NEW_RELATIONS if r not in existing_rel_keys]

    # ---- 输出 ----
    print(f"待修改字段: {len(changes)} 处")
    for node_id, field, old, new in changes:
        a = (old or "").replace("\n", "\\n")
        b = (new or "").replace("\n", "\\n")
        print(f"  {node_id:<20} {field:<9} {a[:56]!r} -> {b[:56]!r}")
    print(f"\n待新增节点: {len(add_nodes)} 个 -> {[n['id'] for n in add_nodes]}")
    print(f"待新增关系: {len(add_rels)} 条")

    if not args.apply:
        print("\n[dry-run] 没有写库。加 --apply 执行。")
        return

    for node_id, field, old, new in changes:
        store.update_node(node_id, {field: new})
    for node in add_nodes:
        store.upsert_node(node)
    for source, target, rtype in add_rels:
        store.upsert_relationship({
            "id": f"rel__{source}__{rtype}__{target}",
            "source": source,
            "target": target,
            "relation_type": rtype,
        })
    print(f"\n[applied] 更新 {len(changes)} 处，新增 {len(add_nodes)} 节点 / {len(add_rels)} 关系")
    print("库内统计:", store.stats())


if __name__ == "__main__":
    main()
