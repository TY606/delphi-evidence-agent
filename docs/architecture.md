# 架构说明

## 仓库结构

```text
delphi-evidence-agent/
├── dashboard.html          # 仪表盘页面结构（引用 css/js）
├── css/
│   └── dashboard.css       # 仪表盘样式
├── js/
│   └── dashboard.js        # 仪表盘逻辑：数据、筛选、收藏、弹窗、曲线、证据表单
├── main.py                 # Delphi Evidence API 命令行客户端
├── src/
│   └── evidence.py         # 证据包校验与组包（Python 侧）
├── tests/
│   └── test_dashboard_and_evidence.py
├── docs/
│   └── architecture.md     # 本文档
├── markets.json            # Actions 同步的真实市场快照
└── .github/workflows/
    └── update-markets.yml  # 每 30 分钟同步 markets.json
```

## 数据流

1. `js/dashboard.js` 优先 `fetch https://competition.delphi.fyi/markets.json` 读取真实市场。
2. 该接口未返回跨域（CORS）响应头时，浏览器拦截直连，页面自动回退到同源 `markets.json` 快照。
3. `.github/workflows/update-markets.yml` 每 30 分钟从同一接口拉取并提交快照，GitHub Pages 随之更新。
4. 页面每 60 秒自动刷新；收藏、概率历史与证据提交记录保存在浏览器 localStorage。

## 本地运行

```bash
python -m http.server 8000
# 打开 http://localhost:8000/dashboard.html
python -m unittest discover -s tests
python main.py --help
```

直接双击打开 `dashboard.html` 时，相对路径的 `css/`、`js/` 与 `markets.json` 仍可加载；如浏览器限制本地文件请求，请使用上面的静态服务器方式。

## 约定

- 奖池为接口原始单位（judgement + settlement），接口未标注币种与小数位，不做换算。
- 概率曲线来自本地刷新记录，接口无历史数据，不编造历史点。
- 证据表单生成结构化证据包并保存在本地，正式提交在 Delphi 市场页完成。
