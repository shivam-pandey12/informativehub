const quoteBlock = require("../components/blocks/quote");
const insightBlock = require("../components/blocks/insight");
const takeawayBlock = require("../components/blocks/takeaway");
const pauseBlock = require("../components/blocks/pause");
const graphBlock = require("../components/blocks/graph");
const mathBlock = require("../components/blocks/math");
const caseBlock = require("../components/blocks/case");
const timelineBlock = require("../components/blocks/timeline");
const comparisonBlock = require("../components/blocks/comparison");
const warningBlock = require("../components/blocks/warning");
const tipBlock = require("../components/blocks/tip");
const statBlock = require("../components/blocks/stat");
const toggleBlock = require("../components/blocks/toggle");
const ctaBlock = require("../components/blocks/cta");
const questionBlock = require("../components/blocks/question");
const tableBlock = require("../components/blocks/table");

const blockFactories = {
  QUOTE: quoteBlock,
  INSIGHT: insightBlock,
  TAKEAWAY: takeawayBlock,
  PAUSE: pauseBlock,
  GRAPH: graphBlock,
  MATH: mathBlock,
  CASE: caseBlock,
  TIMELINE: timelineBlock,
  COMPARISON: comparisonBlock,
  WARNING: warningBlock,
  TIP: tipBlock,
  STAT: statBlock,
  TOGGLE: toggleBlock,
  CTA: ctaBlock,
  QUESTION: questionBlock,
};
const blockPattern = new RegExp(`\\[(${Object.keys(blockFactories).join("|")})\\]\\s*([\\s\\S]*?)\\s*\\[/\\1\\]`, "gi");

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeParagraphBlock(block) {
  return String(block || "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^(-{3,}|\*{3,}|_{3,})$/.test(line))
    .map((line) => line.replace(/^#{1,6}\s+/, "").replace(/^\s*[-*+]\s+/, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeMarkdownParagraphs(markdown) {
  return String(markdown || "")
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map(normalizeParagraphBlock)
    .filter(Boolean);
}

function isMarkdownTable(block) {
  const lines = String(block || "")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    lines.length >= 2 &&
    /^\|.*\|$/.test(lines[0]) &&
    /^\|?[\s:-]+(\|[\s:-]+)+\|?$/.test(lines[1]) &&
    lines.slice(2).every((line) => /^\|.*\|$/.test(line))
  );
}

function paragraphBlocks(markdown) {
  return String(markdown || "")
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .flatMap((block) => {
      const trimmed = String(block || "").trim();
      if (!trimmed) {
        return [];
      }

      if (isMarkdownTable(trimmed)) {
        return [tableBlock.create(trimmed)];
      }

      const paragraph = normalizeParagraphBlock(trimmed);
      return paragraph ? [{ type: "paragraph", text: paragraph }] : [];
    });
}

function parseContentBlocks(markdown) {
  const source = String(markdown || "").replace(/\r/g, "").trim();
  if (!source) {
    return [];
  }

  blockPattern.lastIndex = 0;
  const blocks = [];
  let lastIndex = 0;
  let match;

  while ((match = blockPattern.exec(source))) {
    const before = source.slice(lastIndex, match.index);
    blocks.push(...paragraphBlocks(before));
    const factory = blockFactories[match[1].toUpperCase()];
    if (factory) {
      blocks.push(factory.create(match[2]));
    }
    lastIndex = blockPattern.lastIndex;
  }

  blocks.push(...paragraphBlocks(source.slice(lastIndex)));
  return blocks;
}

function extractBodyFromBlocks(blocks) {
  return blocks.filter((block) => block.type === "paragraph").map((block) => block.text).filter(Boolean);
}

function extractSearchTextFromBlocks(blocks) {
  return blocks
    .map((block) => {
      if (block.type === "paragraph") {
        return block.text;
      }

      const tag = block.type.toUpperCase();
      const factory = blockFactories[tag];
      return factory?.extractText ? factory.extractText(block) : "";
    })
    .filter(Boolean)
    .join(" ");
}

function renderInlineMathHtml(text) {
  return escapeHtml(text).replace(/\$([^$]+)\$/g, (_, formula) => {
    const safeFormula = escapeHtml(formula.trim());
    return `<span class="inline-math" data-math-inline="${safeFormula}">${safeFormula}</span>`;
  });
}

function renderStaticBlock(block) {
  if (block.type === "paragraph") {
    return `<p class="article-paragraph">${renderInlineMathHtml(block.text)}</p>`;
  }

  const factory = blockFactories[block.type.toUpperCase()];
  return factory?.renderHtml ? factory.renderHtml(block) : "";
}

function parseMarkdownArticle(source, filename) {
  const match = String(source).match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!match) {
    throw new Error(`Article "${filename}" is missing JSON frontmatter wrapped in --- lines.`);
  }

  const meta = JSON.parse(match[1]);
  const contentBlocks = parseContentBlocks(match[2]);
  const body = extractBodyFromBlocks(contentBlocks);
  return {
    ...meta,
    slug: meta.slug || filename.replace(/\.md$/i, ""),
    contentBlocks,
    body,
    searchText: extractSearchTextFromBlocks(contentBlocks),
    excerpt: meta.excerpt || body[0] || "",
    updated: meta.updated || meta.published,
  };
}

module.exports = {
  parseMarkdownArticle,
  parseContentBlocks,
  extractBodyFromBlocks,
  extractSearchTextFromBlocks,
  renderStaticBlock,
  renderInlineMathHtml,
};
