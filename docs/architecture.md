# 架构说明

## 仓库结构（找代码先看这里）

```text
delphi-evidence-agent/
├── dashboard.html                  # 页面骨架：侧边栏 + 三个视图容器，只引用 assets
├── assets/
│   ├── css/                        # 样式（按 dashboard.html 中的顺序加载，勿调序）
│   │   ├── base.css                # 基础、顶栏、指标卡、控件、市场行、弹窗、证据表单
│   │   ├── analytics.css           # 统计面板、数据表、柱状图、奖池拆分
│   │   ├── charts.css              # 环形图与面板质感
│   │   ├── dashboard-grid.css      # 图表面板网格、紧凑市场行
│   │   ├── layout.css              # 侧边栏 + 顶栏布局、折线/热力图、响应式
│   │   ├── compact.css             # 可点击图表与紧凑首屏覆盖
│   │   └── views.css               # 视图切换（主界面只放图表）
│   └── js/                         # 逻辑（经典脚本，按 dashboard.html 顺序加载，共享全局）
│       ├── core/
│       │   ├── config.js           # 数据地址、刷新间隔、localStorage 键
│       │   ├── i18n.js             # 中英文文案与语言状态
│       │   ├── state.js            # 共享状态、格式化与市场字段工具
│       │   └── data.js             # 拉取真实市场（直连失败回退快照）、刷新
│       ├── features/
│       │   ├── history.js          # 本地概率历史与迷你曲线
│       │   ├── language.js         # 把语言应用到静态控件
│       │   └── modal-evidence.js   # 市场详情弹窗 + 证据包表单
│       ├── views/
│       │   ├── overview.js         # 数据总览：状态行 + 指标卡
│       │   ├── markets.js          # 市场列表：分类、筛选、列表、卡片操作
│       │   └── analytics.js        # 统计分析：环形/横条/折线/热力图、分类表、奖池
│       └── app.js                  # 入口：事件绑定、图表/侧边栏点击、视图路由、初始化
├── data/
│   └── markets.json                # Actions 每 30 分钟同步的真实市场快照（勿手改）
├── main.py                         # 命令行入口（薄封装，勿堆逻辑）
├── src/delphi_agent/               # Python 包
│   ├── client.py                   # Delphi Evidence API 客户端与 EvidenceItem
│   ├── cli.py                      # argparse 命令行（markets/submit/result 等）
│   ├── evidence.py                 # 证据包校验与组包
│   └── __init__.py                 # 公共 API 导出
├── tests/
│   ├── test_dashboard_structure.py # 页面资产引用顺序与视图结构
│   ├── test_evidence.py            # 证据包校验/组包
│   └── test_client_cli.py          # 客户端与命令行接线
├── docs/architecture.md            # 本文档
└── .github/workflows/
    └── update-markets.yml          # 每 30 分钟同步 data/markets.json
```

## 想改什么，去哪找

| 想改的东西 | 文件 |
|---|---|
| 数据地址 / 刷新间隔 | `assets/js/core/config.js` |
| 界面文案（中英文） | `assets/js/core/i18n.js` |
| 主界面指标卡 | `assets/js/views/overview.js` |
| 市场列表 / 筛选 / 收藏 | `assets/js/views/markets.js` |
| 图表与统计表 | `assets/js/views/analytics.js` |
| 详情弹窗 / 证据表单 | `assets/js/features/modal-evidence.js` |
| 侧边栏切换界面 | `assets/js/app.js`（`showView`） |
| 颜色与布局 | `assets/css/`（先看 `base.css`、`layout.css`） |
| API 客户端 | `src/delphi_agent/client.py` |
| 命令行参数 | `src/delphi_agent/cli.py` |

## 数据流

1. `assets/js/core/data.js` 优先 fetch `https://competition.delphi.fyi/markets.json` 读取真实市场。
2. 该接口未返回 CORS 响应头时浏览器拦截直连，自动回退同源快照 `data/markets.json`。
3. `.github/workflows/update-markets.yml` 每 30 分钟拉取并提交快照，GitHub Pages 随之更新。
4. 页面每 60 秒自动刷新；收藏、概率历史、证据记录保存在浏览器 localStorage。

## 本地运行

```bash
python -m http.server 8000
# 打开 http://localhost:8000/dashboard.html
python -m unittest discover -s tests
python main.py --help
```

## 约定

- `dashboard.html` 与 `data/markets.json` 路径不要改：在线地址与快照回退依赖它们。
- assets 下 CSS/JS 的加载顺序即依赖/级联顺序，新增文件要同步改 `dashboard.html` 与结构测试。
- 奖池为接口原始单位（judgement + settlement），不做币种换算。
- 概率曲线来自本地刷新记录，接口无历史数据，不编造历史点。
- 证据表单生成结构化证据包并保存在本地，正式提交在 Delphi 市场页完成。
