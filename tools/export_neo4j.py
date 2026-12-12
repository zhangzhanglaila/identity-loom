"""一次性工具：把旧 Neo4j 图导出成导入接口兼容的 JSON（迁移用）。

背景：`data/private/graph.json` 只是某个时间点的快照，而 Neo4j 库里的数据
可能更新（例如本项目从 Docker+Neo4j 切到 SQLite 之前，库里已积累若干改动）。
本脚本用旧的 neo4j 驱动把库里的当前状态导出来，保证迁移不丢数据。

依赖（刻意不放进 requirements.txt，只有迁移时才需要）：
    pip install neo4j==5.23.1

用法：
    python tools/export_neo4j.py --out data/private/from-neo4j.json

拿到 JSON 后两种导入方式：
    1) 空库首次启动会自动读取 data/private/*.json 做种子；
    2) 直接放进 data/private/ 后在界面里用「导入/导出 → 文件导入」。
"""
import argparse
import json
import os
from pathlib import Path

NODE_FIELDS = (
    "id", "kind", "name", "display_name", "platform", "username", "nickname",
    "email", "phone", "uid", "url", "status", "notes", "tags",
)


def _decode_extra(value):
    if isinstance(value, str):
        try:
            return json.loads(value)
        except (ValueError, TypeError):
            return value
    return value if value is not None else {}


def export(uri: str, user: str, password: str, database: str) -> dict:
    from neo4j import GraphDatabase

    driver = GraphDatabase.driver(uri, auth=(user, password))
    try:
        with driver.session(database=database) as session:
            nodes = []
            for row in session.run("MATCH (n:GraphNode) RETURN n"):
                props = dict(row["n"])
                node = {key: props.get(key) for key in NODE_FIELDS}
                node["tags"] = props.get("tags") or []
                node["extra"] = _decode_extra(props.get("extra"))
                nodes.append(node)

            relationships = []
            used_ids = set()
            for row in session.run(
                "MATCH (a:GraphNode)-[r:LINK]->(b:GraphNode) RETURN a, r, b"
            ):
                a, r, b = dict(row["a"]), dict(row["r"]), dict(row["b"])
                rel_id = r.get("id")
                if not rel_id:
                    # 早期直接用 Cypher 建的关系可能没有 id，补一个确定性 id
                    base = f"rel__{a.get('id')}__{r.get('relation_type')}__{b.get('id')}"
                    rel_id, suffix = base, 2
                    while rel_id in used_ids:
                        rel_id = f"{base}__{suffix}"
                        suffix += 1
                used_ids.add(rel_id)
                relationships.append({
                    "id": rel_id,
                    "source": a.get("id"),
                    "target": b.get("id"),
                    "relation_type": r.get("relation_type"),
                    "label": r.get("label"),
                    "status": r.get("status"),
                    "notes": r.get("notes"),
                    "extra": _decode_extra(r.get("extra")),
                })
        return {"nodes": nodes, "relationships": relationships}
    finally:
        driver.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="导出旧 Neo4j 数据为 JSON")
    parser.add_argument("--uri", default=os.getenv("NEO4J_URI", "bolt://localhost:7687"))
    parser.add_argument("--user", default=os.getenv("NEO4J_USER", "neo4j"))
    parser.add_argument("--password", default=os.getenv("NEO4J_PASSWORD", "identityweb"))
    parser.add_argument("--database", default=os.getenv("NEO4J_DATABASE", "neo4j"))
    parser.add_argument("--out", default="data/private/from-neo4j.json")
    args = parser.parse_args()

    try:
        data = export(args.uri, args.user, args.password, args.database)
    except ModuleNotFoundError:
        raise SystemExit("缺少旧驱动：请先执行  pip install neo4j==5.23.1")
    except Exception as exc:  # 连接失败等
        raise SystemExit(f"导出失败：{exc}")

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"已导出 {len(data['nodes'])} 个节点 / {len(data['relationships'])} 条关系 -> {out}")


if __name__ == "__main__":
    main()
