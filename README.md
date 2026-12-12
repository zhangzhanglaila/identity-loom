Identity Loom / 身份织网
===

手机号越办越多，账号散落在几十个平台：哪个小号绑了哪张卡？哪台旧手机、甚至借出去的设备还在登录？主号、小号、第三方登录、实名认证……缠成一团死结。等你想注销账号、换绑登录方式或排查安全风险时，根本无从下手。

**Identity Loom** 把这些散落的身份织成一张图：以 `YOU` 为中心，账号、平台、登录方式和绑定关系一目了然。完全本地优先：数据默认只存在你自己的机器上。

---

Phone numbers pile up and accounts sprawl across dozens of platforms. Which alt account is bound to which SIM? Which old phone — or a device you lent someone — is still logged in? Main accounts, alts, third-party sign-ins, real-name verifications... they tangle into a knot. By the time you want to close an account, rebind a login, or audit your own security, there is nowhere to begin.

**Identity Loom** weaves these scattered identities into a single map: with `YOU` at the center, every account, platform, login method, and binding relationship is visible at a glance. Fully local-first — by default your data never leaves your machine.

## 页面展示 / Screenshots

### 关系图谱总览 / Graph overview

围绕 `YOU` 核心节点的主视图，平台、账号与绑定关系以可交互的力导向图谱呈现，点击节点可平滑移动到中心。
The core view around the `YOU` node — platforms, accounts, and binding relationships laid out as an interactive force graph. Click a node to smoothly center it.

![image-20260912002507354](README.assets/image-20260912002507354.png)

### 节点详情与内联编辑 / Node detail & inline editing

右侧白色详情面板展示节点的全部字段，点击 ✎ 即可在面板内直接编辑，无需单独弹窗；右键节点可进行编辑 / 删除。
The white detail panel on the right shows every field of a node. Click ✎ to edit directly inside the panel — no separate dialog; right-click a node for edit / delete actions.

![image-20260912002543769](README.assets/image-20260912002543769.png)

### 有趣的启动页 / Fun startup screen

进入图谱前，一个好玩的蜘蛛网主题启动页先把氛围拉满。
A playful spider-web themed boot screen sets the mood before the graph appears.

![image-20260912002924988](README.assets/image-20260912002924988.png)

## 技术栈 / Stack

- 前端 / Frontend: React + D3.js（htm 模板，免构建）
- 后端 / Backend: FastAPI
- 存储 / Storage: SQLite（单文件，零守护进程）
- 运行方式 / Runtime: 本机 Python 直接运行，不需要 Docker

## 功能 / What it does

- 记录同一平台下的多个账号 / Record many accounts per platform
- 围绕 `YOU` 展示关系图 / Show relationship graph around `YOU`
- 节点与关系可内联编辑、右键删除 / Inline edit and right-click delete
- 支持手动录入、JSON 导入和 CSV 导入 / Support manual entry, JSON import, and CSV import
- 自然语言导入（LLM 预填 + 人工确认） / Natural-language import (LLM prefill + human confirm)
- 搜索并在多个匹配间循环跳转 / Search and cycle through matches
- 一键把当前视图导出成独立 HTML，离线双击即可查看 / Export the current view as a standalone HTML page
- 私有数据不进入 git / Keep private data out of git

## 图谱怎么读 / How to read the graph

| 形状 | 含义 |
|---|---|
| 大圆（红边） | `YOU`，你自己 |
| 圆（青边） | 账号、平台 |
| **菱形**（紫边） | 标识：手机号、邮箱 |

| 连线 | 含义 |
|---|---|
| 灰青细线 | `owns`：YOU 拥有该账号 |
| 淡青细线 | `belongs_to`：账号属于某平台 |
| 紫色实线 | `binds`：账号绑定了手机号 / 邮箱 |
| 紫色虚线 | `verifies`：账号用该标识验证 |
| **橙色 + 箭头** | `login_by`：用某个账号登录另一个服务（箭头指向"登录手段"那一端） |

未选中节点时，只有 `YOU` 与主账号之间的连线是亮的，其余压暗；点开任意节点后，与它相关的连线才会按上面的颜色亮出来。

## 导出为网页 / Export as HTML

工具栏 **导出 HTML**：把**当前这一屏**（当前的筛选、当前的布局）打包成一个 `.html` 文件，
双击就能在浏览器里打开，不依赖后端、换台电脑也能看。

