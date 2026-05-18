const { escapeHtml } = require("./shared");

function parseRow(line) {
  return String(line)
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function create(content) {
  const lines = String(content || "")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const headers = parseRow(lines[0] || "");
  const rows = lines.slice(2).map(parseRow).filter((row) => row.length);

  return {
    type: "table",
    headers,
    rows,
  };
}

function renderHtml(block) {
  return `
    <section class="table-block surface-panel" data-reveal>
      <div class="table-block__scroll">
        <table class="table-block__table">
          <thead>
            <tr>${(block.headers || []).map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${(block.rows || [])
              .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
              .join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function extractText(block) {
  return [...(block.headers || []), ...(block.rows || []).flat()].join(" ");
}

module.exports = { create, renderHtml, extractText };
