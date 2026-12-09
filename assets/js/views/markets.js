// Markets view: category bar, filtering, list rendering, card actions.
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
