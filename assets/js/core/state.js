// Shared state, DOM/format helpers, market field accessors.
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
