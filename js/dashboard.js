// Delphi Evidence Mining Agent dashboard logic. Extracted from dashboard.html.
"use strict";
const DATA_URL = "https://competition.delphi.fyi/markets.json";
const FALLBACK_URL = "markets.json";
const REFRESH_SECONDS = 60;
const FAV_KEY = "delphi-dashboard-favorites";
const HISTORY_KEY = "delphi-dashboard-probability-history";
const SUBMISSIONS_KEY = "delphi-dashboard-evidence-submissions";

const I18N = {
  zh: {
    refresh: "立即刷新", refreshing: "刷新中…", loading: "正在加载真实数据…",
    status: (n, src, time, s) => n + " 个市场 · " + src + " · 更新于 " + time + " · " + s + " 秒后自动刷新",
    direct: "接口直连", snapshot: "同源快照", loadFailed: "数据加载失败",
    loadError: (msg, keep) => "无法加载真实市场数据（" + msg + "）。" + (keep ? "已保留上次数据，将自动重试。" : "请点击「立即刷新」重试。"),
    statTotal: "市场总数", statOpen: "进行中 / 证据开放", statPool: "奖池合计（原始单位）", statAvgYes: "平均 YES 概率",
    search: "搜索问题 / 分类 / 地址", sortLabel: "排序方式",
    sortDeadline: "截止时间（近→远）", sortYesDesc: "YES 概率（高→低）", sortYesAsc: "YES 概率（低→高）", sortPool: "奖池（高→低）",
    all: "全部", open: "进行中", evidence: "证据开放", favorites: (n) => "★ 收藏 " + n,
    allCategories: "全部分类", uncategorized: "未分类",
    groupMeta: (n, open, ev) => n + " 个市场 · " + open + " 进行中 · " + ev + " 证据开放",
    noMarkets: "没有符合条件的市场。", noFavorites: "还没有收藏的市场，点击卡片上的 ☆ 收藏关注。",
    loadingMarkets: "正在加载真实市场…", failed: "真实数据加载失败，请稍后刷新。",
    unknown: "未知状态", untitled: "（无标题市场）",
    yesProb: "YES 概率", deadline: "截止", evidenceDeadline: "证据截止", evidenceOpen: "证据开放", evidenceClosed: "证据未开放",
    pool: "奖池（原始单位）", remaining: "剩余", openMarket: "Open market ↗",
    details: "详情", submitEvidence: "提交证据", favorite: "收藏", favorited: "已收藏",
    inAbout: (s) => "还剩约 " + s, endedAbout: (s) => "已截止约 " + s,
    minutes: " 分钟", hours: " 小时", days: " 天",
    curve: "概率变化曲线", curveCollecting: "正在积累本地记录，每次刷新记录一个点",
    curvePoints: (n) => "本地记录 " + n + " 个点",
    changeSince: (v) => "较首次记录 " + v,
    detailCategory: "分类", detailStatus: "状态", detailYesNo: "YES / NO 概率",
    detailDeadline: "市场截止", detailEvidenceDeadline: "证据截止", detailEvidence: "证据状态",
    detailPool: "奖池合计", detailPoolLeft: "奖池剩余", detailJudgement: "judgement 奖池 / 剩余",
    detailSettlement: "settlement 奖池 / 剩余", detailAddress: "市场地址", detailListed: "上架时间",
    detailCriteria: "结算标准", detailSources: "数据来源", close: "关闭",
    evidenceTitle: "证据提交入口",
    evidenceHint: "填写后生成结构化证据包并保存在本地；正式提交请打开 Delphi 市场页完成。",
    conclusion: "结论", summary: "证据摘要", summaryPlaceholder: "简要说明证据为何支持该结论",
    sourceUrl: "来源链接", sourceName: "来源名称", confidence: "置信度 0-1",
    generate: "生成证据包", copyJson: "复制 JSON", copied: "已复制",
    savedLocal: "证据包已生成并保存在本地提交记录中。",
    invalidUrl: "请输入有效的来源链接（http/https）。", requiredSummary: "请填写证据摘要。",
    analytics: "统计分析", analyticsSub: "基于当前全部真实市场，随刷新更新", catStats: "分类统计", probDist: "YES 概率分布", poolAnalysis: "奖池分析", colCategory: "分类", colMarkets: "市场", colOpen: "进行中", colEvidence: "证据开放", colAvgYes: "平均 YES", colPool: "奖池", medianPool: "单市场奖池中位数", avgPool: "单市场奖池平均", topPools: "奖池最高的市场", statusDist: "状态分布", curveStats: (a, b, c) => "本地记录最低 " + a + " · 最高 " + b + " · 平均 " + c,     donutCat: "分类奖池占比", donutStatus: "市场状态占比", donutYes: "平均 YES / NO", donutEvidence: "证据开放占比", donutMarkets: "个市场", evidenceClosed: "证据未开放", catAvgYes: "分类平均 YES", closingDist: "截止时间分布", closedBucket: "已截止", within24: "24 小时内", d1to2: "1–2 天", after2: "2 天后", topYes: "YES 概率最高的市场", lineChart: "每日截止市场数", heatmap: "分类 × YES 概率热力图", footer: '数据：<a href="https://competition.delphi.fyi/markets.json" target="_blank" rel="noopener noreferrer">competition.delphi.fyi/markets.json</a>（无 CORS 头时使用 Actions 每 30 分钟同步的同源快照）· 奖池为接口原始单位 · <a href="https://github.com/TY606/delphi-evidence-agent">TY606/delphi-evidence-agent</a> · MIT'
  },
  en: {
    refresh: "Refresh now", refreshing: "Refreshing…", loading: "Loading live data…",
    status: (n, src, time, s) => n + " markets · " + src + " · updated " + time + " · auto-refresh in " + s + "s",
    direct: "direct API", snapshot: "same-origin snapshot", loadFailed: "Failed to load data",
    loadError: (msg, keep) => "Could not load live market data (" + msg + "). " + (keep ? "Showing last data; will retry." : "Click Refresh now to retry."),
    statTotal: "Total markets", statOpen: "Open / evidence open", statPool: "Total pool (raw units)", statAvgYes: "Average YES probability",
    search: "Search question / category / address", sortLabel: "Sort by",
    sortDeadline: "Deadline (soonest)", sortYesDesc: "YES probability (high→low)", sortYesAsc: "YES probability (low→high)", sortPool: "Prize pool (high→low)",
    all: "All", open: "Open", evidence: "Evidence open", favorites: (n) => "★ Favorites " + n,
    allCategories: "All categories", uncategorized: "Uncategorized",
    groupMeta: (n, open, ev) => n + " markets · " + open + " open · " + ev + " evidence open",
    noMarkets: "No markets match.", noFavorites: "No favorites yet. Tap ☆ on a card to watch a market.",
    loadingMarkets: "Loading live markets…", failed: "Failed to load live data. Please refresh.",
    unknown: "Unknown", untitled: "(Untitled market)",
    yesProb: "YES probability", deadline: "Deadline", evidenceDeadline: "Evidence deadline", evidenceOpen: "Evidence open", evidenceClosed: "Evidence closed",
    pool: "Prize pool (raw units)", remaining: "Remaining", openMarket: "Open market ↗",
    details: "Details", submitEvidence: "Submit evidence", favorite: "Watch", favorited: "Watching",
    inAbout: (s) => "in about " + s, endedAbout: (s) => "ended about " + s + " ago",
    minutes: " min", hours: " h", days: " d",
    curve: "Probability curve", curveCollecting: "Collecting local points, one per refresh",
    curvePoints: (n) => n + " local points",
    changeSince: (v) => v + " since first record",
    detailCategory: "Category", detailStatus: "Status", detailYesNo: "YES / NO probability",
    detailDeadline: "Market deadline", detailEvidenceDeadline: "Evidence deadline", detailEvidence: "Evidence",
    detailPool: "Total pool", detailPoolLeft: "Pool remaining", detailJudgement: "Judgement pool / left",
    detailSettlement: "Settlement pool / left", detailAddress: "Market address", detailListed: "Listed at",
    detailCriteria: "Resolution criteria", detailSources: "Data sources", close: "Close",
    evidenceTitle: "Submit evidence",
    evidenceHint: "Generates a structured evidence package saved locally; complete the official submission on the Delphi market page.",
    conclusion: "Conclusion", summary: "Evidence summary", summaryPlaceholder: "Why this evidence supports the conclusion",
    sourceUrl: "Source URL", sourceName: "Source name", confidence: "Confidence 0-1",
    generate: "Generate package", copyJson: "Copy JSON", copied: "Copied",
    savedLocal: "Evidence package generated and saved to local submission records.",
    invalidUrl: "Enter a valid source URL (http/https).", requiredSummary: "Enter an evidence summary.",
    analytics: "Analytics", analyticsSub: "Based on all live markets, updated on refresh", catStats: "Category statistics", probDist: "YES probability distribution", poolAnalysis: "Prize pool analysis", colCategory: "Category", colMarkets: "Markets", colOpen: "Open", colEvidence: "Evidence open", colAvgYes: "Avg YES", colPool: "Pool", medianPool: "Median pool per market", avgPool: "Average pool per market", topPools: "Largest pools", statusDist: "Status distribution", curveStats: (a, b, c) => "Local low " + a + " · high " + b + " · avg " + c, donutCat: "Pool share by category", donutStatus: "Market status share", donutYes: "Average YES / NO", donutEvidence: "Evidence-open share", donutMarkets: "markets", catAvgYes: "Average YES by category", closingDist: "Closing time distribution", closedBucket: "Closed", within24: "Within 24h", d1to2: "1–2 days", after2: "After 2 days", topYes: "Highest YES markets", lineChart: "Markets closing per day", heatmap: "Category × YES heatmap", footer: 'Data: <a href="https://competition.delphi.fyi/markets.json" target="_blank" rel="noopener noreferrer">competition.delphi.fyi/markets.json</a> (same-origin snapshot synced by Actions every 30 min when CORS blocks direct fetch) · Pools in raw API units · <a href="https://github.com/TY606/delphi-evidence-agent">TY606/delphi-evidence-agent</a> · MIT'
  }
};

