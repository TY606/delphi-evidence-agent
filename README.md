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

在线地址：https://ty606.github.io/delphi-evidence-agent/dashboard.html

零依赖静态页面（原生 HTML / CSS / JavaScript），接入 Delphi 真实市场数据：
主界面为图表数据面板（指标卡、环形图、横条图、折线图、热力图），
统计分析、市场列表、收藏与各市场分类从左侧边栏进入各自界面，
点击市场查看详情数据表与证据提交入口。支持中英文切换、搜索、筛选、排序与 60 秒自动刷新。

本地运行：`python -m http.server 8000` 后打开 http://localhost:8000/dashboard.html

数据说明：优先直连 `https://competition.delphi.fyi/markets.json`，接口无 CORS 头时
自动回退同源快照 `data/markets.json`（GitHub Actions 每 30 分钟同步）。

## 仓库结构

完整目录树与“想改什么去哪找”见 [docs/architecture.md](docs/architecture.md)。概览：

```text
dashboard.html        # 页面骨架（侧边栏 + 三个视图）
assets/css/           # 样式：base / analytics / charts / dashboard-grid / layout / compact / views
assets/js/core/       # 配置、文案、状态、数据拉取
assets/js/features/   # 概率历史、语言、详情弹窗与证据表单
assets/js/views/      # 数据总览 / 市场列表 / 统计分析
assets/js/app.js      # 入口：事件与视图路由
data/markets.json     # 真实市场快照（Actions 同步，勿手改）
main.py               # 命令行入口（薄封装）
src/delphi_agent/     # Python 包：client.py / cli.py / evidence.py
tests/                # 结构、证据、客户端测试
docs/architecture.md  # 架构与数据流说明
```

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
