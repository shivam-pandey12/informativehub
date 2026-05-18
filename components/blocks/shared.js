function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeInlineText(value = "") {
  return String(value)
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function splitParagraphs(content = "") {
  return String(content)
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((paragraph) => normalizeInlineText(paragraph))
    .filter(Boolean);
}

function parseLabeledSections(content = "") {
  const sections = {};
  let currentKey = null;

  String(content)
    .replace(/\r/g, "")
    .split("\n")
    .forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line) {
        if (currentKey) {
          sections[currentKey].push("");
        }
        return;
      }

      const match = line.match(/^([A-Za-z][A-Za-z ]+):\s*(.*)$/);
      if (match) {
        currentKey = match[1].trim().toLowerCase();
        sections[currentKey] = sections[currentKey] || [];
        if (match[2]) {
          sections[currentKey].push(match[2].trim());
        }
        return;
      }

      if (currentKey) {
        sections[currentKey].push(line);
      }
    });

  return Object.fromEntries(
    Object.entries(sections).map(([key, lines]) => [key, splitParagraphs(lines.join("\n"))])
  );
}

module.exports = {
  escapeHtml,
  normalizeInlineText,
  splitParagraphs,
  parseLabeledSections,
};
