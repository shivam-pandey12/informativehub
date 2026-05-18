const { escapeHtml, normalizeInlineText, parseLabeledSections } = require("./shared");

function create(content) {
  const sections = parseLabeledSections(content);
  const body = String(content || "").replace(/\r/g, "");

  const title = sections.title?.[0] || "Expand section";
  const stripped = body.replace(/^Title:\s*.*$/im, "").trim();
  const paragraphs = stripped
    .split(/\n\s*\n/)
    .map((paragraph) => normalizeInlineText(paragraph))
    
    .filter(Boolean);

  return {
    type: "toggle",
    title,
    paragraphs,
  };
}

function renderHtml(block) {
  return `
    <details class="toggle-block surface-panel" data-reveal>
      <summary class="toggle-block__summary">${escapeHtml(block.title)}</summary>
      <div class="toggle-block__content">
        ${(block.paragraphs || []).map((paragraph) => `<p class="toggle-block__text">${escapeHtml(paragraph)}</p>`).join("")}
      </div>
    </details>
  `;
}

function extractText(block) {
  return [block.title, ...(block.paragraphs || [])].join(" ");
}

module.exports = { create, renderHtml, extractText };
