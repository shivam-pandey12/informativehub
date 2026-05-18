const { escapeHtml, normalizeInlineText, parseLabeledSections } = require("./shared");

function create(content) {
  const sections = parseLabeledSections(content);
  return {
    type: "comparison",
    left: sections.left || [],
    right: sections.right || [],
  };
}

function renderColumn(title, paragraphs) {
  return `
    <article class="comparison-block__column">
      <p class="comparison-block__label">${escapeHtml(title)}</p>
      ${paragraphs.map((paragraph) => `<p class="comparison-block__text">${escapeHtml(paragraph)}</p>`).join("")}
    </article>
  `;
}

function renderHtml(block) {
  return `
    <section class="comparison-block surface-panel" data-reveal>
      <div class="comparison-block__grid">
        ${renderColumn("Left", block.left || [])}
        ${renderColumn("Right", block.right || [])}
      </div>
    </section>
  `;
}

function extractText(block) {
  return [...(block.left || []), ...(block.right || [])].map((item) => normalizeInlineText(item)).join(" ");
}

module.exports = { create, renderHtml, extractText };
