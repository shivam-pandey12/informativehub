const fs = require("fs");
const path = require("path");
const { parseMarkdownArticle, renderStaticBlock, renderInlineMathHtml } = require("./renderer/markdownParser");

const root = __dirname;
const contentDir = path.join(root, "content");
const articlesDir = path.join(contentDir, "articles");
const normalizeToken = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function humanizeSlug(value) {
  return String(value || "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

function buildCategoryAliasMap(categories) {
  const aliasMap = new Map();

  categories.forEach((category) => {
    const aliases = new Set([
      category.slug,
      category.slug.replace(/-lab$/, ""),
      category.name,
      String(category.name || "").replace(/\blab\b/gi, "").trim(),
      String(category.name || "").replace(/\bdedicated\b/gi, "").trim(),
    ]);

    if (category.slug === "case-study-lab") {
      ["case-study", "case study", "casestudy"].forEach((alias) => aliases.add(alias));
    }

    if (category.slug === "what-if-lab") {
      ["what-if", "what if", "whatif"].forEach((alias) => aliases.add(alias));
    }

    aliases.forEach((alias) => {
      const normalized = normalizeToken(alias);
      if (normalized) {
        aliasMap.set(normalized, category.slug);
      }
    });
  });

  return aliasMap;
}

function normalizeArticleCategory(article, aliasMap) {
  const rawCategory = String(article.category || "").trim();
  const canonicalCategory = aliasMap.get(normalizeToken(rawCategory));

  if (canonicalCategory) {
    return {
      ...article,
      category: canonicalCategory,
    };
  }

  return article;
}

function loadContentData() {
  const siteConfig = JSON.parse(fs.readFileSync(path.join(contentDir, "site.json"), "utf8"));
  const order = new Map((siteConfig.articleOrder || []).map((slug, index) => [slug, index]));
  const categories = siteConfig.categories || [];
  const categoryAliasMap = buildCategoryAliasMap(categories);
  const articles = fs
    .readdirSync(articlesDir)
    .filter((file) => file.endsWith(".md") && !file.startsWith("_"))
    .map((file) => parseMarkdownArticle(fs.readFileSync(path.join(articlesDir, file), "utf8"), file))
    .map((article) => normalizeArticleCategory(article, categoryAliasMap))
    .sort(
      (a, b) =>
        (order.has(a.slug) ? order.get(a.slug) : Number.MAX_SAFE_INTEGER) -
          (order.has(b.slug) ? order.get(b.slug) : Number.MAX_SAFE_INTEGER) || a.slug.localeCompare(b.slug)
    );

  return {
    site: siteConfig.site,
    placeholderSearches: siteConfig.placeholderSearches || [],
    dispatchUpdates: siteConfig.dispatchUpdates || [],
    categories,
    quickFacts: siteConfig.quickFacts || [],
    articles,
  };
}

function writeDataModule(hubData) {
  const moduleSource = `const HUB_DATA = ${JSON.stringify(hubData, null, 2)};

if (typeof window !== "undefined") {
  window.HUB_DATA = HUB_DATA;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = HUB_DATA;
}
`;

  fs.writeFileSync(path.join(root, "data.js"), moduleSource);
}

const data = loadContentData();
writeDataModule(data);
const siteUrl = (process.env.SITE_URL || data.site.baseUrl || "https://infromativehub.mhhroizons.com").replace(/\/$/, "");
const gaMeasurementId = (process.env.GA4_MEASUREMENT_ID || "").trim();
const searchConsoleVerification = (process.env.SEARCH_CONSOLE_VERIFICATION || "").trim();

const staticPages = {
  home: "/",
  explore: "/explore/",
  updates: "/updates/",
  about: "/about/",
  notFound: "/404.html",
};

const articlePath = (slug) => `/articles/${slug}/`;
const categoryPath = (slug) => `/categories/${slug}/`;
const absoluteUrl = (pathname) => `${siteUrl}${pathname}`;
const assetPrefixFor = (relativeOutputPath) => {
  const directory = path.dirname(relativeOutputPath);
  if (!directory || directory === ".") {
    return "";
  }
  return `${directory.split(path.sep).filter(Boolean).map(() => "..").join("/")}/`;
};
const createLinks = (relativeOutputPath) => {
  const prefix = assetPrefixFor(relativeOutputPath);
  return {
    asset: (assetPath) => `${prefix}${assetPath}`,
    site: (sitePath) => sitePath,
    article: (slug) => articlePath(slug),
    category: (slug) => categoryPath(slug),
  };
};

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const trimText = (value, max) => {
  const text = String(value).replace(/\s+/g, " ").trim();
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 3).trimEnd()}...`;
};

const pageTitle = (core) => trimText(`${core} | Informative Hub`, 60);
const metaDescription = (text) => trimText(text, 158);
const formatDate = (value) =>
  new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(new Date(value));
const slugify = normalizeToken;
const articleCategoryOf = (article) => data.categories.find((item) => item.slug === article.category);
const readingLabel = (article) => `${article.readTime} min read`;

function articleTocItems(article) {
  const headings = Array.isArray(article.headings) ? article.headings : [];
  const paragraphCount = Array.isArray(article.body) ? article.body.length : 0;
  const items = [];

  for (let index = 0; index < paragraphCount; index += 1) {
    const headingIndex = Math.floor((index - 1) / 2);
    if (index > 0 && index % 2 === 1 && headings[headingIndex]) {
      items.push({
        id: `section-${headingIndex + 1}-${slugify(headings[headingIndex])}`,
        title: headings[headingIndex],
      });
    }
  }

  return items;
}

function staticArticleBlockMarkup(block, article, paragraphIndex, links) {
  if (block.type === "paragraph") {
    return `<p class="article-paragraph ${paragraphIndex === 0 ? "article-paragraph--lead" : ""}" data-reveal>${renderInlineMathHtml(
      block.text
    )}</p>`;
  }

  if (block.type === "cta") {
    const href = block.href && block.href.startsWith("/") ? links.site(block.href) : block.href;
    const element = href
      ? `<a class="cta-block__link transition-link" href="${escapeHtml(href)}">${escapeHtml(block.label)}</a>`
      : `<span class="cta-block__link">${escapeHtml(block.label)}</span>`;

    return `
      <section class="cta-block surface-panel" data-reveal>
        <p class="section-kicker">Continue exploring</p>
        ${element}
      </section>
    `;
  }

  return renderStaticBlock(block);
}

function staticCaseStudyMarkup(article) {
  const caseStudy = article.caseStudy;
  if (!caseStudy) {
    return "";
  }

  return `
    <details class="case-study surface-panel" data-reveal>
      <summary class="case-study__summary">
        <div class="case-study__summary-copy">
          <p class="case-study__eyebrow">Optional Case Study</p>
          <h3 class="case-study__title">${escapeHtml(caseStudy.title)}</h3>
          <p class="case-study__intro">${escapeHtml(caseStudy.summary)}</p>
        </div>
        <span class="meta-pill">${escapeHtml(String(caseStudy.readTime || 2))} min add-on</span>
      </summary>
      <div class="case-study__content">
        ${(caseStudy.body || []).map((paragraph) => `<p class="case-study__paragraph">${renderInlineMathHtml(paragraph)}</p>`).join("")}
      </div>
    </details>
  `;
}

function staticArticleReadingMarkup(article, links) {
  const authoredBlocks =
    Array.isArray(article.contentBlocks) && article.contentBlocks.length
      ? article.contentBlocks
      : (article.body || []).map((text) => ({ type: "paragraph", text }));
  const tocItems = articleTocItems(article);
  let paragraphIndex = 0;
  const markup = [];

  authoredBlocks.forEach((block) => {
    if (block.type === "paragraph") {
      const headingIndex = Math.floor((paragraphIndex - 1) / 2);
      if (paragraphIndex > 0 && paragraphIndex % 2 === 1 && tocItems[headingIndex]) {
        markup.push(
          `<h2 class="micro-heading" id="${tocItems[headingIndex].id}" data-reveal data-toc-section="${tocItems[headingIndex].id}">${escapeHtml(
            tocItems[headingIndex].title
          )}</h2>`
        );
      }
      markup.push(staticArticleBlockMarkup(block, article, paragraphIndex, links));
      paragraphIndex += 1;
      return;
    }

    markup.push(staticArticleBlockMarkup(block, article, paragraphIndex, links));
  });

  markup.push(staticCaseStudyMarkup(article));

  if (article.tags?.length) {
    markup.push(`
      <div class="chip-row tag-list">
        ${article.tags.map((tag) => `<a class="tag-chip transition-link" href="${links.site(staticPages.explore)}?query=${encodeURIComponent(tag)}">${escapeHtml(tag)}</a>`).join("")}
      </div>
    `);
  }

  return markup.join("");
}

function staticArticleTocMarkup(article) {
  const items = articleTocItems(article);
  if (!items.length) {
    return "";
  }

  return `
    <div class="toc-card__top">
      <div>
        <p class="section-kicker">Table of Contents</p>
        <h2 class="toc-card__title">Jump through this article</h2>
      </div>
      <span class="meta-pill">${items.length} sections</span>
    </div>
    <nav class="toc-nav" aria-label="Article table of contents">
      ${items
        .map(
          (item, index) => `
            <a class="toc-link transition-link" href="#${item.id}" data-toc-link="${item.id}">
              <span class="toc-link__index">${String(index + 1).padStart(2, "0")}</span>
              <span class="toc-link__label">${escapeHtml(item.title)}</span>
            </a>
          `
        )
        .join("")}
    </nav>
  `;
}

function staticSourcesMarkup(article) {
  if (!article.sources?.length) {
    return "";
  }

  return `
    <section class="page-shell surface-panel" data-reveal>
      <p class="section-kicker">Sources</p>
      <ul class="sources-list">${article.sources.map((source) => `<li>${escapeHtml(source)}</li>`).join("")}</ul>
    </section>
  `;
}

function googleTag() {
  if (!gaMeasurementId) {
    return "";
  }

  return `
    <script async src="https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${gaMeasurementId}');
    </script>
  `;
}

function schemaBlock(schema) {
  return `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
}

