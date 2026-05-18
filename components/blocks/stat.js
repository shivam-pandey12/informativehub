const { escapeHtml, normalizeInlineText } = require("./shared");

function create(content) {
  return {
    type: "stat",
    content: normalizeInlineText(content),
  };
}

function renderHtml(block) {
  return `
    <section class="stat-block surface-panel" data-reveal>
      <p class="section-kicker">Key stat</p>
      <p class="stat-block__value">${escapeHtml(block.content)}</p>
    </section>
  `;
}

function extractText(block) {
  return block.content || "";
}

module.exports = { create, renderHtml, extractText };
