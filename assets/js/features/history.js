// Local YES-probability history and sparklines.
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
