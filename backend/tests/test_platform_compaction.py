# -*- coding: utf-8 -*-
"""平台节点收敛规则测试（单账号平台不该在图上占两个点）。

运行方式（项目根目录）：
    $env:PYTHONPATH = "backend"
    python -m unittest discover -s backend/tests -p "test_*.py" -v
"""
import tempfile
import unittest
from pathlib import Path

from app.db.sqlite import SQLiteStore
from app.services.platform_compaction import compact, plan


def node(node_id, kind, name, **fields):
    base = {
        "id": node_id,
        "kind": kind,
        "name": name,
        "platform": None,
        "url": None,
        "notes": None,
    }
    base.update(fields)
    return base


def rel(source, target, relation_type):
    return {
        "id": f"rel__{source}__{relation_type}__{target}",
        "source": source,
        "target": target,
        "relation_type": relation_type,
        "label": relation_type,
    }


class TestPlan(unittest.TestCase):
    def assert_dropped(self, nodes, relationships, expected_ids):
        drop, promote = plan(nodes, relationships)
        self.assertEqual([item["provider"]["id"] for item in drop], expected_ids)
        self.assertEqual(promote, [])

    def test_single_account_platform_is_dropped(self):
        nodes = [
            node("you", "you", "YOU"),
            node("shark", "account", "鲨鱼记账", platform="鲨鱼记账"),
            node("prov_鲨鱼记账", "provider", "鲨鱼记账"),
        ]
        self.assert_dropped(nodes, [rel("shark", "prov_鲨鱼记账", "belongs_to")], ["prov_鲨鱼记账"])

    def test_platform_with_two_accounts_is_kept(self):
        nodes = [
            node("google_main", "account", "主号", platform="Google"),
            node("google_small", "account", "小号", platform="Google"),
            node("prov_Google", "provider", "Google"),
        ]
        self.assert_dropped(
            nodes,
            [
                rel("google_main", "prov_Google", "belongs_to"),
                rel("google_small", "prov_Google", "belongs_to"),
            ],
            [],
        )

    def test_platform_holding_own_url_is_kept(self):
        nodes = [
            node("acc", "account", "账号", platform="Elastic"),
            node("prov_Elastic", "provider", "Elastic", url="https://elastic.co"),
        ]
        self.assert_dropped(nodes, [rel("acc", "prov_Elastic", "belongs_to")], [])

    def test_platform_holding_own_notes_is_kept(self):
        nodes = [
            node("acc", "account", "账号", platform="Elastic"),
            node("prov_Elastic", "provider", "Elastic", notes="控制台在 xxx"),
        ]
        self.assert_dropped(nodes, [rel("acc", "prov_Elastic", "belongs_to")], [])

    def test_account_without_platform_keeps_its_platform_node(self):
        # 账号没写 platform：删掉平台节点就再也没地方显示它属于哪个平台
        nodes = [
            node("acc", "account", "账号"),
            node("prov_Elastic", "provider", "Elastic"),
        ]
        self.assert_dropped(nodes, [rel("acc", "prov_Elastic", "belongs_to")], [])

    def test_platform_acting_as_hub_is_kept(self):
        # 除了 belongs_to 还连着别的关系 → 它正在当枢纽，别猜，交给人看
        nodes = [
            node("acc", "account", "账号", platform="Telegram"),
            node("prov_Telegram", "provider", "Telegram"),
        ]
        self.assert_dropped(
            nodes,
            [
                rel("acc", "prov_Telegram", "belongs_to"),
                rel("prov_Telegram", "google_main", "login_by"),
            ],
            [],
        )

    def test_login_only_platform_becomes_account(self):
        nodes = [
            node("google_main", "account", "主号", platform="Google"),
            node("prov_X", "provider", "X"),
        ]
        drop, promote = plan(nodes, [rel("prov_X", "google_main", "login_by")])
        self.assertEqual(drop, [])
        self.assertEqual([item["provider"]["id"] for item in promote], ["prov_X"])


class TestCompact(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.store = SQLiteStore(str(Path(self._tmp.name) / "identity.sqlite3"))
        self.store.ensure_schema()

    def tearDown(self):
        self.store.close()
        self._tmp.cleanup()

    def test_compact_drops_and_promotes(self):
        for item in (
            {"id": "you", "kind": "you", "name": "YOU"},
            {"id": "shark", "kind": "account", "name": "鲨鱼记账", "platform": "鲨鱼记账"},
            {"id": "prov_鲨鱼记账", "kind": "provider", "name": "鲨鱼记账"},
            {"id": "google_main", "kind": "account", "name": "主号", "platform": "Google"},
            {"id": "google_small", "kind": "account", "name": "小号", "platform": "Google"},
            {"id": "prov_Google", "kind": "provider", "name": "Google"},
            {"id": "prov_X", "kind": "provider", "name": "X"},
        ):
            self.store.upsert_node(item)
        for item in (
            rel("you", "shark", "owns"),
            rel("shark", "prov_鲨鱼记账", "belongs_to"),
            rel("google_main", "prov_Google", "belongs_to"),
            rel("google_small", "prov_Google", "belongs_to"),
            rel("prov_X", "google_main", "login_by"),
        ):
            self.store.upsert_relationship(item)

        result = compact(self.store)
        self.assertEqual(result, {"dropped": 1, "promoted": 1})

        # 单账号平台节点没了，账号还在，且 platform 没丢
        self.assertIsNone(self.store.get_node("prov_鲨鱼记账"))
        self.assertEqual(self.store.get_node("shark")["platform"], "鲨鱼记账")
        # 多账号平台节点保留
        self.assertIsNotNone(self.store.get_node("prov_Google"))
        # 登录型平台节点改判成账号，并补上 platform
        promoted = self.store.get_node("prov_X")
        self.assertEqual(promoted["kind"], "account")
        self.assertEqual(promoted["platform"], "X")
        # 关系随节点级联删除，不留悬空边
        self.assertEqual(self.store.stats(), {"nodes": 6, "relationships": 4})

    def test_compact_is_idempotent(self):
        self.store.upsert_node({"id": "acc", "kind": "account", "name": "账号", "platform": "Elastic"})
        self.store.upsert_node({"id": "prov", "kind": "provider", "name": "Elastic"})
        self.store.upsert_relationship(rel("acc", "prov", "belongs_to"))
        self.assertEqual(compact(self.store)["dropped"], 1)
        self.assertEqual(compact(self.store), {"dropped": 0, "promoted": 0})


if __name__ == "__main__":
    unittest.main()
