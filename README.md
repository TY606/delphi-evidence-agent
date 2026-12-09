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
