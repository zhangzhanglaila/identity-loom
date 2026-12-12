"""存储 seam 的接口契约（Protocol）。

所有存储适配器（SQLiteStore，以及历史上被移除的 Neo4jStore）都满足这个接口；
`GraphService` / `LLMImportService` / API 层只依赖它，不依赖任何具体数据库驱动。
测试里的 FakeStore / FakeWriteStore 也按这个形状实现（只实现被用到的方法）。
"""
from typing import Any, Dict, List, Optional, Protocol, runtime_checkable


@runtime_checkable
class GraphStore(Protocol):
    """图谱存储：节点、关系、邻域、检索、导入导出。"""

    def ensure_schema(self) -> None:
        """幂等建表/建索引，进程启动时调用一次。"""

    def close(self) -> None:
        """释放连接资源（SQLite 为空实现）。"""

    # -- 节点 ---------------------------------------------------------------
    def upsert_node(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """按 id 幂等写入；存在则覆盖字段，created_at 保留。"""

    def update_node(self, node_id: str, payload: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """局部更新；节点不存在返回 None。空字符串用于清空字段。"""

    def delete_node(self, node_id: str) -> int:
        """删除节点并级联删除其所有关系；返回删除的节点数（0/1）。"""

    def get_node(self, node_id: str) -> Optional[Dict[str, Any]]:
        ...

    def search_nodes(self, query: str) -> List[Dict[str, Any]]:
        """大小写不敏感的子串匹配，最多 50 条。"""

    # -- 关系 ---------------------------------------------------------------
    def upsert_relationship(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """按 id 幂等写入；端点必须已存在，否则抛 ValueError。"""

    def update_relationship(self, relationship_id: str, payload: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """局部更新；端点（source/target）不可修改。"""

    def delete_relationship(self, relationship_id: str) -> int:
        ...

    # -- 读模型 -------------------------------------------------------------
    def overview(self, limit: int = 500) -> Dict[str, List[Dict[str, Any]]]:
        """全量节点 + 最多 limit 条关系（孤立节点也返回，否则新建节点刷新即消失）。"""

    def export_all(self) -> Dict[str, List[Dict[str, Any]]]:
        """完整备份：字段与导入接口对齐，tags 为数组、extra 为对象。"""

    def neighbors(self, node_id: str, depth: int = 1) -> Dict[str, List[Dict[str, Any]]]:
        """无向 1~3 跳邻域（节点 + 路径上的关系）。"""

    def stats(self) -> Dict[str, int]:
        ...
