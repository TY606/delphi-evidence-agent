// App entry: event bindings, chart/sidebar clicks, view router, init.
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
function chartLabelClick(label) {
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
  ["overview", "analytics", "prediction", "markets"].forEach((v) => {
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

// Prediction chat: keyword retrieval over live markets + weighted analysis.
function chatAnalyze(preset) {
  const input = $("#chat-input"), log = $("#chat-log");
  const q = (preset || input.value || "").trim(); if (!q) return;
  log.innerHTML += '<div class="msg user">' + esc(q) + '</div><div class="msg bot typing">检索数据源中…</div>';
  log.scrollTop = log.scrollHeight; input.value = "";
  setTimeout(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = markets.map((m) => {
      const text = ((m.question || "") + " " + (m.category || "")).toLowerCase();
      return { m, score: terms.reduce((s, t) => s + (text.includes(t) ? 1 : 0), 0) };
    }).filter((x) => x.score > 0 && yesProb(x.m) !== null).sort((a, b) => b.score - a.score || poolTotal(b.m) - poolTotal(a.m)).slice(0, 5);
    let html;
    if (!hits.length) html = '数据源中未检索到相关市场，换个关键词试试。';
    else {
      const w = hits.reduce((s, x) => s + poolTotal(x.m) + 1, 0);
      const avg = hits.reduce((s, x) => s + yesProb(x.m) * (poolTotal(x.m) + 1), 0) / w;
      const conf = Math.abs(avg - 0.5) * 2;
      const ev = hits.filter((x) => x.m.evidenceOpen).length;
      html = '<strong>预测 ' + (avg >= 0.5 ? "YES" : "NO") + '</strong> · 综合概率 ' + pctText(avg) + ' · 置信度 ' + (conf * 100).toFixed(0) + '%<br>检索 ' + hits.length + ' 个市场（奖池加权），其中证据开放 ' + ev + ' 个。' +
        hits.map((x) => '<div class="chat-hit"><button type="button" class="chat-hit-btn" data-chat-key="' + esc(marketKey(x.m)) + '">' + esc(x.m.question || "") + '</button><span>YES ' + pctText(yesProb(x.m)) + ' · ' + (x.m.evidenceOpen ? "证据开放" : "证据关闭") + ' · 点击查看证据链</span>' + (x.m.delphiUrl ? '<a href="' + esc(x.m.delphiUrl) + '" target="_blank" rel="noopener noreferrer">打开 Delphi 市场 ↗</a>' : "") + '</div>').join("");
    }
    const typing = log.querySelector(".typing"); if (typing) typing.outerHTML = '<div class="msg bot">结果已悬浮显示在主界面。</div>';
    const floatEl = $("#chat-float");
    if (floatEl) { floatEl.hidden = false; floatEl.innerHTML = '<div class="chat-float-head"><strong>预测分析结果</strong><button type="button" id="chat-float-close">×</button></div><div class="chat-float-body">' + html + '</div>';
      $("#chat-float-close")?.addEventListener("click", () => { floatEl.hidden = true; }); }
    log.scrollTop = log.scrollHeight;
  }, 450);
}
$("#chat-send")?.addEventListener("click", () => chatAnalyze());
$("#chat-input")?.addEventListener("keydown", (e) => { if (e.key === "Enter") chatAnalyze(); });
document.querySelectorAll("[data-chat-q]").forEach((b) => b.addEventListener("click", () => chatAnalyze(b.dataset.chatQ)));
$("#chat-clear")?.addEventListener("click", () => { $("#chat-log").innerHTML = '<div class="msg bot">已清空，输入新问题开始分析。</div>'; });

document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-chat-key]");
  if (btn) openModal(btn.dataset.chatKey, true);
});
