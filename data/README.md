# data / 数据目录

本项目的数据分两类：

## 1. 示例数据（可提交到 git）

- `samples/sample_graph.json` —— 脱敏示例图，仅用于演示和测试。
- `frontend/src/sampleData.js` —— 前端内置的示例图（无真实信息）。

这些文件**不包含任何真实账号信息**，可以放心提交。

## 2. 私有数据（绝不提交到 git）

真实数据都在 `data/private/`（已被 `.gitignore` 忽略，git 不跟踪）：

| 文件 | 作用 |
|---|---|
| `identity-loom.sqlite3` | **主库**。所有增删改都写在这里；备份就是复制这一个文件 |
| `*.json` / `*.csv` | **种子**。只在数据库为空（首次启动）时被导入一次 |
| `*.json.bak` / `*.bak` | 历史快照，仅作参考，程序不会读取 |
| `llm_settings.json`（在 `data/settings/`） | 模型设置，含明文 API Key |

### 数据格式（种子文件）

```json
{
  "nodes": [
    { "id": "you", "kind": "you", "name": "YOU" },
    { "id": "phone_1", "kind": "identifier", "name": "Phone 1", "phone": "13800000001" },
    { "id": "acc_1", "kind": "account", "name": "Google Account A", "platform": "Google", "username": "you@example.com" }
  ],
  "relationships": [
    { "id": "r1", "source": "you", "target": "acc_1", "relation_type": "owns" },
    { "id": "r2", "source": "acc_1", "target": "phone_1", "relation_type": "binds" }
  ]
}
```

节点 `kind` 取 `you / account / provider / platform / identifier / tag`；
关系 `relation_type` 取 `owns / belongs_to / binds / verifies / login_by`。
关系端点必须已存在（或在本文件的 `nodes` 里），否则该条关系会被跳过并计数。

### 备份

```powershell
# 停掉服务后复制一个文件即可
Copy-Item data\private\identity-loom.sqlite3 "D:\backup\identityloom-$(Get-Date -Format yyyy-MM-dd).sqlite3"
```

也可以用界面里的「导入/导出 → 导出备份」生成可读的 JSON（跨版本/跨机器更稳）。

### 安全提醒

- 私有目录里可能记录手机号、邮箱、账号等敏感信息，**仅限本地个人使用**。
- `llm_settings.json` 里的 API Key 是明文，分享备份前务必清理。
- 提交前确认 `git status` 中不出现 `data/private/`。

## 3. 从旧版本（Neo4j）迁移过来

旧版本的权威数据在 `neo4j/data/`，而 `graph.json` 只是某个时间点的快照。
若要保留 Neo4j 里的最新改动，先导出再迁移：

```powershell
pip install neo4j==5.23.1
python tools\export_neo4j.py --out data\private\from-neo4j.json
# 然后删掉（或改名）identity-loom.sqlite3，重启后端 —— 空库会导入这份 JSON
```