let lang = new URLSearchParams(location.search).get("lang") || localStorage.getItem("delphi-dashboard-lang") || "zh";
if (!I18N[lang]) lang = "zh";
const t = () => I18N[lang];
const locale = () => lang === "zh" ? "zh-CN" : "en-US";

let markets = [], activeFilter = "all", activeCategory = "all";
let countdown = REFRESH_SECONDS, loading = false;
let loadState = "loading", lastSource = "", lastError = "", lastUpdated = null;
let modalKey = null, modalFocusEvidence = false;

const loadJSON = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
let favorites = new Set(loadJSON(FAV_KEY, []));
let history = loadJSON(HISTORY_KEY, {});

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const fmtInt = (v) => Math.round(num(v)).toLocaleString(locale());
const marketKey = (m) => String(m?.address || m?.delphiUrl || m?.question || "");
const categoryOf = (m) => String(m?.categoryLabel || m?.category || "").trim() || "__uncategorized__";
const categoryName = (key) => key === "__uncategorized__" ? t().uncategorized : key;
const yesProb = (m) => {
  const n = Number(m?.odds?.Yes ?? m?.odds?.yes ?? m?.yesProbability);
  return Number.isFinite(n) ? (n > 1 ? n / 100 : n) : null;
};
const poolTotal = (m) => num(m?.pots?.judgement) + num(m?.pots?.settlement);
const poolLeft = (m) => num(m?.potsRemaining?.judgement) + num(m?.potsRemaining?.settlement);
const deadlineOf = (m) => m?.closesAt || m?.deadline || "";
const fmtDate = (iso) => {
  const d = new Date(iso);
  return !iso || Number.isNaN(d.getTime()) ? "—" : d.toLocaleString(locale(), { hour12: false });
};
const relative = (iso) => {
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return "";
  const diff = time - Date.now(), mins = Math.round(Math.abs(diff) / 60000);
  const text = mins < 60 ? mins + t().minutes : mins < 1440 ? Math.round(mins / 60) + t().hours : Math.round(mins / 1440) + t().days;
  return diff >= 0 ? t().inAbout(text) : t().endedAbout(text);
};
const statusInfo = (m) => {
  const s = String(m?.status || "").toLowerCase();
  if (s === "open") return { cls: "open", label: t().open };
  if (s.includes("clos")) return { cls: "closed", label: m.status };
  return { cls: "other", label: m?.status || t().unknown };
};

