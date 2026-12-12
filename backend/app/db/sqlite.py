"""SQLite 存储实现（替代 Neo4j，零守护进程、单文件、可进 CI）。

与 GraphStore 接口（app/db/base.py）一致，前端 API 契约不变：

- 两张表 `nodes` / `rels`；`rels` 的外键 `ON DELETE CASCADE` 直接实现
  Neo4j `DETACH DELETE` 的「删节点连带删关系」语义；
- `tags` / `extra` 以 JSON 文本落库，读出统一解码为 list / dict
  （与 `/api/export/json` 的表示一致，避免"数组变字符串"的展示变形）；
- 每次操作独立连接（SQLite 打开成本微秒级，天然线程安全，适配 FastAPI
  的线程池执行模型）；写操作用 `BEGIN IMMEDIATE`，避免 WAL 下的锁升级死锁；
- 动态 `SET` 子句只接受列名白名单，杜绝标识符注入（旧实现是 f-string 拼字段名）。
"""
from __future__ import annotations

import json
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional

from app.config import get_settings

NODE_COLUMNS = (
    "id",
    "kind",
    "name",
    "display_name",
    "platform",
    "username",
    "nickname",
    "email",
    "phone",
    "uid",
    "url",
    "status",
    "notes",
    "tags",
    "extra",
)

RELATIONSHIP_COLUMNS = (
    "id",
    "source",
    "target",
    "relation_type",
    "label",
    "status",
    "notes",
    "extra",
)

# PATCH 允许改的字段：id 是主键；关系的端点由 id 派生（rel__src__type__tgt），
# 不允许原地改指向，否则 id 与语义脱节（旧实现会把它写成同名的属性，静默出错）。
_UPDATABLE_NODE_FIELDS = frozenset(NODE_COLUMNS) - {"id"}
_UPDATABLE_RELATIONSHIP_FIELDS = frozenset(RELATIONSHIP_COLUMNS) - {"id", "source", "target"}

_SCHEMA = """
CREATE TABLE IF NOT EXISTS nodes (
    id            TEXT PRIMARY KEY,
    kind          TEXT NOT NULL,
    name          TEXT NOT NULL,
    display_name  TEXT,
    platform      TEXT,
    username      TEXT,
    nickname      TEXT,
    email         TEXT,
    phone         TEXT,
    uid           TEXT,
    url           TEXT,
    status        TEXT,
    notes         TEXT,
    tags          TEXT NOT NULL DEFAULT '[]',
    extra         TEXT NOT NULL DEFAULT '{}',
    created_at    INTEGER NOT NULL DEFAULT 0,
    updated_at    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS rels (
    id             TEXT PRIMARY KEY,
    source         TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
    target         TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
    relation_type  TEXT NOT NULL,
    label          TEXT,
    status         TEXT,
    notes          TEXT,
    extra          TEXT NOT NULL DEFAULT '{}',
    created_at     INTEGER NOT NULL DEFAULT 0,
    updated_at     INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS ix_nodes_kind ON nodes(kind);
CREATE INDEX IF NOT EXISTS ix_nodes_name ON nodes(name);
CREATE INDEX IF NOT EXISTS ix_rels_source ON rels(source);
CREATE INDEX IF NOT EXISTS ix_rels_target ON rels(target);
"""

# 无向邻域：从起点出发 1..depth 跳可达节点及其最短距离。
# Neo4j 用 `MATCH p=(start)-[:LINK*1..depth]-(other)`，这里用等价递归 CTE。
_WALK_SQL = """
WITH RECURSIVE walk(id, d) AS (
    SELECT :start, 0
    UNION
    SELECT CASE WHEN r.source = walk.id THEN r.target ELSE r.source END, walk.d + 1
    FROM walk JOIN rels r ON r.source = walk.id OR r.target = walk.id
    WHERE walk.d < :depth
)
SELECT id, MIN(d) AS d FROM walk GROUP BY id
"""


def _now_ms() -> int:
    return int(time.time() * 1000)


def _as_list(value: Any) -> List[Any]:
    """DG 的 tags 可能是 list，也可能（CSV/旧数据）是 '|' 分隔串或 JSON 串。"""
    if value is None or value == "":
        return []
    if isinstance(value, (list, tuple, set)):
        return [str(item) for item in value]
    if isinstance(value, str):
        text = value.strip()
        if text.startswith("["):
            try:
                parsed = json.loads(text)
                if isinstance(parsed, list):
                    return [str(item) for item in parsed]
            except (ValueError, TypeError):
                pass
        return [item.strip() for item in text.split("|") if item.strip()]
    return [str(value)]


