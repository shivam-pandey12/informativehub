function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function create(content) {
  const config = JSON.parse(String(content || "").trim());
  const labels = Array.isArray(config.labels) ? config.labels : [];
  const values = Array.isArray(config.data) ? config.data : [];
  return {
    type: "graph",
    config,
    labels,
    values,
    title: config.title || config.caption || "",
  };
}

function renderHtml(block) {
  const encodedConfig = encodeURIComponent(JSON.stringify(block.config || {}));
  return `
    <figure class="article-graph surface-panel" data-reveal>
      <div class="article-graph__top">
        <div>
          <p class="section-kicker">Visual data</p>
          ${block.title ? `<h3 class="article-graph__title">${escapeHtml(block.title)}</h3>` : ""}
        </div>
        <span class="meta-pill">${escapeHtml((block.config && block.config.type) || "chart")}</span>
      </div>
      <div class="article-graph__canvas-shell">
        <canvas class="article-graph__canvas" data-chart-config="${encodedConfig}"></canvas>
      </div>
      <div class="article-graph__fallback">
        <table class="article-graph__table">
          <thead>
            <tr><th>Label</th><th>Value</th></tr>
          </thead>
          <tbody>
            ${(block.labels || [])
              .map((label, index) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(block.values[index] ?? "")}</td></tr>`)
              .join("")}
          </tbody>
        </table>
      </div>
    </figure>
  `;
}

function extractText(block) {
  return [...(block.labels || []), ...(block.values || []).map(String), block.title || ""].join(" ");
}

module.exports = { create, renderHtml, extractText };
