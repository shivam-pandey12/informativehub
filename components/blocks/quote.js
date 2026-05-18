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
    type: "quote",
    content: String(content || "").trim(),
  };
}

function renderHtml(block) {
  return `
    <blockquote class="quote-block surface-panel" data-reveal>
      <span class="quote-block__mark">&ldquo;</span>
      <p class="quote-block__text">${escapeHtml(block.content)}</p>
    </blockquote>
  `;
}

function extractText(block) {
  return block.content || "";
}

module.exports = { create, renderHtml, extractText };
