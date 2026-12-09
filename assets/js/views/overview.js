// Overview view: status line and headline stats.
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
