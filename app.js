(() => {
  const data = window.HUB_DATA || { site: {}, categories: [], articles: [], quickFacts: [], dispatchUpdates: [] };
  const page = document.body.dataset.page || "home";
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = {
    lastScroll: 0,
    searchRoots: [],
    toastTimer: null,
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const bySlug = (items, slug) => items.find((item) => item.slug === slug);
  const categoryOf = (slug) => bySlug(data.categories, slug);
  const articleOf = (slug) => bySlug(data.articles, slug);
  const appScript = document.querySelector('script[src$="app.js"]');
  const siteRootUrl = appScript ? new URL(".", new URL(appScript.getAttribute("src"), window.location.href)) : new URL(".", window.location.href);
  const resolveSitePath = (sitePath) => {
    if (window.location.protocol !== "file:") {
      return sitePath;
    }

    const normalized =
      sitePath === "/"
        ? "index.html"
        : sitePath.endsWith("/")
          ? `${sitePath.replace(/^\//, "")}index.html`
          : sitePath.replace(/^\//, "");
    return new URL(normalized, siteRootUrl).href;
  };
  const pageLink = (pageKey) =>
    resolveSitePath(
      ({
        home: "/",
        explore: "/explore/",
        updates: "/updates/",
        about: "/about/",
        notFound: "/404.html",
      })[pageKey] || "/"
    );
  const articleLink = (article) => resolveSitePath(`/articles/${encodeURIComponent(article.slug)}/`);
  const categoryLink = (category) => resolveSitePath(category?.slug ? `/categories/${encodeURIComponent(category.slug)}/` : "/explore/");
  const exploreQueryLink = (query) => `${pageLink("explore")}?query=${encodeURIComponent(query)}`;
  const siteBaseUrl = ((window.location.origin !== "null" ? window.location.origin : "") || data.site?.baseUrl || "").replace(/\/$/, "");
  const absoluteUrl = (path) => (siteBaseUrl ? `${siteBaseUrl}${path}` : path);
  const formatDate = (value) =>
    new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(new Date(value));
  const params = new URLSearchParams(window.location.search);

  const icons = {
    search:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>',
    sun:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="4.5"></circle><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7M18.4 18.4l-1.7-1.7M7.3 7.3L5.6 5.6"></path></svg>',
    moon:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.8 8.8 0 1 0 10.5 10.5Z"></path></svg>',
    menu:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>',
    close:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>',
    chevronDown:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>',
    arrowUp:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 18V6M6.5 11.5 12 6l5.5 5.5"></path></svg>',
    ring:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 4a8 8 0 1 1-8 8"></path><path d="M12 4v5h5"></path></svg>',
    play:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.4v13.2a1 1 0 0 0 1.55.83l9.6-6.6a1 1 0 0 0 0-1.66l-9.6-6.6A1 1 0 0 0 8 5.4Z"></path></svg>',
    pause:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"></path></svg>',
    stop:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"></rect></svg>',
    speaker:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 9v6h4l5 4V5L9 9H5Z"></path><path d="M18 9.5a4 4 0 0 1 0 5"></path></svg>',
    sparkle:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"></path></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"></rect><circle cx="12" cy="12" r="3.6"></circle><circle cx="17.2" cy="6.8" r="1"></circle></svg>',
    twitter:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 5H21l-4.6 5.2L22 19h-4.4l-3.5-4.6L9.9 19H7.8l5-5.7L7 5h4.5l3.2 4.2L18.9 5Z"></path></svg>',
    linkedin:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.4 8.5a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.4ZM4.9 9.8H8V19H4.9V9.8ZM10 9.8h3v1.3h.1c.4-.8 1.4-1.7 3-1.7 3.2 0 3.8 2.1 3.8 4.8V19h-3.1v-4.1c0-1 0-2.3-1.4-2.3s-1.6 1.1-1.6 2.2V19H10V9.8Z"></path></svg>',
    github:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .9A11.1 11.1 0 0 0 .9 12a11.1 11.1 0 0 0 7.6 10.5c.6.1.8-.3.8-.6v-2.3c-3.1.7-3.8-1.3-3.8-1.3-.5-1.3-1.2-1.6-1.2-1.6-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 .1.8 2 3.2 1.4.1-.7.4-1.2.7-1.5-2.5-.3-5.1-1.3-5.1-5.6 0-1.2.4-2.2 1.2-3-.1-.3-.5-1.5.1-3.1 0 0 .9-.3 3.1 1.2a10.4 10.4 0 0 1 5.6 0c2.1-1.5 3.1-1.2 3.1-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3 0 4.3-2.6 5.3-5.2 5.6.4.4.8 1 .8 2.1v3.2c0 .3.2.7.8.6A11.1 11.1 0 0 0 23.1 12 11.1 11.1 0 0 0 12 .9Z"></path></svg>',
  };

  function hashString(value = "") {
    return [...String(value)].reduce((acc, char, index) => (acc * 31 + char.charCodeAt(0) * (index + 1)) >>> 0, 7);
  }

  function escapeXml(value = "") {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[char]));
  }

  function seededBaseViews(article) {
    if (typeof article._baseViews === "number") {
      return article._baseViews;
    }

    const seed = hashString(article.slug);
    const highRange = article.trendingScore >= 94 || article.experienceType;
    const min = highRange ? 100000 : 12000;
    const max = highRange ? 780000 : 98000;
    const spread = max - min;
    const rounded = Math.round((min + (seed % spread)) / 500) * 500;
    article._baseViews = rounded;
    return rounded;
  }

  function currentViews(article) {
    const publishedAt = new Date(article.published);
    const now = new Date();
    const elapsedDays = Number.isFinite(publishedAt.getTime()) ? Math.max(0, Math.floor((now - publishedAt) / 86400000)) : 0;
    return seededBaseViews(article) + elapsedDays * 500;
  }

  function formatCompactViews(value) {
    if (value >= 1000000) {
      const millions = value / 1000000;
      return `${millions >= 10 ? millions.toFixed(0) : millions.toFixed(1).replace(/\.0$/, "")}M views`;
    }

    const thousands = value / 1000;
    return `${thousands >= 10 ? thousands.toFixed(0) : thousands.toFixed(1).replace(/\.0$/, "")}K views`;
  }

  function formatFullViews(value) {
    return `${new Intl.NumberFormat("en-US").format(value)} views`;
  }

  function articleCoverImage(article) {
    if (article._coverImage) {
      return article._coverImage;
    }

    const category = categoryOf(article.category)?.name || article.category;
    const seed = hashString(article.slug);
    const from = article.visual?.from || "#d8b07a";
    const to = article.visual?.to || "#f2e6d2";
    const keyword = (article.tags || [category, "feature"]).slice(0, 2).map((tag) => escapeXml(String(tag).toUpperCase())).join("   ");
    const artByCategory = {
      psychology: `
        <circle cx="500" cy="132" r="96" fill="rgba(255,255,255,0.18)" />
        <path d="M174 312c42-76 136-122 232-102 76 16 132 58 168 122" fill="none" stroke="rgba(28,21,14,0.22)" stroke-width="12" stroke-linecap="round"/>
        <path d="M206 338c48-40 90-58 134-58 44 0 87 18 142 60" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="8" stroke-linecap="round"/>
        <circle cx="250" cy="246" r="20" fill="rgba(255,255,255,0.32)" />
      `,
      space: `
        <circle cx="490" cy="138" r="104" fill="rgba(255,255,255,0.18)" />
        <ellipse cx="478" cy="148" rx="148" ry="42" fill="none" stroke="rgba(255,255,255,0.38)" stroke-width="8"/>
        <circle cx="198" cy="118" r="10" fill="rgba(255,255,255,0.78)" />
        <circle cx="234" cy="164" r="6" fill="rgba(255,255,255,0.48)" />
        <circle cx="550" cy="94" r="8" fill="rgba(28,21,14,0.18)" />
      `,
      design: `
        <rect x="360" y="84" width="164" height="116" rx="24" fill="rgba(255,255,255,0.26)" />
        <rect x="394" y="112" width="94" height="18" rx="9" fill="rgba(28,21,14,0.18)" />
        <rect x="394" y="146" width="132" height="12" rx="6" fill="rgba(255,255,255,0.54)" />
        <rect x="206" y="246" width="180" height="120" rx="26" fill="rgba(255,255,255,0.16)" />
        <rect x="236" y="278" width="120" height="12" rx="6" fill="rgba(28,21,14,0.18)" />
      `,
      technology: `
        <path d="M188 146h268" stroke="rgba(255,255,255,0.38)" stroke-width="8" stroke-linecap="round"/>
        <path d="M226 206h210" stroke="rgba(255,255,255,0.28)" stroke-width="8" stroke-linecap="round"/>
        <path d="M268 266h170" stroke="rgba(255,255,255,0.2)" stroke-width="8" stroke-linecap="round"/>
        <circle cx="188" cy="146" r="18" fill="rgba(28,21,14,0.18)" />
        <circle cx="458" cy="146" r="24" fill="rgba(255,255,255,0.5)" />
        <circle cx="228" cy="206" r="16" fill="rgba(28,21,14,0.16)" />
      `,
      history: `
        <path d="M166 310c44-92 138-158 262-158 26 0 52 3 80 10" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="10" stroke-linecap="round"/>
        <path d="M194 340c72-38 150-58 236-58" fill="none" stroke="rgba(28,21,14,0.18)" stroke-width="8" stroke-linecap="round"/>
        <circle cx="212" cy="192" r="18" fill="rgba(255,255,255,0.42)" />
        <circle cx="466" cy="244" r="26" fill="rgba(255,255,255,0.22)" />
      `,
      culture: `
        <rect x="184" y="178" width="82" height="172" rx="18" fill="rgba(255,255,255,0.34)" />
        <rect x="280" y="148" width="92" height="202" rx="18" fill="rgba(255,255,255,0.24)" />
        <rect x="388" y="194" width="72" height="156" rx="18" fill="rgba(28,21,14,0.14)" />
        <path d="M224 210v108M326 178v126M422 220v94" stroke="rgba(28,21,14,0.18)" stroke-width="6" stroke-linecap="round"/>
      `,
      "case-study-lab": `
        <rect x="178" y="140" width="292" height="184" rx="30" fill="rgba(255,255,255,0.18)" />
        <path d="M228 272l54-44 58 16 94-76" fill="none" stroke="rgba(28,21,14,0.28)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="228" cy="272" r="10" fill="rgba(28,21,14,0.22)" />
        <circle cx="282" cy="228" r="10" fill="rgba(255,255,255,0.72)" />
        <circle cx="340" cy="244" r="10" fill="rgba(255,255,255,0.62)" />
        <circle cx="434" cy="168" r="10" fill="rgba(255,255,255,0.82)" />
      `,
      "what-if-lab": `
        <path d="M186 164h252c42 0 76 34 76 76s-34 76-76 76H246c-36 0-66-30-66-66 0-34 28-62 62-62" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="10" stroke-linecap="round"/>
        <circle cx="236" cy="164" r="22" fill="rgba(255,255,255,0.36)" />
        <circle cx="438" cy="318" r="28" fill="rgba(28,21,14,0.16)" />
        <circle cx="514" cy="240" r="20" fill="rgba(255,255,255,0.56)" />
        <path d="M236 164 514 240 438 318" fill="none" stroke="rgba(28,21,14,0.18)" stroke-width="6" stroke-dasharray="10 12" stroke-linecap="round"/>
      `,
    };
    const art = artByCategory[article.category] || artByCategory.technology;
    const titleLineOne = escapeXml(article.title.slice(0, 28));
    const titleLineTwo = escapeXml(article.title.slice(28, 58));
    const spotlightX = 420 + (seed % 120);
    const spotlightY = 88 + (seed % 90);
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
        <defs>
          <linearGradient id="g-${seed}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${from}" />
            <stop offset="100%" stop-color="${to}" />
          </linearGradient>
        </defs>
        <rect width="640" height="480" rx="42" fill="url(#g-${seed})" />
        <rect x="26" y="26" width="588" height="428" rx="34" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)" />
        <circle cx="${spotlightX}" cy="${spotlightY}" r="112" fill="rgba(255,255,255,0.16)" />
        ${art}
        <text x="52" y="80" fill="rgba(34,25,18,0.62)" font-family="Arial, sans-serif" font-size="17" letter-spacing="5">${escapeXml(category.toUpperCase())}</text>
        <text x="52" y="120" fill="rgba(255,255,255,0.78)" font-family="Arial, sans-serif" font-size="15" letter-spacing="4">${keyword}</text>
        <text x="52" y="342" fill="#1f1610" font-family="Georgia, serif" font-size="40">${titleLineOne}</text>
        <text x="52" y="388" fill="#1f1610" font-family="Georgia, serif" font-size="40">${titleLineTwo}</text>
      </svg>`;

    article._coverImage = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
    return article._coverImage;
  }

  function renderSearchShell({ large = false, context = "global" } = {}) {
    const largeClass = large ? "search-shell search-shell--large" : "search-shell";
    const inputClass = large ? "search-input search-input--large" : "search-input";
    const label = context === "hero" ? "Search articles" : "Search the library";
    return `
      <div class="${largeClass}" data-search-root>
        <span class="search-icon">${icons.search}</span>
        <input class="${inputClass}" type="search" aria-label="${label}" autocomplete="off" spellcheck="false" data-search-input />
        <div class="search-dropdown" data-search-dropdown></div>
      </div>
    `;
  }

  function headerActiveFlagshipSlug() {
    if (page === "category") {
      return document.body.dataset.categorySlug || params.get("slug") || "";
    }

    if (page === "article") {
      const slug = document.body.dataset.articleSlug || params.get("slug") || "";
      return articleOf(slug)?.category || "";
    }

    return "";
  }

  const flagshipTopics = {
    "case-study-lab": [
      { label: "Product & UX", hint: "interfaces, onboarding, trust", query: "product ux trust" },
      { label: "Behavior & Psychology", hint: "habits, attention, motivation", query: "behavior psychology habits attention" },
      { label: "Operations & Systems", hint: "workflows, teams, reliability", query: "operations systems workflow team reliability" },
      { label: "Science & Research", hint: "experiments, evidence, discoveries", query: "science research evidence discovery" },
      { label: "History & Institutions", hint: "routes, structures, change over time", query: "history institutions infrastructure change" },
    ],
    "what-if-lab": [
      { label: "Cities & Infrastructure", hint: "blackouts, transit, coordination", query: "city infrastructure outage transit scenario" },
      { label: "Technology Futures", hint: "AI, networks, digital shifts", query: "technology future ai internet scenario" },
      { label: "Human Behavior", hint: "social response, habits, adaptation", query: "human behavior adaptation scenario" },
      { label: "Education & Work", hint: "schools, offices, remote systems", query: "education work systems scenario" },
      { label: "Society & Culture", hint: "rituals, communities, everyday life", query: "society culture everyday life scenario" },
    ],
  };

  function flagshipNavTemplate({ mobile = false } = {}) {
    const activeFlagshipSlug = headerActiveFlagshipSlug();

    return data.categories
      .filter((category) => category.isFlagship)
      .map((category) => {
        const topics = flagshipTopics[category.slug] || [];
        const activeClass = activeFlagshipSlug === category.slug ? " is-active" : "";
        const topicLinks = topics
          .map(
            (topic) => `
              <a class="nav-topic-link transition-link" href="${pageLink("explore")}?category=${encodeURIComponent(category.slug)}&query=${encodeURIComponent(topic.query)}">
                <span class="nav-topic-link__title">${escapeHtml(topic.label)}</span>
                <span class="nav-topic-link__meta">${escapeHtml(topic.hint)}</span>
              </a>
            `
          )
          .join("");

        return `
          <details class="nav-disclosure${mobile ? " nav-disclosure--mobile" : ""}${activeClass}"${mobile ? "" : ' data-hover-disclosure'}>
            <summary class="nav-disclosure__summary">
              <span class="nav-disclosure__label">${escapeHtml(category.name)}</span>
              <span class="nav-disclosure__chevron">${icons.chevronDown}</span>
            </summary>
            <div class="nav-disclosure__panel">
              <a class="nav-topic-link nav-topic-link--overview transition-link" href="${categoryLink(category)}">
                <span class="nav-topic-link__title">${escapeHtml(category.name)}</span>
                <span class="nav-topic-link__meta">Flagship format overview</span>
              </a>
              ${topicLinks}
            </div>
          </details>
        `;
      })
      .join("");
  }

  function navLinksTemplate({ mobile = false } = {}) {
    const links = [
      [pageLink("home"), "Home", "home"],
      [pageLink("explore"), "Explore", "explore"],
      [pageLink("updates"), "Updates", "updates"],
      [pageLink("about"), "About", "about"],
    ];

    const primaryLinks = links
      .map(
        ([href, label, key]) =>
          `<a class="nav-link transition-link ${page === key ? "is-active" : ""}" href="${href}">${label}</a>`
      )
      .join("");

    return `${primaryLinks}${flagshipNavTemplate({ mobile })}`;
  }

  function renderHeader() {
    const host = $("[data-header]");
    if (!host) {
      return;
    }

    host.className = "site-header";
    host.innerHTML = `
      <div class="nav-shell">
        <a class="brand transition-link" href="${pageLink("home")}" aria-label="Informative Hub home">
          <span class="brand__mark"><img src="${resolveSitePath("/favicon.png")}" alt="" width="34" height="34" decoding="async" /></span>
          <span class="brand__copy">
            <span class="brand__name">Informative Hub</span>
            <span class="brand__tagline">Read deeply. Discover calmly.</span>
          </span>
        </a>
        <nav class="nav-links" aria-label="Primary navigation">${navLinksTemplate()}</nav>
        <div class="nav-actions">
          <div class="nav-search">${renderSearchShell()}</div>
          <button class="theme-toggle" type="button" data-theme-toggle aria-label="Toggle theme">
            <span class="theme-toggle__sun">${icons.sun}</span>
            <span class="theme-toggle__moon">${icons.moon}</span>
          </button>
          <button class="menu-toggle" type="button" data-menu-toggle aria-label="Open menu">${icons.menu}</button>
        </div>
      </div>
      <div class="header-ribbon">
        <div class="header-ribbon__inner">
          <div class="header-ribbon__items">
            <span class="header-pill">Reading-first editorial interface</span>
            <span class="header-pill">${data.articles.length} immersive reads</span>
            <span class="header-pill">${data.categories.length} discovery lanes</span>
          </div>
          <span class="powered-badge powered-badge--header">Powered by MH HORIZON</span>
        </div>
      </div>
      <div class="mobile-panel" data-mobile-panel>
        <nav class="nav-links" aria-label="Mobile navigation">${navLinksTemplate({ mobile: true })}</nav>
        <div class="nav-search">${renderSearchShell()}</div>
      </div>
    `;
  }

  function renderFooter() {
    const host = $("[data-footer]");
    if (!host) {
      return;
    }

    host.className = "site-footer";
    host.innerHTML = `
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="brand transition-link" href="${pageLink("home")}">
            <span class="brand__mark"><img src="${resolveSitePath("/favicon.png")}" alt="" width="34" height="34" decoding="async" /></span>
            <span class="brand__copy">
              <span class="brand__name">Informative Hub</span>
              <span class="brand__tagline">${data.site.tagline || "Thoughtful reading"}</span>
            </span>
          </a>
          <p class="footer-copy">${data.site.description || ""}</p>
          <span class="powered-badge">Powered by MH HORIZON</span>
          <div class="social-row">
            <a class="social-link" href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram">${icons.instagram}</a>
            <a class="social-link" href="https://x.com/" target="_blank" rel="noreferrer" aria-label="Twitter">${icons.twitter}</a>
            <a class="social-link" href="https://www.linkedin.com/" target="_blank" rel="noreferrer" aria-label="LinkedIn">${icons.linkedin}</a>
            <a class="social-link" href="https://github.com/" target="_blank" rel="noreferrer" aria-label="GitHub">${icons.github}</a>
          </div>
        </div>
        <div>
          <h3 class="footer-title">About</h3>
          <div class="footer-list">
            <a class="transition-link" href="${pageLink("about")}">Our Story</a>
            <a class="transition-link" href="${pageLink("about")}#values">Values</a>
            <a class="transition-link" href="${pageLink("about")}#contact">Contact</a>
          </div>
        </div>
        <div>
          <h3 class="footer-title">Categories</h3>
          <div class="footer-list">
            ${data.categories
              .slice(0, 4)
              .map((category) => `<a class="transition-link" href="${categoryLink(category)}">${category.name}</a>`)
              .join("")}
          </div>
        </div>
        <div>
          <h3 class="footer-title">Resources</h3>
          <div class="footer-list">
            <a class="transition-link" href="${pageLink("explore")}">Explore All</a>
            <a class="transition-link" href="${articleLink({ slug: "the-psychology-of-deep-focus" })}">Focus Reading</a>
            <a class="transition-link" href="${pageLink("home")}#random-knowledge">Random Knowledge</a>
          </div>
        </div>
        <div>
          <h3 class="footer-title">Legal</h3>
          <div class="footer-list">
            <a class="transition-link" href="${pageLink("about")}#privacy">Privacy Policy</a>
            <a class="transition-link" href="${pageLink("about")}#terms">Terms &amp; Conditions</a>
            <a class="transition-link" href="${pageLink("about")}#disclaimer">Disclaimer</a>
            <a class="transition-link" href="${pageLink("about")}#contact">Contact</a>
          </div>
        </div>
      </div>
      <div class="footer-divider"></div>
      <div class="footer-bottom">
        <span>&copy; <span data-year></span> Informative Hub. Built for immersive reading.</span>
        <span>Comfort-first typography, calm motion, endless curiosity. Powered by MH HORIZON.</span>
      </div>
    `;
  }

  function renderChrome() {
    renderHeader();
    renderFooter();

    if (!$(".cursor-glow")) {
      document.body.insertAdjacentHTML("beforeend", '<div class="cursor-glow" aria-hidden="true"></div>');
    }

    if (!$(".page-transition")) {
      document.body.insertAdjacentHTML("beforeend", '<div class="page-transition" aria-hidden="true"></div>');
    }

    if (!$("[data-scroll-top]")) {
      document.body.insertAdjacentHTML(
        "beforeend",
        `<button class="scroll-top icon-button" type="button" data-scroll-top aria-label="Scroll to top">${icons.arrowUp}</button>`
      );
    }

    if (!$("[data-toast]")) {
      document.body.insertAdjacentHTML("beforeend", '<div class="toast" data-toast></div>');
    }

    if (!$("[data-selection-share]")) {
      document.body.insertAdjacentHTML(
        "beforeend",
        `
          <div class="selection-share" data-selection-share hidden>
            <button type="button" data-selection-copy>Copy Quote</button>
            <a href="#" data-selection-x>Post to X</a>
            <a href="#" data-selection-whatsapp>WhatsApp</a>
          </div>
        `
      );
    }

    $$("[data-year]").forEach((node) => {
      node.textContent = String(new Date().getFullYear());
    });
  }

  function getTheme() {
    return localStorage.getItem("informative-hub-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
    localStorage.setItem("informative-hub-theme", theme);
  }

  function showToast(message) {
    const toast = $("[data-toast]");
    if (!toast) {
      return;
    }

    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 1800);
  }

  function getRandomArticle(exceptSlug) {
    const pool = data.articles.filter((article) => article.slug !== exceptSlug);
    return pool[Math.floor(Math.random() * pool.length)] || data.articles[0];
  }

  function readingLabel(article) {
    return `${article.readTime} min read`;
  }

  function articleCorpus(article) {
    const caseStudyText = article.caseStudy
      ? [
          article.caseStudy.title,
          article.caseStudy.summary,
          ...(article.caseStudy.body || []),
          ...((article.caseStudy.insights || []).map((insight) =>
            typeof insight === "string" ? insight : `${insight.title || ""} ${insight.text || ""}`
          )),
        ]
          .join(" ")
      : "";
    return `${article.excerpt} ${article.searchText || article.body.join(" ")} ${caseStudyText}`;
  }

  function resultSnippet(article, query) {
    const text = articleCorpus(article);
    const lower = text.toLowerCase();
    const matchIndex = lower.indexOf(query.toLowerCase());
    if (matchIndex === -1) {
      return article.excerpt;
    }
    const start = Math.max(0, matchIndex - 48);
    const end = Math.min(text.length, matchIndex + 116);
    return `${start > 0 ? "..." : ""}${text.slice(start, end).trim()}${end < text.length ? "..." : ""}`;
  }

  function highlight(text, query) {
    if (!query) {
      return text;
    }

    const safe = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return text.replace(new RegExp(`(${safe})`, "gi"), "<mark>$1</mark>");
  }

  function searchArticles(query) {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return [];
    }

    return data.articles
      .map((article) => {
        const category = categoryOf(article.category)?.name || article.category;
        const haystack = [article.title, article.excerpt, article.tags.join(" "), articleCorpus(article), category].join(" ").toLowerCase();
        return { article, score: haystack.includes(needle) ? haystack.indexOf(needle) : Number.POSITIVE_INFINITY };
      })
      .filter((item) => Number.isFinite(item.score))
      .sort((a, b) => a.score - b.score || b.article.trendingScore - a.article.trendingScore)
      .slice(0, 6)
      .map((item) => item.article);
  }

  function topTags(limit = 5) {
    const counts = new Map();
    data.articles.forEach((article) => {
      (article.tags || []).forEach((tag) => {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      });
    });

    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, limit)
      .map(([tag]) => tag);
  }

  function searchDefaultMarkup() {
    const featured = filteredArticles({ sort: "popular" }).slice(0, 3);
    const tags = topTags();

    return `
      <div class="search-suggestion-shell">
        <div class="search-dropdown__section">
          <p class="search-dropdown__eyebrow">Trending reads</p>
          <div class="search-featured-list">
            ${featured
              .map((article) => {
                const category = categoryOf(article.category);
                return `
                  <a class="search-result transition-link" href="${articleLink(article)}" data-search-result>
                    <div class="search-result__meta">
                      <span>${category?.name || article.category}</span>
                      <span>${readingLabel(article)}</span>
                    </div>
                    <div class="search-result__title">${escapeHtml(article.title)}</div>
                    <div class="search-result__snippet">${escapeHtml(article.excerpt)}</div>
                  </a>
                `;
              })
              .join("")}
          </div>
        </div>
        <div class="search-dropdown__section">
          <p class="search-dropdown__eyebrow">Try a topic</p>
          <div class="search-tag-row">
            ${tags.map((tag) => `<a class="tag-chip transition-link" href="${exploreQueryLink(tag)}">${escapeHtml(tag)}</a>`).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function searchEmptyMarkup(query) {
    return `
      <div class="search-empty search-empty--rich">
        <p class="search-empty__title">Nothing for "${escapeHtml(query)}" yet.</p>
        <p class="search-empty__copy">Try a broader idea or drift into one of the discovery lanes below.</p>
        <div class="search-tag-row">
          ${data.categories
            .slice(0, 4)
            .map((category) => `<a class="tag-chip transition-link" href="${categoryLink(category)}">${escapeHtml(category.name)}</a>`)
            .join("")}
        </div>
      </div>
    `;
  }

  function buildArticleCard(article, { compact = false } = {}) {
    const category = categoryOf(article.category);
    const cardClass = compact ? "quick-card" : "article-card";
    const views = currentViews(article);
    return `
      <article class="${cardClass} surface-panel" data-tilt data-reveal>
        <img class="article-card__image" src="${articleCoverImage(article)}" alt="${article.title}" loading="lazy" />
        <div class="card-meta">
          <span>${category?.name || article.category}</span>
          <span>&bull;</span>
          <span>${readingLabel(article)}</span>
          <span>&bull;</span>
          <span>${formatCompactViews(views)}</span>
        </div>
        <h3 class="card-title">${article.title}</h3>
        <p class="card-excerpt">${article.excerpt}</p>
        <div class="card-footer">
          <div class="chip-row">
            ${(article.tags || [])
              .slice(0, compact ? 2 : 3)
              .map((tag) => `<a class="tag-chip transition-link" href="${exploreQueryLink(tag)}">${tag}</a>`)
              .join("")}
          </div>
          <a class="text-link transition-link" href="${articleLink(article)}">Read</a>
        </div>
      </article>
    `;
  }

  function buildCategoryTile(category, { spotlight = false } = {}) {
    const count = data.articles.filter((article) => article.category === category.slug).length;
    const tileClass = `category-tile surface-panel transition-link${category.isFlagship ? " category-tile--flagship" : ""}${spotlight ? " category-tile--spotlight" : ""}`;
    const specialties = Array.isArray(category.specialties) ? category.specialties.slice(0, 3) : [];
    return `
      <a class="${tileClass}" href="${categoryLink(category)}" data-tilt data-reveal>
        ${category.isFlagship ? `<span class="category-flag">Signature Format</span>` : ""}
        <span class="category-tile__icon">${category.icon}</span>
        <h3 class="category-tile__title">${category.name}</h3>
        <p class="category-tile__text">${category.description}</p>
        ${
          specialties.length
            ? `<div class="feature-chip-row">${specialties.map((item) => `<span class="feature-chip">${escapeHtml(item)}</span>`).join("")}</div>`
            : ""
        }
        <div class="card-footer">
          <span class="meta-pill">${count} ${category.isFlagship ? "experience" : "article"}${count === 1 ? "" : "s"}</span>
          <span class="text-link">Open</span>
        </div>
      </a>
    `;
  }

  function buildTopicCard(article, eyebrow) {
    const views = currentViews(article);
    return `
      <article class="topic-card surface-panel" data-tilt data-reveal>
        <img class="article-card__image" src="${articleCoverImage(article)}" alt="${article.title}" loading="lazy" />
        <span class="topic-card__eyebrow">${eyebrow}</span>
        <h3 class="card-title">${article.title}</h3>
        <p class="card-excerpt">${article.excerpt}</p>
        <div class="card-footer">
          <div class="chip-row">
            <span class="meta-pill">${readingLabel(article)}</span>
            <span class="meta-pill">${formatCompactViews(views)}</span>
          </div>
          <a class="text-link transition-link" href="${articleLink(article)}">Continue</a>
        </div>
      </article>
    `;
  }

  function skeletonCards(count = 3) {
    return Array.from(
      { length: count },
      () => `
        <div class="skeleton skeleton-card">
          <div class="skeleton-thumb"></div>
          <div class="skeleton-line skeleton-line--sm"></div>
          <div class="skeleton-line skeleton-line--lg"></div>
          <div class="skeleton-line skeleton-line--md"></div>
        </div>
      `
    ).join("");
  }

  function renderLater(target, html, delay = 220) {
    if (!target) {
      return;
    }

    target.innerHTML = skeletonCards();
    window.setTimeout(() => {
      target.innerHTML = html;
      initTiltCards();
      initRevealObserver();
    }, delay);
  }

  function setupSearch(root) {
    const input = $("[data-search-input]", root);
    const dropdown = $("[data-search-dropdown]", root);
    if (!input || !dropdown) {
      return;
    }

    let activeIndex = -1;
    const hideDropdown = () => {
      dropdown.classList.remove("is-visible");
      root.classList.remove("is-dropup");
      dropdown.style.maxHeight = "";
    };
    const positionDropdown = () => {
      if (!dropdown.classList.contains("is-visible")) {
        return;
      }

      const rect = input.getBoundingClientRect();
      const dropdownHeight = Math.min(dropdown.scrollHeight || 0, 420);
      const gutter = 16;
      const spaceBelow = window.innerHeight - rect.bottom - gutter;
      const spaceAbove = rect.top - gutter;
      const requiredSpace = Math.min(Math.max(dropdownHeight, 180), 280);
      const openUpward = spaceBelow < requiredSpace && spaceAbove > spaceBelow;
      const availableSpace = Math.max(140, Math.min(openUpward ? spaceAbove : spaceBelow, 420));

      root.classList.toggle("is-dropup", openUpward);
      dropdown.style.maxHeight = `${availableSpace}px`;
    };
    const showDropdown = () => {
      dropdown.classList.add("is-visible");
      window.requestAnimationFrame(positionDropdown);
    };

    const renderResults = (query) => {
      if (!query.trim()) {
        dropdown.innerHTML = searchDefaultMarkup();
        showDropdown();
        activeIndex = -1;
        return;
      }

      const results = searchArticles(query);
      if (!results.length) {
        dropdown.innerHTML = searchEmptyMarkup(query);
        showDropdown();
        activeIndex = -1;
        return;
      }

      dropdown.innerHTML = results
        .map((article, index) => {
          const category = categoryOf(article.category);
          return `
            <a class="search-result transition-link ${index === activeIndex ? "is-active" : ""}" href="${articleLink(article)}" data-search-result>
              <div class="search-result__meta">
                <span>${category?.name || article.category}</span>
                <span>${readingLabel(article)}</span>
              </div>
              <div class="search-result__title">${highlight(article.title, query)}</div>
              <div class="search-result__snippet">${highlight(resultSnippet(article, query), query)}</div>
            </a>
          `;
        })
        .join("");
      showDropdown();
    };

    input.addEventListener("input", () => renderResults(input.value));
    input.addEventListener("focus", () => renderResults(input.value));
    input.addEventListener("keydown", (event) => {
      const results = $$("[data-search-result]", dropdown);
      if (!results.length) {
        if (event.key === "Escape") {
          hideDropdown();
        }
        return;
      }

      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        activeIndex += event.key === "ArrowDown" ? 1 : -1;
        if (activeIndex >= results.length) activeIndex = 0;
        if (activeIndex < 0) activeIndex = results.length - 1;
        results.forEach((node, index) => node.classList.toggle("is-active", index === activeIndex));
      }

      if (event.key === "Enter" && activeIndex >= 0) {
        results[activeIndex].click();
      }

      if (event.key === "Escape") {
        hideDropdown();
      }
    });

    const handleViewportChange = () => positionDropdown();
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, { passive: true });

    document.addEventListener("click", (event) => {
      if (!root.contains(event.target)) {
        hideDropdown();
      }
    });
  }

  function initSearch() {
    $$("[data-search-root]").forEach(setupSearch);
    const query = params.get("query");
    if (query) {
      const primaryInput = $$("[data-search-input]")[0];
      if (primaryInput) {
        primaryInput.value = query;
      }
    }
  }

  function initTiltCards() {
    $$("[data-tilt]").forEach((card) => {
      if (card.dataset.tiltReady) {
        return;
      }

      card.dataset.tiltReady = "true";
      card.addEventListener("mousemove", (event) => {
        if (prefersReducedMotion || document.body.classList.contains("focus-mode")) {
          return;
        }

        const rect = card.getBoundingClientRect();
        const rotateX = ((event.clientY - rect.top) / rect.height - 0.5) * -5;
        const rotateY = ((event.clientX - rect.left) / rect.width - 0.5) * 6;
        card.style.transform = `perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  function initRevealObserver() {
    if (prefersReducedMotion) {
      $$("[data-reveal]").forEach((node) => node.classList.add("is-visible"));
      return;
    }

    const nodes = $$("[data-reveal]").filter((node) => !node.dataset.revealReady);
    if (!nodes.length) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16 }
    );

    nodes.forEach((node) => {
      node.dataset.revealReady = "true";
      observer.observe(node);
    });
  }

  function initParallax() {
    const items = $$("[data-parallax]");
    if (!items.length || prefersReducedMotion) {
      return;
    }

    const onScroll = () => {
      const top = window.scrollY;
      items.forEach((item) => {
        const depth = Number(item.dataset.parallax || 0.08);
        item.style.transform = `translate3d(0, ${top * depth}px, 0)`;
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initThemeToggle() {
    applyTheme(getTheme());
    $$("[data-theme-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        applyTheme(next);
      });
    });
  }

  function initMenu() {
    const toggle = $("[data-menu-toggle]");
    const panel = $("[data-mobile-panel]");
    if (!toggle || !panel) {
      return;
    }

    toggle.addEventListener("click", () => {
      const open = panel.classList.toggle("is-open");
      toggle.innerHTML = open ? icons.close : icons.menu;
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }

  function initNavDisclosures() {
    const disclosures = $$(".nav-disclosure");
    if (!disclosures.length) {
      return;
    }

    disclosures.forEach((disclosure) => {
      const hoverEnabled = disclosure.hasAttribute("data-hover-disclosure");
      disclosure.addEventListener("toggle", () => {
        if (!disclosure.open) {
          return;
        }

        disclosures.forEach((other) => {
          if (other !== disclosure) {
            other.open = false;
          }
        });
      });

      if (hoverEnabled) {
        disclosure.addEventListener("mouseenter", () => {
          disclosure.open = true;
        });

        disclosure.addEventListener("mouseleave", () => {
          disclosure.open = false;
        });
      }
    });

    document.addEventListener("click", (event) => {
      if (event.target.closest(".nav-disclosure")) {
        return;
      }

      disclosures.forEach((disclosure) => {
        disclosure.open = false;
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") {
        return;
      }

      disclosures.forEach((disclosure) => {
        disclosure.open = false;
      });
    });
  }

  function initNavbar() {
    const header = $(".site-header");
    if (!header) {
      return;
    }

    const onScroll = () => {
      const current = window.scrollY;
      header.classList.toggle("is-hidden", current > state.lastScroll && current > 120);
      state.lastScroll = current;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initCursorGlow() {
    const glow = $(".cursor-glow");
    if (!glow || window.innerWidth < 960 || "ontouchstart" in window) {
      return;
    }

    document.body.classList.add("cursor-ready");
    window.addEventListener("mousemove", (event) => {
      glow.style.left = `${event.clientX}px`;
      glow.style.top = `${event.clientY}px`;
    });
  }

  function initScrollTop() {
    const button = $("[data-scroll-top]");
    if (!button) {
      return;
    }

    button.addEventListener("click", () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" }));
    window.addEventListener(
      "scroll",
      () => {
        button.classList.toggle("is-visible", window.scrollY > 520);
      },
      { passive: true }
    );
  }

  function initRipples() {
    document.addEventListener("click", (event) => {
      const button = event.target.closest(".button");
      if (!button) {
        return;
      }

      const ripple = document.createElement("span");
      const rect = button.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      ripple.className = "button__ripple";
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
      button.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 720);
    });
  }

  function initPageTransitions() {
    document.body.classList.remove("is-transitioning");
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) {
        return;
      }

      const url = new URL(link.href, window.location.href);
      const samePageAnchor = url.pathname === window.location.pathname && url.search === window.location.search && url.hash;
      if (url.origin !== window.location.origin || samePageAnchor) {
        return;
      }

      event.preventDefault();
      document.body.classList.add("is-transitioning");
      window.setTimeout(() => {
        window.location.href = url.href;
      }, 170);
    });
  }

  function initTyping() {
    const hero = $("[data-hero-typing]");
    const placeholders = data.placeholderSearches || [];
    if (hero && !prefersReducedMotion) {
      const phrase = hero.dataset.text || hero.textContent.trim();
      hero.textContent = "";
      [...phrase].forEach((char, index) => {
        window.setTimeout(() => {
          hero.textContent += char;
        }, index * 55);
      });
    }

    $$("[data-search-input]").forEach((input, inputIndex) => {
      if (!placeholders.length || prefersReducedMotion) {
        input.placeholder = placeholders[0] || "Search articles...";
        return;
      }

      let phraseIndex = inputIndex % placeholders.length;
      let charIndex = 0;
      let deleting = false;
      const tick = () => {
        const phrase = placeholders[phraseIndex];
        input.placeholder = phrase.slice(0, charIndex);
        charIndex += deleting ? -1 : 1;

        if (!deleting && charIndex > phrase.length) {
          deleting = true;
          window.setTimeout(tick, 1000);
          return;
        }

        if (deleting && charIndex < 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % placeholders.length;
          charIndex = 0;
        }

        window.setTimeout(tick, deleting ? 34 : 62);
      };

      tick();
    });
  }

  function setDocumentTitle(title) {
    document.title = `${title} | Informative Hub`;
  }

  function filteredArticles({ categorySlug, query, maxReadTime, sort = "popular" } = {}) {
    const needle = (query || "").trim().toLowerCase();
    return data.articles
      .filter((article) => !categorySlug || article.category === categorySlug)
      .filter((article) => !maxReadTime || article.readTime <= maxReadTime)
      .filter((article) => {
        if (!needle) {
          return true;
        }
        const haystack = [article.title, article.excerpt, article.tags.join(" "), articleCorpus(article)].join(" ").toLowerCase();
        return haystack.includes(needle);
      })
      .sort((a, b) => {
        if (sort === "latest") {
          return new Date(b.updated) - new Date(a.updated);
        }
        if (sort === "shortest") {
          return a.readTime - b.readTime;
        }
        return b.trendingScore - a.trendingScore;
      });
  }

  function renderEmptyState(host, title, text) {
    if (!host) {
      return;
    }

    host.innerHTML = `
      <div class="empty-state glass-panel">
        <div class="empty-state__art">○</div>
        <h3>${title}</h3>
        <p>${text}</p>
        <div class="chip-row">
          ${data.categories
            .slice(0, 4)
            .map((category) => `<a class="chip transition-link" href="${categoryLink(category)}">${category.name}</a>`)
            .join("")}
        </div>
      </div>
    `;
  }

  const READING_HISTORY_KEY = "informative-hub-reading-history";

  function getReadingHistory() {
    try {
      const parsed = JSON.parse(localStorage.getItem(READING_HISTORY_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveReadingHistory(entries) {
    localStorage.setItem(READING_HISTORY_KEY, JSON.stringify(entries.slice(0, 12)));
  }

  function upsertReadingHistory(entry) {
    const history = getReadingHistory();
    const index = history.findIndex((item) => item.slug === entry.slug);
    const previous = index >= 0 ? history[index] : null;
    const merged = {
      slug: entry.slug,
      progress: Math.max(0, Math.min(100, Math.round(entry.progress ?? previous?.progress ?? 0))),
      maxProgress: Math.max(entry.maxProgress ?? 0, previous?.maxProgress ?? 0, entry.progress ?? 0, previous?.progress ?? 0),
      timeSpentMs: Math.max(0, Math.round(entry.timeSpentMs ?? previous?.timeSpentMs ?? 0)),
      lastReadAt: entry.lastReadAt || previous?.lastReadAt || new Date().toISOString(),
    };
    merged.completed = merged.maxProgress >= 98;

    if (index >= 0) {
      history[index] = merged;
    } else {
      history.push(merged);
    }

    history.sort((a, b) => new Date(b.lastReadAt || 0) - new Date(a.lastReadAt || 0));
    saveReadingHistory(history);
    return merged;
  }

  function formatReadingTimeSpent(ms) {
    const totalMinutes = Math.max(1, Math.round(ms / 60000));
    if (totalMinutes >= 60) {
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return minutes ? `${hours}h ${minutes}m spent` : `${hours}h spent`;
    }

    return `${totalMinutes}m spent`;
  }

  function readingHistoryStatus(entry) {
    if (entry.completed) {
      return "Completed";
    }

    if ((entry.progress || 0) >= 5) {
      return `Left at ${entry.progress}%`;
    }

    return "Started";
  }

  function buildHistoryCard(entry) {
    const article = articleOf(entry.slug);
    if (!article) {
      return "";
    }

    const category = categoryOf(article.category);
    const status = readingHistoryStatus(entry);
    const progress = entry.completed ? 100 : Math.max(0, Math.min(100, Math.round(entry.progress || 0)));

    return `
      <article class="history-card surface-panel" data-reveal>
        <img class="article-card__image" src="${articleCoverImage(article)}" alt="${article.title}" loading="lazy" />
        <div class="card-meta">
          <span>${category?.name || article.category}</span>
          <span>&bull;</span>
          <span>${readingLabel(article)}</span>
        </div>
        <div class="history-card__header">
          <h3 class="card-title">${article.title}</h3>
          <span class="history-card__status${entry.completed ? " is-complete" : ""}">${status}</span>
        </div>
        <p class="card-excerpt">${entry.completed ? "Finished in this browser. You can reopen it anytime." : "Resume from where you paused and keep the reading thread going."}</p>
        <div class="history-card__progress" aria-hidden="true"><span style="width: ${progress}%;"></span></div>
        <div class="chip-row">
          <span class="meta-pill">${progress}% read</span>
          <span class="meta-pill">${formatReadingTimeSpent(entry.timeSpentMs || 0)}</span>
        </div>
        <div class="card-footer">
          <span class="history-card__date">Last activity ${formatDate(entry.lastReadAt || article.updated)}</span>
          <a class="text-link transition-link" href="${articleLink(article)}">${entry.completed ? "Open again" : "Continue"}</a>
        </div>
      </article>
    `;
  }

  function renderReadingHistory() {
    const host = $("[data-reading-history]");
    const summary = $("[data-reading-history-summary]");
    if (!host) {
      return;
    }

    const items = getReadingHistory().filter((entry) => articleOf(entry.slug)).slice(0, 6);
    if (!items.length) {
      if (summary) {
        summary.textContent = "Open an article and your reading progress, time spent, and completion status will appear here.";
      }
      host.innerHTML = `
        <div class="history-card history-card--empty glass-panel">
          <div class="empty-state__art">○</div>
          <h3>No reading history yet</h3>
          <p>Start any article and this section will remember what you completed, where you paused, and how much time you spent reading.</p>
        </div>
      `;
      return;
    }

    const completedCount = items.filter((entry) => entry.completed).length;
    const inProgressCount = items.filter((entry) => !entry.completed && (entry.progress || 0) > 0).length;
    if (summary) {
      summary.textContent = `${completedCount} completed, ${inProgressCount} in progress, stored only in this browser.`;
    }

    host.innerHTML = items.map((entry) => buildHistoryCard(entry)).join("");
    initRevealObserver();
  }

  function renderHome() {
    if (page !== "home") {
      return;
    }

    setDocumentTitle("Home");
    const flagshipCategories = data.categories.filter((category) => category.isFlagship);
    const standardCategories = data.categories.filter((category) => !category.isFlagship);
    const trending = [...data.articles].sort((a, b) => b.trendingScore - a.trendingScore).slice(0, 5);
    const quickReads = data.articles.filter((article) => article.readTime <= 3).slice(0, 4);
    const featured = data.articles.filter((article) => article.featured).slice(0, 4);
    const fact = data.quickFacts[Math.floor(Math.random() * data.quickFacts.length)];

    renderReadingHistory();
    renderLater($("[data-flagship-grid]"), flagshipCategories.map((category) => buildCategoryTile(category, { spotlight: true })).join(""));
    renderLater($("[data-trending-rail]"), trending.map((article) => buildArticleCard(article)).join(""));
    renderLater($("[data-quick-reads]"), quickReads.map((article) => buildArticleCard(article, { compact: true })).join(""));
    renderLater($("[data-categories-grid]"), standardCategories.map((category) => buildCategoryTile(category)).join(""));
    renderLater(
      $("[data-featured-topics]"),
      featured
        .map((article, index) => buildTopicCard(article, article.category === "case-study-lab" || article.category === "what-if-lab" ? "Flagship experience" : index === 0 ? "Featured topic" : "Continue reading"))
        .join("")
    );

    if ($("[data-random-fact]")) {
      $("[data-random-fact]").innerHTML = `
        <div class="fact-card glass-panel" data-reveal>
          <div>
            <p class="section-kicker">Random Knowledge Generator</p>
            <h3 class="fact-card__title">${fact.title}</h3>
            <p class="fact-card__text">${fact.description}</p>
            <span class="fact-card__tag">${fact.category}</span>
          </div>
          <button class="button button--secondary" type="button" data-random-fact-button>${icons.sparkle} Shuffle Fact</button>
        </div>
      `;

      $("[data-random-fact-button]").addEventListener("click", () => {
        const next = data.quickFacts[Math.floor(Math.random() * data.quickFacts.length)];
        $(".fact-card__title").textContent = next.title;
        $(".fact-card__text").textContent = next.description;
        $(".fact-card__tag").textContent = next.category;
      });
    }

    const metrics = [
      `${data.articles.length}+ thoughtfully written reads`,
      `${data.categories.length} calm discovery paths`,
      "Focus mode built for long-form comfort",
    ];

    if ($("[data-home-metrics]")) {
      $("[data-home-metrics]").innerHTML = metrics
        .map(
          (label, index) => `
            <div class="metric-card surface-panel" data-reveal>
              <div class="metric-number">${index === 0 ? data.articles.length : index === 1 ? data.categories.length : "1"}</div>
              <div class="metric-label">${label}</div>
            </div>
          `
        )
        .join("");
    }
  }

  function renderExplore() {
    if (page !== "explore") {
      return;
    }

    setDocumentTitle("Explore");
    const grid = $("[data-explore-grid]");
    const empty = $("[data-explore-empty]");
    const categoryRow = $("[data-explore-categories]");
    const sortSelect = $("[data-sort]");
    const timeSelect = $("[data-read-time]");
    const inlineSearch = $("[data-explore-query]");

    let activeCategory = document.body.dataset.categorySlug || params.get("category") || "";
    let currentQuery = params.get("query") || "";

    if (inlineSearch) {
      inlineSearch.value = currentQuery;
      inlineSearch.addEventListener("input", () => {
        currentQuery = inlineSearch.value;
        update();
      });
    }

    if (categoryRow) {
      categoryRow.innerHTML =
        `<button class="chip ${!activeCategory ? "is-active" : ""}" type="button" data-category-chip="">All</button>` +
        data.categories
          .map(
            (category) =>
              `<button class="chip ${activeCategory === category.slug ? "is-active" : ""}" type="button" data-category-chip="${category.slug}">${category.name}</button>`
          )
          .join("");

      $$("[data-category-chip]", categoryRow).forEach((chip) => {
        chip.addEventListener("click", () => {
          activeCategory = chip.dataset.categoryChip || "";
          $$("[data-category-chip]", categoryRow).forEach((node) => node.classList.toggle("is-active", node === chip));
          update();
        });
      });
    }

    const update = () => {
      const maxReadTime = timeSelect?.value ? Number(timeSelect.value) : undefined;
      const list = filteredArticles({
        categorySlug: activeCategory || undefined,
        query: currentQuery,
        maxReadTime,
        sort: sortSelect?.value || "popular",
      });

      if (!list.length) {
        grid.innerHTML = "";
        renderEmptyState(empty, "Nothing here... explore something new", "Try a different keyword, broaden the read time, or wander into a category you have not opened yet.");
        return;
      }

      empty.innerHTML = "";
      renderLater(grid, list.map((article) => buildArticleCard(article)).join(""));
    };

    sortSelect?.addEventListener("change", update);
    timeSelect?.addEventListener("change", update);
    update();
  }

  function renderDispatchPage() {
    if (page !== "updates") {
      return;
    }

    const controls = $("[data-dispatch-controls]");
    const cards = $$("[data-dispatch-card]");
    const empty = $("[data-dispatch-empty]");
    const count = $("[data-dispatch-count]");
    const searchInput = $("[data-dispatch-search-input]");

    const filters = {
      hub: "",
      type: "",
      status: "",
      search: "",
    };

    const syncFilterButtons = (groupName, activeValue) => {
      $$(`[data-dispatch-filter="${groupName}"]`, controls || document).forEach((button) => {
        const isActive = (button.dataset.filterValue || "") === activeValue;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
    };

    const updateCount = (visibleCount) => {
      if (!count) {
        return;
      }

      count.textContent = `Showing ${visibleCount} dispatch${visibleCount === 1 ? "" : "es"}`;
    };

    const update = () => {
      const needle = filters.search.trim().toLowerCase();
      let visibleCount = 0;

      cards.forEach((card) => {
        const matchesHub = !filters.hub || card.dataset.dispatchHub === filters.hub;
        const matchesType = !filters.type || card.dataset.dispatchType === filters.type;
        const matchesStatus = !filters.status || card.dataset.dispatchStatus === filters.status;
        const matchesSearch = !needle || String(card.dataset.dispatchSearch || "").includes(needle);
        const isVisible = matchesHub && matchesType && matchesStatus && matchesSearch;

        card.hidden = !isVisible;
        if (isVisible) {
          visibleCount += 1;
        }
      });

      updateCount(visibleCount);
      if (empty) {
        empty.hidden = visibleCount > 0;
      }
    };

    $$("[data-dispatch-filter]", controls || document).forEach((button) => {
      button.addEventListener("click", () => {
        const groupName = button.dataset.dispatchFilter;
        if (!Object.prototype.hasOwnProperty.call(filters, groupName)) {
          return;
        }

        filters[groupName] = button.dataset.filterValue || "";
        syncFilterButtons(groupName, filters[groupName]);
        update();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        filters.search = searchInput.value || "";
        update();
      });
    }

    update();
  }

  function renderCategoryPage() {
    if (page !== "category") {
      return;
    }

    const slug = document.body.dataset.categorySlug || params.get("slug") || data.categories[0]?.slug;
    const category = categoryOf(slug);
    const title = $("[data-category-title]");
    const summary = $("[data-category-summary]");
    const breadcrumb = $("[data-category-breadcrumb]");
    const kicker = $(".page-hero .section-kicker");
    const grid = $("[data-category-grid]");
    const empty = $("[data-category-empty]");
    const sortSelect = $("[data-sort]");
    const timeSelect = $("[data-read-time]");

    if (!category) {
      setDocumentTitle("Category Not Found");
      renderEmptyState(empty || grid, "This category drifted away", "The page could not find that collection, but there is still plenty worth reading.");
      return;
    }

    setDocumentTitle(category.name);
    if (title) title.textContent = category.name;
    if (summary) {
      summary.textContent = category.isFlagship
        ? `${category.description} This is a flagship format built for longer reads, evidence-led storytelling, and richer interactive tools.`
        : category.description;
    }
    if (kicker) {
      kicker.textContent = category.isFlagship ? "Flagship Format" : "Category Page";
    }
    if (breadcrumb) {
      breadcrumb.innerHTML = `<a class="transition-link" href="${pageLink("home")}">Home</a><span>/</span><a class="transition-link" href="${pageLink("explore")}">Explore</a><span>/</span><span>${category.name}</span>`;
    }

    const update = () => {
      const list = filteredArticles({
        categorySlug: category.slug,
        maxReadTime: timeSelect?.value ? Number(timeSelect.value) : undefined,
        sort: sortSelect?.value || "popular",
      });

      if (!list.length) {
        grid.innerHTML = "";
        renderEmptyState(empty, "Nothing here... explore something new", "This category is quiet right now. Try a shorter read, a different sort order, or jump back into Explore.");
        return;
      }

      empty.innerHTML = "";
      renderLater(grid, list.map((article) => buildArticleCard(article)).join(""));
    };

    sortSelect?.addEventListener("change", update);
    timeSelect?.addEventListener("change", update);
    update();
  }

  function renderAbout() {
    if (page !== "about") {
      return;
    }

    setDocumentTitle("About");
    const layout = $("[data-about-layout]");
    const legal = $("[data-legal-grid]");
    const metrics = $("[data-about-metrics]");

    if (metrics) {
      metrics.innerHTML = `
        <div class="metric-card surface-panel" data-reveal><div class="metric-number">${data.articles.length}</div><div class="metric-label">Curated long and short reads built for immersion.</div></div>
        <div class="metric-card surface-panel" data-reveal><div class="metric-number">${data.categories.length}</div><div class="metric-label">Distinct discovery paths, each tuned for calm browsing.</div></div>
        <div class="metric-card surface-panel" data-reveal><div class="metric-number">3-5</div><div class="metric-label">Planned publishing rhythm each week to keep the content engine fresh.</div></div>
      `;
    }

    if (layout) {
      layout.innerHTML = `
        <section class="about-card surface-panel" id="values" data-reveal>
          <h3>Why Informative Hub exists</h3>
          <p>Most information sites reward speed, interruption, and visual excess. Informative Hub flips that around. It is designed as a calm reading surface where typography, spacing, and motion work together to make learning feel effortless instead of fatiguing.</p>
        </section>
        <section class="about-card surface-panel" data-reveal>
          <h3>Reading-first by design</h3>
          <p>The platform is tuned for comfort: narrow content columns, soft contrast, focus mode, subtle scroll signals, and discovery patterns that encourage staying curious without becoming noisy. The goal is simple: one article turns into a session.</p>
        </section>
        <section class="about-card surface-panel" data-reveal>
          <h3>What we believe</h3>
          <p>Good interfaces disappear into thought. Good articles invite momentum. Good products respect attention. Every visual choice here, from the theme system to the progress ring, is built around those three beliefs.</p>
        </section>
        <section class="about-card surface-panel" data-reveal>
          <h3>Publishing structure</h3>
          <p>The platform is organized like a real editorial engine: topic clusters, refreshable long-tail articles, internal discovery loops, and a publishing cadence of ${data.site.publishingCadence || "3-5 articles per week"}.</p>
        </section>
      `;
    }

    if (legal) {
      legal.innerHTML = `
        <section class="legal-card surface-panel" id="privacy" data-reveal><h3>Privacy Policy</h3><p>This frontend demo stores only lightweight preferences such as theme and reading size in local storage. There is no backend, no account system, and no personal data processing beyond your local browser session.</p></section>
        <section class="legal-card surface-panel" id="terms" data-reveal><h3>Terms &amp; Conditions</h3><p>This experience is a static editorial showcase intended for presentation and exploration. Content is mock editorial material for design demonstration only.</p></section>
        <section class="legal-card surface-panel" id="disclaimer" data-reveal><h3>Disclaimer</h3><p>Articles, sources, and recommendations are illustrative sample content. They are designed to demonstrate interface quality, reading ergonomics, and frontend interaction patterns.</p></section>
        <section class="legal-card surface-panel" id="contact" data-reveal><h3>Contact</h3><p>For collaborations, design reviews, or curious feedback, use the social links in the footer. The site is intentionally lightweight and frontend-only.</p></section>
      `;
    }
  }

  const readingBlueprints = {
    psychology: {
      headings: ["Where attention begins", "What quietly breaks it", "What changes when it sticks"],
      insight: () => "The mind rarely needs more pressure. It needs a clearer path.",
      takeaway: (article) => `Protect ${article.tags[0]} by making the next step feel easy, visible, and calm.`,
      pause: ["Take a breath.", "Notice how much clarity changes the feeling of effort."],
      ending: () => ["The strongest systems do not shout.", "They steady the mind.", "And that steadiness changes everything that follows."],
    },
    design: {
      headings: ["What the eye notices first", "Where interfaces lose trust", "What elegant restraint feels like"],
      insight: () => "Good technology does not pull harder. It eases the way forward.",
      takeaway: () => "When an interface removes hesitation before it forms, reading turns into momentum.",
      pause: ["Pause here.", "The most luxurious detail is often the one that stays quiet."],
      ending: () => ["The future of design will not be louder.", "It will be gentler.", "And the products that understand that will feel timeless."],
    },
    space: {
      headings: ["What distance reveals", "Why scale changes feeling", "What patience makes visible"],
      insight: () => "Some of the deepest experiences arrive slowly, almost whispering.",
      takeaway: () => "Stay with subtle things a little longer. The universe usually rewards that patience.",
      pause: ["Look up for a second.", "The vastest moments are often the quietest ones."],
      ending: () => ["The sky does not rush to impress you.", "It simply remains.", "And in that stillness, perspective returns."],
    },
    technology: {
      headings: ["Where the future gets noisy", "What humane systems protect", "What calmer tools can become"],
      insight: () => "The future of AI is not louder. It is calmer.",
      takeaway: () => "Capability matters. But the feeling of being respected matters just as much.",
      pause: ["Sit with that.", "Power feels different when it arrives without friction."],
      ending: () => ["The next wave of technology will not win by overwhelming people.", "It will win by understanding them.", "That difference is where trust begins."],
    },
    history: {
      headings: ["How connection changes thought", "What movement leaves behind", "Why old routes still matter"],
      insight: () => "Infrastructure never moves only people or goods. It moves imagination too.",
      takeaway: () => "Every durable network changes what a society believes is possible.",
      pause: ["Take a second.", "The past is often closer than the timeline suggests."],
      ending: () => ["The old roads are still with us.", "Not in stone, but in pattern.", "And pattern is often where the future starts."],
    },
    culture: {
      headings: ["What makes a story stay", "Where memory becomes communal", "Why quiet places matter"],
      insight: () => "We return to what made us feel something, not only what informed us.",
      takeaway: () => "Culture lasts when ideas are given shape, rhythm, and a place to belong.",
      pause: ["Let that settle.", "The places that protect attention often protect community too."],
      ending: () => ["Some ideas stay alive because they are useful.", "The best ones stay because they are felt.", "That is what gives them a second life."],
    },
    "case-study-lab": {
      headings: ["The real problem under the numbers", "Where the evidence changed the story", "What the mechanism teaches us", "What teams can apply next"],
      insight: () => "A strong case study does not only report results. It reveals the hidden mechanism that produced them.",
      takeaway: () => "Look for the behavioral shift underneath the business metric. That is usually where the repeatable lesson lives.",
      pause: ["Stay with the evidence.", "The interesting part is rarely the spike alone. It is the reason the spike held."],
      ending: () => ["Credibility grows when explanation becomes visible.", "That is what makes a case study useful long after the headline fades.", "The numbers matter. The mechanism matters more."],
    },
    "what-if-lab": {
      headings: ["Where the scenario starts", "What compounds under pressure", "Which systems bend first", "What resilience changes"],
      insight: () => "The best what-if scenarios are not fantasy. They are hidden assumptions turned into something you can inspect.",
      takeaway: () => "A useful simulation helps people rehearse consequences before reality forces the lesson all at once.",
      pause: ["Try one more variation.", "A different input can reveal a completely different vulnerability."],
      ending: () => ["Curiosity becomes powerful when it sharpens preparation.", "That is the real value of asking what if.", "The scenario is imaginary. The dependence often is not."],
    },
  };

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function splitSentences(text) {
    return String(text)
      .match(/[^.!?]+[.!?]+|[^.!?]+$/g)
      ?.map((sentence) => sentence.trim())
      .filter(Boolean) || [String(text).trim()];
  }

  function simplifySentence(sentence) {
    const replacements = [
      [/\bhowever\b/gi, "but"],
      [/\btherefore\b/gi, "so"],
      [/\bmoreover\b/gi, "also"],
      [/\boften\b/gi, "many times"],
      [/\busually\b/gi, "most of the time"],
      [/\bfrequently\b/gi, "often"],
      [/\bapproximately\b/gi, "about"],
      [/\butilize\b/gi, "use"],
      [/\badditional\b/gi, "more"],
      [/\bmaintain\b/gi, "keep"],
      [/\bdemonstrate\b/gi, "show"],
      [/\bin order to\b/gi, "to"],
      [/\bextraordinarily\b/gi, "very"],
    ];

    let result = sentence.trim();
    replacements.forEach(([pattern, replacement]) => {
      result = result.replace(pattern, replacement);
    });

    if (result.length > 170 && result.includes(",")) {
      result = `${result.split(",")[0].trim()}.`;
    }

    return result.replace(/\s+/g, " ").trim();
  }

  function simpleBodyForArticle(article) {
    if (Array.isArray(article.simpleBody) && article.simpleBody.length) {
      return article.simpleBody;
    }

    return article.body.map((paragraph, index) => {
      const sentences = splitSentences(paragraph)
        .slice(0, index === 0 ? 3 : 2)
        .map(simplifySentence)
        .filter(Boolean);

      if (index === 0 && article.excerpt) {
        sentences.unshift(simplifySentence(article.excerpt));
      }

      return [...new Set(sentences)].join(" ");
    });
  }

  function emphasizeText(text, article) {
    const phrases = [...(article.tags || []), article.title.split(" ").slice(0, 2).join(" "), "calm", "clarity", "focus", "reading"];
    let html = escapeHtml(text);

    [...new Set(phrases.filter(Boolean))]
      .sort((a, b) => b.length - a.length)
      .forEach((phrase) => {
        const safe = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        html = html.replace(new RegExp(`\\b(${safe})\\b`, "gi"), '<span class="accent-phrase">$1</span>');
      });

    return html;
  }

  function narrativeMarkup(text, article, sentenceState, className = "article-sentence") {
    return splitSentences(text)
      .map((sentence) => {
        const index = sentenceState.value++;
        return `<span class="${className}" data-sentence-index="${index}">${richTextMarkup(sentence, article)}</span>`;
      })
      .join(" ");
  }

  function inlineMathMarkup(formula, { display = false } = {}) {
    const safeFormula = escapeHtml(String(formula || "").trim());
    const attribute = display ? "data-math-block" : "data-math-inline";
    const className = display ? "article-math__formula" : "inline-math";
    return `<span class="${className}" ${attribute}="${safeFormula}">${safeFormula}</span>`;
  }

  function richTextMarkup(text, article) {
    return String(text || "")
      .split(/(\$[^$]+\$)/g)
      .filter(Boolean)
      .map((segment) => {
        if (segment.startsWith("$") && segment.endsWith("$")) {
          return inlineMathMarkup(segment.slice(1, -1));
        }
        return emphasizeText(segment, article);
      })
      .join("");
  }

  function authoredBlocksForArticle(article, { simpleMode = false } = {}) {
    const authoredBlocks =
      Array.isArray(article.contentBlocks) && article.contentBlocks.length
        ? article.contentBlocks
        : article.body.map((text) => ({ type: "paragraph", text }));

    if (!simpleMode) {
      return authoredBlocks;
    }

    const simpleParagraphs = simpleBodyForArticle(article);
    let paragraphIndex = 0;
    return authoredBlocks.map((block) => {
      if (block.type !== "paragraph") {
        return block;
      }

      const nextText = simpleParagraphs[paragraphIndex] || block.text;
      paragraphIndex += 1;
      return { ...block, text: nextText };
    });
  }

  function articleHasAuthoredRichBlocks(article) {
    return (article.contentBlocks || []).some((block) => block.type && block.type !== "paragraph");
  }

  function authoredBlockMarkup(block, article, sentenceState, { simpleMode = false, paragraphIndex = 0 } = {}) {
    if (block.type === "paragraph") {
      return `
        <p class="article-paragraph ${paragraphIndex === 0 ? "article-paragraph--lead" : ""} ${simpleMode ? "article-paragraph--simple" : ""}" tabindex="0" data-reveal data-interactive-paragraph>
          ${narrativeMarkup(block.text, article, sentenceState)}
        </p>
      `;
    }

    if (block.type === "quote") {
      return `
        <blockquote class="quote-block surface-panel" data-reveal>
          <span class="quote-block__mark">&ldquo;</span>
          <p class="quote-block__text">${narrativeMarkup(block.content, article, sentenceState, "article-sentence article-sentence--quote")}</p>
        </blockquote>
      `;
    }

    if (block.type === "insight") {
      return `
        <div class="insight-line" data-reveal>
          <span class="insight-line__icon">&#9889;</span>
          <p class="insight-line__text">${narrativeMarkup(block.content, article, sentenceState)}</p>
        </div>
      `;
    }

    if (block.type === "takeaway") {
      return `
        <aside class="takeaway-box surface-panel" data-reveal>
          <p class="takeaway-box__eyebrow">Key takeaway</p>
          <p class="takeaway-box__text">${narrativeMarkup(block.content, article, sentenceState)}</p>
        </aside>
      `;
    }

    if (block.type === "pause") {
      return `
        <div class="thought-pause" data-reveal>
          ${(block.lines || []).map((line) => `<p class="thought-pause__line">${narrativeMarkup(line, article, sentenceState)}</p>`).join("")}
        </div>
      `;
    }

    if (block.type === "case") {
      const renderCaseSection = (label, paragraphs) => {
        if (!paragraphs?.length) {
          return "";
        }

        return `
          <article class="case-block__section">
            <p class="case-block__label">${escapeHtml(label)}</p>
            ${paragraphs.map((paragraph) => `<p class="case-block__text">${narrativeMarkup(paragraph, article, sentenceState)}</p>`).join("")}
          </article>
        `;
      };

      return `
        <section class="case-block surface-panel" data-reveal>
          <div class="case-block__top">
            <p class="section-kicker">Case study</p>
            <h3 class="case-block__title">${escapeHtml(block.title || "Case Study")}</h3>
          </div>
          <div class="case-block__grid">
            ${renderCaseSection("Problem", block.problem)}
            ${renderCaseSection("Solution", block.solution)}
            ${renderCaseSection("Result", block.result)}
          </div>
        </section>
      `;
    }

    if (block.type === "timeline") {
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
                      <p class="timeline-block__text">${narrativeMarkup(item.text, article, sentenceState)}</p>
                    </div>
                  </article>
                `
              )
              .join("")}
          </div>
        </section>
      `;
    }

    if (block.type === "comparison") {
      const renderColumn = (label, paragraphs) => `
        <article class="comparison-block__column">
          <p class="comparison-block__label">${escapeHtml(label)}</p>
          ${paragraphs.map((paragraph) => `<p class="comparison-block__text">${narrativeMarkup(paragraph, article, sentenceState)}</p>`).join("")}
        </article>
      `;

      return `
        <section class="comparison-block surface-panel" data-reveal>
          <div class="comparison-block__grid">
            ${renderColumn("Left", block.left || [])}
            ${renderColumn("Right", block.right || [])}
          </div>
        </section>
      `;
    }

    if (block.type === "warning" || block.type === "tip") {
      return `
        <aside class="signal-box signal-box--${block.type} surface-panel" data-reveal>
          <p class="signal-box__eyebrow">${block.type === "warning" ? "Warning" : "Tip"}</p>
          <p class="signal-box__text">${narrativeMarkup(block.content, article, sentenceState)}</p>
        </aside>
      `;
    }

    if (block.type === "stat") {
      return `
        <section class="stat-block surface-panel" data-reveal>
          <p class="section-kicker">Key stat</p>
          <p class="stat-block__value">${narrativeMarkup(block.content, article, sentenceState, "article-sentence article-sentence--quote")}</p>
        </section>
      `;
    }

    if (block.type === "toggle") {
      return `
        <details class="toggle-block surface-panel" data-reveal>
          <summary class="toggle-block__summary">${escapeHtml(block.title || "Expand section")}</summary>
          <div class="toggle-block__content">
            ${(block.paragraphs || []).map((paragraph) => `<p class="toggle-block__text">${narrativeMarkup(paragraph, article, sentenceState)}</p>`).join("")}
          </div>
        </details>
      `;
    }

    if (block.type === "cta") {
      const href = block.href && block.href.startsWith("/") ? resolveSitePath(block.href) : block.href;
      const ctaElement = href
        ? `<a class="cta-block__link transition-link" href="${escapeHtml(href)}">${escapeHtml(block.label)}</a>`
        : `<span class="cta-block__link">${escapeHtml(block.label)}</span>`;

      return `
        <section class="cta-block surface-panel" data-reveal>
          <p class="section-kicker">Continue exploring</p>
          ${ctaElement}
        </section>
      `;
    }

    if (block.type === "question") {
      return `
        <section class="question-block surface-panel" data-reveal>
          <p class="section-kicker">Question</p>
          <p class="question-block__text">${narrativeMarkup(block.content, article, sentenceState)}</p>
        </section>
      `;
    }

    if (block.type === "table") {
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

    if (block.type === "graph") {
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
                  .map((label, index) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(block.values?.[index] ?? "")}</td></tr>`)
                  .join("")}
              </tbody>
            </table>
          </div>
        </figure>
      `;
    }

    if (block.type === "math") {
      return `
        <figure class="article-math surface-panel" data-reveal>
          <p class="section-kicker">Math</p>
          <div class="article-math__formula" data-math-block="${escapeHtml(block.content)}">${escapeHtml(block.content)}</div>
        </figure>
      `;
    }

    return "";
  }

  function createReadingBlueprint(article) {
    const base = readingBlueprints[article.category] || readingBlueprints.psychology;
    return {
      headings: article.headings || base.headings,
      quote: article.quote || article.excerpt,
      insight: article.insight || base.insight(article),
      takeaway: article.takeaway || base.takeaway(article),
      pause: article.pause || base.pause,
      ending: article.ending || base.ending(article),
    };
  }

  function quotePool(article, articleBody, blueprint) {
    const sourceLines = [article.excerpt, ...articleBody]
      .flatMap((chunk) => splitSentences(chunk))
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence.split(" ").length >= 5 && sentence.split(" ").length <= 18);

    return [...new Set([blueprint.quote, ...sourceLines])];
  }

  function visualBreakMarkup(type, article, blueprint, sentenceState, index, quotes) {
    if (type === "quote") {
      const quote = quotes[index % quotes.length] || blueprint.quote;
      return `
        <blockquote class="quote-block surface-panel" data-reveal>
          <span class="quote-block__mark">&ldquo;</span>
          <p class="quote-block__text">${narrativeMarkup(quote, article, sentenceState, "article-sentence article-sentence--quote")}</p>
        </blockquote>
      `;
    }

    if (type === "insight") {
      return `
        <div class="insight-line" data-reveal>
          <span class="insight-line__icon">&#9889;</span>
          <p class="insight-line__text">${narrativeMarkup(blueprint.insight, article, sentenceState)}</p>
        </div>
      `;
    }

    if (type === "takeaway") {
      return `
        <aside class="takeaway-box surface-panel" data-reveal>
          <p class="takeaway-box__eyebrow">Key takeaway</p>
          <p class="takeaway-box__text">${narrativeMarkup(blueprint.takeaway, article, sentenceState)}</p>
        </aside>
      `;
    }

    return `
      <div class="thought-pause" data-reveal>
        ${blueprint.pause.map((line) => `<p class="thought-pause__line">${narrativeMarkup(line, article, sentenceState)}</p>`).join("")}
      </div>
    `;
  }

  function caseStudyMarkup(article) {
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
          <span class="meta-pill">${caseStudy.readTime || 2} min add-on</span>
        </summary>
        <div class="case-study__content">
          ${(caseStudy.body || []).map((paragraph) => `<p class="case-study__paragraph">${emphasizeText(paragraph, article)}</p>`).join("")}
          ${
            caseStudy.insights?.length
              ? `<div class="case-study__insights">
                  <p class="case-study__eyebrow">Case Study Signals</p>
                  <ul class="case-study__list">
                    ${caseStudy.insights
                      .map((insight) => {
                        if (typeof insight === "string") {
                          return `<li>${escapeHtml(insight)}</li>`;
                        }
                        return `<li><strong>${escapeHtml(insight.title)}:</strong> ${escapeHtml(insight.text)}</li>`;
                      })
                      .join("")}
                  </ul>
                </div>`
              : ""
          }
        </div>
      </details>
    `;
  }

  function relatedArticles(article, limit = 3) {
    return data.articles
      .filter((item) => item.slug !== article.slug)
      .map((item) => {
        const sharedTags = (item.tags || []).filter((tag) => (article.tags || []).includes(tag)).length;
        const sameCategory = item.category === article.category ? 3 : 0;
        return { item, score: sharedTags * 2 + sameCategory + item.trendingScore / 100 };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ item }) => item);
  }

  function internalLinkClusterMarkup(article) {
    const links = relatedArticles(article, 3);
    if (!links.length) {
      return "";
    }

    return `
      <aside class="internal-link-cluster surface-panel" data-reveal>
        <p class="internal-link-cluster__eyebrow">Keep exploring this topic cluster</p>
        <p class="internal-link-cluster__text">
          If this topic pulled you in, continue with
          ${links
            .map((item, index) => {
              const glue = index === links.length - 1 ? "and " : "";
              return `${glue}<a class="transition-link" href="${articleLink(item)}">${escapeHtml(item.title)}</a>`;
            })
            .join(indexedJoiner(links.length))}.
        </p>
      </aside>
    `;
  }

  function indexedJoiner(length) {
    if (length <= 1) {
      return "";
    }
    return ", ";
  }

  function slugify(value) {
    return String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function articleTocItems(article) {
    const blueprint = createReadingBlueprint(article);
    const items = [];

    article.body.forEach((_, index) => {
      const headingIndex = Math.floor((index - 1) / 2);
      if (index > 0 && index % 2 === 1 && blueprint.headings[headingIndex]) {
        items.push({
          id: `section-${headingIndex + 1}-${slugify(blueprint.headings[headingIndex])}`,
          title: blueprint.headings[headingIndex],
        });
      }
    });

    return items;
  }

  function tableOfContentsMarkup(article) {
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

  function repurposeIdeasMarkup(article) {
    const sentences = splitSentences(article.excerpt);
    const firstParagraph = splitSentences(article.body[0] || article.excerpt);
    const factLine = splitSentences(article.body[1] || article.excerpt)[0] || article.excerpt;
    const reelHook = sentences[0] || article.excerpt;
    const carousel = firstParagraph.slice(0, 3).join(" ");
    const quote = factLine;

    return `
      <section class="repurpose-panel glass-panel" data-reveal>
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">Traffic Loop</p>
            <h2 class="section-title">Repurpose this article for social</h2>
            <p class="section-subtitle">Built-in hooks for reels, carousels, and short-form sharing.</p>
          </div>
        </div>
        <div class="grid-3">
          <article class="mini-card surface-panel">
            <p class="mini-card__eyebrow">Reel Hook</p>
            <h3 class="mini-card__title">${escapeHtml(reelHook)}</h3>
            <p class="mini-card__text">Use this as the opening line for a short video or voiceover.</p>
          </article>
          <article class="mini-card surface-panel">
            <p class="mini-card__eyebrow">Carousel Angle</p>
            <h3 class="mini-card__title">${escapeHtml(article.title)}</h3>
            <p class="mini-card__text">${escapeHtml(carousel)}</p>
          </article>
          <article class="mini-card surface-panel">
            <p class="mini-card__eyebrow">Quick Fact</p>
            <h3 class="mini-card__title">${escapeHtml(quote)}</h3>
            <p class="mini-card__text">Perfect for short posts, quote cards, and discovery snippets.</p>
          </article>
        </div>
      </section>
    `;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function formatCompactNumber(value) {
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: value >= 100 ? 0 : 1 }).format(value);
  }

  function chartPoints(values, width = 640, height = 280, padding = 34) {
    const max = Math.max(...values);
    const min = Math.min(...values);
    const usableWidth = width - padding * 2;
    const usableHeight = height - padding * 2;
    return values.map((value, index) => {
      const x = padding + (usableWidth * index) / Math.max(1, values.length - 1);
      const normalized = max === min ? 0.5 : (value - min) / (max - min);
      const y = height - padding - usableHeight * normalized;
      return { x, y, value };
    });
  }

  function pathFromPoints(points) {
    return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  }

  function renderExperienceMapSvg(points, { width = 560, height = 320, valueKey = "value" } = {}) {
    const safePoints = Array.isArray(points) ? points : [];
    return `
      <svg class="experience-map" viewBox="0 0 ${width} ${height}" aria-hidden="true">
        <defs>
          <linearGradient id="experience-map-fill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="color-mix(in srgb, var(--accent-soft), white 8%)" />
            <stop offset="100%" stop-color="color-mix(in srgb, var(--glow), transparent 22%)" />
          </linearGradient>
        </defs>
        <path class="experience-map__shape" d="M66 84C111 46 182 44 241 74C279 94 333 92 382 80C441 66 492 90 506 138C518 180 493 232 448 258C396 287 334 292 282 272C227 252 176 246 131 256C88 264 56 244 46 208C36 170 39 114 66 84Z"></path>
        ${safePoints
          .map((point) => `
            <g class="experience-map__node" transform="translate(${point.x}, ${point.y})">
              <circle class="experience-map__halo" r="${16 + (point.intensity || 0.5) * 16}"></circle>
              <circle class="experience-map__pulse" r="${8 + (point.intensity || 0.5) * 10}"></circle>
              <circle class="experience-map__core" r="6"></circle>
              <text x="14" y="-6">${escapeHtml(point.name)}</text>
              <text x="14" y="12">${escapeHtml(point[valueKey] || "")}</text>
            </g>
          `)
          .join("")}
      </svg>
    `;
  }

  function caseStudyExperienceMarkup(article, suite) {
    const defaults = suite.calculator?.defaults || {};
    return `
      <section class="experience-suite experience-suite--case-study glass-panel" data-reveal data-experience-tools data-suite-type="case-study">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">${escapeHtml(suite.eyebrow || "Interactive Case Study Lab")}</p>
            <h2 class="section-title">Evidence you can inspect, not just admire</h2>
            <p class="section-subtitle">${escapeHtml(suite.intro || "")}</p>
          </div>
        </div>
        <div class="experience-stats">
          ${(suite.metrics || [])
            .map(
              (metric) => `
                <article class="experience-stat surface-panel">
                  <p class="experience-stat__label">${escapeHtml(metric.label)}</p>
                  <h3 class="experience-stat__value">${escapeHtml(metric.value)}</h3>
                  <p class="experience-stat__note">${escapeHtml(metric.note || "")}</p>
                </article>
              `
            )
            .join("")}
        </div>
        <div class="experience-grid experience-grid--2">
          <article class="experience-panel surface-panel">
            <div class="experience-panel__head">
              <div>
                <p class="section-kicker">Retention Graph</p>
                <h3 class="experience-panel__title">${escapeHtml(suite.chart?.title || "Trend view")}</h3>
              </div>
              <p class="experience-panel__copy">${escapeHtml(suite.chart?.description || "")}</p>
            </div>
            <svg class="trend-chart" viewBox="0 0 640 280" data-case-chart></svg>
            <div class="experience-legend">
              ${(suite.chart?.series || [])
                .map(
                  (series) => `
                    <span class="experience-legend__item">
                      <span class="experience-legend__swatch" style="--legend-color:${series.color}"></span>
                      ${escapeHtml(series.label)}
                    </span>
                  `
                )
                .join("")}
            </div>
          </article>
          <article class="experience-panel surface-panel">
            <div class="experience-panel__head">
              <div>
                <p class="section-kicker">Regional Map</p>
                <h3 class="experience-panel__title">${escapeHtml(suite.map?.title || "Rollout map")}</h3>
              </div>
              <p class="experience-panel__copy">${escapeHtml(suite.map?.description || "")}</p>
            </div>
            <div class="experience-map-shell">
              ${renderExperienceMapSvg(suite.map?.regions || [])}
            </div>
            <div class="experience-note-list">
              ${(suite.map?.regions || [])
                .map((region) => `<p><strong>${escapeHtml(region.name)}:</strong> ${escapeHtml(region.note || "")}</p>`)
                .join("")}
            </div>
          </article>
        </div>
        <div class="experience-grid experience-grid--2">
          <article class="experience-panel surface-panel">
            <div class="experience-panel__head">
              <div>
                <p class="section-kicker">Math Model</p>
                <h3 class="experience-panel__title">${escapeHtml(suite.calculator?.title || "Impact calculator")}</h3>
              </div>
              <p class="experience-panel__copy">${escapeHtml(suite.calculator?.description || "")}</p>
            </div>
            <div class="lab-controls">
              <label class="lab-control">
                <span>Monthly qualified readers <strong data-case-value="readers">${formatCompactNumber(defaults.readers || 0)}</strong></span>
                <input type="range" min="50000" max="500000" step="5000" value="${defaults.readers || 180000}" data-case-input="readers" />
              </label>
              <label class="lab-control">
                <span>Conversion lift <strong data-case-value="lift">${defaults.lift || 0}%</strong></span>
                <input type="range" min="5" max="60" step="1" value="${defaults.lift || 37}" data-case-input="lift" />
              </label>
              <label class="lab-control">
                <span>Average order value <strong data-case-value="orderValue">$${defaults.orderValue || 0}</strong></span>
                <input type="range" min="5" max="60" step="1" value="${defaults.orderValue || 18}" data-case-input="orderValue" />
              </label>
            </div>
            <div class="experience-stats experience-stats--compact" data-case-output></div>
            <p class="formula-note">Projected added monthly revenue = readers × baseline conversion × lift × average order value.</p>
          </article>
          <aside class="experience-panel experience-panel--aside surface-panel">
            <div class="insight-stack">
              <div>
                <p class="section-kicker">Key Insights</p>
                <ul class="experience-list">
                  ${(suite.insights || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
                </ul>
              </div>
              <div>
                <p class="section-kicker">What you can apply today</p>
                <ul class="experience-list">
                  ${(suite.actions || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </section>
    `;
  }

  function whatIfExperienceMarkup(article, suite) {
    const scenario = suite.scenario || {};
    return `
      <section class="experience-suite experience-suite--what-if glass-panel" data-reveal data-experience-tools data-suite-type="what-if">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="section-kicker">${escapeHtml(suite.eyebrow || "Interactive Scenario Lab")}</p>
            <h2 class="section-title">Turn the variables. Watch the city change.</h2>
            <p class="section-subtitle">${escapeHtml(suite.intro || "")}</p>
          </div>
        </div>
        <div class="experience-grid experience-grid--2">
          <article class="experience-panel surface-panel">
            <div class="experience-panel__head">
              <div>
                <p class="section-kicker">Simulation Controls</p>
                <h3 class="experience-panel__title">Adjust the pressure points</h3>
              </div>
              <p class="experience-panel__copy">Longer outages, bigger populations, higher dependency, and lower backup readiness all compound the story differently.</p>
            </div>
            <div class="lab-controls">
              <label class="lab-control">
                <span>Outage length <strong data-whatif-value="hours">${scenario.hours || 24}h</strong></span>
                <input type="range" min="1" max="${scenario.maxHours || 72}" step="1" value="${scenario.hours || 24}" data-whatif-input="hours" />
              </label>
              <label class="lab-control">
                <span>City population <strong data-whatif-value="population">${scenario.population || 9.5}M</strong></span>
                <input type="range" min="1" max="25" step="0.5" value="${scenario.population || 9.5}" data-whatif-input="population" />
              </label>
              <label class="lab-control">
                <span>Digital dependency <strong data-whatif-value="dependency">${scenario.dependency || 74}%</strong></span>
                <input type="range" min="20" max="95" step="1" value="${scenario.dependency || 74}" data-whatif-input="dependency" />
              </label>
              <label class="lab-control">
                <span>Backup readiness <strong data-whatif-value="backup">${scenario.backup || 32}%</strong></span>
                <input type="range" min="5" max="95" step="1" value="${scenario.backup || 32}" data-whatif-input="backup" />
              </label>
            </div>
            <div class="experience-stats experience-stats--compact" data-whatif-output></div>
            <p class="experience-summary" data-whatif-summary></p>
          </article>
          <article class="experience-panel surface-panel">
            <div class="experience-panel__head">
              <div>
                <p class="section-kicker">Stress Curve</p>
                <h3 class="experience-panel__title">How disruption compounds through time</h3>
              </div>
              <p class="experience-panel__copy">This curve shows how coordination stress rises as duration, reliance, and weak backup layers reinforce each other.</p>
            </div>
            <svg class="trend-chart" viewBox="0 0 640 280" data-whatif-chart></svg>
          </article>
        </div>
        <div class="experience-grid experience-grid--2">
          <article class="experience-panel surface-panel">
            <div class="experience-panel__head">
              <div>
                <p class="section-kicker">Pressure Map</p>
                <h3 class="experience-panel__title">${escapeHtml(suite.map?.title || "Service pressure map")}</h3>
              </div>
              <p class="experience-panel__copy">${escapeHtml(suite.map?.description || "")}</p>
            </div>
            <div class="experience-map-shell" data-whatif-map></div>
          </article>
          <aside class="experience-panel experience-panel--aside surface-panel">
            <div class="insight-stack">
              <div>
                <p class="section-kicker">What this simulation reveals</p>
                <ul class="experience-list">
                  ${(suite.insights || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
                </ul>
              </div>
              <div>
                <p class="section-kicker">If this happened tomorrow</p>
                <ul class="experience-list" data-whatif-actions>
                  ${(suite.actions || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </section>
    `;
  }

  function experienceSuiteMarkup(article) {
    const suite = article.experienceTools;
    if (!suite || !article.experienceType) {
      return "";
    }

    if (article.experienceType === "case-study") {
      return caseStudyExperienceMarkup(article, suite);
    }

    if (article.experienceType === "what-if") {
      return whatIfExperienceMarkup(article, suite);
    }

    return "";
  }

  function initCaseStudyToolSuite(host, suite) {
    const chartHost = $("[data-case-chart]", host);
    const outputHost = $("[data-case-output]", host);
    const defaults = suite.calculator?.defaults || {};
    const inputs = {
      readers: $("[data-case-input='readers']", host),
      lift: $("[data-case-input='lift']", host),
      orderValue: $("[data-case-input='orderValue']", host),
    };
    const readouts = {
      readers: $("[data-case-value='readers']", host),
      lift: $("[data-case-value='lift']", host),
      orderValue: $("[data-case-value='orderValue']", host),
    };

    if (chartHost && suite.chart?.before?.length && suite.chart?.after?.length) {
      const width = 640;
      const height = 280;
      const padding = 34;
      const allValues = [...suite.chart.before, ...suite.chart.after];
      const max = Math.max(...allValues);
      const min = Math.min(...allValues);
      const gridValues = Array.from({ length: 4 }, (_, index) => max - ((max - min) * index) / 3);
      const labels = suite.chart.labels || [];
      const beforePoints = chartPoints(suite.chart.before, width, height, padding);
      const afterPoints = chartPoints(suite.chart.after, width, height, padding);
      const labelY = height - 10;

      chartHost.innerHTML = `
        ${gridValues
          .map((value) => {
            const y = height - padding - ((value - min) / Math.max(1, max - min)) * (height - padding * 2);
            return `
              <line class="trend-chart__grid" x1="${padding}" y1="${y.toFixed(1)}" x2="${width - padding}" y2="${y.toFixed(1)}"></line>
              <text class="trend-chart__axis" x="6" y="${(y + 4).toFixed(1)}">${Math.round(value)}</text>
            `;
          })
          .join("")}
        ${labels
          .map((label, index) => {
            const x = padding + ((width - padding * 2) * index) / Math.max(1, labels.length - 1);
            return `<text class="trend-chart__axis" x="${x.toFixed(1)}" y="${labelY}">${escapeHtml(label)}</text>`;
          })
          .join("")}
        <path class="trend-chart__line" d="${pathFromPoints(beforePoints)}" style="--chart-stroke:${suite.chart.series?.[0]?.color || "#C08B52"}"></path>
        <path class="trend-chart__line trend-chart__line--after" d="${pathFromPoints(afterPoints)}" style="--chart-stroke:${suite.chart.series?.[1]?.color || "#6EA8DB"}"></path>
        ${beforePoints
          .map((point) => `<circle class="trend-chart__dot" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="4" style="--chart-stroke:${suite.chart.series?.[0]?.color || "#C08B52"}"></circle>`)
          .join("")}
        ${afterPoints
          .map((point) => `<circle class="trend-chart__dot" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="4" style="--chart-stroke:${suite.chart.series?.[1]?.color || "#6EA8DB"}"></circle>`)
          .join("")}
      `;
    }

    const updateCaseOutputs = () => {
      const readers = Number(inputs.readers?.value || defaults.readers || 0);
      const lift = Number(inputs.lift?.value || defaults.lift || 0);
      const orderValue = Number(inputs.orderValue?.value || defaults.orderValue || 0);
      const baseline = Number(defaults.baseline || 2.4) / 100;
      const toolingCost = Number(defaults.toolingCost || 0);
      const addedSubscriptions = readers * baseline * (lift / 100);
      const addedRevenue = addedSubscriptions * orderValue;
      const paybackWeeks = toolingCost > 0 ? toolingCost / Math.max(1, addedRevenue / 4.33) : 0;

      if (readouts.readers) readouts.readers.textContent = formatCompactNumber(readers);
      if (readouts.lift) readouts.lift.textContent = `${lift}%`;
      if (readouts.orderValue) readouts.orderValue.textContent = `$${orderValue}`;

      if (outputHost) {
        outputHost.innerHTML = `
          <article class="experience-stat surface-panel">
            <p class="experience-stat__label">Added paid readers</p>
            <h3 class="experience-stat__value">${formatCompactNumber(addedSubscriptions)}</h3>
            <p class="experience-stat__note">per month at current funnel shape</p>
          </article>
          <article class="experience-stat surface-panel">
            <p class="experience-stat__label">Projected revenue gain</p>
            <h3 class="experience-stat__value">$${formatCompactNumber(addedRevenue)}</h3>
            <p class="experience-stat__note">modeled monthly upside</p>
          </article>
          <article class="experience-stat surface-panel">
            <p class="experience-stat__label">Estimated payback</p>
            <h3 class="experience-stat__value">${paybackWeeks.toFixed(1)} weeks</h3>
            <p class="experience-stat__note">assuming tooling cost of $${formatCompactNumber(toolingCost)}</p>
          </article>
        `;
      }
    };

    Object.values(inputs).forEach((input) => input?.addEventListener("input", updateCaseOutputs));
    updateCaseOutputs();
  }

  function initWhatIfToolSuite(host, suite) {
    const scenario = suite.scenario || {};
    const outputHost = $("[data-whatif-output]", host);
    const summaryHost = $("[data-whatif-summary]", host);
    const chartHost = $("[data-whatif-chart]", host);
    const mapHost = $("[data-whatif-map]", host);
    const actionHost = $("[data-whatif-actions]", host);
    const inputs = {
      hours: $("[data-whatif-input='hours']", host),
      population: $("[data-whatif-input='population']", host),
      dependency: $("[data-whatif-input='dependency']", host),
      backup: $("[data-whatif-input='backup']", host),
    };
    const readouts = {
      hours: $("[data-whatif-value='hours']", host),
      population: $("[data-whatif-value='population']", host),
      dependency: $("[data-whatif-value='dependency']", host),
      backup: $("[data-whatif-value='backup']", host),
    };

    const updateWhatIfSuite = () => {
      const hours = Number(inputs.hours?.value || scenario.hours || 24);
      const population = Number(inputs.population?.value || scenario.population || 9.5);
      const dependency = Number(inputs.dependency?.value || scenario.dependency || 74);
      const backup = Number(inputs.backup?.value || scenario.backup || 32);
      const dependencyFactor = dependency / 100;
      const backupFactor = 1 - (backup / 100) * 0.68;
      const disruption = clamp((hours / 24) * dependencyFactor * backupFactor, 0, 2.2);
      const delayedTransactions = population * 1000000 * 1.7 * disruption;
      const lostWorkHours = population * 1000000 * 0.13 * hours * disruption;
      const pressureScore = clamp(Math.round(disruption * 54), 0, 100);

      if (readouts.hours) readouts.hours.textContent = `${hours}h`;
      if (readouts.population) readouts.population.textContent = `${population.toFixed(1)}M`;
      if (readouts.dependency) readouts.dependency.textContent = `${dependency}%`;
      if (readouts.backup) readouts.backup.textContent = `${backup}%`;

      if (outputHost) {
        outputHost.innerHTML = `
          <article class="experience-stat surface-panel">
            <p class="experience-stat__label">Delayed transactions</p>
            <h3 class="experience-stat__value">${formatCompactNumber(delayedTransactions)}</h3>
            <p class="experience-stat__note">payments, bookings, and confirmations slowed or retried</p>
          </article>
          <article class="experience-stat surface-panel">
            <p class="experience-stat__label">Lost coordination hours</p>
            <h3 class="experience-stat__value">${formatCompactNumber(lostWorkHours)}</h3>
            <p class="experience-stat__note">human time spent re-checking, queueing, and improvising</p>
          </article>
          <article class="experience-stat surface-panel">
            <p class="experience-stat__label">Service pressure score</p>
            <h3 class="experience-stat__value">${pressureScore}/100</h3>
            <p class="experience-stat__note">higher means the city feels less legible and harder to coordinate</p>
          </article>
        `;
      }

      if (summaryHost) {
        summaryHost.textContent =
          pressureScore >= 70
            ? "This version of the scenario feels severe: coordination strain spills from payments and transit into everyday decision-making."
            : pressureScore >= 40
              ? "This city would still function, but with visible friction. Expect queues, retries, slower movement, and more human workarounds."
              : "This version remains disruptive, but resilient backups absorb enough shock to keep the city readable.";
      }

      if (chartHost) {
        const steps = 10;
        const values = Array.from({ length: steps }, (_, index) => {
          const pointHour = (hours * index) / Math.max(1, steps - 1);
          return clamp((pointHour / 24) * dependencyFactor * backupFactor * 100 * (1 + pointHour / 60), 0, 100);
        });
        const width = 640;
        const height = 280;
        const padding = 34;
        const gridValues = [25, 50, 75, 100];
        const points = chartPoints(values, width, height, padding);

        chartHost.innerHTML = `
          ${gridValues
            .map((value) => {
              const y = height - padding - (value / 100) * (height - padding * 2);
              return `
                <line class="trend-chart__grid" x1="${padding}" y1="${y.toFixed(1)}" x2="${width - padding}" y2="${y.toFixed(1)}"></line>
                <text class="trend-chart__axis" x="6" y="${(y + 4).toFixed(1)}">${value}</text>
              `;
            })
            .join("")}
          ${values
            .map((_, index) => {
              const x = padding + ((width - padding * 2) * index) / Math.max(1, values.length - 1);
              const label = `${Math.round((hours * index) / Math.max(1, values.length - 1))}h`;
              return `<text class="trend-chart__axis" x="${x.toFixed(1)}" y="${height - 10}">${label}</text>`;
            })
            .join("")}
          <path class="trend-chart__line trend-chart__line--after" d="${pathFromPoints(points)}" style="--chart-stroke:#7B654D"></path>
          ${points
            .map((point) => `<circle class="trend-chart__dot" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="4" style="--chart-stroke:#7B654D"></circle>`)
            .join("")}
        `;
      }

      if (mapHost) {
        const sectors = (suite.map?.sectors || []).map((sector) => ({
          ...sector,
          intensity: clamp(sector.base * disruption, 0.28, 1.2),
          value: `${Math.round(clamp(sector.base * disruption * 100, 12, 100))}/100`,
        }));
        mapHost.innerHTML = renderExperienceMapSvg(sectors);
      }

      if (actionHost) {
        const dynamicAction =
          pressureScore >= 70
            ? "Prioritize offline payment fallbacks, printed transit guidance, and manual escalation paths for hospitals and dispatch teams."
            : pressureScore >= 40
              ? "Invest first in backup comms, cached route guidance, and local authority to keep frontline teams moving."
              : "Use the breathing room to strengthen analog backups before dependence quietly grows again.";
        actionHost.innerHTML = [...(suite.actions || []), dynamicAction].map((item) => `<li>${escapeHtml(item)}</li>`).join("");
      }
    };

    Object.values(inputs).forEach((input) => input?.addEventListener("input", updateWhatIfSuite));
    updateWhatIfSuite();
  }

  function initExperienceTools(article) {
    const suiteHost = $("[data-experience-tools]");
    if (!suiteHost || !article.experienceTools || !article.experienceType) {
      return;
    }

    if (article.experienceType === "case-study") {
      initCaseStudyToolSuite(suiteHost, article.experienceTools);
    }

    if (article.experienceType === "what-if") {
      initWhatIfToolSuite(suiteHost, article.experienceTools);
    }
  }

  function buildImmersiveArticleMarkup(article, { simpleMode = false } = {}) {
    const blueprint = createReadingBlueprint(article);
    const tocItems = articleTocItems(article);
    const activeBlocks = authoredBlocksForArticle(article, { simpleMode });
    const activeParagraphs = activeBlocks.filter((block) => block.type === "paragraph").map((block) => block.text);
    const activeParagraphTotal = activeParagraphs.length;
    const sentenceState = { value: 0 };
    const quotes = quotePool(article, activeParagraphs.length ? activeParagraphs : article.body, blueprint);
    const breakOrder = ["quote", "insight", "takeaway", "pause"];
    const useGeneratedBreaks = !articleHasAuthoredRichBlocks(article);
    const linkInsertAfterParagraph = activeParagraphTotal >= 2 ? Math.min(2, activeParagraphTotal - 2) : -1;
    const blocks = [
      `<p class="reader-note ${simpleMode ? "reader-note--active" : ""}">${
        simpleMode
          ? "Explain Like I'm 10 is on. The same ideas stay here, but the language turns gentler and more direct."
          : "Click any paragraph to softly highlight it. Or press play and let the article guide you sentence by sentence."
      }</p>`,
    ];

    let paragraphIndex = 0;

    activeBlocks.forEach((block) => {
      if (block.type === "paragraph") {
        const headingIndex = Math.floor((paragraphIndex - 1) / 2);
        if (paragraphIndex > 0 && paragraphIndex % 2 === 1 && blueprint.headings[headingIndex]) {
          const headingItem = tocItems[headingIndex];
          blocks.push(
            `<h2 class="micro-heading" id="${headingItem?.id || `section-${headingIndex + 1}`}" data-reveal data-toc-section="${
              headingItem?.id || `section-${headingIndex + 1}`
            }">${blueprint.headings[headingIndex]}</h2>`
          );
        }
      }

      blocks.push(authoredBlockMarkup(block, article, sentenceState, { simpleMode, paragraphIndex }));

      if (block.type !== "paragraph") {
        return;
      }

      if (useGeneratedBreaks && paragraphIndex < activeParagraphTotal - 1 && ((paragraphIndex + 1) % 2 === 0 || paragraphIndex === 0)) {
        blocks.push(
          visualBreakMarkup(
            breakOrder[Math.floor(paragraphIndex / 2) % breakOrder.length],
            article,
            blueprint,
            sentenceState,
            paragraphIndex,
            quotes
          )
        );
      }

      if (paragraphIndex === linkInsertAfterParagraph) {
        blocks.push(internalLinkClusterMarkup(article));
      }

      if (false && index === 0) {
        blocks.push(`
          <blockquote class="quote-block surface-panel" data-reveal>
            <span class="quote-block__mark">“</span>
            <p class="quote-block__text">${narrativeMarkup(blueprint.quote, article, sentenceState, "article-sentence article-sentence--quote")}</p>
          </blockquote>
        `);
      }

      if (false && index === 1) {
        blocks.push(`
          <div class="insight-line" data-reveal>
            <span class="insight-line__icon">⚡</span>
            <p class="insight-line__text">${narrativeMarkup(blueprint.insight, article, sentenceState)}</p>
          </div>
        `);
      }

      if (false && index === 2) {
        blocks.push(`
          <aside class="takeaway-box surface-panel" data-reveal>
            <p class="takeaway-box__eyebrow">Key takeaway</p>
            <p class="takeaway-box__text">${narrativeMarkup(blueprint.takeaway, article, sentenceState)}</p>
          </aside>
        `);
      }

      if (false && index === article.body.length - 2) {
        blocks.push(`
          <div class="thought-pause" data-reveal>
            ${blueprint.pause.map((line) => `<p class="thought-pause__line">${narrativeMarkup(line, article, sentenceState)}</p>`).join("")}
          </div>
        `);
      }

      paragraphIndex += 1;
    });

    blocks.push(caseStudyMarkup(article));

    blocks.push(`
      <section class="ending-impact" data-reveal>
        ${blueprint.ending.map((line) => `<p class="ending-impact__line">${narrativeMarkup(line, article, sentenceState)}</p>`).join("")}
      </section>
    `);

    blocks.push(`
      <div class="chip-row tag-list">
        ${article.tags.map((tag) => `<a class="tag-chip transition-link" href="${exploreQueryLink(tag)}">${tag}</a>`).join("")}
      </div>
    `);

    return blocks.join("");
  }

  function resolveCssColor(variableName, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(variableName).trim();
    return value || fallback;
  }

  function chartPalette() {
    return {
      primary: resolveCssColor("--accent-strong", "#b88d57"),
      secondary: resolveCssColor("--text-soft", "#7a6a59"),
      tertiary: resolveCssColor("--accent-soft", "#e7d7c0"),
      text: resolveCssColor("--text", "#221912"),
      line: resolveCssColor("--line", "rgba(34, 25, 18, 0.12)"),
      primarySoft: "rgba(184, 141, 87, 0.22)",
      secondarySoft: "rgba(122, 106, 89, 0.18)",
      tertiarySoft: "rgba(231, 215, 192, 0.38)",
    };
  }

  function articleChartConfig(rawConfig) {
    const palette = chartPalette();
    const type = rawConfig.type || "bar";
    const labels = Array.isArray(rawConfig.labels) ? rawConfig.labels : [];
    const circular = ["pie", "doughnut", "polarArea"].includes(type);
    const lineChart = type === "line" || type === "radar";
    const defaultColors = [palette.primary, palette.secondary, "#8b6f47", "#c78163", "#6e8372", "#9386a2"];
    const explicitDatasets = Array.isArray(rawConfig.datasets) && rawConfig.datasets.length ? rawConfig.datasets : null;
    const datasets = (explicitDatasets || [{ label: rawConfig.datasetLabel || rawConfig.title || "Series", data: Array.isArray(rawConfig.data) ? rawConfig.data : [] }]).map(
      (dataset, index) => {
        const color = dataset.borderColor || dataset.backgroundColor || defaultColors[index % defaultColors.length];
        return {
          ...dataset,
          borderColor: dataset.borderColor || color,
          backgroundColor:
            dataset.backgroundColor ||
            (circular
              ? defaultColors.map((swatch, swatchIndex) => defaultColors[(index + swatchIndex) % defaultColors.length])
              : lineChart
                ? palette.primarySoft
                : color),
          borderWidth: dataset.borderWidth ?? (lineChart ? 3 : 1.2),
          borderRadius: dataset.borderRadius ?? (type === "bar" ? 14 : 0),
          tension: dataset.tension ?? (lineChart ? 0.34 : 0),
          fill: dataset.fill ?? lineChart,
          pointRadius: dataset.pointRadius ?? (lineChart ? 3 : 0),
          pointHoverRadius: dataset.pointHoverRadius ?? (lineChart ? 5 : 3),
        };
      }
    );
    const defaultOptions = {
      responsive: true,
      maintainAspectRatio: false,
      animation: prefersReducedMotion ? false : { duration: 700, easing: "easeOutQuart" },
      plugins: {
        legend: {
          display: circular || datasets.length > 1,
          labels: {
            color: palette.text,
            usePointStyle: true,
            boxWidth: 10,
            padding: 16,
            font: { family: "Manrope, sans-serif", size: 12, weight: "600" },
          },
        },
        tooltip: {
          backgroundColor: "#1c1712",
          titleColor: "#ffffff",
          bodyColor: "#ffffff",
          cornerRadius: 14,
          padding: 12,
          displayColors: true,
        },
      },
    };

    if (!circular) {
      defaultOptions.scales = {
        x: {
          ticks: { color: palette.text, font: { family: "Manrope, sans-serif", size: 11 } },
          grid: { color: palette.line, drawBorder: false },
        },
        y: {
          beginAtZero: true,
          ticks: { color: palette.text, font: { family: "Manrope, sans-serif", size: 11 } },
          grid: { color: palette.line, drawBorder: false },
        },
      };
    }

    return {
      type,
      data: {
        labels,
        datasets,
      },
      options: {
        ...defaultOptions,
        ...(rawConfig.options || {}),
        plugins: {
          ...defaultOptions.plugins,
          ...(rawConfig.options?.plugins || {}),
        },
        scales: circular
          ? undefined
          : {
              ...defaultOptions.scales,
              ...(rawConfig.options?.scales || {}),
            },
      },
    };
  }

  function hydrateArticleCharts(root, chartInstances) {
    if (!window.Chart) {
      return;
    }

    $$("[data-chart-config]", root).forEach((canvas) => {
      if (canvas.dataset.chartReady === "1") {
        return;
      }

      try {
        const config = JSON.parse(decodeURIComponent(canvas.dataset.chartConfig || ""));
        const chart = new window.Chart(canvas, articleChartConfig(config));
        chartInstances.push(chart);
        canvas.dataset.chartReady = "1";
      } catch (error) {
        console.warn("Chart block could not be rendered.", error);
      }
    });
  }

  function hydrateArticleMath(root) {
    if (!window.katex?.render) {
      return;
    }

    $$("[data-math-block]", root).forEach((node) => {
      if (node.dataset.mathReady === "1") {
        return;
      }

      try {
        window.katex.render(node.dataset.mathBlock || node.textContent || "", node, {
          throwOnError: false,
          displayMode: true,
          strict: "ignore",
        });
        node.dataset.mathReady = "1";
      } catch (error) {
        console.warn("Math block could not be rendered.", error);
      }
    });

    $$("[data-math-inline]", root).forEach((node) => {
      if (node.dataset.mathReady === "1") {
        return;
      }

      try {
        window.katex.render(node.dataset.mathInline || node.textContent || "", node, {
          throwOnError: false,
          displayMode: false,
          strict: "ignore",
        });
        node.dataset.mathReady = "1";
      } catch (error) {
        console.warn("Inline math could not be rendered.", error);
      }
    });
  }

  function renderArticlePage() {
    if (page !== "article") {
      return;
    }

    const slug = document.body.dataset.articleSlug || params.get("slug") || data.articles[0]?.slug;
    const article = articleOf(slug);
    const host = $("[data-article-page]");
    const recs = $("[data-article-recommendations]");
    const sourcesHost = $("[data-article-sources]");
    const progressText = $("[data-progress-text]");
    const progressFill = $("[data-progress-fill]");
    const fontSlider = $("[data-font-slider]");
    const focusPanel = $(".focus-panel");
    const readingState = {
      simpleMode: localStorage.getItem("informative-hub-simple-mode") === "1",
    };
    const existingHistory = getReadingHistory().find((entry) => entry.slug === slug);
    const historyState = {
      progress: existingHistory?.progress || 0,
      maxProgress: existingHistory?.maxProgress || existingHistory?.progress || 0,
      totalTimeMs: existingHistory?.timeSpentMs || 0,
      activeSince: 0,
      persistTimer: 0,
    };

    if (!article || !host) {
      setDocumentTitle("Article Not Found");
      renderEmptyState(host || document.body, "This page got lost in space 🚀", "The requested article drifted off course. Jump home or let the site pick a fresh read for you.");
      return;
    }

    const category = categoryOf(article.category);
    const views = currentViews(article);
    setDocumentTitle(article.title);

    host.innerHTML = `
      <header class="article-header glass-panel" data-reveal>
        <img class="article-hero-image" src="${articleCoverImage(article)}" alt="${article.title}" loading="eager" />
        <nav class="breadcrumbs">
          <a class="transition-link" href="${pageLink("home")}">Home</a>
          <span>/</span>
          <a class="transition-link" href="${pageLink("explore")}">Explore</a>
          <span>/</span>
          <a class="transition-link" href="${categoryLink(category)}">${category?.name || article.category}</a>
        </nav>
        <h1 class="article-title">${article.title}</h1>
        <p class="article-summary">${article.excerpt}</p>
        <div class="article-meta">
          <span class="meta-pill">${article.author}</span>
          <span class="meta-pill">${article.role}</span>
          ${article.experienceType ? `<span class="meta-pill">${article.experienceType === "case-study" ? "Flagship case study" : "Interactive what-if lab"}</span>` : ""}
          <span class="meta-pill">${readingLabel(article)}</span>
          <span class="meta-pill">${formatFullViews(views)}</span>
          <span class="meta-pill">Updated ${formatDate(article.updated)}</span>
          <span class="meta-pill" data-reading-progress-label>0% through this read</span>
          ${article.caseStudy ? '<span class="meta-pill">Optional case study</span>' : ""}
        </div>
        <div class="article-actions">
          <button class="button button--secondary" type="button" data-focus-toggle>${icons.ring} Enter Focus Mode</button>
          <button class="button button--ghost" type="button" data-simple-toggle>${icons.sparkle} Explain Like I'm 10</button>
          <button class="button button--ghost" type="button" data-tts-toggle>${icons.play} Play Narration</button>
        </div>
        <div class="article-share-row">
          <button class="button button--ghost" type="button" data-share-link>Copy Link</button>
          <button class="button button--ghost" type="button" data-share-caption>Copy IG Caption</button>
          <a class="button button--ghost" href="#" data-share-x>Share on X</a>
          <a class="button button--ghost" href="#" data-share-whatsapp>Share on WhatsApp</a>
        </div>
      </header>
      <section class="article-toc surface-panel" data-article-toc></section>
      <div class="reading-column">
        <article class="article-content surface-panel" data-reading-column></article>
      </div>
    `;

    const tocHost = $("[data-article-toc]", host);
    if (tocHost) {
      tocHost.innerHTML = tableOfContentsMarkup(article);
      tocHost.hidden = !tocHost.innerHTML.trim();
    }

    if (sourcesHost) {
      sourcesHost.innerHTML = `
        ${experienceSuiteMarkup(article)}
        <section class="page-shell surface-panel" data-reveal>
          <p class="section-kicker">Sources</p>
          <ul class="sources-list">${(article.sources || []).map((source) => `<li>${source}</li>`).join("")}</ul>
        </section>
        ${repurposeIdeasMarkup(article)}
      `;
    }

    let sentenceNodes = [];
    let paragraphNodes = [];
    const panelToggleButtons = $$("[data-panel-toggle]");
    const simpleToggleButtons = $$("[data-simple-toggle]");
    const ttsToggleButtons = $$("[data-tts-toggle]");
    const ttsResetButtons = $$("[data-tts-reset]");
    const ttsStatusNodes = $$("[data-tts-status]");
    const ttsWaveNodes = $$("[data-tts-wave]");
    const progressLabelNodes = $$("[data-reading-progress-label]");
    const modeLabelNodes = $$("[data-reading-mode-label]");
    const shareLinkButtons = $$("[data-share-link]");
    const shareCaptionButtons = $$("[data-share-caption]");
    const shareXButtons = $$("[data-share-x]");
    const shareWhatsAppButtons = $$("[data-share-whatsapp]");
    let syncTocActiveState = () => {};
    let tocObserver = null;
    const chartInstances = [];
    const narration = {
      supported: "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined",
      speaking: false,
      paused: false,
      index: 0,
      sessionId: 0,
    };
    const shareUrl = absoluteUrl(articleLink(article));
    const shareSummary = `${article.title} — ${article.excerpt}`;
    const shareCaption = `${article.title}\n\n${article.excerpt}\n\nRead more: ${shareUrl}\n\nPowered by MH HORIZON`;
    const beginReadingSession = () => {
      if (document.hidden || historyState.activeSince) {
        return;
      }

      historyState.activeSince = Date.now();
    };

    const endReadingSession = () => {
      if (!historyState.activeSince) {
        return;
      }

      historyState.totalTimeMs += Date.now() - historyState.activeSince;
      historyState.activeSince = 0;
    };

    const persistReadingHistory = () => {
      const liveTime = historyState.activeSince ? Date.now() - historyState.activeSince : 0;
      upsertReadingHistory({
        slug: article.slug,
        progress: historyState.progress,
        maxProgress: historyState.maxProgress,
        timeSpentMs: historyState.totalTimeMs + liveTime,
        lastReadAt: new Date().toISOString(),
      });
    };

    const scheduleHistoryPersist = () => {
      if (historyState.persistTimer) {
        return;
      }

      historyState.persistTimer = window.setTimeout(() => {
        historyState.persistTimer = 0;
        persistReadingHistory();
      }, 800);
    };

    const destroyArticleEnhancements = () => {
      while (chartInstances.length) {
        chartInstances.pop()?.destroy?.();
      }
    };

    const initArticleEnhancements = () => {
      const column = $("[data-reading-column]", host);
      if (!column) {
        return;
      }

      hydrateArticleCharts(column, chartInstances);
      hydrateArticleMath(column);
    };

    const renderReadingColumn = () => {
      const column = $("[data-reading-column]", host);
      if (!column) {
        return;
      }

      destroyArticleEnhancements();
      column.innerHTML = buildImmersiveArticleMarkup(article, { simpleMode: readingState.simpleMode });
      sentenceNodes = $$("[data-sentence-index]", column);
      paragraphNodes = $$("[data-interactive-paragraph]", column);
      paragraphNodes.forEach((paragraph) => {
        paragraph.addEventListener("click", () => paragraph.classList.toggle("is-highlighted"));
      });
      initRevealObserver();
      initArticleToc();
      initArticleEnhancements();
    };

    const initArticleToc = () => {
      const tocLinks = $$("[data-toc-link]", host);
      const tocSections = $$("[data-toc-section]", host);
      if (!tocHost || !tocLinks.length || !tocSections.length) {
        syncTocActiveState = () => {};
        tocObserver?.disconnect();
        return;
      }

      const setActiveToc = (id) => {
        tocLinks.forEach((link) => link.classList.toggle("is-active", link.dataset.tocLink === id));
      };

      syncTocActiveState = () => {
        let currentId = tocSections[0]?.id || "";
        tocSections.forEach((section) => {
          if (section.getBoundingClientRect().top <= window.innerHeight * 0.28) {
            currentId = section.id;
          }
        });
        if (currentId) {
          setActiveToc(currentId);
        }
      };

      tocLinks.forEach((link) => {
        link.onclick = (event) => {
          event.preventDefault();
          const target = document.getElementById(link.dataset.tocLink || "");
          if (!target) {
            return;
          }

          const top = target.getBoundingClientRect().top + window.scrollY - 110;
          window.scrollTo({ top, behavior: prefersReducedMotion ? "auto" : "smooth" });
          setActiveToc(link.dataset.tocLink);
        };
      });

      tocObserver?.disconnect();
      tocObserver = new IntersectionObserver(syncTocActiveState, {
        rootMargin: "-18% 0px -62% 0px",
        threshold: 0,
      });
      tocSections.forEach((section) => tocObserver.observe(section));
      syncTocActiveState();
    };

    const copyText = async (value, successMessage) => {
      try {
        await navigator.clipboard.writeText(value);
        showToast(successMessage);
      } catch {
        showToast("Copy was blocked in this browser.");
      }
    };

    if (recs) {
      const sameCategory = filteredArticles({ categorySlug: article.category }).filter((item) => item.slug !== article.slug).slice(0, 3);
      const continueReading = filteredArticles({ sort: "latest" }).filter((item) => item.slug !== article.slug).slice(0, 3);
      const alsoLike = filteredArticles({ sort: "popular" }).filter((item) => item.slug !== article.slug).slice(0, 3);

      recs.innerHTML = `
        <section class="recommendation-group glass-panel">
          <div class="section-heading"><div class="section-heading__copy"><p class="section-kicker">You might also like</p><h2 class="section-title">Keep the thread going</h2></div></div>
          <div class="grid-3">${alsoLike.map((item) => buildArticleCard(item, { compact: true })).join("")}</div>
        </section>
        <section class="recommendation-group glass-panel">
          <div class="section-heading"><div class="section-heading__copy"><p class="section-kicker">Continue reading</p><h2 class="section-title">Fresh angles, same calm pace</h2></div></div>
          <div class="grid-3">${continueReading.map((item) => buildArticleCard(item, { compact: true })).join("")}</div>
        </section>
        <section class="recommendation-group glass-panel">
          <div class="section-heading"><div class="section-heading__copy"><p class="section-kicker">Popular in this category</p><h2 class="section-title">${category?.name || article.category} worth opening next</h2></div></div>
          <div class="grid-3">${sameCategory.map((item) => buildArticleCard(item, { compact: true })).join("")}</div>
        </section>
      `;
    }

    const updateProgress = () => {
      const column = $("[data-reading-column]");
      if (!column) {
        return;
      }

      const rect = column.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const raw = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      const percent = `${Math.round(raw * 100)}%`;
      document.documentElement.style.setProperty("--progress", percent);
      if (progressText) progressText.textContent = `${Math.round(raw * 100)}%`;
      if (progressFill) progressFill.style.width = percent;
      progressLabelNodes.forEach((node) => {
        node.textContent = `${Math.round(raw * 100)}% through this read`;
      });
      syncTocActiveState();
      historyState.progress = Math.round(raw * 100);
      historyState.maxProgress = Math.max(historyState.maxProgress, historyState.progress);
      scheduleHistoryPersist();
    };

    window.addEventListener("scroll", updateProgress, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        endReadingSession();
        persistReadingHistory();
      } else {
        beginReadingSession();
      }
    });

    const savedScale = Number(localStorage.getItem("informative-hub-reader-size") || 1);
    document.documentElement.style.setProperty("--reader-size", savedScale);
    if (fontSlider) {
      fontSlider.value = String(savedScale);
      fontSlider.addEventListener("input", () => {
        document.documentElement.style.setProperty("--reader-size", fontSlider.value);
        localStorage.setItem("informative-hub-reader-size", fontSlider.value);
      });
    }

    const syncFocusButtons = (active) => {
      $$("[data-focus-toggle]").forEach((button) => {
        button.innerHTML = `${icons.ring} ${active ? "Exit Focus Mode" : "Enter Focus Mode"}`;
      });
    };

    const syncSimpleButtons = (active) => {
      document.body.classList.toggle("simple-reading-mode", active);
      simpleToggleButtons.forEach((button) => {
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
        button.innerHTML = `${icons.sparkle} ${active ? "Back to Full Story" : "Explain Like I'm 10"}`;
      });
      modeLabelNodes.forEach((node) => {
        node.textContent = active ? "Simple mode on" : "Immersive mode";
      });
    };

    const syncPanelButtons = (collapsed) => {
      focusPanel?.classList.toggle("is-collapsed", collapsed);
      panelToggleButtons.forEach((button) => {
        button.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
        const label = $(".focus-panel__toggle-label", button);
        if (label) {
          label.textContent = collapsed ? "Show" : "Hide";
        }
      });
      localStorage.setItem("informative-hub-panel-collapsed", collapsed ? "1" : "0");
    };

    const applySimpleMode = (active) => {
      readingState.simpleMode = active;
      localStorage.setItem("informative-hub-simple-mode", active ? "1" : "0");
      stopNarration({ resetIndex: true });
      syncSimpleButtons(active);
      renderReadingColumn();
      updateProgress();
      updateNarrationUI();
    };

    $$("[data-focus-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        const active = document.body.classList.toggle("focus-mode");
        syncFocusButtons(active);
      });
    });

    simpleToggleButtons.forEach((button) => {
      button.addEventListener("click", () => applySimpleMode(!readingState.simpleMode));
    });

    panelToggleButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const collapsed = !(focusPanel?.classList.contains("is-collapsed"));
        syncPanelButtons(collapsed);
      });
    });

    shareLinkButtons.forEach((button) => {
      button.addEventListener("click", () => copyText(shareUrl, "Article link copied."));
    });

    shareCaptionButtons.forEach((button) => {
      button.addEventListener("click", () => copyText(shareCaption, "Instagram-ready caption copied."));
    });

    shareXButtons.forEach((button) => {
      button.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareSummary)}&url=${encodeURIComponent(shareUrl)}`;
      button.target = "_blank";
      button.rel = "noreferrer";
    });

    shareWhatsAppButtons.forEach((button) => {
      button.href = `https://wa.me/?text=${encodeURIComponent(`${shareSummary} ${shareUrl}`)}`;
      button.target = "_blank";
      button.rel = "noreferrer";
    });

    const selectionShare = $("[data-selection-share]");
    const selectionCopy = $("[data-selection-copy]", selectionShare);
    const selectionX = $("[data-selection-x]", selectionShare);
    const selectionWhatsApp = $("[data-selection-whatsapp]", selectionShare);

    const hideSelectionShare = () => {
      if (!selectionShare) {
        return;
      }
      selectionShare.hidden = true;
    };

    const updateSelectionShare = () => {
      if (!selectionShare) {
        return;
      }

      const selection = window.getSelection();
      const selectedText = selection?.toString().trim() || "";
      if (!selectedText || selectedText.length < 18 || !selection?.rangeCount || !host.contains(selection.anchorNode)) {
        hideSelectionShare();
        return;
      }

      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const quoted = `"${selectedText}"`;
      selectionShare.style.left = `${Math.min(window.innerWidth - 220, Math.max(12, rect.left + rect.width / 2 - 100))}px`;
      selectionShare.style.top = `${Math.max(12, window.scrollY + rect.top - 52)}px`;
      selectionShare.hidden = false;

      selectionCopy?.setAttribute("data-selection-text", quoted);
      if (selectionX) {
        selectionX.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${quoted} ${shareUrl}`)}`;
        selectionX.target = "_blank";
        selectionX.rel = "noreferrer";
      }
      if (selectionWhatsApp) {
        selectionWhatsApp.href = `https://wa.me/?text=${encodeURIComponent(`${quoted} ${shareUrl}`)}`;
        selectionWhatsApp.target = "_blank";
        selectionWhatsApp.rel = "noreferrer";
      }
    };

    selectionCopy?.addEventListener("click", () => {
      const text = selectionCopy.getAttribute("data-selection-text");
      if (text) {
        copyText(`${text} ${shareUrl}`, "Quote copied for sharing.");
      }
    });

    document.addEventListener("selectionchange", updateSelectionShare);
    document.addEventListener("scroll", hideSelectionShare, { passive: true });
    document.addEventListener("click", (event) => {
      if (selectionShare && !selectionShare.contains(event.target)) {
        window.setTimeout(hideSelectionShare, 0);
      }
    });

    const activateSentence = (index, shouldScroll = true) => {
      sentenceNodes.forEach((node, nodeIndex) => node.classList.toggle("is-speaking", nodeIndex === index));
      const target = sentenceNodes[index];
      if (target && shouldScroll) {
        target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
      }
    };

    const updateNarrationUI = () => {
      const toggleLabel = !narration.speaking && !narration.paused ? "Play Narration" : narration.paused ? "Resume Narration" : "Pause Narration";
      const toggleIcon = narration.paused || !narration.speaking ? icons.play : icons.pause;
      ttsToggleButtons.forEach((button) => {
        button.innerHTML = `${toggleIcon} ${toggleLabel}`;
      });
      ttsResetButtons.forEach((button) => {
        button.disabled = !narration.speaking && narration.index === 0 && !narration.paused;
      });

      const status = !narration.supported
        ? "Narration is unavailable in this browser."
        : narration.speaking
          ? `Narrating sentence ${Math.min(narration.index + 1, sentenceNodes.length)} of ${sentenceNodes.length}`
          : narration.paused
            ? `Paused near sentence ${Math.min(narration.index + 1, sentenceNodes.length)} of ${sentenceNodes.length}`
            : "Narration ready when you are.";

      ttsStatusNodes.forEach((node) => {
        node.textContent = status;
      });
      ttsWaveNodes.forEach((wave) => wave.classList.toggle("is-speaking", narration.speaking && !narration.paused));
    };

    const stopNarration = ({ resetIndex = false } = {}) => {
      narration.sessionId += 1;
      if (narration.supported) {
        window.speechSynthesis.cancel();
      }
      narration.speaking = false;
      narration.paused = false;
      if (resetIndex) {
        narration.index = 0;
        sentenceNodes.forEach((node) => node.classList.remove("is-speaking"));
      }
      updateNarrationUI();
    };

    const speakFrom = (index = narration.index) => {
      if (!narration.supported || !sentenceNodes.length) {
        showToast("Narration is not available in this browser.");
        return;
      }

      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }

      narration.index = index;
      narration.speaking = true;
      narration.paused = false;
      narration.sessionId += 1;
      const session = narration.sessionId;

      const speakNext = () => {
        if (session !== narration.sessionId) {
          return;
        }

        const node = sentenceNodes[narration.index];
        if (!node) {
          stopNarration({ resetIndex: true });
          return;
        }

        activateSentence(narration.index);
        const utterance = new SpeechSynthesisUtterance(node.textContent.trim());
        utterance.rate = 0.95;
        utterance.pitch = 1;
        utterance.lang = "en-US";
        utterance.onstart = () => {
          if (session !== narration.sessionId) {
            return;
          }
          narration.speaking = true;
          narration.paused = false;
          activateSentence(narration.index);
          updateNarrationUI();
        };
        utterance.onend = () => {
          if (session !== narration.sessionId || narration.paused) {
            return;
          }
          narration.index += 1;
          speakNext();
        };
        utterance.onerror = () => {
          if (session !== narration.sessionId) {
            return;
          }
          stopNarration({ resetIndex: false });
          showToast("Narration ran into a browser issue.");
        };
        window.speechSynthesis.speak(utterance);
      };

      updateNarrationUI();
      speakNext();
    };

    ttsToggleButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (!narration.supported) {
          showToast("Narration is not available in this browser.");
          return;
        }

        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
          narration.speaking = false;
          narration.paused = true;
          updateNarrationUI();
          return;
        }

        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          narration.speaking = true;
          narration.paused = false;
          updateNarrationUI();
          return;
        }

        speakFrom(narration.index);
      });
    });

    ttsResetButtons.forEach((button) => {
      button.addEventListener("click", () => stopNarration({ resetIndex: true }));
    });

    window.addEventListener(
      "beforeunload",
      () => {
        endReadingSession();
        persistReadingHistory();
        if (narration.supported) {
          window.speechSynthesis.cancel();
        }
      },
      { once: true }
    );

    renderReadingColumn();
    beginReadingSession();
    persistReadingHistory();
    initExperienceTools(article);
    syncFocusButtons(document.body.classList.contains("focus-mode"));
    syncSimpleButtons(readingState.simpleMode);
    syncPanelButtons(localStorage.getItem("informative-hub-panel-collapsed") === "1");
    updateProgress();
    updateNarrationUI();
  }

  function render404Page() {
    if (page !== "404") {
      return;
    }

    setDocumentTitle("404");
    const random = getRandomArticle();
    const randomLink = $("[data-random-article]");
    if (randomLink) {
      randomLink.href = articleLink(random);
    }
  }

  function init() {
    renderChrome();
    initThemeToggle();
    initNavDisclosures();
    initMenu();
    initNavbar();
    initCursorGlow();
    initScrollTop();
    initRipples();
    initPageTransitions();
    initTyping();
    initSearch();
    renderHome();
    renderExplore();
    renderDispatchPage();
    renderCategoryPage();
    renderAbout();
    renderArticlePage();
    render404Page();
    initTiltCards();
    initRevealObserver();
    initParallax();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
