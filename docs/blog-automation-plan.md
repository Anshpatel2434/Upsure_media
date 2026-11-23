# Blog Automation Pipeline — Upsure Media

> Adapted from the PrepToDo SEO/AEO plan. That plan was written for a React SPA
> with no SEO infrastructure. Upsure Media is a static Next.js site that already
> has most of it, so this plan solves a different problem: **publishing cadence**,
> not discovery plumbing.

---

## 1. What the PrepToDo plan asks for, and what we already have

| PrepToDo action item | Upsure Media status |
|---|---|
| `robots.txt` allowing GPTBot, PerplexityBot | **Done** — [robots.ts](../src/app/robots.ts) also allows ClaudeBot, OAI-SearchBot, Google-Extended |
| `sitemap.xml` listing crawlable pages | **Done** — [sitemap.ts](../src/app/sitemap.ts) generates from content; new posts appear automatically |
| `ai.txt` allowing AI citation | **Done** — served as [llms.txt](../src/app/llms.txt/route.ts) |
| `FAQPage` schema | **Done** — on every page that has FAQs |
| `Organization` schema with `sameAs` | **Done** — [site-schema.tsx](../src/components/layout/site-schema.tsx) |
| `Article` schema on posts | **Done** — [post-view.tsx](../src/features/blog/post-view.tsx) |
| `BreadcrumbList` | **Done** |
| Meta title, description, canonical, OG + Twitter | **Done** — one `buildMetadata` helper |
| OG image per page | **Done** — generated 1200×630 PNGs at build |
| Topic hub pages | **Partial** — `/blog/category/*` exists, but most hold one post |
| `HowTo` schema | **Missing** |
| Named author entity | **Missing** — posts are bylined "Upsure Media" |
| Sitemap submitted to Google / Bing | **Missing** |

**Roughly 80% of that checklist is already live.** Copying it wholesale would be
busywork. The gap is elsewhere.

---

## 2. The actual bottleneck

Every post is a TypeScript object inside `src/content/data.ts` — a 2,600-line
file — with the body in an escaped template literal:

```ts
{
  slug: "launch-d2c-brand-on-blinkit-zepto-instamart",
  title: "...",
  content: `
## A heading
Body text where a stray backtick or ${"${"} breaks the build.
`.trim(),
}
```

Consequences:

- **Only a developer can publish.** A writer cannot add a post without touching
  application code and risking a build failure.
- **Every post is a merge conflict risk** in the same file.
- **The result shows.** Seven posts. The last one was 2 Oct 2026 — **seven weeks
  ago**. The November audit flagged the blog as thin and asked for two posts a
  month.

Fixing cadence means removing this friction. Everything else is secondary.

---

## 3. What this pipeline will *not* do

**It will not write posts.** Automated AI publishing is the wrong tool here, for
three specific reasons:

1. **Their own published position argues against it.** The post
   `ai-in-the-growth-engine-2026` says, in Upsure's own voice: *"The 'set it and
   forget it' AI blog machine produces exactly what you'd expect: content nobody
   asked for, ranking for terms nobody values, slowly training Google to ignore
   your domain."* Shipping that machine would contradict the agency's stated
   stance in print.
2. **The content already reads as generic.** The November audit: *"the copy is
   clean and well written, but it is generic — almost any agency in India could
   put it on their site."* More of it, faster, makes that worse.
