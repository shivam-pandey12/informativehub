## Content Workflow

This site now uses markdown articles as the source of truth.

### Add a new article

1. Copy `content/articles/_template.md`
2. Rename it to your article slug, for example `my-new-article.md`
3. Fill in the JSON frontmatter at the top
4. Write the article in normal markdown paragraphs below the frontmatter
5. Run:

```bash
node generate-seo-pages.js
```

That command will:

- read all markdown articles from `content/articles/`
- rebuild `data.js`
- regenerate the static pages in `articles/`, `categories/`, and other SEO files
- refresh `sitemap.xml`, `feed.xml`, and `site.webmanifest`

### Authoring rules

- Keep the frontmatter as valid JSON
- Keep the article body as paragraphs separated by blank lines
- Use an existing category slug from `content/site.json`
- Update the `updated` date when you revise an article

### Enhanced markdown blocks

You can mix normal paragraphs with premium content blocks:

- `[QUOTE]...[/QUOTE]` for large serif pull quotes
- `[INSIGHT]...[/INSIGHT]` for highlighted accent insights
- `[TAKEAWAY]...[/TAKEAWAY]` for soft boxed takeaways
- `[PAUSE]...[/PAUSE]` for centered thought pauses
- `[CASE]...[/CASE]` for structured case-study blocks
- `[TIMELINE]...[/TIMELINE]` for chronological sequences
- `[COMPARISON]...[/COMPARISON]` for left/right framing
- `[WARNING]...[/WARNING]` for critical caveats
- `[TIP]...[/TIP]` for quick actionable guidance
- `[STAT]...[/STAT]` for standout metrics
- `[TOGGLE]...[/TOGGLE]` for collapsible sections
- `[CTA]...[/CTA]` for bold continuation prompts
- `[QUESTION]...[/QUESTION]` for reader reflection
- `[GRAPH] { ...json... } [/GRAPH]` for responsive charts
- `[MATH]...[/MATH]` for display math
- markdown pipe tables for structured data

Inline math is also supported inside normal paragraphs with `$...$`.

Example graph block:

```md
[GRAPH]
{
  "type": "bar",
  "title": "Attention by environment",
  "labels": ["Quiet", "Open office", "Transit"],
  "data": [82, 54, 61]
}
[/GRAPH]
```

Notes:

- Graph blocks stay SEO-friendly because the build also renders a readable fallback table in the HTML
- Math blocks stay crawlable because the source expression remains in the page before KaTeX enhancement
- The first article paragraph automatically gets the premium drop-cap treatment
- New block types can be added later in `components/blocks/` and wired through `renderer/markdownParser.js`

### Main content files

- `content/site.json` for site settings, categories, quick facts, and article order
- `content/articles/*.md` for article content
- `content/articles/_template.md` as the reusable article template
