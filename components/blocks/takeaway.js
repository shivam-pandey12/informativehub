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
    type: "takeaway",
    content: String(content || "").trim(),
  };
}

function renderHtml(block) {
  return `
    <aside class="takeaway-box surface-panel" data-reveal>
      <p class="takeaway-box__eyebrow">Key takeaway</p>
      <p class="takeaway-box__text">${escapeHtml(block.content)}</p>
    </aside>
  `;
}

function extractText(block) {
  return block.content || "";
}

module.exports = { create, renderHtml, extractText };
