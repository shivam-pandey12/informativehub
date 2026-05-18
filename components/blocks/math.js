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
    type: "math",
    content: String(content || "").trim(),
  };
}

function renderHtml(block) {
  return `
    <figure class="article-math surface-panel" data-reveal>
      <p class="section-kicker">Math</p>
      <div class="article-math__formula" data-math-block="${escapeHtml(block.content)}">${escapeHtml(block.content)}</div>
    </figure>
  `;
}

function extractText(block) {
  return block.content || "";
}

module.exports = { create, renderHtml, extractText };