function renderHead({
  title,
  description,
  canonicalPath,
  assetPrefix = "",
  ogType = "website",
  ogImage = "/favicon.png",
  robots = "index,follow",
  schema = [],
  includeArticleEnhancements = false,
}) {
  const canonical = absoluteUrl(canonicalPath);
  const schemas = Array.isArray(schema) ? schema.filter(Boolean) : [schema].filter(Boolean);

  return `
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="${robots}" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:site_name" content="${escapeHtml(data.site.name)}" />
    <meta property="og:type" content="${ogType}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${absoluteUrl(ogImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${absoluteUrl(ogImage)}" />
    ${searchConsoleVerification ? `<meta name="google-site-verification" content="${escapeHtml(searchConsoleVerification)}" />` : ""}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Manrope:wght@400;500;600;700;800&display=swap"
      rel="stylesheet"
    />
    <link rel="icon" type="image/png" sizes="1254x1254" href="${assetPrefix}favicon.png" />
    <link rel="apple-touch-icon" href="${assetPrefix}favicon.png" />
    <link rel="alternate" type="application/rss+xml" title="Informative Hub Feed" href="${assetPrefix}feed.xml" />
    <link rel="manifest" href="${assetPrefix}site.webmanifest" />
    <link rel="stylesheet" href="${assetPrefix}styles.css" />
    ${
      includeArticleEnhancements
        ? '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />'
        : ""
    }
    <script>
      (() => {
        const stored = localStorage.getItem("informative-hub-theme");
        if (stored) document.documentElement.dataset.theme = stored;
        else if (window.matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.dataset.theme = "dark";
      })();
    </script>
    ${googleTag()}
    ${schemas.map(schemaBlock).join("\n")}
    ${
      includeArticleEnhancements
        ? '<script defer src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>\n    <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>'
        : ""
    }
    <script defer src="${assetPrefix}data.js"></script>
    <script defer src="${assetPrefix}app.js"></script>
  `;
}

function pageShell({ head, bodyAttrs, content }) {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    ${head}
  </head>
  <body ${bodyAttrs}>
    ${content}
  </body>
</html>
`;
}

function breadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: data.site.name,
    url: absoluteUrl("/"),
    potentialAction: {
      "@type": "SearchAction",
      target: `${absoluteUrl(staticPages.explore)}?query={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

function collectionSchema(name, description, pathName) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: absoluteUrl(pathName),
    isPartOf: absoluteUrl("/"),
  };
}

