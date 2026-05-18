const { escapeHtml, normalizeInlineText } = require("./shared");

function create(content) {
  const items = String(content || "")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^\s*[-*+]\s*/, ""))
    .map((line) => {
      const [label, ...rest] = line.split(":");
      return {
        label: normalizeInlineText(label),
        text: normalizeInlineText(rest.join(":")),
      };
    })
    .filter((item) => item.label || item.text);

  return {
    type: "timeline",
    items,
  };
}

function renderHtml(block) {
  return `
    <section class="timeline-block surface-panel" data-reveal>
      <div class="timeline-block__top">
        <p class="section-kicker">Timeline</p>
      </div>
      <div class="timeline-block__list">
        ${(block.items || [])
          .map(
            (item) => `
              <article class="timeline-block__item">
                <div class="timeline-block__dot" aria-hidden="true"></div>
                <div class="timeline-block__content">
                  <p class="timeline-block__label">${escapeHtml(item.label)}</p>
                  <p class="timeline-block__text">${escapeHtml(item.text)}</p>
                </div>
              </article>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function extractText(block) {
  return (block.items || []).map((item) => `${item.label} ${item.text}`).join(" ");
}

module.exports = { create, renderHtml, extractText };
