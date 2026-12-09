# delphi-evidence-agent

> 面向 Delphi 预测市场的 AI 证据挖掘 Agent：自动发现、核验并结构化提交可用于市场结算的证据。

[![Topics](https://img.shields.io/badge/topics-ai--agent%20%7C%20prediction--market%20%7C%20evidence--mining-blue)](#项目介绍)

## 项目介绍

`delphi-evidence-agent` 是一个面向预测市场场景的 AI Agent 项目，聚焦于 **Delphi** 市场的证据挖掘（Evidence Mining）工作。预测市场在结算阶段需要可靠、可追溯、与市场问题直接相关的证据；人工查找和整理证据耗时且容易遗漏关键来源。本项目旨在把这一过程自动化、结构化：Agent 持续监测市场问题，检索公开信息源，评估证据的相关性与可信度，生成结构化的证据记录，并按规范提交，供结算与复核使用。

项目与 **Gensyn** 生态的去中心化 AI 计算方向相契合：证据挖掘任务可以拆分为可独立执行的检索、核验与摘要子任务，适合在分布式算力网络中并行运行，并通过可验证的执行记录提升结果可信度。

> 说明：本仓库为项目说明与接口设计文档。文中 API 路径与字段为本 Agent 的设计约定示例，接入真实 Delphi / Gensyn 服务时，请以对应平台的官方文档与实际部署地址为准，并将示例中的占位地址替换为真实地址。

## 功能

- **市场问题解析**：解析预测市场的问题文本、结算条件、截止时间与结果选项，提取关键实体、时间范围与判定标准。
- **多源证据检索**：围绕问题关键词检索新闻、官方公告、数据平台、链上数据等公开来源，保留原始链接与发布时间。
- **相关性评估**：判断每条候选证据与结算条件的相关程度，过滤无关、过期或重复内容。
- **可信度核验**：对来源权威性、发布时间、内容一致性进行交叉核验，多源一致时提升置信度，冲突时标记待人工复核。
- **结构化摘要**：将证据整理为统一字段（结论、依据、来源、时间、置信度），便于机器读取与人工审阅。
- **证据提交**：按规范将结构化证据提交到目标市场 / 结算系统，并记录提交回执与状态。
- **全程可追溯**：每条证据保留来源 URL、抓取时间、核验结论与提交记录，支持事后审计与复现。
- **人工复核通道**：低置信度或来源冲突的证据自动转入人工复核队列，避免错误证据直接进入结算。

## 工作流程

```text
市场问题 ──► 问题解析 ──► 关键词与实体提取 ──► 多源检索
                                              │
                                              ▼
证据提交 ◄── 结构化摘要 ◄── 可信度核验 ◄── 相关性评估
   │              ▲
   ▼              │（低置信度 / 来源冲突）
提交回执      人工复核
```

1. **接收任务**：输入市场 ID 与问题描述（或由调度器定期拉取待结算市场）。
2. **解析问题**：提取结算条件、结果选项、截止时间与关键实体，生成检索计划。
3. **检索证据**：按检索计划从多个公开来源收集候选证据，记录来源与发布时间。
4. **评估与核验**：逐条评估相关性，并通过多源交叉验证判断可信度，给出置信度分数。
5. **生成结构化记录**：汇总通过核验的证据，生成包含结论、依据与来源链接的结构化记录。
6. **提交证据**：调用提交接口将证据发送到目标系统，保存回执 ID 与提交状态。
7. **复核与审计**：低置信度证据进入人工复核；全部记录可按市场 ID 查询与导出。

## API 使用

以下为本 Agent 的接口设计示例。请求与响应均为 JSON；鉴权使用请求头 `Authorization: Bearer <YOUR_API_KEY>`，请勿将真实密钥提交到代码仓库。

### 1. 创建证据挖掘任务

```http
POST /api/v1/tasks
Content-Type: application/json
Authorization: Bearer <YOUR_API_KEY>
```

```json
{
  "market_id": "delphi-market-123",
  "question": "该事件是否会在截止日期前发生？",
  "resolution_criteria": "以官方公告为准",
  "deadline": "2026-12-31T23:59:59Z",
  "outcomes": ["Yes", "No"]
}
```

响应示例：

```json
{
  "task_id": "task_01JXYZ",
  "status": "queued",
  "created_at": "2026-12-09T15:33:00Z"
}
```

### 2. 查询任务状态与证据结果

```http
GET /api/v1/tasks/{task_id}
Authorization: Bearer <YOUR_API_KEY>
```

```json
{
  "task_id": "task_01JXYZ",
  "status": "completed",
  "evidence": [
    {
      "conclusion": "Yes",
      "summary": "官方已发布公告确认该事件发生。",
      "source_url": "https://example.com/official-announcement",
      "source_name": "官方公告",
      "published_at": "2026-12-08T10:00:00Z",
      "confidence": 0.95
    }
  ]
}
```

### 3. 使用 Python 调用示例

```python
import requests

BASE_URL = "https://api.example.com"  # 替换为实际部署地址
HEADERS = {"Authorization": "Bearer <YOUR_API_KEY>"}

# 创建任务
resp = requests.post(
    f"{BASE_URL}/api/v1/tasks",
    headers=HEADERS,
    json={
        "market_id": "delphi-market-123",
        "question": "该事件是否会在截止日期前发生？",
        "resolution_criteria": "以官方公告为准",
        "deadline": "2026-12-31T23:59:59Z",
        "outcomes": ["Yes", "No"],
    },
    timeout=30,
)
resp.raise_for_status()
task_id = resp.json()["task_id"]

# 查询结果
result = requests.get(f"{BASE_URL}/api/v1/tasks/{task_id}", headers=HEADERS, timeout=30)
print(result.json())
```

### 字段说明

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `market_id` | string | 目标市场的唯一标识 |
| `question` | string | 市场问题文本 |
| `resolution_criteria` | string | 结算判定标准 |
| `deadline` | string | 截止时间（ISO 8601，UTC） |
| `outcomes` | array | 结果选项列表 |
| `conclusion` | string | 证据支持的结论，应与 `outcomes` 之一对应 |
| `confidence` | number | 置信度，取值 0–1 |
| `source_url` | string | 证据原始来源链接 |

## 证据提交方法

证据挖掘完成后，可通过以下方式提交：

### 方式一：通过 API 提交（推荐）

```http
POST /api/v1/evidence
Content-Type: application/json
Authorization: Bearer <YOUR_API_KEY>
```

```json
{
  "market_id": "delphi-market-123",
  "task_id": "task_01JXYZ",
  "conclusion": "Yes",
  "summary": "官方已发布公告确认该事件发生，公告时间早于市场截止时间。",
  "evidence": [
    {
      "source_url": "https://example.com/official-announcement",
      "source_name": "官方公告",
      "published_at": "2026-12-08T10:00:00Z",
      "quote": "与结算条件直接相关的原文摘录",
      "confidence": 0.95
    }
  ]
}
```

提交成功后接口返回回执，请妥善保存 `receipt_id` 以便后续查询与审计：

```json
{
  "receipt_id": "rcpt_01JXYZ",
  "status": "accepted",
  "submitted_at": "2026-12-09T15:40:00Z"
}
```

### 方式二：人工整理后提交

如需人工提交，请按以下清单准备材料，再通过目标平台的证据提交入口填写：

1. 市场 ID 与问题文本；
2. 你支持的结论（与结果选项一致）；
3. 每条证据的原始来源链接、来源名称与发布时间；
4. 与结算条件直接相关的原文摘录；
5. 简要说明该证据为何能证明结论成立。

### 证据质量要求

- **来源优先**：优先使用官方公告、权威媒体与一手数据，避免二手转述与社交媒体传闻。
- **时间有效**：证据发布时间应在市场规则要求的时间范围内。
- **直接相关**：证据必须能直接支持或否定结算条件，而非仅与话题相关。
- **可追溯**：必须提供可公开访问的原始链接，截图不能替代原始来源。
- **避免重复**：同一来源的重复提交不会提升置信度，请提供相互独立的多源证据。

## 快速开始

```bash
git clone https://github.com/TY606/delphi-evidence-agent.git
cd delphi-evidence-agent
```

随后按上文「API 使用」一节配置 API 地址与密钥（通过环境变量注入，不要硬编码到代码中）：

```bash
export DELPHI_AGENT_API_KEY="<YOUR_API_KEY>"
export DELPHI_AGENT_BASE_URL="https://api.example.com"
```

## 路线图

- [ ] 接入更多公开数据源与链上数据核验
- [ ] 证据置信度模型与冲突检测优化
- [ ] 人工复核工作台
- [ ] 分布式任务执行与可验证运行记录（Gensyn 方向）
- [ ] 证据记录导出与审计报表

## 贡献

欢迎通过 Issue 提出数据源建议、核验规则改进与接口设计意见；提交 Pull Request 前请先在 Issue 中说明改动目的。

## 免责声明

本项目提供的是证据检索与整理工具，证据结论仅供参考，不构成投资或交易建议。预测市场参与存在风险，请自行核实证据并遵守所在地区的法律法规与平台规则。

## Dashboard

仓库根目录的 [`dashboard.html`](dashboard.html) 是本项目的深色仪表盘页面，标题为 **Delphi Evidence Mining Agent**。它是一个零依赖的静态页面（原生 HTML / CSS / JavaScript，无需构建、无需安装任何包），用于集中查看市场、证据与工作流程状态。

### 打开方式

克隆仓库后直接用浏览器打开该文件即可：

```bash
git clone https://github.com/TY606/delphi-evidence-agent.git
cd delphi-evidence-agent
# 用浏览器打开 dashboard.html，例如：
open dashboard.html        # macOS
# xdg-open dashboard.html  # Linux
# start dashboard.html     # Windows
```

也可以用任意静态文件服务器托管，例如 `python -m http.server 8000` 后访问 `http://localhost:8000/dashboard.html`。如需在线访问，可在仓库 Settings → Pages 中启用 GitHub Pages 后通过生成的地址打开（本仓库默认未开启 Pages）。

### 页面结构

- **顶部标题区**：项目标题、简介、Agent 状态与最后更新时间；
- **统计概览**：监测市场数、已接受证据数、核验中 / 人工复核数与平均置信度，由页面脚本根据数据自动计算；
- **市场卡片**：每个市场的 ID、问题、状态徽章（进行中 / 即将截止 / 结算中）、结算标准、截止时间、结果选项占比与证据收集进度条；支持按状态筛选和按问题 / ID 关键词搜索；
- **证据状态**：表格列出每条证据所属市场、结论、摘要、来源链接、置信度、状态（已接受 / 核验中 / 人工复核）与提交回执 ID；
- **工作流程**：接收任务 → 解析问题 → 检索证据 → 评估相关性 → 可信度核验 → 结构化摘要 → 提交与回执，共七个步骤的卡片说明。

### 数据说明与接入真实数据

页面中内置的市场与证据为**示例数据**（位于 `dashboard.html` 脚本的 `MARKETS`、`EVIDENCE`、`WORKFLOW` 数组中），字段结构与上文 API 约定及 `main.py` 客户端保持一致，用于展示界面与字段。接入真实数据时：

1. 用 `main.py` 读取数据，例如 `python main.py markets --status open` 读取市场、`python main.py evidence <market_id>` 读取已提交证据、`python main.py result <receipt_id>` 查询提交结果（API 地址与密钥通过环境变量 `DELPHI_API_BASE_URL`、`DELPHI_API_KEY` 配置）；
2. 将接口返回的 JSON 按相同字段映射到 `MARKETS` / `EVIDENCE` 数组，或改为在页面脚本中用 `fetch` 请求你的 API 后再渲染；
3. 状态值请使用页面已定义的徽章样式：市场为 `open` / `closing` / `resolving`，证据为 `accepted` / `pending` / `review`。

注意：不要把真实 API 密钥写进 `dashboard.html` 并提交到公开仓库；如需在浏览器端请求接口，请通过后端代理转发并在服务端保管密钥。

## 仓库结构

```text
delphi-evidence-agent/
├── dashboard.html          # 仪表盘页面结构（引用 css/js，在线地址见 Dashboard 章节）
├── css/dashboard.css       # 仪表盘样式
├── js/dashboard.js         # 仪表盘逻辑：真实数据、分类分组、收藏、详情弹窗、概率曲线、证据表单
├── main.py                 # Delphi Evidence API 命令行客户端
├── src/evidence.py         # 证据包校验与组包（Python 侧）
├── tests/                  # 结构与证据模块测试
├── docs/architecture.md    # 架构与数据流说明
├── markets.json            # GitHub Actions 每 30 分钟同步的真实市场快照
└── .github/workflows/update-markets.yml
```

本地运行仪表盘与测试：

```bash
python -m http.server 8000
# 打开 http://localhost:8000/dashboard.html
python -m unittest discover -s tests
```

注：Dashboard 章节中提到的单文件说明已更新为上述拆分结构；在线功能与地址不变：https://ty606.github.io/delphi-evidence-agent/dashboard.html

## 统计分析

Dashboard 顶部统计区下方新增统计分析面板，基于当前全部真实市场并随刷新更新：

- **分类统计表**：每个分类的市场数、进行中数、证据开放数、平均 YES 概率、奖池及奖池占比条。
- **YES 概率分布**：0–100% 按 10% 分桶的柱状图，并附状态分布计数。
- **奖池分析**：judgement / settlement 奖池拆分条与占比、剩余奖池、单市场奖池中位数与平均值、奖池最高的 5 个市场。
- **市场详情弹窗**：点开市场后以数据表展示分类、状态、YES/NO 概率、截止时间、奖池明细、地址、结算标准与数据来源，并展示该市场奖池拆分图和概率曲线及本地记录最低 / 最高 / 平均统计。

### 环形图

统计分析区顶部新增四张真实数据环形图（SVG，带图例与占比，中心显示关键数值）：分类奖池占比、市场状态占比、平均 YES / NO、证据开放占比。图表随刷新与中英文切换同步更新；仪表盘同时强化了渐变统计卡、面板阴影与卡片悬停效果，形成完整的演示级视觉。

### 全界面图表数据面板

Dashboard 已重设计为图表优先的数据面板：前台依次为关键指标、四张环形图、分类平均 YES 横条图、截止时间分布、YES 概率最高市场、分类统计表、概率分布柱状图与奖池分析。市场区改为按分类分组的紧凑列表行（问题、状态、YES 概率条、截止、奖池），点击任意列表项打开详情弹窗查看完整数据表、奖池拆分、概率曲线与证据提交表单；收藏、提交证据与 Open market 按钮仍保留在列表行上。

### 侧边栏多面板布局

Dashboard 采用经典数据面板布局：左侧边栏（品牌、数据总览/统计分析/市场列表/收藏关注导航、市场分类计数、数据源）、顶部标题栏（标题、语言切换、刷新），主区为多面板网格：四张指标卡、大环形图、横条图、每日截止市场数折线图、分类 × YES 概率热力图、分类统计表、概率分布柱状图与奖池分析，下方为可点击的市场列表行。窄屏时侧边栏自动隐藏。

### 图表点击与紧凑首屏

环形图图例、横条图、热力图行、分类统计表行、概率柱状图与最高奖池列表均可点击：点击分类会筛选并跳转到市场列表，点击状态/证据/YES 会应用对应筛选或排序，点击具体市场会打开详情。侧边栏分类点击同样筛选并跳转。原搜索分类带已取消（搜索与排序移入顶部标题栏，分类筛选由侧边栏承担），市场大卡片改为细化数据表行（斑马纹、单行标题、概率条、截止信息，点击行查看详情），首屏高度已压缩。