const dispatchHubs = [
  "GameHub",
  "Informative Hub",
  "MockHorizon",
  "Quizora",
  "Python Lab",
  "FocusForge",
  "RecipifyHub",
];

// Replace these placeholder hashes with real hub URLs when the public hub routes are ready.
const dispatchHubLinks = {
  GameHub: "#gamehub",
  "Informative Hub": "#informative-hub",
  MockHorizon: "#mockhorizon",
  Quizora: "#quizora",
  "Python Lab": "#python-lab",
  FocusForge: "#focusforge",
  RecipifyHub: "#recipifyhub",
};

const dispatchTypes = [
  "Launch Note",
  "Feature Update",
  "Product Update",
  "UI/UX Upgrade",
  "UI/Content Update",
  "Bug Fix",
  "Dev Log",
  "Coming Soon",
  "Behind the Build",
];

const dispatchStatuses = ["Released", "In Progress", "Testing", "Planned", "Paused"];

function safeDateValue(value) {
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : Number.NEGATIVE_INFINITY;
}

function sortedDispatchUpdates(updates = data.dispatchUpdates || []) {
  return [...updates].sort(
    (a, b) =>
      safeDateValue(b.date) - safeDateValue(a.date) ||
      String(b.id || b.title || "").localeCompare(String(a.id || a.title || ""))
  );
}

function selectFeaturedDispatch(updates = data.dispatchUpdates || []) {
  const sorted = sortedDispatchUpdates(updates);
  return sorted.find((update) => update.importance === "Flagship") || sorted[0] || null;
}

function formatDispatchDate(value) {
  if (!Number.isFinite(safeDateValue(value))) {
    return "Date pending";
  }

  return formatDate(value);
}

function dispatchMachineDate(value) {
  if (!Number.isFinite(safeDateValue(value))) {
    return "";
  }

  return new Date(value).toISOString().slice(0, 10);
}

function dispatchTagsMarkup(update) {
  const tags = Array.isArray(update.tags) ? update.tags.filter(Boolean) : [];
  if (!tags.length) {
    return "";
  }

  return `<div class="dispatch-tags">${tags.map((tag) => `<span class="tag-chip">${escapeHtml(tag)}</span>`).join("")}</div>`;
}

function dispatchLinkHref(update, links) {
  const rawLink = String(update.link || "").trim();
  if (!rawLink || /^javascript:/i.test(rawLink)) {
    return "";
  }

  if (rawLink.startsWith("/")) {
    return links.site(rawLink);
  }

  return rawLink;
}

function dispatchHubNodeMarkup(hub, className) {
  const href = dispatchHubLinks[hub] || `#${normalizeToken(hub)}`;
  return `<a class="dispatch-node ${className}" href="${escapeHtml(href)}" aria-label="Open ${escapeHtml(hub)} hub"><b>${escapeHtml(hub)}</b></a>`;
}

function dispatchReadAction(update, links) {
  const href = dispatchLinkHref(update, links);
  if (!href) {
    return "";
  }

  return `<a class="button button--secondary transition-link" href="${escapeHtml(href)}">Read Dispatch</a>`;
}

function dispatchMetaMarkup(update, links, { featured = false } = {}) {
  const timeValue = dispatchMachineDate(update.date);
  const dateMarkup = timeValue
    ? `<time datetime="${timeValue}">${escapeHtml(formatDispatchDate(update.date))}</time>`
    : `<span>${escapeHtml(formatDispatchDate(update.date))}</span>`;

  return `
    <div class="dispatch-card__meta">
      <span class="dispatch-badge dispatch-badge--hub">${escapeHtml(update.hub || "MH Horizon")}</span>
      <span class="dispatch-badge">${escapeHtml(update.type || "Update")}</span>
      <span class="dispatch-badge dispatch-badge--status">${escapeHtml(update.status || "Status pending")}</span>
      <span class="dispatch-badge dispatch-badge--importance">${escapeHtml(update.importance || "Standard")}</span>
      <span class="dispatch-date">${dateMarkup}</span>
    </div>
    <h3 class="${featured ? "dispatch-featured__title" : "dispatch-card__title"}">${escapeHtml(update.title || "Untitled dispatch")}</h3>
    <p class="${featured ? "dispatch-featured__summary" : "dispatch-card__summary"}">${escapeHtml(update.summary || "More details are being prepared for this dispatch.")}</p>
    ${dispatchTagsMarkup(update)}
    ${dispatchReadAction(update, links)}
  `;
}

function dispatchFeaturedMarkup(update, links) {
  if (!update) {
    return `
      <article class="dispatch-featured surface-panel" data-reveal>
        <p class="section-kicker">Latest Signal</p>
        <h3 class="dispatch-featured__title">No dispatches are live yet</h3>
        <p class="dispatch-featured__summary">Horizon Dispatch is ready for the first MH Horizon update.</p>
      </article>
    `;
  }

  return `
    <article class="dispatch-featured surface-panel" data-reveal>
      <div class="dispatch-featured__signal" aria-hidden="true"></div>
      <p class="section-kicker">Latest Signal</p>
      ${dispatchMetaMarkup(update, links, { featured: true })}
    </article>
  `;
}

