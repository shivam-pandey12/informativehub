const { escapeHtml, normalizeInlineText } = require("./shared");

function create(content) {
  return {
    type: "question",
    content: normalizeInlineText(content),
  };
}

function renderHtml(block) {
  return `
    <section class="question-block surface-panel" data-reveal>
      <p class="section-kicker">Question</p>
      <p class="question-block__text">${escapeHtml(block.content)}</p>
    </section>
  `;
}

function extractText(block) {
  return block.content || "";
}

module.exports = { create, renderHtml, extractText };
