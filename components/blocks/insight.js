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
    type: "insight",
    content: String(content || "").trim(),
  };
}

function renderHtml(block) {
  return `
    <div class="insight-line" data-reveal>
      <span class="insight-line__icon">&#9889;</span>
      <p class="insight-line__text">${escapeHtml(block.content)}</p>
    </div>
  `;
}

function extractText(block) {
  return block.content || "";
}

module.exports = { create, renderHtml, extractText };