function dispatchCardMarkup(update, links) {
  const haystack = [
    update.title,
    update.summary,
    update.hub,
    update.type,
    update.status,
    ...(Array.isArray(update.tags) ? update.tags : []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return `
    <article
      class="dispatch-card surface-panel"
      id="${escapeHtml(update.id || normalizeToken(update.title || "dispatch"))}"
      data-dispatch-card
      data-dispatch-hub="${escapeHtml(update.hub || "")}"
      data-dispatch-type="${escapeHtml(update.type || "")}"
      data-dispatch-status="${escapeHtml(update.status || "")}"
      data-dispatch-search="${escapeHtml(haystack)}"
      data-reveal
    >
      <span class="dispatch-card__node" aria-hidden="true"></span>
      ${dispatchMetaMarkup(update, links)}
    </article>
  `;
}

function dispatchFilterGroupMarkup(label, name, allLabel, values) {
  return `
    <div class="dispatch-filter-group" role="group" aria-label="${escapeHtml(label)}">
      <span class="filter-label">${escapeHtml(label)}</span>
      <div class="dispatch-chip-row">
        <button class="chip dispatch-filter-chip is-active" type="button" data-dispatch-filter="${escapeHtml(name)}" data-filter-value="" aria-pressed="true">${escapeHtml(allLabel)}</button>
        ${values
          .map(
            (value) =>
              `<button class="chip dispatch-filter-chip" type="button" data-dispatch-filter="${escapeHtml(name)}" data-filter-value="${escapeHtml(value)}" aria-pressed="false">${escapeHtml(value)}</button>`
          )
          .join("")}
      </div>
    </div>
  `;
}

function dispatchOverviewMarkup(updates = data.dispatchUpdates || []) {
  const sorted = sortedDispatchUpdates(updates);
  return dispatchHubs
    .map((hub) => {
      const hubUpdates = sorted.filter((update) => update.hub === hub);
      const latest = hubUpdates[0];
      return `
        <article class="dispatch-hub-card surface-panel" data-reveal>
          <span class="dispatch-hub-card__mark" aria-hidden="true">${escapeHtml(hub.slice(0, 2).toUpperCase())}</span>
          <div>
            <h3>${escapeHtml(hub)}</h3>
            <p>${hubUpdates.length} update${hubUpdates.length === 1 ? "" : "s"}</p>
            <span>Latest: ${escapeHtml(latest?.status || "No signal yet")}${latest ? ` - ${escapeHtml(formatDispatchDate(latest.date))}` : ""}</span>
          </div>
        </article>
      `;
    })
    .join("");
}

function articleSchema(article, category) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    author: {
      "@type": "Person",
      name: article.author,
    },
    publisher: {
      "@type": "Organization",
      name: data.site.organization || data.site.name,
    },
    datePublished: article.published,
    dateModified: article.updated,
    mainEntityOfPage: absoluteUrl(articlePath(article.slug)),
    articleSection: category?.name || humanizeSlug(article.category),
    keywords: article.tags.join(", "),
  };
}

function homeContent(links) {
  return `
    <header data-header></header>
    <main>
      <section class="hero glass-panel">
        <div class="hero__copy" data-reveal>
          <p class="eyebrow">Reading-first knowledge platform</p>
          <h1 class="hero__title">
            <span data-hero-typing data-text="Learn Something New Every Day">Learn Something New Every Day</span><span class="typing-cursor"></span>
          </h1>
          <p class="hero__summary">
            Learn something new every day through premium long-form articles, quick reads, and calm discovery paths designed to keep curious readers engaged longer.
          </p>
          <div class="hero__actions">
            <a class="button button--primary transition-link" href="${links.site(staticPages.explore)}">Explore Articles</a>
            <a class="button button--secondary" href="#random-knowledge">Random Knowledge</a>
          </div>
          <div class="hero-search">
            <div class="search-shell search-shell--large" data-search-root>
              <span class="search-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
              </span>
              <input class="search-input search-input--large" type="search" aria-label="Search articles" autocomplete="off" spellcheck="false" data-search-input />
              <div class="search-dropdown" data-search-dropdown></div>
            </div>
          </div>
        </div>
        <div class="hero__visual" aria-hidden="true">
          <div class="visual-stage">
            <div class="visual-grid"></div>
            <div class="visual-ring visual-ring--1"></div>
            <div class="visual-ring visual-ring--2"></div>
            <div class="visual-beam visual-beam--1"></div>
            <div class="visual-beam visual-beam--2"></div>
            <div class="orb orb--1" data-parallax="0.04"></div>
            <div class="orb orb--2" data-parallax="0.07"></div>
            <div class="orb orb--3" data-parallax="0.09"></div>
            <div class="visual-pill visual-pill--1">Deep reads</div>
            <div class="visual-pill visual-pill--2">Calm discovery</div>
            <div class="visual-pill visual-pill--3">Focus mode</div>
            <div class="visual-card visual-card--main">
              <span class="visual-chip">Comfortable long-form reading</span>
              <h2 class="visual-title">Designed for immersion, not interruption.</h2>
              <p class="visual-text">Thoughtful typography, soft contrast, and a discovery loop that keeps curiosity moving without rushing the eye.</p>
              <div class="visual-bars">
                <div class="visual-bar"></div>
                <div class="visual-bar"></div>
                <div class="visual-bar"></div>
              </div>
            </div>
            <div class="visual-panel visual-panel--mini">
              <span class="visual-chip">Focus mode</span>
              <p class="visual-text">Warm tint, reading ring, text-size slider, zero clutter.</p>
            </div>
            <div class="visual-card visual-card--side">
              <span class="visual-chip">Discovery engine</span>
              <p class="visual-text">Trending reads, quick reads, categories, and random knowledge woven into one calm flow.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="section container">
        <div class="hero-metrics" data-home-metrics></div>
      </section>

      <section class="section container">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">Reading History</p>
            <h2 class="section-title">Pick up where you left off</h2>
            <p class="section-subtitle" data-reading-history-summary>Your reading progress stays in this browser using local storage.</p>
          </div>
        </div>
        <div class="grid-3" data-reading-history></div>
      </section>

      <section class="section container">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">Signature Formats</p>
            <h2 class="section-title">The two flagship experiences this platform is built to own</h2>
            <p class="section-subtitle">Dedicated Case Study and What If Lab lead the site with deeper tools, richer evidence, and more interactive long-form reading.</p>
          </div>
        </div>
        <div class="flagship-grid" data-flagship-grid></div>
      </section>

      <section class="section container">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">Trending Articles</p>
            <h2 class="section-title">What curious readers are opening right now</h2>
            <p class="section-subtitle">Swipe, scroll, and drift through the pieces currently pulling the most attention.</p>
          </div>
          <a class="text-link transition-link" href="${links.site(staticPages.explore)}">See all articles</a>
        </div>
        <div class="rail" data-trending-rail></div>
      </section>

      <section class="section container">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">Quick Reads</p>
            <h2 class="section-title">One to two minute sparks for busy moments</h2>
            <p class="section-subtitle">Short, memorable pieces that still feel polished and substantial.</p>
          </div>
        </div>
        <div class="rail" data-quick-reads></div>
      </section>

      <section class="section container">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">Categories Grid</p>
            <h2 class="section-title">Open a subject and keep wandering</h2>
            <p class="section-subtitle">Every lane is built to feel distinct, focused, and easy to fall into.</p>
          </div>
        </div>
        <div class="categories-grid" data-categories-grid></div>
      </section>

      <section class="section container">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">Featured Topics</p>
            <h2 class="section-title">Longer threads worth staying with</h2>
            <p class="section-subtitle">Premium editorial picks built for immersive, high-comfort reading sessions.</p>
          </div>
        </div>
        <div class="grid-3" data-featured-topics></div>
      </section>

      <section class="section container" id="random-knowledge">
        <div data-random-fact></div>
      </section>
    </main>
    <footer data-footer></footer>
  `;
}

