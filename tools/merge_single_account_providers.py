# -*- coding: utf-8 -*-
"""一次性清理：把"只有一个账号"的平台节点收回账号里。

规则与理由见 `backend/app/services/platform_compaction.py`（那份是写库路径共用的
实现，这里只是同一套规则的命令行入口 + 预览）。

用法（项目根目录）：
    python tools/merge_single_account_providers.py            # 只预览，不写库
    python tools/merge_single_account_providers.py --apply    # 真正写库

先备份库文件再 --apply；脚本只删多余平台节点 / 改判登录型平台节点，不动字段内容。
"""
import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.db.sqlite import SQLiteStore  # noqa: E402
from app.services.platform_compaction import compact, plan  # noqa: E402

DEFAULT_DB = ROOT / "data" / "private" / "identity-loom.sqlite3"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="真正写库（默认只预览）")
    parser.add_argument("--db", default=None, help="数据库路径")
    parser.add_argument("--limit", type=int, default=15, help="每类最多列几条（0 = 全列）")
    args = parser.parse_args()

    store = SQLiteStore(str(args.db or DEFAULT_DB))
    store.ensure_schema()
    before = store.stats()
    data = store.export_all()
    drop, promote = plan(data["nodes"], data["relationships"])

    def show(items, title, render):
        print(f"\n{title}：{len(items)} 个")
        shown = items if args.limit == 0 else items[: args.limit]
        for item in shown:
            print("   - " + render(item))
        if len(items) > len(shown):
            print(f"   ... 其余 {len(items) - len(shown)} 个同理")

    print(f"库：{store.path}")
    print(f"合并前：节点 {before['nodes']}，关系 {before['relationships']}")
    show(
        drop,
        "1) 只挂 1 个账号、自身没有 url/notes 的平台节点（删除）",
        lambda item: f"删 {item['provider']['name']:<18} 账号 {item['account']['id']} 保留"
                     f"（platform={item['account'].get('platform')}）",
    )
    show(
        promote,
        "2) 只有一条 login_by、没有任何账号的平台节点（改判为账号）",
        lambda item: f"{item['provider']['name']:<18} provider → account"
                     f"（{item['provider']['id']} 用 {item['account']['id']} 登录）",
    )

    remaining = [
        node for node in data["nodes"]
        if node.get("kind") == "provider"
        and node not in [item["provider"] for item in drop + promote]
    ]
    print(f"\n处理后预计：节点 {before['nodes'] - len(drop)}，关系 {before['relationships'] - len(drop)}，"
          f"平台节点 {len(remaining)} 个")
    for node in remaining:
        print(f"   · {node['name']}")

    if not args.apply:
        print("\n[dry-run] 没有写库。确认无误后加 --apply 执行。")
        return

    result = compact(store)
    print(f"\n[applied] 删除 {result['dropped']} 个平台节点，改判 {result['promoted']} 个；"
          f"库内统计: {store.stats()}")


if __name__ == "__main__":
    main()
