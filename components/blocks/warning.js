const { escapeHtml, normalizeInlineText } = require("./shared");

function create(content) {
  return {
    type: "warning",
    content: normalizeInlineText(content),
  };
}

function renderHtml(block) {
  return `
    <aside class="signal-box signal-box--warning surface-panel" data-reveal>
      <p class="signal-box__eyebrow">Warning</p>
      <p class="signal-box__text">${escapeHtml(block.content)}</p>
    </aside>
  `;
}

function extractText(block) {
  return block.content || "";
}

module.exports = { create, renderHtml, extractText };