function exploreContent(links) {
  return `
    <header data-header></header>
    <main>
      <section class="page-hero glass-panel">
        <div class="breadcrumbs">
          <a class="transition-link" href="${links.site(staticPages.home)}">Home</a>
          <span>/</span>
          <span>Explore</span>
        </div>
        <p class="section-kicker">Explore Page</p>
        <h1 class="page-title">Explore premium articles by keyword and intent</h1>
        <p class="page-summary">
          Search titles, tags, and content instantly, then filter by reading time and momentum. The page is designed to answer intent clearly and keep discovery moving.
        </p>
      </section>

      <section class="page-shell glass-panel">
        <div class="search-shell search-shell--large" data-search-root>
          <span class="search-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
          </span>
          <input
            class="search-input search-input--large"
            type="search"
            aria-label="Search the library"
            autocomplete="off"
            spellcheck="false"
            data-search-input
            data-explore-query
          />
          <div class="search-dropdown" data-search-dropdown></div>
        </div>
        <div class="chip-row" data-explore-categories style="margin-top: 22px;"></div>
      </section>

      <section class="filter-bar glass-panel">
        <div class="filter-group">
          <span class="filter-label">Read Time</span>
          <select class="filter-select" data-read-time>
            <option value="">Any length</option>
            <option value="3">Up to 3 minutes</option>
            <option value="5">Up to 5 minutes</option>
            <option value="8">Up to 8 minutes</option>
          </select>
        </div>
        <div class="filter-group">
          <span class="filter-label">Sort</span>
          <select class="filter-select" data-sort>
            <option value="popular">Popular</option>
            <option value="latest">Latest</option>
            <option value="shortest">Shortest</option>
          </select>
        </div>
      </section>

      <section class="article-grid" data-explore-grid></section>
      <section data-explore-empty></section>
    </main>
    <footer data-footer></footer>
  `;
}

function dispatchContent(links) {
  const updates = sortedDispatchUpdates();
  const featured = selectFeaturedDispatch(updates);
  const dispatchCount = updates.length;

  return `
    <header data-header></header>
    <main>
      <section class="dispatch-hero glass-panel">
        <div class="dispatch-hero__copy" data-reveal>
          <div class="breadcrumbs">
            <a class="transition-link" href="${links.site(staticPages.home)}">Home</a>
            <span>/</span>
            <span>Updates</span>
          </div>
          <p class="section-kicker">MH Horizon Broadcast Center</p>
          <h1 class="dispatch-hero__title">Horizon Dispatch</h1>
          <p class="dispatch-hero__subtitle">Latest updates, releases, fixes, experiments, and progress logs from every MH Horizon hub.</p>
          <p class="dispatch-hero__text">A living signal board for everything being built, polished, launched, paused, and upgraded across MH Horizon.</p>
          <div class="dispatch-receiver" aria-label="Receiving signals from GameHub, Informative Hub, MockHorizon, Quizora, Python Lab, FocusForge, and RecipifyHub.">
            <span class="dispatch-receiver__dot" aria-hidden="true"></span>
            <span>Receiving signals from GameHub, Informative Hub, MockHorizon, Quizora, Python Lab, FocusForge, and RecipifyHub.</span>
          </div>
        </div>
        <div class="dispatch-hero__visual" aria-hidden="true">
          <div class="dispatch-map">
            <svg class="dispatch-map__lines" viewBox="0 0 520 360" role="presentation" focusable="false">
              <path class="dispatch-line dispatch-line--orbit" d="M122 180 C142 74 378 74 398 180 C378 286 142 286 122 180" />
              <path class="dispatch-line" d="M260 180 C214 150 176 106 120 76" />
              <path class="dispatch-line" d="M260 180 C206 178 162 178 98 180" />
              <path class="dispatch-line" d="M260 180 C214 210 176 254 120 284" />
              <path class="dispatch-line" d="M260 180 C260 132 260 92 260 48" />
              <path class="dispatch-line" d="M260 180 C306 150 344 106 400 76" />
              <path class="dispatch-line" d="M260 180 C314 178 358 178 422 180" />
              <path class="dispatch-line" d="M260 180 C306 210 344 254 400 284" />
            </svg>
            <span class="dispatch-node dispatch-node--main">
              <span>MH</span>
              <b>MH Horizon</b>
              <small>Signal Core</small>
            </span>
            ${dispatchHubNodeMarkup("GameHub", "dispatch-node--gamehub")}
            ${dispatchHubNodeMarkup("Informative Hub", "dispatch-node--informative")}
            ${dispatchHubNodeMarkup("MockHorizon", "dispatch-node--mockhorizon")}
            ${dispatchHubNodeMarkup("Quizora", "dispatch-node--quizora")}
            ${dispatchHubNodeMarkup("Python Lab", "dispatch-node--pythonlab")}
            ${dispatchHubNodeMarkup("FocusForge", "dispatch-node--focusforge")}
            ${dispatchHubNodeMarkup("RecipifyHub", "dispatch-node--recipify")}
          </div>
        </div>
      </section>

      <section class="section container dispatch-section" aria-labelledby="latest-signal">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">Latest Signal</p>
            <h2 class="section-title" id="latest-signal">The strongest update right now</h2>
            <p class="section-subtitle">Chosen from Flagship dispatches first, then the newest update across the MH Horizon network.</p>
          </div>
        </div>
        ${dispatchFeaturedMarkup(featured, links)}
      </section>

      <section class="dispatch-controls glass-panel" data-dispatch-controls aria-labelledby="browse-dispatches">
        <div class="section-heading dispatch-controls__heading">
          <div class="section-heading__copy">
            <p class="section-kicker">Browse Dispatches</p>
            <h2 class="section-title" id="browse-dispatches">Tune the signal feed</h2>
          </div>
          <p class="dispatch-count" data-dispatch-count>Showing ${dispatchCount} dispatch${dispatchCount === 1 ? "" : "es"}</p>
        </div>
        <div class="dispatch-search">
          <span class="search-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
          </span>
          <input class="dispatch-search__input" type="search" placeholder="Search dispatches..." aria-label="Search dispatches" autocomplete="off" spellcheck="false" data-dispatch-search-input />
        </div>
        <div class="dispatch-filters">
          ${dispatchFilterGroupMarkup("Hub", "hub", "All", dispatchHubs)}
          ${dispatchFilterGroupMarkup("Update Type", "type", "All Types", dispatchTypes)}
          ${dispatchFilterGroupMarkup("Status", "status", "All Status", dispatchStatuses)}
        </div>
        <noscript><p class="dispatch-noscript">Filtering needs JavaScript, but every dispatch is already visible below in newest-first order.</p></noscript>
      </section>

      <section class="section container dispatch-section" aria-label="Signal timeline">
        <div class="dispatch-timeline" data-dispatch-feed>
          ${updates.map((update) => dispatchCardMarkup(update, links)).join("")}
        </div>
        <div class="dispatch-empty empty-state glass-panel" data-dispatch-empty hidden>
          <div class="empty-state__art">IH</div>
          <h3>No dispatches found for this signal yet.</h3>
          <p>Try changing the hub, type, or status filter.</p>
        </div>
      </section>

      <section class="section container dispatch-section" aria-labelledby="hub-signal-overview">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">Hub Signal Overview</p>
            <h2 class="section-title" id="hub-signal-overview">Every hub at a glance</h2>
            <p class="section-subtitle">A compact readback of update volume and latest state across the MH Horizon universe.</p>
          </div>
        </div>
        <div class="dispatch-hub-grid">
          ${dispatchOverviewMarkup(updates)}
        </div>
      </section>
    </main>
    <footer data-footer></footer>
  `;
}