function recordHistory() {
  const now = Date.now();
  for (const m of markets) {
    const p = yesProb(m), key = marketKey(m);
    if (p === null || !key) continue;
    const points = Array.isArray(history[key]) ? history[key] : [];
    const last = points[points.length - 1];
    if (!last || now - last[0] >= 50000 || Math.abs(last[1] - p) > 0.000001) points.push([now, p]);
    history[key] = points.slice(-240);
  }
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch {}
}

function sparkline(key, width, height) {
  const points = Array.isArray(history[key]) ? history[key] : [];
  if (!points.length) return "";
  const values = points.map((p) => p[1]);
  let min = Math.min(...values), max = Math.max(...values);
  if (max - min < 0.02) { min = Math.max(0, min - 0.01); max = Math.min(1, max + 0.01); }
  const x = (i) => points.length === 1 ? width / 2 : 4 + (i / (points.length - 1)) * (width - 8);
  const y = (v) => 4 + (1 - (v - min) / (max - min)) * (height - 8);
  const line = points.map((p, i) => x(i).toFixed(1) + "," + y(p[1]).toFixed(1)).join(" ");
  const last = points[points.length - 1];
  return '<svg viewBox="0 0 ' + width + " " + height + '" preserveAspectRatio="none" aria-hidden="true">' +
    (points.length > 1 ? '<polyline points="' + line + '" fill="none" stroke="#38e1c6" stroke-width="2" />' : "") +
    '<circle cx="' + x(points.length - 1) + '" cy="' + y(last[1]) + '" r="3" fill="#38e1c6" /></svg>';
}

function curveMeta(key) {
  const points = Array.isArray(history[key]) ? history[key] : [];
  if (points.length < 2) return t().curveCollecting;
  const change = (points[points.length - 1][1] - points[0][1]) * 100;
  const sign = change > 0 ? "+" : "";
  return t().curvePoints(points.length) + " · " + t().changeSince(sign + change.toFixed(1) + "%");
}

function applyLanguage() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  $("#lang-zh").classList.toggle("active", lang === "zh");
  $("#lang-en").classList.toggle("active", lang === "en");
  $("#refresh-btn").textContent = loading ? t().refreshing : t().refresh;
  const search = $("#search");
  search.placeholder = t().search;
  search.setAttribute("aria-label", t().search);
  const sort = $("#sort");
  sort.setAttribute("aria-label", t().sortLabel);
  [t().sortDeadline, t().sortYesDesc, t().sortYesAsc, t().sortPool]
    .forEach((label, i) => { sort.options[i].textContent = label; });
  document.querySelector('[data-filter="all"]').textContent = t().all;
  document.querySelector('[data-filter="open"]').textContent = t().open;
  document.querySelector('[data-filter="evidence"]').textContent = t().evidence;
  document.querySelector('[data-filter="favorites"]').textContent = t().favorites(favorites.size);
  $("#footer").innerHTML = t().footer;
  renderStatus();
  if (markets.length) renderAll();
  else $("#groups").innerHTML = '<div class="empty">' + esc(loadState === "error" ? t().failed : t().loadingMarkets) + "</div>";
  if (modalKey) renderModal(false);
}

function renderStatus() {
  $("#dot").classList.toggle("error", loadState === "error");
  $("#status").textContent =
    loadState === "ok" ? t().status(markets.length, lastSource === "direct" ? t().direct : t().snapshot,
      lastUpdated ? lastUpdated.toLocaleTimeString(locale(), { hour12: false }) : "—", countdown)
    : loadState === "error" ? t().loadFailed : t().loading;
  const banner = $("#banner");
  banner.textContent = loadState === "error" ? t().loadError(lastError, markets.length > 0) : "";
  banner.classList.toggle("show", loadState === "error");
}

function renderStats() {
  const open = markets.filter((m) => String(m.status).toLowerCase() === "open").length;
  const ev = markets.filter((m) => m.evidenceOpen).length;
  const probs = markets.map(yesProb).filter((p) => p !== null);
  const avg = probs.length ? probs.reduce((a, b) => a + b, 0) / probs.length : null;
  const stats = [
    [t().statTotal, markets.length],
    [t().statOpen, open + " / " + ev],
    [t().statPool, fmtInt(markets.reduce((s, m) => s + poolTotal(m), 0))],
    [t().statAvgYes, avg === null ? "—" : (avg * 100).toFixed(1) + "%"]
  ];
  $("#stats").innerHTML = stats.map(([label, value]) =>
    '<div class="stat"><div class="label">' + esc(label) + '</div><div class="value">' + esc(value) + "</div></div>"
  ).join("");
}

function renderCategoryBar() {
  const counts = new Map();
  for (const m of markets) counts.set(categoryOf(m), (counts.get(categoryOf(m)) || 0) + 1);
  const cats = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (activeCategory !== "all" && !counts.has(activeCategory)) activeCategory = "all";
  const chip = (key, label, n) =>
    '<button type="button" class="cat' + (activeCategory === key ? " active" : "") +
    '" data-category="' + esc(key) + '">' + esc(label) + '<span class="n">' + n + "</span></button>";
  $("#category-bar").innerHTML = chip("all", t().allCategories, markets.length) +
    cats.map(([key, n]) => chip(key, categoryName(key), n)).join("");
  document.querySelectorAll("[data-category]").forEach((btn) =>
    btn.addEventListener("click", () => { activeCategory = btn.dataset.category; renderCategoryBar(); renderMarkets(); }));
}

function visibleMarkets() {
  const keyword = $("#search").value.trim().toLowerCase();
  const sort = $("#sort").value;
  const list = markets.filter((m) => {
    if (activeCategory !== "all" && categoryOf(m) !== activeCategory) return false;
    if (activeFilter === "open" && String(m.status).toLowerCase() !== "open") return false;
    if (activeFilter === "evidence" && !m.evidenceOpen) return false;
    if (activeFilter === "favorites" && !favorites.has(marketKey(m))) return false;
    return !keyword || [m.question, m.categoryLabel, m.category, m.address].join(" ").toLowerCase().includes(keyword);
  });
  if (sort === "yes-desc") list.sort((a, b) => (yesProb(b) ?? -1) - (yesProb(a) ?? -1));
  else if (sort === "yes-asc") list.sort((a, b) => (yesProb(a) ?? 2) - (yesProb(b) ?? 2));
  else if (sort === "pool-desc") list.sort((a, b) => poolTotal(b) - poolTotal(a));
  else list.sort((a, b) => new Date(deadlineOf(a) || 8640000000000000) - new Date(deadlineOf(b) || 8640000000000000));
  return list;
}