3. **There is an existing accuracy problem.** Earlier review found fabricated
   client results in live posts ("reply rates roughly doubled", "8–15 hours per
   person"). An automated writer would produce more unverifiable claims, for an
   agency whose credibility gap is the number one audit finding.

Google's guidance is about helpfulness rather than how text was produced, but
scaled, unreviewed output is exactly what its spam policy targets. The pipeline
automates **everything except the writing and the judgement**.

**It will not build programmatic doorway pages.** PrepToDo's Phase 2 generates
pages from forum data. Upsure has no equivalent corpus. The tempting substitute
— service × city combinations ("PR agency in Rajkot", "SEO agency in Surat") —
is a thin-content pattern that risks a manual action. If we want local reach, it
should be a handful of genuinely researched city pages, written once, not
generated.

---

## 4. Phase 1 — Move posts into files

**Goal:** a post is one Markdown file. No TypeScript, no build risk.

```
content/blog/
  2026-11-28-quick-commerce-margins-gujarat.md
  2026-12-12-what-a-d2c-launch-costs.md
```

```markdown
---
title: What a D2C launch actually costs in Gujarat
slug: what-a-d2c-launch-costs-gujarat
category: quick-commerce
tags: [D2C, Quick commerce, Budgeting]
publishedAt: 2026-12-12
cover: post-qc
excerpt: A line-by-line budget for getting a food brand onto Blinkit shelves...
type: article        # or: howto
---

## The listing fee nobody budgets for
Body in plain Markdown. No escaping.
```

**Work:**

1. Add `gray-matter` (frontmatter) — the existing `Prose` component already
   renders this Markdown dialect, so no new renderer is needed.
2. A loader in `src/content/posts.ts` reads `content/blog/*.md` at build time and
   returns the same shape `store.ts` expects. Nothing downstream changes.
3. Validate frontmatter with `zod` — already a dependency.
4. Migrate the seven existing posts out of `data.ts` (script, verified by diffing
   rendered HTML before and after).

**Result:** publishing becomes "add a file, open a PR". Still fully static, still
no CMS and no database — the project's founding constraint holds.

---

## 5. Phase 2 — The pipeline

```
write .md  →  PR  →  automated checks  →  Vercel preview  →  merge  →  live
```

**A. Quality gate** (GitHub Action on any PR touching `content/blog/`):

| Check | Fails when |
|---|---|
| Frontmatter schema | A required field is missing or malformed |
| Slug | Duplicated, or doesn't match the filename |
| Meta title | Over 60 characters |
| Excerpt / meta description | Over 155 characters |
| Headings | No `##` sections, or a stray `#` competing with the H1 |
| Internal links | Fewer than two links to services or industries pages |
| Cover image | Key missing from `media-manifest.json` |
| Word count | Under 700 words |
| **Unsourced numbers** | A `%`, `x` multiplier or "₹" figure with no citation and no `verified:` frontmatter flag |

That last one is the important one. It is a direct answer to the fabricated-stats
problem: a number cannot reach the live site unless a human has explicitly marked
it as checked.

**B. Preview.** Vercel already builds a preview per PR — the writer sees the real
page before merging.

**C. Publish.** Merge to `main` → rebuild → the post appears in the listing, the
sitemap, the RSS feed and `llms.txt` with no further action.

**D. Post-publish ping.** A CI step submits the updated sitemap to Google Search
Console and Bing via their APIs.

---

## 6. Phase 3 — Close the remaining SEO/AEO gaps

Small, each independent:

- **`HowTo` schema** when frontmatter says `type: howto`. Most of the planned
  Gujarat topics are how-tos, and `HowTo` is what AI assistants extract from.
- **RSS / JSON feed** at `/blog/feed.xml` — syndication and a crawl signal.
- **Thin category pages.** Four of five categories hold one post. Either noindex
  a category until it has three, or merge down to three categories. (Same
  treatment already applied to the empty work filters.)
- **Honest `lastmod`.** Posts already use their real date; every other page
  reports the build time, which tells Google nothing. Use real content dates.
- **Related posts by shared tag**, not just by category.
- **Author entity** — paused, pending the founder decision. Wire it so a name can
  be set per post when that is settled.

---

## 7. Phase 4 — Topic strategy (content, not code)

The audit asked for two posts a month on Gujarat-specific topics. The pipeline is
useless without a queue. Suggested first six, each defensible from work Upsure
actually does:

| Post | Target query | Type |
|---|---|---|
| What a D2C launch costs in Gujarat | "d2c launch cost india" | HowTo |
| Getting onto Blinkit/Zepto shelves as a regional brand | "how to sell on blinkit" | HowTo |
| Quick commerce margins, honestly | "blinkit margin for brands" | Article |
| Hiring a marketing agency in Ahmedabad: what to ask | "marketing agency ahmedabad" | FAQ |
| Regional creator campaigns that aren't cringe | "influencer marketing gujarat" | Article |
| GEO for Indian brands: being cited by ChatGPT | "generative engine optimisation india" | HowTo |

Each needs a brief: target query, the angle only Upsure can write, two internal
links, and one real example or number.

---

## 8. Phase 5 — Monitoring

Monthly, not weekly — at two posts a month, weekly checks are noise:

- Search Console: impressions and position for the target query of each post
- Which posts earn no impressions after 8 weeks (rewrite or retire)
- Spot-check whether ChatGPT and Perplexity cite the site for the target queries
- Sitemap coverage: indexed vs submitted

---

## 9. Effort

| Phase | Work |
|---|---|
| 1 — Posts to files | Half a day |
| 2 — Pipeline and checks | Half a day |
| 3 — SEO gaps | Half a day |
| 4 — Topic queue | Ongoing, needs Upsure's input |
| 5 — Monitoring | ~1 hour a month |

Phases 1–3 are about a day and a half of engineering. Phase 4 is the real cost,
and it is not engineering.

---

## 10. Decisions needed before starting

1. **Markdown files vs staying in `data.ts`** — recommend files; it is the whole
   point of the exercise.
2. **Who writes?** The pipeline does not solve an empty queue.
3. **Thin categories** — noindex until three posts, or merge to three categories?
4. **Author byline** — stays "Upsure Media", or a named person once decided?
5. **Local pages** — a few researched city pages, or none? (Not generated ones.)

---

> **Still blocking everything:** Vercel is building `fix/forms-spam-and-docs`.
> Until it builds `main`, no post published by any pipeline reaches the live site.