function aboutContent(links) {
  return `
    <header data-header></header>
    <main>
      <section class="page-hero glass-panel">
        <div class="breadcrumbs">
          <a class="transition-link" href="${links.site(staticPages.home)}">Home</a>
          <span>/</span>
          <span>About</span>
        </div>
        <p class="section-kicker">About Informative Hub</p>
        <h1 class="page-title">A calm content platform built for depth and return visits</h1>
        <p class="page-summary">
          Informative Hub is a reading-first editorial platform built around immersive typography, internal discovery loops, and a publishing rhythm of ${escapeHtml(data.site.publishingCadence)}.
        </p>
      </section>

      <section class="section container--narrow">
        <div class="metrics-grid" data-about-metrics></div>
      </section>

      <section class="about-layout" data-about-layout></section>
      <section class="legal-grid" data-legal-grid></section>
    </main>
    <footer data-footer></footer>
  `;
}

function categoryContent(category, links) {
  return `
    <header data-header></header>
    <main>
      <section class="page-hero glass-panel">
        <div class="breadcrumbs" data-category-breadcrumb>
          <a class="transition-link" href="${links.site(staticPages.home)}">Home</a>
          <span>/</span>
          <a class="transition-link" href="${links.site(staticPages.explore)}">Explore</a>
        </div>
        <p class="section-kicker">${escapeHtml(category.name)} Topic Cluster</p>
        <h1 class="page-title" data-category-title>${escapeHtml(category.name)} Articles and Insights</h1>
        <p class="page-summary" data-category-summary>${escapeHtml(category.description)}</p>
      </section>

      <section class="filter-bar glass-panel">
        <div class="filter-group">
          <span class="filter-label">Read Time</span>
          <select class="filter-select" data-read-time>
            <option value="">Any length</option>
            <option value="3">Up to 3 minutes</option>
            <option value="5">Up to 5 minutes</option>
            <option value="8">Up to 8 minutes</option>
          </select>
        </div>
        <div class="filter-group">
          <span class="filter-label">Sort</span>
          <select class="filter-select" data-sort>
            <option value="popular">Popular</option>
            <option value="latest">Latest</option>
            <option value="shortest">Shortest</option>
          </select>
        </div>
      </section>

      <section class="article-grid" data-category-grid></section>
      <section data-category-empty></section>
    </main>
    <footer data-footer></footer>
  `;
}