function card(m) {
  const key = marketKey(m), p = yesProb(m), pct = p === null ? null : p * 100, st = statusInfo(m);
  const fav = favorites.has(key);
  const title = esc(m.question || m.title || t().untitled);
  const linked = m.delphiUrl
    ? '<a href="' + esc(m.delphiUrl) + '" target="_blank" rel="noopener noreferrer">' + title + "</a>" : title;
  return '<article class="card">' +
    '<div class="card-top"><div><div class="cat-label">' + esc(categoryName(categoryOf(m))) + "</div>" +
    "<h3>" + linked + '</h3></div><span class="badge ' + st.cls + '">' + esc(st.label) + "</span></div>" +
    '<div class="yes-row"><span class="yes-label">' + esc(t().yesProb) + '</span>' +
    '<span class="yes-value">' + (pct === null ? "—" : pct.toFixed(1) + "%") + "</span></div>" +
    '<div class="bar"><span style="width:' + (pct === null ? 0 : Math.min(100, Math.max(0, pct))) + '%"></span></div>' +
    '<div class="spark-row">' + sparkline(key, 160, 30) + "<span>" + esc(curveMeta(key)) + "</span></div>" +
    '<div class="meta">' + esc(t().deadline) + " <strong>" + esc(fmtDate(deadlineOf(m))) + "</strong> · " + esc(relative(deadlineOf(m))) +
    "<br>" + esc(t().evidenceDeadline) + " " + esc(fmtDate(m.evidenceCutoffAt)) + " · " +
    (m.evidenceOpen ? t().evidenceOpen : t().evidenceClosed) + "</div>" +
    '<div class="card-foot"><div class="pool-row"><div><div class="pool-label">' + esc(t().pool) + " · " + esc(t().remaining) + " " + fmtInt(poolLeft(m)) + "</div>" +
    '<div class="pool-value">' + fmtInt(poolTotal(m)) + "</div></div></div>" +
    '<div class="actions">' +
    '<button type="button" class="btn fav' + (fav ? " active" : "") + '" data-action="fav" data-key="' + esc(key) + '">' + (fav ? "★ " : "☆ ") + esc(fav ? t().favorited : t().favorite) + "</button>" +
    '<button type="button" class="btn" data-action="detail" data-key="' + esc(key) + '">' + esc(t().details) + "</button>" +
    '<button type="button" class="btn" data-action="evidence" data-key="' + esc(key) + '">' + esc(t().submitEvidence) + "</button>" +
    (m.delphiUrl ? '<a class="btn open-btn" href="' + esc(m.delphiUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(t().openMarket) + "</a>" : "") +
    "</div></div></article>";
}

function renderMarkets() {
  const list = visibleMarkets();
  if (!list.length) {
    $("#groups").innerHTML = '<div class="empty">' + esc(activeFilter === "favorites" ? t().noFavorites : t().noMarkets) + "</div>";
    return;
  }
  const groups = new Map();
  for (const m of list) {
    const key = categoryOf(m);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }
  $("#groups").innerHTML = [...groups.entries()]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([key, items]) => {
      const open = items.filter((m) => String(m.status).toLowerCase() === "open").length;
      const ev = items.filter((m) => m.evidenceOpen).length;
      return '<section class="group"><div class="group-head"><h2>' + esc(categoryName(key)) + "</h2>" +
        "<span>" + esc(t().groupMeta(items.length, open, ev)) + '</span></div>' +
        '<div class="grid">' + items.map(card).join("") + "</div></section>";
    }).join("");
  document.querySelectorAll("[data-action]").forEach((btn) =>
    btn.addEventListener("click", () => handleCardAction(btn.dataset.action, btn.dataset.key)));
}

function handleCardAction(action, key) {
  if (action === "fav") {
    if (favorites.has(key)) favorites.delete(key); else favorites.add(key);
    try { localStorage.setItem(FAV_KEY, JSON.stringify([...favorites])); } catch {}
    document.querySelector('[data-filter="favorites"]').textContent = t().favorites(favorites.size);
    renderMarkets();
    if (modalKey === key) renderModal(false);
  } else if (action === "detail") openModal(key, false);
  else if (action === "evidence") openModal(key, true);
}

function detailItem(label, value) {
  return '<tr><th>' + esc(label) + '</th><td>' + esc(value ?? "—") + "</td></tr>";
}