- **导出的是"看到的效果"**：文件里存的是当下力导向布局已经落定的坐标，打开后不再重排，
  所以和导出那一刻长得一样；滚轮缩放、拖动平移、悬停高亮、双击居中都能用。
- **只带画面上的信息**：节点名称、用户名、平台、关系类型。邮箱、手机号、备注、密码这类
  字段不写进文件（详情面板里才有的内容不会跟着走）。
- **图标**：优先内嵌本地 SVG；其余用 favicon 的远程地址，断网时自动退回首字母。
- 想看全部名称点右上角「全部名称」；布局乱了点「适应窗口」。

## 自然语言导入 / NL import

工具栏 **LLM 导入**：直接输入口语描述（"我的谷歌账号绑定了 QQ 邮箱和 180 主号"），
本地模型抽取实体与关系，对齐到已有节点后生成"待确认清单"，人工勾选/修正后才写入图谱。
**LLM 只预填、不写库**；默认只调用本机模型，身份文本不出本机。

- 默认走本地 Ollama（`LLM_BASE_URL`，见 `.env.example`）；未运行时自动降级为规则解析，精度较低但流程可用。
- 隐私红线：LLM 地址必须是本机（localhost/127.0.0.1），远程地址默认拒绝（`LLM_ALLOW_REMOTE=true` 可显式放开，不推荐）。
- 对齐复用图谱已有节点与别名信息：手机号/邮箱精确匹配、平台别名（谷歌↔Google）、号码片段（"180"→手机前缀/尾号）等。

```bash
# 可选：安装并启动本地模型（Qwen2.5 小模型即可）
ollama pull qwen2.5:7b
ollama serve
```

## 数据与隐私 / Data & privacy

- **主库**：`data/private/identity-loom.sqlite3`（单文件，已被 git 忽略）。备份就是复制它。
- **种子**：`data/private/*.json` / `*.csv`，只在数据库为空时导入一次，之后不再覆盖库里的修改。
- **密码不进图谱**：图谱只保存身份拓扑（谁绑了谁）。密码、令牌、恢复码这类内容留在你自己的密码文档里，图谱中只写 `〔见 密码文档〕` 这样的指针。`tools/cleanup_graph.py` 可以随时把误入图谱的敏感内容清掉。
- **LLM**：默认只允许本机地址；如果在「模型设置」里显式允许远程地址，待解析文本就会发往该服务——这需要你自己确认。
- **图标**：节点图标来自 `cdn.simpleicons.org` 与 Google favicon 服务，会暴露"你有哪些平台"，但不包含账号、手机号或邮箱。

Real account data lives under `data/private/` and is ignored by git.
Passwords and tokens are deliberately kept out of the graph — only identity topology is stored here.

## 工具 / Tools

| 脚本 | 用途 |
|---|---|
| `tools/cleanup_graph.py` | 把密码 / 令牌 / 恢复码从图谱移除，并把备注里被压成 `?` 的换行还原。默认只预览，加 `--apply` 才写库 |
| `tools/export_neo4j.py` | 把旧 Neo4j 库导出成 JSON（从 Docker + Neo4j 版本迁移时用，需要 `pip install neo4j`） |

## 运行 / Run

只需要 Python 3.10+（不需要 Docker、不需要 Neo4j）：

```powershell
.\run.ps1     # 首次运行会自动建 venv、装依赖，然后启动前后端
.\stop.ps1    # 停止
```

然后打开 / Then open:

- 前端 / Frontend: http://127.0.0.1:5173
- 接口 / API: http://127.0.0.1:8000
- 接口文档 / API docs: http://127.0.0.1:8000/docs

数据都在 `data/private/identity-loom.sqlite3` 一个文件里，备份就是复制它。

> 从旧版（Docker + Neo4j）升级：旧库在 `neo4j/data/`，若要保留其中比
> `graph.json` 更新的改动，先按 [data/README.md](data/README.md) 的「从旧版本迁移」导出。

## CSV 导入 / CSV import

使用带有 `record_type` 列的合并 CSV 文件。  
Use a combined CSV with a `record_type` column.

```csv
record_type,id,kind,name,source,target,relation_type,label,phone,email,username
node,you,you,YOU,,,,,,,
node,google,provider,Google,,,,,,,
relationship,rel_1,,,,you,google,owns,owns,,,
```
