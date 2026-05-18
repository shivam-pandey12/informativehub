function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function create(content) {
  return {
    type: "pause",
    lines: String(content || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  };
}

function renderHtml(block) {
  return `
    <div class="thought-pause" data-reveal>
      ${(block.lines || []).map((line) => `<p class="thought-pause__line">${escapeHtml(line)}</p>`).join("")}
    </div>
  `;
}

function extractText(block) {
  return (block.lines || []).join(" ");
}

module.exports = { create, renderHtml, extractText };