def _as_dict(value: Any) -> Dict[str, Any]:
    if isinstance(value, dict):
        return value
    if isinstance(value, str) and value.strip().startswith("{"):
        try:
            parsed = json.loads(value)
            if isinstance(parsed, dict):
                return parsed
        except (ValueError, TypeError):
            pass
    return {}


def _dump_list(value: Any) -> str:
    return json.dumps(_as_list(value), ensure_ascii=False)


def _dump_dict(value: Any) -> str:
    return json.dumps(_as_dict(value), ensure_ascii=False)


def _like_escape(text: str) -> str:
    """LIKE 里 % / _ 是通配符；Neo4j 的 CONTAINS 是字面量，这里对齐。"""
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


class SQLiteStore:
    """GraphStore 的 SQLite 适配器。"""

    def __init__(self, path: Optional[str] = None) -> None:
        self.path = str(path or get_settings().sqlite_path)
        parent = Path(self.path).expanduser().parent
        if str(parent) not in ("", "."):
            parent.mkdir(parents=True, exist_ok=True)

    # -- 连接管理 -----------------------------------------------------------
    def close(self) -> None:
        # 每次操作独立连接，无常驻句柄，无需释放
        return None

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        # isolation_level=None：关掉 Python 的隐式事务，让 BEGIN IMMEDIATE 可控
        conn = sqlite3.connect(self.path, timeout=10.0, isolation_level=None)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        try:
            yield conn
        finally:
            conn.close()

    @contextmanager
    def _write(self) -> Iterator[sqlite3.Connection]:
        with self._connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            try:
                yield conn
            except Exception:
                conn.rollback()
                raise
            else:
                conn.commit()

    def ensure_schema(self) -> None:
        with self._connect() as conn:
            conn.execute("PRAGMA journal_mode = WAL")
            conn.executescript(_SCHEMA)

    # -- 行 ↔ dict ----------------------------------------------------------
    @staticmethod
    def _to_node(row: sqlite3.Row) -> Dict[str, Any]:
        node = dict(row)
        node["tags"] = _as_list(node.get("tags"))
        node["extra"] = _as_dict(node.get("extra"))
        return node

    @staticmethod
    def _to_relationship(row: sqlite3.Row) -> Dict[str, Any]:
        rel = dict(row)
        rel["extra"] = _as_dict(rel.get("extra"))
        return rel

    # -- 节点 ---------------------------------------------------------------
    @staticmethod
    def _encode_node(payload: Dict[str, Any]) -> Dict[str, Any]:
        node: Dict[str, Any] = {column: payload.get(column) for column in NODE_COLUMNS}
        for required in ("id", "kind", "name"):
            if not str(node.get(required) or "").strip():
                raise ValueError(f"节点缺少必填字段 {required}：{payload.get('id') or payload}")
        node["id"] = str(node["id"]).strip()
        node["kind"] = str(node["kind"]).strip().lower()
        node["name"] = str(node["name"]).strip()
        node["tags"] = _dump_list(node.get("tags"))
        node["extra"] = _dump_dict(node.get("extra"))
        return node

    def upsert_node(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        node = self._encode_node(payload)
        columns = ",".join(NODE_COLUMNS)
        placeholders = ",".join("?" * len(NODE_COLUMNS))
        updates = ",".join(
            f"{column} = excluded.{column}" for column in NODE_COLUMNS if column != "id"
        )
        now = _now_ms()
        with self._write() as conn:
            conn.execute(
                f"INSERT INTO nodes ({columns}, created_at, updated_at) "
                f"VALUES ({placeholders}, ?, ?) "
                f"ON CONFLICT(id) DO UPDATE SET {updates}, updated_at = excluded.updated_at",
                [node[column] for column in NODE_COLUMNS] + [now, now],
            )
            row = conn.execute("SELECT * FROM nodes WHERE id = ?", (node["id"],)).fetchone()
        return self._to_node(row) if row else node

    def update_node(self, node_id: str, payload: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if not payload:
            return self.get_node(node_id)
        unknown = set(payload) - _UPDATABLE_NODE_FIELDS
        if unknown:
            raise ValueError(f"不可更新的节点字段：{sorted(unknown)}")
        data = dict(payload)
        if "tags" in data:
            data["tags"] = _dump_list(data["tags"])
        if "extra" in data:
            data["extra"] = _dump_dict(data["extra"])
        assignments = ", ".join(f"{column} = ?" for column in data)
        with self._write() as conn:
            cursor = conn.execute(
                f"UPDATE nodes SET {assignments}, updated_at = ? WHERE id = ?",
                [*data.values(), _now_ms(), node_id],
            )
            if cursor.rowcount == 0:
                return None
            row = conn.execute("SELECT * FROM nodes WHERE id = ?", (node_id,)).fetchone()
        return self._to_node(row) if row else None

    def delete_node(self, node_id: str) -> int:
        with self._write() as conn:
            cursor = conn.execute("DELETE FROM nodes WHERE id = ?", (node_id,))
            return int(cursor.rowcount or 0)

    def get_node(self, node_id: str) -> Optional[Dict[str, Any]]:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM nodes WHERE id = ?", (node_id,)).fetchone()
        return self._to_node(row) if row else None

    def search_nodes(self, query: str) -> List[Dict[str, Any]]:
        term = str(query or "").strip()
        if not term:
            return []
        pattern = f"%{_like_escape(term.lower())}%"
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT * FROM nodes
                WHERE lower(coalesce(id, ''))           LIKE ? ESCAPE '\\'
                   OR lower(coalesce(name, ''))         LIKE ? ESCAPE '\\'
                   OR lower(coalesce(display_name, '')) LIKE ? ESCAPE '\\'
                   OR lower(coalesce(username, ''))     LIKE ? ESCAPE '\\'
                   OR lower(coalesce(email, ''))        LIKE ? ESCAPE '\\'
                   OR lower(coalesce(phone, ''))        LIKE ? ESCAPE '\\'
                   OR lower(coalesce(platform, ''))     LIKE ? ESCAPE '\\'
                ORDER BY CASE
                           WHEN lower(id) = lower(?) THEN 0
                           WHEN instr(name, ?) > 0 THEN 1
                           ELSE 2
                         END,
                         name
                LIMIT 50
                """,
                (pattern,) * 7 + (term, term),
            ).fetchall()
        return [self._to_node(row) for row in rows]

    # -- 关系 ---------------------------------------------------------------
    def upsert_relationship(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        rel: Dict[str, Any] = {column: payload.get(column) for column in RELATIONSHIP_COLUMNS}
        for required in ("id", "source", "target", "relation_type"):
            if not str(rel.get(required) or "").strip():
                raise ValueError(f"关系缺少必填字段 {required}：{payload.get('id') or payload}")
        rel["id"] = str(rel["id"]).strip()
        rel["relation_type"] = str(rel["relation_type"]).strip().lower()
        rel["label"] = rel.get("label") or rel["relation_type"]
        rel["extra"] = _dump_dict(rel.get("extra"))

        with self._write() as conn:
            existing = conn.execute(
                "SELECT source, target FROM rels WHERE id = ?", (rel["id"],)
            ).fetchone()
            if existing is not None:
                # 端点由 id 派生，视为不可变；同一 id 换端点视为调用方错误
                if (existing["source"], existing["target"]) != (rel["source"], rel["target"]):
                    raise ValueError(
                        f"关系 {rel['id']} 的端点与已有记录不一致"
                        f"（{existing['source']}->{existing['target']}）"
                    )
            missing = [
                node_id
                for node_id in (rel["source"], rel["target"])
                if conn.execute("SELECT 1 FROM nodes WHERE id = ?", (node_id,)).fetchone() is None
            ]
            if missing:
                raise ValueError(f"关系端点不存在：{missing}")

            conn.execute(
                """
                INSERT INTO rels (id, source, target, relation_type, label, status, notes, extra,
                                  created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    relation_type = excluded.relation_type,
                    label         = excluded.label,
                    status        = excluded.status,
                    notes         = excluded.notes,
                    extra         = excluded.extra,
                    updated_at    = excluded.updated_at
                """,
                (
                    rel["id"],
                    rel["source"],
                    rel["target"],
                    rel["relation_type"],
                    rel["label"],
                    rel.get("status"),
                    rel.get("notes"),
                    rel["extra"],
                    _now_ms(),
                    _now_ms(),
                ),
            )
            row = conn.execute("SELECT * FROM rels WHERE id = ?", (rel["id"],)).fetchone()
        return self._to_relationship(row) if row else rel

    def update_relationship(
        self, relationship_id: str, payload: Dict[str, Any]
    ) -> Optional[Dict[str, Any]]:
        if not payload:
            with self._connect() as conn:
                row = conn.execute("SELECT * FROM rels WHERE id = ?", (relationship_id,)).fetchone()
            return self._to_relationship(row) if row else None

        endpoints = set(payload) & {"source", "target"}
        if endpoints:
            raise ValueError(
                f"关系端点不可修改（收到 {sorted(endpoints)}）；请删除后重新创建关系"
            )
        unknown = set(payload) - _UPDATABLE_RELATIONSHIP_FIELDS
        if unknown:
            raise ValueError(f"不可更新的关系字段：{sorted(unknown)}")

        data = dict(payload)
        if "extra" in data:
            data["extra"] = _dump_dict(data["extra"])
        assignments = ", ".join(f"{column} = ?" for column in data)
        with self._write() as conn:
            cursor = conn.execute(
                f"UPDATE rels SET {assignments}, updated_at = ? WHERE id = ?",
                [*data.values(), _now_ms(), relationship_id],
            )
            if cursor.rowcount == 0:
                return None
            row = conn.execute("SELECT * FROM rels WHERE id = ?", (relationship_id,)).fetchone()
        return self._to_relationship(row) if row else None

    def delete_relationship(self, relationship_id: str) -> int:
        with self._write() as conn:
            cursor = conn.execute("DELETE FROM rels WHERE id = ?", (relationship_id,))
            return int(cursor.rowcount or 0)

    # -- 读模型 -------------------------------------------------------------
    def overview(self, limit: int = 500) -> Dict[str, List[Dict[str, Any]]]:
        limit = max(1, int(limit))
        with self._connect() as conn:
            # 与旧实现的关键差异：节点全量返回（含孤立节点）。
            # Neo4j 版只返回"有出边"的节点，导致新建/导入的无关系节点刷新后从图上消失。
            node_rows = conn.execute("SELECT * FROM nodes ORDER BY id").fetchall()
            rel_rows = conn.execute(
                "SELECT * FROM rels ORDER BY created_at, id LIMIT ?", (limit,)
            ).fetchall()
        return {
            "nodes": [self._to_node(row) for row in node_rows],
            "relationships": [self._to_relationship(row) for row in rel_rows],
        }

    def export_all(self) -> Dict[str, List[Dict[str, Any]]]:
        with self._connect() as conn:
            node_rows = conn.execute("SELECT * FROM nodes ORDER BY id").fetchall()
            rel_rows = conn.execute("SELECT * FROM rels ORDER BY id").fetchall()

        nodes: List[Dict[str, Any]] = []
        for row in node_rows:
            node = self._to_node(row)
            nodes.append({column: node[column] for column in NODE_COLUMNS})

        relationships: List[Dict[str, Any]] = []
        for row in rel_rows:
            rel = self._to_relationship(row)
            relationships.append({column: rel[column] for column in RELATIONSHIP_COLUMNS})

        return {"nodes": nodes, "relationships": relationships}

    def neighbors(self, node_id: str, depth: int = 1) -> Dict[str, List[Dict[str, Any]]]:
        depth = max(1, min(int(depth), 3))
        with self._connect() as conn:
            if conn.execute("SELECT 1 FROM nodes WHERE id = ?", (node_id,)).fetchone() is None:
                return {"nodes": [], "relationships": []}

            distances = {
                row["id"]: row["d"]
                for row in conn.execute(_WALK_SQL, {"start": node_id, "depth": depth})
            }
            # Neo4j 收集的是"长度 1..depth 的路径上的关系" = 距起点 < depth 的节点所连的边
            inner = [identifier for identifier, distance in distances.items() if distance < depth]
            if not inner:
                return {"nodes": [], "relationships": []}

            marks = ",".join("?" * len(inner))
            rel_rows = conn.execute(
                f"SELECT * FROM rels WHERE source IN ({marks}) OR target IN ({marks})",
                [*inner, *inner],
            ).fetchall()
            node_ids = list(distances)
            node_marks = ",".join("?" * len(node_ids))
            node_rows = conn.execute(
                f"SELECT * FROM nodes WHERE id IN ({node_marks})", node_ids
            ).fetchall()

        return {
            "nodes": [self._to_node(row) for row in node_rows],
            "relationships": [self._to_relationship(row) for row in rel_rows],
        }

    def stats(self) -> Dict[str, int]:
        with self._connect() as conn:
            nodes = conn.execute("SELECT COUNT(*) AS n FROM nodes").fetchone()["n"]
            relationships = conn.execute("SELECT COUNT(*) AS n FROM rels").fetchone()["n"]
        return {"nodes": int(nodes), "relationships": int(relationships)}
