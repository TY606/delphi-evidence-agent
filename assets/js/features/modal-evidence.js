// Market detail modal and evidence-package form.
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
