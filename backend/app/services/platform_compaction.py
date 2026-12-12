# -*- coding: utf-8 -*-
"""平台节点收敛：provider 只在挂了 2 个以上账号时才值得存在。

数据模型约定
------------
- `account`：我在某平台的那个号（用户名、绑定、登录方式都挂在它身上）。
- `provider`：平台本身。它只在"一个平台下有多个号"时才是真节点——那时它是
  平台层的枢纽（Google → 主号 + 小号）；否则它就只是账号的一张贴纸：同名、
  同图标、没有任何自己的信息，于是同一件事在图上占两个点。

因此这里做两件事（都不改字段内容）：
1. **收掉多余平台**：只被 1 个账号 belongs_to、自身又没有 url/notes 的 provider
   直接删掉；账号保留（`platform` 字段已写明属于哪个平台，图标/名称不变）。
2. **收编只有登录关系的平台**：只连了一条 `login_by`（平台 ← 用某账号登录）、
   没有任何账号的 provider，描述的其实是我在该平台的号，把 kind 改成 account，
   关系就自然变成"账号 A 用账号 B 登录"，与 ChatGPT 那种写法一致。

两个入口共用同一套规则：
- `compact(store)`：写库（自然语言导入确认后自动调用，避免又长出多余平台节点）；
- `plan(nodes, relationships)`：纯函数预览，`tools/merge_single_account_providers.py` 用它。
"""
from typing import Any, Dict, List, Tuple

# 平台自己带着信息时就值得单独留一个节点（官网、平台级备注）
_INFO_FIELDS = ("url", "notes")


def _has_own_info(node: Dict[str, Any]) -> bool:
    return any(str(node.get(field) or "").strip() for field in _INFO_FIELDS)


def _incident(relationships: List[Dict[str, Any]]) -> Dict[str, List[Dict[str, Any]]]:
    """节点 id → 与它相连的关系（自环只记一次）。"""
    table: Dict[str, List[Dict[str, Any]]] = {}
    for rel in relationships:
        table.setdefault(rel["source"], []).append(rel)
        if rel["target"] != rel["source"]:
            table.setdefault(rel["target"], []).append(rel)
    return table


def plan(
    nodes: List[Dict[str, Any]],
    relationships: List[Dict[str, Any]],
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """算出该删 / 该改判的平台节点，不写库。

    返回 `(drop, promote)`：
    - `drop`：`{"provider": 节点, "account": 账号}`，平台节点多余，应删除；
    - `promote`：同上，平台节点其实是"我在该平台的号"，kind 应改成 account。

    只处理"只连着一条关系"的平台节点：连着两条以上的说明它正在当枢纽
    （或者关系本身有问题），一律不动，交给人看。
    """
    by_id = {node["id"]: node for node in nodes}
    incident = _incident(relationships)
    drop: List[Dict[str, Any]] = []
    promote: List[Dict[str, Any]] = []

    for node in nodes:
        if node.get("kind") != "provider" or _has_own_info(node):
            continue
        edges = incident.get(node["id"], [])
        if len(edges) != 1:
            continue
        edge = edges[0]
        is_target = edge["target"] == node["id"]
        other = by_id.get(edge["source"] if is_target else edge["target"])
        if not other or other.get("kind") != "account":
            continue
        if edge["relation_type"] == "belongs_to" and is_target:
            # 平台下唯一的那条 belongs_to：账号自己已经写明 platform，删掉不丢信息
            if str(other.get("platform") or "").strip():
                drop.append({"provider": node, "account": other})
        elif edge["relation_type"] == "login_by" and edge["source"] == node["id"]:
            promote.append({"provider": node, "account": other})

    return drop, promote


def compact(store: Any) -> Dict[str, int]:
    """按上面的规则收敛整张图，返回 `{"dropped": n, "promoted": m}`。"""
    data = store.export_all()
    drop, promote = plan(data.get("nodes", []), data.get("relationships", []))
    for item in drop:
        store.delete_node(item["provider"]["id"])
    for item in promote:
        provider = item["provider"]
        store.update_node(
            provider["id"],
            {"kind": "account", "platform": provider.get("platform") or provider["name"]},
        )
    return {"dropped": len(drop), "promoted": len(promote)}
