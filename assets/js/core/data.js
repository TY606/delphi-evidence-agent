// Fetch live markets with same-origin snapshot fallback; refresh cycle.
async function fetchMarkets(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.markets || data.data || []);
    if (!Array.isArray(list) || !list.length) throw new Error("empty markets data");
    return { list, generatedAt: data?.generatedAt || null };
  } finally { clearTimeout(timer); }
}

async function loadMarkets() {
  if (loading) return;
  loading = true;
  const btn = $("#refresh-btn");
  btn.disabled = true; btn.textContent = t().refreshing;
  try {
    let result;
    try { result = await fetchMarkets(DATA_URL); lastSource = "direct"; }
    catch (e) { result = await fetchMarkets(FALLBACK_URL); lastSource = "snapshot"; }
    markets = result.list;
    loadState = "ok";
    lastUpdated = result.generatedAt ? new Date(result.generatedAt) : new Date();
    recordHistory();
    renderAll();
    loadChainActivity();
    if (modalKey) renderModal(false);
  } catch (err) {
    loadState = "error"; lastError = err?.message || String(err);
    if (!markets.length) $("#groups").innerHTML = '<div class="empty">' + esc(t().failed) + "</div>";
  } finally {
    loading = false; btn.disabled = false; btn.textContent = t().refresh;
    countdown = REFRESH_SECONDS; renderStatus();
  }
}

// Open on-chain source (Goldsky subgraph, CORS-enabled): latest gateway buys.
async function loadChainActivity() {
  const el = $("#chain-activity");
  if (!el) return;
  try {
    const res = await fetch(SUBGRAPH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: "{ gatewayBuys(first: 5, orderBy: timestamp_, orderDirection: desc) { timestamp_ marketProxy outcomeIdx tokensIn } }" })
    });
    const data = await res.json();
    const buys = data?.data?.gatewayBuys || [];
    if (!buys.length) { el.innerHTML = ""; return; }
    el.innerHTML = '<div class="panel"><h3>' + (lang === "zh" ? "链上最新交易（开放子图直连）" : "Latest on-chain buys (open subgraph)") + "</h3>" +
      buys.map((b) => '<div class="hbar-row"><span class="hbar-label">' + esc(String(b.marketProxy).slice(0, 10)) + "…</span><span>" +
        esc(new Date(Number(b.timestamp_) * 1000).toLocaleString(locale(), { hour12: false })) + "</span><strong>#" + esc(b.outcomeIdx) + "</strong></div>").join("") + "</div>";
  } catch { el.innerHTML = ""; }
}