function articleContent(article, links) {
  const category = articleCategoryOf(article);
  const categoryLabel = category?.name || humanizeSlug(article.category);
  const categoryHref = category ? links.category(category.slug) : links.site(staticPages.explore);
  const tocMarkup = staticArticleTocMarkup(article);
  return `
    <div class="article-progress-bar" aria-hidden="true"><span class="article-progress-bar__fill" data-progress-fill></span></div>
    <header data-header></header>
    <main class="article-page">
      <section class="article-shell" data-article-page>
        <header class="article-header glass-panel" data-reveal>
          <nav class="breadcrumbs">
            <a class="transition-link" href="${links.site(staticPages.home)}">Home</a>
            <span>/</span>
            <a class="transition-link" href="${links.site(staticPages.explore)}">Explore</a>
            <span>/</span>
            <a class="transition-link" href="${categoryHref}">${escapeHtml(categoryLabel)}</a>
          </nav>
          <h1 class="article-title">${escapeHtml(article.title)}</h1>
          <p class="article-summary">${escapeHtml(article.excerpt)}</p>
          <div class="article-meta">
            <span class="meta-pill">${escapeHtml(article.author)}</span>
            <span class="meta-pill">${escapeHtml(article.role)}</span>
            ${article.experienceType ? `<span class="meta-pill">${escapeHtml(article.experienceType === "case-study" ? "Flagship case study" : "Interactive what-if lab")}</span>` : ""}
            <span class="meta-pill">${escapeHtml(readingLabel(article))}</span>
            <span class="meta-pill">Updated ${escapeHtml(formatDate(article.updated))}</span>
            ${article.contentBlocks?.some((block) => block.type === "graph") ? '<span class="meta-pill">Visual data included</span>' : ""}
            ${article.contentBlocks?.some((block) => block.type === "math") ? '<span class="meta-pill">Math-ready explanation</span>' : ""}
          </div>
        </header>
        ${tocMarkup ? `<section class="article-toc surface-panel" data-article-toc>${tocMarkup}</section>` : ""}
        <div class="reading-column">
          <article class="article-content surface-panel" data-reading-column>
            <p class="reader-note">Rich article blocks are pre-rendered for search engines and enhanced after load for the premium reading experience.</p>
            ${staticArticleReadingMarkup(article, links)}
          </article>
        </div>
      </section>

      <aside class="focus-panel glass-panel">
        <button class="focus-panel__toggle" type="button" data-panel-toggle aria-label="Collapse sidebar">
          <span class="focus-panel__toggle-label">Hide</span>
        </button>
        <div class="focus-panel__body">
          <div class="focus-panel__heading">
            <span class="focus-panel__title">Focus Reading Mode</span>
            <span class="meta-pill">Calm UI</span>
          </div>
          <div class="focus-panel__status">
            <span class="meta-pill" data-reading-progress-label>0% through this read</span>
            <span class="meta-pill" data-reading-mode-label>Immersive mode</span>
          </div>
          <p class="focus-panel__text">
            Hide distractions, soften the page edges, gently scale the text, and switch on narration when you want the article to move with you.
          </p>
          <button class="button button--secondary" type="button" data-focus-toggle>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 4a8 8 0 1 1-8 8"></path><path d="M12 4v5h5"></path></svg>
            Enter Focus Mode
          </button>
          <button class="button button--ghost" type="button" data-simple-toggle>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"></path></svg>
            Explain Like I'm 10
          </button>
          <label class="range-label" for="reader-size">Text size <span>Adjust</span></label>
          <input class="range-input" id="reader-size" type="range" min="0.92" max="1.18" step="0.02" value="1" data-font-slider />
          <div class="tts-panel surface-panel">
            <div class="tts-panel__top">
              <span class="meta-pill">Narration</span>
              <span class="tts-status" data-tts-status>Narration ready when you are.</span>
            </div>
            <div class="tts-wave" data-tts-wave aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>
            <div class="tts-controls">
              <button class="button button--ghost" type="button" data-tts-toggle>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.4v13.2a1 1 0 0 0 1.55.83l9.6-6.6a1 1 0 0 0 0-1.66l-9.6-6.6A1 1 0 0 0 8 5.4Z"></path></svg>
                Play Narration
              </button>
              <button class="button button--secondary" type="button" data-tts-reset>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"></rect></svg>
                Reset
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div class="progress-ring" aria-hidden="true">
        <div class="progress-ring__inner" data-progress-text>0%</div>
      </div>

      <section class="article-footer-meta" data-article-sources>${staticSourcesMarkup(article)}</section>
      <section class="article-recommendations" data-article-recommendations></section>
    </main>
    <footer data-footer></footer>
  `;
}

function notFoundContent(links) {
  return `
    <header data-header></header>
    <main>
      <section class="not-found glass-panel">
        <p class="section-kicker">404 Page</p>
        <h1 class="not-found__title">This page got lost in space</h1>
        <p class="not-found__text">
          The route exists only in another timeline. Head back home, or let Informative Hub choose a random article worth your attention instead.
        </p>
        <div class="hero__actions" style="justify-content: center; margin-top: 28px;">
          <a class="button button--primary transition-link" href="${links.site(staticPages.home)}">Go Home</a>
          <a class="button button--secondary transition-link" href="${links.article(data.articles[0].slug)}" data-random-article>Random Article</a>
        </div>
      </section>
    </main>
    <footer data-footer></footer>
  `;
}

function legacy404RedirectScript() {
  return `
    <script>
      (() => {
        if (window.location.protocol === "file:") return;
        const pathname = window.location.pathname.toLowerCase();
        const params = new URLSearchParams(window.location.search);
        const cleanSlug = (value) => String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

        if (/\\/(category|catergory)\\.html$/.test(pathname)) {
          const slug = cleanSlug(params.get("slug") || params.get("category"));
          const target = slug ? "/categories/" + encodeURIComponent(slug) + "/" : "/explore/";
          window.location.replace(target + (window.location.hash || ""));
        }
      })();
    </script>
  `;
}

function writeFile(relativePath, content) {
  const fullPath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content);
}

