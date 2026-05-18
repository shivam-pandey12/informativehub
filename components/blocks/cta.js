const { escapeHtml, normalizeInlineText, parseLabeledSections } = require("./shared");

function create(content) {
  const sections = parseLabeledSections(content);
  const label = sections.label?.[0] || normalizeInlineText(content) || "Read next";
  const href = sections.href?.[0] || sections.link?.[0] || "";

  return {
    type: "cta",
    label,
    href: href.trim(),
  };
}

function renderHtml(block) {
  const element = block.href
    ? `<a class="cta-block__link" href="${escapeHtml(block.href)}">${escapeHtml(block.label)}</a>`
    : `<span class="cta-block__link">${escapeHtml(block.label)}</span>`;

  return `
    <section class="cta-block surface-panel" data-reveal>
      <p class="section-kicker">Continue exploring</p>
      ${element}
    </section>
  `;
}

function extractText(block) {
  return `${block.label || ""} ${block.href || ""}`.trim();
}

module.exports = { create, renderHtml, extractText };
