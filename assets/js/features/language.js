// Apply UI language to static controls.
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
