"""SQLiteStore（GraphStore 的 SQLite 适配器）单元测试。

用临时文件库，不依赖任何外部服务 —— 这正是换掉 Neo4j 的核心收益：
存储层（以及全部 Cypher 语义）终于能进 CI，而不是只能靠 FakeStore 假装。

运行方式（项目根目录）：
    $env:PYTHONPATH = "backend"
    python -m unittest discover -s backend/tests -p "test_*.py" -v
"""
import tempfile
import unittest
from pathlib import Path

from app.db.sqlite import SQLiteStore


class SQLiteStoreTestCase(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.path = str(Path(self._tmp.name) / "identity.sqlite3")
        self.store = SQLiteStore(self.path)
        self.store.ensure_schema()

    def tearDown(self):
        self.store.close()
        self._tmp.cleanup()

    # -- helpers ------------------------------------------------------------
    def make_node(self, node_id="acc_1", **overrides):
        node = {
            "id": node_id,
            "kind": "account",
            "name": "账号 " + node_id,
            "platform": "Google",
            "tags": ["工作", "备用"],
            "extra": {"llm_extracted": True},
        }
        node.update(overrides)
        return node

    def seed_chain(self):
        """you --owns--> acc --belongs_to--> prov"""
        self.store.upsert_node({"id": "you", "kind": "you", "name": "YOU"})
        self.store.upsert_node(self.make_node("acc", name="主账号"))
        self.store.upsert_node({"id": "prov", "kind": "provider", "name": "Google"})
        self.store.upsert_relationship(
            {"id": "r_owns", "source": "you", "target": "acc", "relation_type": "owns"}
        )
        self.store.upsert_relationship(
            {"id": "r_belongs", "source": "acc", "target": "prov", "relation_type": "belongs_to"}
        )

    # -- 节点 ---------------------------------------------------------------
    def test_upsert_roundtrips_tags_and_extra_as_structured_values(self):
        self.store.upsert_node(self.make_node())
        node = self.store.get_node("acc_1")
        self.assertEqual(node["tags"], ["工作", "备用"])          # 必须是数组
        self.assertEqual(node["extra"], {"llm_extracted": True})  # 必须是对象
        self.assertEqual(node["platform"], "Google")
        self.assertIn("created_at", node)

    def test_upsert_is_idempotent_and_keeps_created_at(self):
        first = self.store.upsert_node(self.make_node())
        second = self.store.upsert_node(self.make_node(name="改名了"))
        self.assertEqual(second["name"], "改名了")
        self.assertEqual(first["created_at"], second["created_at"])
        self.assertGreaterEqual(second["updated_at"], first["updated_at"])
        self.assertEqual(self.store.stats()["nodes"], 1)

    def test_upsert_rejects_node_without_required_fields(self):
        with self.assertRaises(ValueError):
            self.store.upsert_node({"id": "", "kind": "account", "name": "x"})
        with self.assertRaises(ValueError):
            self.store.upsert_node({"id": "x", "kind": "", "name": "x"})

    def test_update_is_partial_and_keeps_other_fields(self):
        self.store.upsert_node(self.make_node())
        updated = self.store.update_node("acc_1", {"notes": "改备注"})
        self.assertEqual(updated["notes"], "改备注")
        self.assertEqual(updated["platform"], "Google")  # 未传的字段不丢

    def test_update_with_empty_string_clears_field(self):
        # 前端内联编辑用 "" 表示清空；PATCH 的 exclude_none 会丢掉 null，所以必须支持 ""
        self.store.upsert_node(self.make_node())
        updated = self.store.update_node("acc_1", {"phone": ""})
        self.assertEqual(updated["phone"], "")

    def test_update_rejects_unknown_field(self):
        self.store.upsert_node(self.make_node())
        with self.assertRaises(ValueError):
            self.store.update_node("acc_1", {"not_a_column": "x"})
        with self.assertRaises(ValueError):
            self.store.update_node("acc_1", {"id": "renamed"})  # 主键不可改

    def test_update_missing_node_returns_none(self):
        self.assertIsNone(self.store.update_node("nope", {"notes": "x"}))

    def test_delete_node_cascades_relationships(self):
        self.seed_chain()
        self.assertEqual(self.store.stats()["relationships"], 2)
        self.assertEqual(self.store.delete_node("acc"), 1)
        self.assertEqual(self.store.stats()["nodes"], 2)
        # DETACH DELETE 语义：挂在 acc 上的两条边都被级联删掉
        self.assertEqual(self.store.stats()["relationships"], 0)

    def test_delete_missing_node_returns_zero(self):
        self.assertEqual(self.store.delete_node("nope"), 0)

    # -- 关系 ---------------------------------------------------------------
    def test_relationship_requires_existing_endpoints(self):
        self.store.upsert_node({"id": "you", "kind": "you", "name": "YOU"})
        with self.assertRaises(ValueError):
            self.store.upsert_relationship(
                {"id": "r1", "source": "you", "target": "ghost", "relation_type": "owns"}
            )
        self.assertEqual(self.store.stats()["relationships"], 0)

    def test_relationship_endpoints_are_immutable(self):
        self.seed_chain()
        with self.assertRaises(ValueError):
            self.store.upsert_relationship(
                {"id": "r_owns", "source": "acc", "target": "you", "relation_type": "owns"}
            )

    def test_update_relationship_rejects_endpoint_change(self):
        # 旧实现在这里会把 source/target 写成边上的同名属性（边没动），属于静默错误
        self.seed_chain()
        with self.assertRaises(ValueError):
            self.store.update_relationship("r_owns", {"source": "acc"})

    def test_update_relationship_notes(self):
        self.seed_chain()
        updated = self.store.update_relationship("r_owns", {"notes": "主账号"})
        self.assertEqual(updated["notes"], "主账号")
        self.assertEqual(updated["source"], "you")
        self.assertEqual(updated["target"], "acc")

    def test_upsert_relationship_defaults_label_to_relation_type(self):
        self.seed_chain()
        rel = self.store.update_relationship("r_owns", {})
        self.assertEqual(rel["label"], "owns")

    def test_delete_relationship(self):
        self.seed_chain()
        self.assertEqual(self.store.delete_relationship("r_owns"), 1)
        self.assertEqual(self.store.delete_relationship("r_owns"), 0)
        self.assertEqual(self.store.stats()["relationships"], 1)

    # -- 读模型 -------------------------------------------------------------
    def test_overview_includes_isolated_nodes(self):
        # 旧 Neo4j 实现只返回"有边"的节点，新建节点刷新后从图上消失
        self.seed_chain()
        self.store.upsert_node({"id": "lonely", "kind": "account", "name": "孤立节点"})
        overview = self.store.overview(limit=1000)
        ids = {node["id"] for node in overview["nodes"]}
        self.assertIn("lonely", ids)
        self.assertEqual(ids, {"you", "acc", "prov", "lonely"})
        self.assertEqual(len(overview["relationships"]), 2)

    def test_overview_limit_only_caps_relationships(self):
        self.seed_chain()
        overview = self.store.overview(limit=1)
        self.assertEqual(len(overview["relationships"]), 1)
        self.assertEqual(len(overview["nodes"]), 3)

    def test_overview_relationship_shape(self):
        self.seed_chain()
        rel = self.store.overview(limit=10)["relationships"][0]
        for key in ("id", "source", "target", "relation_type", "label", "status", "notes", "extra"):
            self.assertIn(key, rel)
        self.assertIsInstance(rel["extra"], dict)

    def test_neighbors_depth_one_returns_direct_edges_only(self):
        self.seed_chain()
        result = self.store.neighbors("you", 1)
        self.assertEqual({node["id"] for node in result["nodes"]}, {"you", "acc"})
        self.assertEqual([rel["id"] for rel in result["relationships"]], ["r_owns"])

    def test_neighbors_depth_two_walks_one_more_hop(self):
        self.seed_chain()
        result = self.store.neighbors("you", 2)
        self.assertEqual({node["id"] for node in result["nodes"]}, {"you", "acc", "prov"})
        self.assertEqual({rel["id"] for rel in result["relationships"]}, {"r_owns", "r_belongs"})

    def test_neighbors_is_undirected(self):
        self.seed_chain()
        result = self.store.neighbors("acc", 1)
        self.assertEqual({node["id"] for node in result["nodes"]}, {"you", "acc", "prov"})
        self.assertEqual(len(result["relationships"]), 2)

    def test_neighbors_unknown_node_returns_empty(self):
        self.seed_chain()
        self.assertEqual(self.store.neighbors("nope", 1), {"nodes": [], "relationships": []})

    def test_neighbors_depth_is_clamped(self):
        self.seed_chain()
        # depth 超过 3 会被夹到 3，不抛异常
        self.assertEqual(len(self.store.neighbors("you", 99)["nodes"]), 3)

    def test_search_is_case_insensitive(self):
        self.store.upsert_node({"id": "prov_google", "kind": "provider", "name": "Google"})
        self.assertEqual(len(self.store.search_nodes("google")), 1)
        self.assertEqual(len(self.store.search_nodes("GOOGLE")), 1)

    def test_search_prioritises_exact_id(self):
        self.store.upsert_node({"id": "qq", "kind": "provider", "name": "QQ"})
        self.store.upsert_node({"id": "qq_mail", "kind": "identifier", "name": "QQ邮箱"})
        results = self.store.search_nodes("qq")
        self.assertEqual(results[0]["id"], "qq")

    def test_search_treats_sql_wildcards_as_literals(self):
        # Neo4j 的 CONTAINS 是字面量；LIKE 的 % 必须转义，否则 "100%" 会匹配一切
        self.store.upsert_node({"id": "a", "kind": "account", "name": "100% 折扣"})
        self.store.upsert_node({"id": "b", "kind": "account", "name": "100x 折扣"})
        hits = self.store.search_nodes("100%")
        self.assertEqual([node["id"] for node in hits], ["a"])

    def test_search_empty_query_returns_nothing(self):
        self.seed_chain()
        self.assertEqual(self.store.search_nodes("   "), [])

    def test_export_all_shape_is_import_compatible(self):
        self.seed_chain()
        data = self.store.export_all()
        self.assertEqual(len(data["nodes"]), 3)
        self.assertEqual(len(data["relationships"]), 2)
        node = next(n for n in data["nodes"] if n["id"] == "acc")
        self.assertIsInstance(node["tags"], list)
        self.assertIsInstance(node["extra"], dict)
        self.assertNotIn("created_at", node)  # 导出字段与导入接口对齐
        rel = data["relationships"][0]
        self.assertEqual(
            set(rel),
            {"id", "source", "target", "relation_type", "label", "status", "notes", "extra"},
        )

    def test_export_export_into_fresh_store_roundtrips(self):
        self.seed_chain()
        data = self.store.export_all()

        other_path = str(Path(self._tmp.name) / "restored.sqlite3")
        restored = SQLiteStore(other_path)
        restored.ensure_schema()
        try:
            for node in data["nodes"]:
                restored.upsert_node(node)
            for rel in data["relationships"]:
                restored.upsert_relationship(rel)
            self.assertEqual(restored.stats(), self.store.stats())
            self.assertEqual(restored.get_node("acc")["tags"], ["工作", "备用"])
        finally:
            restored.close()

    def test_stats_counts(self):
        self.seed_chain()
        self.assertEqual(self.store.stats(), {"nodes": 3, "relationships": 2})

    def test_schema_is_idempotent(self):
        self.seed_chain()
        self.store.ensure_schema()  # 重复调用不应丢数据
        self.assertEqual(self.store.stats(), {"nodes": 3, "relationships": 2})


if __name__ == "__main__":
    unittest.main(verbosity=2)
