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
    if (modalKey) renderModal(false);
  } catch (err) {
    loadState = "error"; lastError = err?.message || String(err);
    if (!markets.length) $("#groups").innerHTML = '<div class="empty">' + esc(t().failed) + "</div>";
  } finally {
    loading = false; btn.disabled = false; btn.textContent = t().refresh;
    countdown = REFRESH_SECONDS; renderStatus();
  }
}