function renderModal(focusEvidence) {
  const m = markets.find((item) => marketKey(item) === modalKey);
  if (!m) { closeModal(); return; }
  const key = marketKey(m), p = yesProb(m), fav = favorites.has(key);
  const criteria = m.resolutionCriteria || m.resolution_criteria || "";
  const sources = Array.isArray(m.dataSources) ? m.dataSources.join(" · ") : (m.dataSources || "");
  $("#modal").innerHTML =
    '<div class="modal-head"><div><div class="cat-label">' + esc(categoryName(categoryOf(m))) + "</div>" +
    "<h2>" + esc(m.question || t().untitled) + '</h2></div>' +
    '<button type="button" class="close-btn" id="modal-close" aria-label="' + esc(t().close) + '">×</button></div>' +
    '<table class="modal-table"><tbody>' +
    detailItem(t().detailCategory, categoryName(categoryOf(m))) +
    detailItem(t().detailStatus, statusInfo(m).label) +
    detailItem(t().detailYesNo, p === null ? "—" : (p * 100).toFixed(1) + "% / " + ((1 - p) * 100).toFixed(1) + "%") +
    detailItem(t().detailDeadline, fmtDate(deadlineOf(m)) + " · " + relative(deadlineOf(m))) +
    detailItem(t().detailEvidenceDeadline, fmtDate(m.evidenceCutoffAt)) +
    detailItem(t().detailEvidence, m.evidenceOpen ? t().evidenceOpen : t().evidenceClosed) +
    detailItem(t().detailPool, fmtInt(poolTotal(m))) +
    detailItem(t().detailPoolLeft, fmtInt(poolLeft(m))) +
    detailItem(t().detailJudgement, fmtInt(m?.pots?.judgement) + " / " + fmtInt(m?.potsRemaining?.judgement)) +
    detailItem(t().detailSettlement, fmtInt(m?.pots?.settlement) + " / " + fmtInt(m?.potsRemaining?.settlement)) +
    detailItem(t().detailListed, fmtDate(m.listedAt)) +
    detailItem(t().detailAddress, m.address || "—") +
    (criteria ? detailItem(t().detailCriteria, criteria) : "") +
    (sources ? detailItem(t().detailSources, sources) : "") +
    "</div>" +
    "</tbody></table>" + "<h3>" + esc(t().poolAnalysis) + "</h3>" + poolSplitHtml(num(m?.pots?.judgement), num(m?.pots?.settlement)) + "<h3>" + esc(t().curve) + '</h3><div class="chart-box">' + sparkline(key, 640, 150) +
    '<div class="chart-meta"><span>' + esc(curveMeta(key)) + (curveStatsText(key) ? " · " + esc(curveStatsText(key)) : "") + "</span><span>" +
    esc(p === null ? "—" : "YES " + (p * 100).toFixed(1) + "%") + "</span></div></div>" +
    '<div class="actions" style="margin-top:16px">' +
    '<button type="button" class="btn fav' + (fav ? " active" : "") + '" id="modal-fav">' + (fav ? "★ " : "☆ ") + esc(fav ? t().favorited : t().favorite) + "</button>" +
    (m.delphiUrl ? '<a class="btn open-btn" href="' + esc(m.delphiUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(t().openMarket) + "</a>" : "") +
    "</div>" +
    '<h3 id="evidence-form-title">' + esc(t().evidenceTitle) + "</h3>" +
    '<p class="hint">' + esc(t().evidenceHint) + "</p>" +
    '<form id="evidence-form"><div class="form-grid">' +
    '<label class="field">' + esc(t().conclusion) + '<select id="ev-conclusion"><option>Yes</option><option>No</option></select></label>' +
    '<label class="field">' + esc(t().confidence) + '<input id="ev-confidence" type="number" min="0" max="1" step="0.01" value="0.80" /></label>' +
    '<label class="field full">' + esc(t().summary) + '<textarea id="ev-summary" rows="3" placeholder="' + esc(t().summaryPlaceholder) + '"></textarea></label>' +
    '<label class="field">' + esc(t().sourceUrl) + '<input id="ev-source-url" type="url" placeholder="https://example.com/source" /></label>' +
    '<label class="field">' + esc(t().sourceName) + '<input id="ev-source-name" type="text" /></label>' +
    '</div><div class="form-actions"><button class="submit-btn" type="submit">' + esc(t().generate) + "</button></div></form>" +
    '<div class="result" id="ev-result"><p class="hint" id="ev-result-text"></p>' +
    '<textarea id="ev-json" readonly></textarea>' +
    '<div class="form-actions"><button type="button" class="btn" id="ev-copy">' + esc(t().copyJson) + "</button>" +
    (m.delphiUrl ? '<a class="btn open-btn" href="' + esc(m.delphiUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(t().openMarket) + "</a>" : "") +
    "</div></div>";
  $("#modal-close").addEventListener("click", closeModal);
  $("#modal-fav").addEventListener("click", () => handleCardAction("fav", key));
  $("#evidence-form").addEventListener("submit", (event) => submitEvidence(event, m));
  const copyBtn = $("#ev-copy");
  if (copyBtn) copyBtn.addEventListener("click", async () => {
    const text = $("#ev-json").value;
    try { await navigator.clipboard.writeText(text); } catch { $("#ev-json").select(); document.execCommand("copy"); }
    copyBtn.textContent = t().copied;
  });
  if (focusEvidence) $("#evidence-form-title").scrollIntoView({ behavior: "smooth", block: "start" });
}

function openModal(key, focusEvidence) {
  modalKey = key;
  modalFocusEvidence = focusEvidence;
  $("#overlay").classList.add("show");
  document.body.style.overflow = "hidden";
  renderModal(focusEvidence);
}
function closeModal() {
  modalKey = null;
  $("#overlay").classList.remove("show");
  document.body.style.overflow = "";
}
$("#overlay").addEventListener("click", (event) => { if (event.target === $("#overlay")) closeModal(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });

function submitEvidence(event, m) {
  event.preventDefault();
  const summary = $("#ev-summary").value.trim();
  const sourceUrl = $("#ev-source-url").value.trim();
  if (!summary) { alert(t().requiredSummary); return; }
  let parsed;
  try { parsed = new URL(sourceUrl); } catch { alert(t().invalidUrl); return; }
  if (!["http:", "https:"].includes(parsed.protocol)) { alert(t().invalidUrl); return; }
  const confidence = Math.min(1, Math.max(0, Number($("#ev-confidence").value) || 0));
  const payload = {
    market_id: m.address || marketKey(m),
    market_url: m.delphiUrl || "",
    question: m.question || "",
    conclusion: $("#ev-conclusion").value,
    summary,
    evidence: [{
      source_url: sourceUrl,
      source_name: $("#ev-source-name").value.trim(),
      confidence
    }],
    created_at: new Date().toISOString()
  };
  const records = loadJSON(SUBMISSIONS_KEY, []);
  records.push(payload);
  try { localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(records.slice(-200))); } catch {}
  $("#ev-json").value = JSON.stringify(payload, null, 2);
  $("#ev-result-text").textContent = t().savedLocal;
  $("#ev-result").classList.add("show");
  $("#ev-result").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function pctText(v) { return v === null || v === undefined ? "—" : (v * 100).toFixed(1) + "%"; } function poolSplitHtml(j, s) { const total = j + s; const jp = total ? j / total * 100 : 0; return '<div class="split-bar"><span class="judgement" style="width:' + jp + '%"></span><span class="settlement" style="width:' + (100 - jp) + '%"></span></div><div class="legend"><span><i style="background:var(--accent)"></i>judgement ' + fmtInt(j) + ' (' + jp.toFixed(1) + '%)</span><span><i style="background:var(--teal)"></i>settlement ' + fmtInt(s) + ' (' + (100 - jp).toFixed(1) + '%)</span></div>'; } function curveStatsText(key) { const pts = Array.isArray(history[key]) ? history[key].map((p) => p[1]) : []; if (!pts.length) return ""; const avg = pts.reduce((a, b) => a + b, 0) / pts.length; return t().curveStats(pctText(Math.min(...pts)), pctText(Math.max(...pts)), pctText(avg)); } const DONUT_COLORS = ["#6d7cff", "#38e1c6", "#f5b84c", "#fb7185", "#34d399", "#a78bfa", "#38bdf8", "#f472b6"]; function donutPanel(title, items, centerTop, centerBottom) { const total = items.reduce((s, i) => s + i.value, 0) || 1; const r = 54; const c = 2 * Math.PI * r; let offset = 0; const segments = items.map((item, idx) => { const frac = item.value / total; const dash = Math.max(0, frac * c - 2); const seg = '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + DONUT_COLORS[idx % DONUT_COLORS.length] + '" stroke-width="22" stroke-dasharray="' + dash.toFixed(2) + ' ' + (c - dash).toFixed(2) + '" stroke-dashoffset="' + (-offset * c).toFixed(2) + '" transform="rotate(-90 70 70)"><title>' + esc(item.label) + ' ' + (frac * 100).toFixed(1) + '%</title></circle>'; offset += frac; return seg; }).join(""); const legend = items.map((item, idx) => '<li><i style="background:' + DONUT_COLORS[idx % DONUT_COLORS.length] + '"></i><span class="dl-label">' + esc(item.label) + '</span><strong>' + (item.value / total * 100).toFixed(1) + '%</strong></li>').join(""); return '<div class="panel donut-panel"><h3>' + esc(title) + '</h3><div class="donut-wrap"><svg class="donut-svg" viewBox="0 0 140 140" role="img" aria-label="' + esc(title) + '"><circle cx="70" cy="70" r="' + r + '" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="22"></circle>' + segments + '<text x="70" y="68" text-anchor="middle" class="donut-center-top">' + esc(centerTop) + '</text><text x="70" y="88" text-anchor="middle" class="donut-center-bottom">' + esc(centerBottom) + '</text></svg><ul class="donut-legend">' + legend + '</ul></div></div>'; } function renderAnalytics() { const el = $("#analytics"); if (!el) return; if (!markets.length) { el.innerHTML = ""; const h = $("#analytics-home"); if (h) h.innerHTML = ""; return; } const totalPool = markets.reduce((s, m) => s + poolTotal(m), 0); const cats = new Map(); for (const m of markets) { const key = categoryOf(m); if (!cats.has(key)) cats.set(key, { n: 0, open: 0, ev: 0, probs: [], pool: 0 }); const c = cats.get(key); c.n += 1; if (String(m.status).toLowerCase() === "open") c.open += 1; if (m.evidenceOpen) c.ev += 1; const p = yesProb(m); if (p !== null) c.probs.push(p); c.pool += poolTotal(m); } const catRows = [...cats.entries()].sort((a, b) => b[1].n - a[1].n).map(([key, c]) => { const avg = c.probs.length ? c.probs.reduce((a, b) => a + b, 0) / c.probs.length : null; const share = totalPool ? c.pool / totalPool * 100 : 0; return '<tr><td>' + esc(categoryName(key)) + '<div class="share-bar"><span style="width:' + share.toFixed(1) + '%"></span></div></td><td>' + c.n + '</td><td>' + c.open + '</td><td>' + c.ev + '</td><td>' + pctText(avg) + '</td><td>' + fmtInt(c.pool) + ' (' + share.toFixed(1) + '%)</td></tr>'; }).join(""); const buckets = Array(10).fill(0); for (const m of markets) { const p = yesProb(m); if (p !== null) buckets[Math.min(9, Math.floor(p * 10))] += 1; } const maxBucket = Math.max(1, ...buckets); const hist = buckets.map((n, i) => '<div class="hist-col"><span class="hist-n">' + n + '</span><div class="hist-bar" style="height:' + Math.max(3, n / maxBucket * 105) + 'px"></div><span class="hist-x">' + (i * 10) + '–' + ((i + 1) * 10) + '</span></div>').join(""); const pools = markets.map(poolTotal).sort((a, b) => a - b); const median = pools.length ? pools[Math.floor(pools.length / 2)] : 0; const avgPool = markets.length ? totalPool / markets.length : 0; const judgement = markets.reduce((s, m) => s + num(m?.pots?.judgement), 0); const settlement = markets.reduce((s, m) => s + num(m?.pots?.settlement), 0); const left = markets.reduce((s, m) => s + poolLeft(m), 0); const top = [...markets].sort((a, b) => poolTotal(b) - poolTotal(a)).slice(0, 5).map((m) => '<li><span class="q">' + esc(m.question || t().untitled) + '</span><span class="v">' + fmtInt(poolTotal(m)) + '</span></li>').join(""); const statuses = new Map(); for (const m of markets) { const label = m.status || t().unknown; statuses.set(label, (statuses.get(label) || 0) + 1); } const statusPills = [...statuses.entries()].sort((a, b) => b[1] - a[1]).map(([label, n]) => '<span class="status-pill">' + esc(label) + ' <strong>' + n + '</strong></span>').join(""); const allProbs = markets.map(yesProb).filter((p) => p !== null); const avgYes = allProbs.length ? allProbs.reduce((a, b) => a + b, 0) / allProbs.length : 0; const evOpen = markets.filter((m) => m.evidenceOpen).length; const sideCats = $("#side-cats"); if (sideCats) sideCats.innerHTML = [...cats.entries()].sort((a, b) => b[1].n - a[1].n).map(([key, c]) => '<a class="side-cat" href="#markets" data-side-category="' + esc(key) + '"><span>' + esc(categoryName(key)) + '</span><strong>' + c.n + '</strong></a>').join(""); const donuts = '<div class="donut-grid">' + donutPanel(t().donutCat, [...cats.entries()].sort((a, b) => b[1].pool - a[1].pool).map(([key, c]) => ({ label: categoryName(key), value: c.pool })), String(markets.length), t().donutMarkets) + donutPanel(t().donutStatus, [...statuses.entries()].sort((a, b) => b[1] - a[1]).map(([label, n]) => ({ label, value: n })), String(markets.length), t().donutMarkets) + donutPanel(t().donutYes, [{ label: "YES", value: avgYes }, { label: "NO", value: 1 - avgYes }], pctText(avgYes), "YES") + donutPanel(t().donutEvidence, [{ label: t().colEvidence, value: evOpen }, { label: t().evidenceClosed, value: markets.length - evOpen }], String(evOpen), t().colEvidence) + '</div>'; const hbar = (label, frac, valueText, color) => '<div class="hbar-row"><span class="hbar-label">' + esc(label) + '</span><span class="hbar-track"><span class="hbar-fill" style="width:' + Math.max(0, Math.min(100, frac * 100)).toFixed(1) + '%;background:' + color + '"></span></span><strong>' + esc(valueText) + '</strong></div>'; const catBars = [...cats.entries()].map(([key, c]) => ({ label: categoryName(key), avg: c.probs.length ? c.probs.reduce((a, b) => a + b, 0) / c.probs.length : 0 })).sort((a, b) => b.avg - a.avg).map((c, i) => hbar(c.label, c.avg, pctText(c.avg), DONUT_COLORS[i % DONUT_COLORS.length])).join(""); const nowMs = Date.now(); const closeBuckets = [0, 0, 0, 0]; for (const m of markets) { const ts = Date.parse(m.closesAt || ""); if (!Number.isFinite(ts) || ts <= nowMs) closeBuckets[0] += 1; else if (ts - nowMs <= 86400000) closeBuckets[1] += 1; else if (ts - nowMs <= 172800000) closeBuckets[2] += 1; else closeBuckets[3] += 1; } const closeLabels = [t().closedBucket, t().within24, t().d1to2, t().after2]; const closeBars = closeBuckets.map((n, i) => hbar(closeLabels[i], markets.length ? n / markets.length : 0, String(n), DONUT_COLORS[(i + 2) % DONUT_COLORS.length])).join(""); const topYesBars = [...markets].filter((m) => yesProb(m) !== null).sort((a, b) => yesProb(b) - yesProb(a)).slice(0, 6).map((m, i) => hbar(m.question || t().untitled, yesProb(m), pctText(yesProb(m)), DONUT_COLORS[(i + 4) % DONUT_COLORS.length])).join(""); const byDay = new Map(); for (const m of markets) { const d = String(m.closesAt || "").slice(0, 10); if (d) byDay.set(d, (byDay.get(d) || 0) + 1); } const days = [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])); const maxDay = Math.max(1, ...days.map((d) => d[1])); const linePts = days.map((d, i) => (20 + i * (520 / Math.max(1, days.length - 1))).toFixed(1) + "," + (160 - d[1] / maxDay * 130).toFixed(1)).join(" "); const lineDots = days.map((d, i) => '<circle cx="' + (20 + i * (520 / Math.max(1, days.length - 1))).toFixed(1) + '" cy="' + (160 - d[1] / maxDay * 130).toFixed(1) + '" r="4" fill="#38e1c6"><title>' + esc(d[0]) + ': ' + d[1] + '</title></circle>').join(""); const linePanel = '<div class="panel line-panel"><h3>' + esc(t().lineChart) + '</h3><svg class="line-svg" viewBox="0 0 560 190" role="img"><polygon points="20,170 ' + linePts + ' 540,170" fill="rgba(56,225,198,.14)"></polygon><polyline points="' + linePts + '" fill="none" stroke="#38e1c6" stroke-width="3" stroke-linejoin="round"></polyline>' + lineDots + '<text x="20" y="186" class="line-label">' + esc(days[0]?.[0] || "") + '</text><text x="540" y="186" text-anchor="end" class="line-label">' + esc(days[days.length - 1]?.[0] || "") + '</text></svg></div>'; const heatBuckets = [0, 20, 40, 60, 80]; const heatRowsData = [...cats.entries()].map(([key, c]) => ({ label: categoryName(key), cells: heatBuckets.map((lo) => c.probs.filter((p) => p * 100 >= lo && p * 100 < lo + 20).length) })); const heatMax = Math.max(1, ...heatRowsData.flatMap((r) => r.cells)); const heatPanel = '<div class="panel heat-panel"><h3>' + esc(t().heatmap) + '</h3><table class="heat-table"><thead><tr><th></th>' + heatBuckets.map((lo) => '<th>' + lo + '–' + (lo + 20) + '</th>').join("") + '</tr></thead><tbody>' + heatRowsData.map((r) => '<tr><th>' + esc(r.label) + '</th>' + r.cells.map((n) => '<td style="background:rgba(56,225,198,' + (0.06 + n / heatMax * 0.82).toFixed(2) + ')">' + n + '</td>').join("") + '</tr>').join("") + '</tbody></table></div>'; const chartRow = '<div class="chart-row">' + '<div class="panel"><h3>' + esc(t().catAvgYes) + '</h3>' + catBars + '</div>' + '<div class="panel"><h3>' + esc(t().closingDist) + '</h3>' + closeBars + '</div>' + '<div class="panel"><h3>' + esc(t().topYes) + '</h3>' + topYesBars + '</div>' + linePanel + heatPanel + '</div>'; const homeEl = $("#analytics-home"); if (homeEl) homeEl.innerHTML = donuts + chartRow; el.innerHTML = '<div class="analytics-head"><h2>' + esc(t().analytics) + '</h2><span>' + esc(t().analyticsSub) + '</span></div>' + '<div class="analytics-grid">' + '<div class="panel"><h3>' + esc(t().catStats) + '</h3><table class="data-table"><thead><tr><th>' + esc(t().colCategory) + '</th><th>' + esc(t().colMarkets) + '</th><th>' + esc(t().colOpen) + '</th><th>' + esc(t().colEvidence) + '</th><th>' + esc(t().colAvgYes) + '</th><th>' + esc(t().colPool) + '</th></tr></thead><tbody>' + catRows + '</tbody></table></div>' + '<div class="panel"><h3>' + esc(t().probDist) + '</h3><div class="hist">' + hist + '</div><h3 style="margin-top:16px">' + esc(t().statusDist) + '</h3><div class="status-row">' + statusPills + '</div></div>' + '<div class="panel"><h3>' + esc(t().poolAnalysis) + '</h3>' + poolSplitHtml(judgement, settlement) + '<div class="status-row"><span class="status-pill">' + esc(t().remaining) + ' <strong>' + fmtInt(left) + '</strong></span><span class="status-pill">' + esc(t().medianPool) + ' <strong>' + fmtInt(median) + '</strong></span><span class="status-pill">' + esc(t().avgPool) + ' <strong>' + fmtInt(avgPool) + '</strong></span></div><h3 style="margin-top:16px">' + esc(t().topPools) + '</h3><ul class="top-list">' + top + '</ul></div>' + '</div>'; } function renderAll() { renderStats(); renderAnalytics(); renderCategoryBar(); renderMarkets(); }

async function fetchMarkets(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.markets || data.data || []);
    if (!Array.isArray(list) || !list.length) throw new Error("empty markets data");
    return list;
  } finally { clearTimeout(timer); }
}

async function loadMarkets() {
  if (loading) return;
  loading = true;
  const btn = $("#refresh-btn");
  btn.disabled = true; btn.textContent = t().refreshing;
  try {
    try { markets = await fetchMarkets(DATA_URL); lastSource = "direct"; }
    catch (e) { markets = await fetchMarkets(FALLBACK_URL); lastSource = "snapshot"; }
    loadState = "ok"; lastUpdated = new Date();
    recordHistory();
    renderAll();
    if (modalKey) renderModal(false);
  } catch (err) {
    loadState = "error"; lastError = err?.message || String(err);
    if (!markets.length) $("#groups").innerHTML = '<div class="empty">' + esc(t().failed) + "</div>";
  } finally {
    loading = false; btn.disabled = false; btn.textContent = t().refresh;
    countdown = REFRESH_SECONDS; renderStatus();
  }
}

function setLanguage(next) {
  if (!I18N[next]) return;
  lang = next;
  localStorage.setItem("delphi-dashboard-lang", lang);
  applyLanguage();
}
$("#lang-zh").addEventListener("click", () => setLanguage("zh"));
$("#lang-en").addEventListener("click", () => setLanguage("en"));
document.querySelectorAll("[data-filter]").forEach((btn) =>
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-filter]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderMarkets();
  }));
$("#search").addEventListener("input", renderMarkets);
$("#sort").addEventListener("change", renderMarkets);
$("#refresh-btn").addEventListener("click", loadMarkets);

applyLanguage();
loadMarkets();
setInterval(() => {
  if (document.hidden || loading) return;
  countdown -= 1;
  if (countdown <= 0) loadMarkets(); else renderStatus();
}, 1000);

document.addEventListener("click", (event) => { const card = event.target.closest(".card"); if (!card || event.target.closest("button, a")) return; const detailBtn = [...card.querySelectorAll("button")].find((b) => b.dataset.action === "detail" || /详情|Details/.test(b.textContent)); if (detailBtn) detailBtn.click(); });

function scrollToGroups() { showView("markets"); }
function applyCategory(label) { const chip = [...document.querySelectorAll("#category-bar button")].find((b) => b.textContent.trim().startsWith(label)); if (chip) { chip.click(); scrollToGroups(); return true; } return false; }
function openMarketByTitle(title) { const card = [...document.querySelectorAll(".card")].find((c) => (c.querySelector("h3")?.textContent || "").trim() === title); if (!card) return false; const btn = [...card.querySelectorAll("button")].find((b) => /详情|Details/.test(b.textContent)); if (btn) { btn.click(); return true; } return false; }
function chartLabelClick(label) { window.__chartReady = true;
  if (!label) return;
  if (applyCategory(label)) return;
  if (label === "open") { document.querySelector('[data-filter="open"]')?.click(); scrollToGroups(); return; }
  if (/证据开放|Evidence open/.test(label)) { document.querySelector('[data-filter="evidence"]')?.click(); scrollToGroups(); return; }
  if (label === "YES" || label === "NO") { const s = document.querySelector("#sort"); if (s) { s.value = label === "YES" ? "yes-desc" : "yes-asc"; s.dispatchEvent(new Event("change", { bubbles: true })); } scrollToGroups(); return; }
  if (openMarketByTitle(label)) return; scrollToGroups(); }
document.addEventListener("click", (event) => {
  const side = event.target.closest(".side-cat");
  if (side) { event.preventDefault(); chartLabelClick(side.querySelector("span")?.textContent.trim()); return; }
  const legend = event.target.closest(".donut-legend li");
  if (legend) { chartLabelClick(legend.querySelector(".dl-label")?.textContent.trim()); return; }
  const seg = event.target.closest(".donut-svg circle title");
  if (seg) { chartLabelClick(seg.textContent.replace(/\s+[\d.]+%$/, "").trim()); return; }
  const hbar = event.target.closest(".hbar-row");
  if (hbar) { chartLabelClick(hbar.querySelector(".hbar-label")?.textContent.trim()); return; }
  const heat = event.target.closest(".heat-table tbody tr");
  if (heat) { chartLabelClick(heat.querySelector("th")?.textContent.trim()); return; }
  const row = event.target.closest(".data-table tbody tr");
  if (row) { chartLabelClick(row.querySelector("td")?.childNodes[0]?.textContent.trim()); return; }
  const hist = event.target.closest(".hist-col");
  if (hist) { chartLabelClick("YES"); return; }
  const topItem = event.target.closest(".top-list li");
  if (topItem) { chartLabelClick(topItem.querySelector(".q")?.textContent.trim()); return; }
});

// Sidebar view router: home is charts only; lists/tables live in their own views.
function showView(name) {
  ["overview", "analytics", "markets"].forEach((v) => {
    const el = document.querySelector("#view-" + v);
    if (el) el.hidden = v !== name;
  });
  document.querySelectorAll(".side-nav a").forEach((a) => {
    const isFav = a.dataset.navFilter === "favorites";
    a.classList.toggle("active", a.dataset.view === name && (name !== "markets" || isFav === (activeFilter === "favorites")));
  });
  window.scrollTo({ top: 0 });
}
document.querySelectorAll(".side-nav a[data-view]").forEach((a) => {
  a.addEventListener("click", (event) => {
    event.preventDefault();
    if (a.dataset.navFilter) {
      activeFilter = a.dataset.navFilter;
      document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("active", b.dataset.filter === activeFilter));
      renderMarkets();
    } else if (a.dataset.view === "markets" && activeFilter === "favorites") {
      activeFilter = "all";
      document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("active", b.dataset.filter === "all"));
      renderMarkets();
    }
    showView(a.dataset.view);
    history.replaceState(null, "", a.getAttribute("href"));
  });
});
if (location.hash === "#analytics") showView("analytics");
else if (location.hash === "#markets" || location.hash === "#groups") showView("markets");
else if (location.hash === "#favorites") { activeFilter = "favorites"; showView("markets"); }
else showView("overview");
