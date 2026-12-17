const KEY = "arche.creation.v2";

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]));
}

export function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function loadDesign(fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "");
    if (parsed?.version === 2 && parsed.columns && parsed.windows && parsed.arches) return parsed;
  } catch {
    return clone(fallback);
  }
  return clone(fallback);
}

export function saveDesign(design) {
  localStorage.setItem(KEY, JSON.stringify(design));
}