function buildPages() {
  const homeLinks = createLinks("index.html");
  writeFile(
    "index.html",
    pageShell({
      head: renderHead({
        title: pageTitle("Informative Hub: Calm Reading and Deep Discovery"),
        description: metaDescription("Informative Hub is a calm content platform for premium reading, immersive discovery, and SEO-ready knowledge experiences that keep curious readers engaged."),
        canonicalPath: staticPages.home,
        assetPrefix: homeLinks.asset(""),
        schema: [websiteSchema(), breadcrumbSchema([{ name: "Home", path: "/" }])],
      }),
      bodyAttrs: 'data-page="home"',
      content: homeContent(homeLinks),
    })
  );

  const exploreLinks = createLinks(path.join("explore", "index.html"));
  writeFile(
    path.join("explore", "index.html"),
    pageShell({
      head: renderHead({
        title: pageTitle("Explore Articles by Keyword and Intent"),
        description: metaDescription("Explore psychology, space, design, technology, history, and culture articles with live search, filters, and calm discovery pathways."),
        canonicalPath: staticPages.explore,
        assetPrefix: exploreLinks.asset(""),
        schema: [
          collectionSchema("Explore Articles", "Search and filter immersive articles across categories and reader intent.", staticPages.explore),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Explore", path: staticPages.explore },
          ]),
        ],
      }),
      bodyAttrs: 'data-page="explore"',
      content: exploreContent(exploreLinks),
    })
  );

  const updatesLinks = createLinks(path.join("updates", "index.html"));
  writeFile(
    path.join("updates", "index.html"),
    pageShell({
      head: renderHead({
        title: "Horizon Dispatch | Latest Updates from MH Horizon Hubs",
        description: metaDescription("Follow the latest updates, releases, dev logs, feature upgrades, and progress notes from GameHub, Informative Hub, MockHorizon, Quizora, Python Lab, FocusForge, and RecipifyHub."),
        canonicalPath: staticPages.updates,
        assetPrefix: updatesLinks.asset(""),
        schema: [
          collectionSchema(
            "Horizon Dispatch",
            "Latest updates, releases, dev logs, feature upgrades, and progress notes from MH Horizon hubs.",
            staticPages.updates
          ),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Updates", path: staticPages.updates },
          ]),
        ],
      }),
      bodyAttrs: 'data-page="updates"',
      content: dispatchContent(updatesLinks),
    })
  );

  const aboutLinks = createLinks(path.join("about", "index.html"));
  writeFile(
    path.join("about", "index.html"),
    pageShell({
      head: renderHead({
        title: pageTitle("About Informative Hub and Editorial Values"),
        description: metaDescription("Learn how Informative Hub blends calm design, content strategy, and publishing discipline into a scalable reading platform."),
        canonicalPath: staticPages.about,
        assetPrefix: aboutLinks.asset(""),
        schema: [
          {
            "@context": "https://schema.org",
            "@type": "AboutPage",
            name: "About Informative Hub",
            description: data.site.description,
            url: absoluteUrl(staticPages.about),
          },
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "About", path: staticPages.about },
          ]),
        ],
      }),
      bodyAttrs: 'data-page="about"',
      content: aboutContent(aboutLinks),
    })
  );

  data.categories.forEach((category) => {
    const outputPath = path.join("categories", category.slug, "index.html");
    const links = createLinks(outputPath);
    writeFile(
      outputPath,
      pageShell({
        head: renderHead({
          title: pageTitle(`${category.name} Articles and Topic Cluster`),
          description: metaDescription(`${category.description} Browse keyword-focused ${category.name.toLowerCase()} articles, quick reads, and related long-form insights.`),
          canonicalPath: categoryPath(category.slug),
          assetPrefix: links.asset(""),
          schema: [
            collectionSchema(`${category.name} Articles`, category.description, categoryPath(category.slug)),
            breadcrumbSchema([
              { name: "Home", path: "/" },
              { name: "Explore", path: staticPages.explore },
              { name: category.name, path: categoryPath(category.slug) },
            ]),
          ],
        }),
        bodyAttrs: `data-page="category" data-category-slug="${category.slug}"`,
        content: categoryContent(category, links),
      })
    );
  });

  data.articles.forEach((article) => {
    const category = data.categories.find((item) => item.slug === article.category);
    const categoryCrumb = category
      ? { name: category.name, path: categoryPath(category.slug) }
      : { name: humanizeSlug(article.category), path: staticPages.explore };
    const outputPath = path.join("articles", article.slug, "index.html");
    const links = createLinks(outputPath);
    writeFile(
      outputPath,
      pageShell({
        head: renderHead({
          title: pageTitle(article.title),
          description: metaDescription(article.excerpt),
          canonicalPath: articlePath(article.slug),
          assetPrefix: links.asset(""),
          ogType: "article",
          includeArticleEnhancements: true,
          schema: [
            articleSchema(article, category),
            breadcrumbSchema([
              { name: "Home", path: "/" },
              { name: "Explore", path: staticPages.explore },
              categoryCrumb,
              { name: article.title, path: articlePath(article.slug) },
            ]),
          ],
        }),
        bodyAttrs: `data-page="article" data-article-slug="${article.slug}"`,
        content: articleContent(article, links),
      })
    );
  });

  const notFoundLinks = createLinks("404.html");
  writeFile(
    "404.html",
    pageShell({
      head: `${renderHead({
        title: pageTitle("404 Page Not Found"),
        description: metaDescription("The page you were looking for drifted off course. Return home or jump into a random article."),
        canonicalPath: staticPages.notFound,
        assetPrefix: notFoundLinks.asset(""),
        robots: "noindex,follow",
        schema: breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "404", path: staticPages.notFound },
        ]),
      })}${legacy404RedirectScript()}`,
      bodyAttrs: 'data-page="404"',
      content: notFoundContent(notFoundLinks),
    })
  );
}

function buildRobots() {
  writeFile(
    "robots.txt",
    `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl("/sitemap.xml")}\n`
  );
}

function buildSitemap() {
  const urls = [
    { loc: absoluteUrl("/"), lastmod: new Date().toISOString().slice(0, 10) },
    { loc: absoluteUrl(staticPages.explore), lastmod: new Date().toISOString().slice(0, 10) },
    { loc: absoluteUrl(staticPages.updates), lastmod: new Date().toISOString().slice(0, 10) },
    { loc: absoluteUrl(staticPages.about), lastmod: new Date().toISOString().slice(0, 10) },
    ...data.categories.map((category) => ({
      loc: absoluteUrl(categoryPath(category.slug)),
      lastmod: new Date().toISOString().slice(0, 10),
    })),
    ...data.articles.map((article) => ({
      loc: absoluteUrl(articlePath(article.slug)),
      lastmod: article.updated,
    })),
  ];

  writeFile(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (entry) => `  <url>
    <loc>${entry.loc}</loc>
    <lastmod>${entry.lastmod}</lastmod>
  </url>`
  )
  .join("\n")}
</urlset>
`
  );
}

function buildFeed() {
  const items = data.articles
    .slice()
    .sort((a, b) => new Date(b.published) - new Date(a.published))
    .slice(0, 20)
    .map(
      (article) => `    <item>
      <title>${escapeHtml(article.title)}</title>
      <link>${absoluteUrl(articlePath(article.slug))}</link>
      <guid>${absoluteUrl(articlePath(article.slug))}</guid>
      <pubDate>${new Date(article.published).toUTCString()}</pubDate>
      <description>${escapeHtml(article.excerpt)}</description>
    </item>`
    )
    .join("\n");

  writeFile(
    "feed.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeHtml(data.site.name)}</title>
    <link>${absoluteUrl("/")}</link>
    <description>${escapeHtml(data.site.description)}</description>
${items}
  </channel>
</rss>
`
  );
}

function buildManifest() {
  writeFile(
    "site.webmanifest",
    JSON.stringify(
      {
        name: data.site.name,
        short_name: "Informative Hub",
        start_url: "/",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#E6C79C",
        icons: [
          {
            src: "/favicon.png",
            sizes: "1254x1254",
            type: "image/png",
          },
        ],
      },
      null,
      2
    )
  );
}

buildPages();
buildRobots();
buildSitemap();
buildFeed();
buildManifest();
