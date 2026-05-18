const { escapeHtml, normalizeInlineText, parseLabeledSections } = require("./shared");

function create(content) {
  const sections = parseLabeledSections(content);
  return {
    type: "case",
    title: sections.title?.[0] || "Case Study",
    problem: sections.problem || [],
    solution: sections.solution || [],
    result: sections.result || [],
  };
}

function renderSection(title, paragraphs) {
  if (!paragraphs.length) {
    return "";
  }

  return `
    <article class="case-block__section">
      <p class="case-block__label">${escapeHtml(title)}</p>
      ${paragraphs.map((paragraph) => `<p class="case-block__text">${escapeHtml(paragraph)}</p>`).join("")}
    </article>
  `;
}

function renderHtml(block) {
  return `
    <section class="case-block surface-panel" data-reveal>
      <div class="case-block__top">
        <p class="section-kicker">Case study</p>
        <h3 class="case-block__title">${escapeHtml(block.title)}</h3>
      </div>
      <div class="case-block__grid">
        ${renderSection("Problem", block.problem || [])}
        ${renderSection("Solution", block.solution || [])}
        ${renderSection("Result", block.result || [])}
      </div>
    </section>
  `;
}

function extractText(block) {
  return [block.title, ...(block.problem || []), ...(block.solution || []), ...(block.result || [])]
    .map((item) => normalizeInlineText(item))
    .filter(Boolean)
    .join(" ");
}

module.exports = { create, renderHtml, extractText };
