# Upsure Media editorial charter

The house style says *how* to write. This says *what to write about, and for
whom* — the thing that was missing when the blog drifted into AI and
agency-interest content that no client had a reason to read.

Read this before choosing a topic. `scripts/check-posts.mjs` enforces the
mechanical parts of it; the audience-fit dimension in
[review-rubric.md](review-rubric.md) enforces the rest.

---

## 1. The reader

One person, and every post is written to them:

> A founder or marketing lead at a D2C or FMCG brand in India, doing somewhere
> between ₹1 crore and ₹50 crore a year. They sell on their own site and on
> marketplaces, and they are either on quick commerce or deciding whether to
> be. They have a small team and no patience. They are not technical.

A second, smaller reader: the marketing lead at a B2B company that sells
considered products to other businesses, who needs credibility and qualified
leads rather than reach.

Nobody else. Not other agencies. Not developers. Not people interested in
marketing as a subject.

### The test

Before a post is written, answer this in one sentence:

> After reading this, a D2C founder would **do** _______ differently on Monday.

If the honest answer is "understand a trend" or "know what we think", the post
is not ready. Interest is not usefulness.

---

## 2. The topic ladder

### Core — write these freely

The work the agency is actually hired for, written from the client's side of
the table:

- **Quick commerce** — Blinkit, Zepto, Instamart, BigBasket, Flipkart Minutes.
  Onboarding, listings, pricing, availability, city-by-city launches, ads.
- **Marketplace growth** — Amazon, Flipkart, Myntra, Nykaa. Listings, content,
  ratings, ads, operations.
- **Brand building for consumer brands** — positioning, identity, packaging,
  the decisions that change whether someone picks the product up.
- **Performance marketing** — what a D2C brand should measure, what it should
  spend, where the money leaks.
- **Influencer and social** — creator selection, briefs, usage rights, what
  actually sells versus what gets views.
- **D2C operations that touch growth** — pricing, returns, availability,
  reviews, the unglamorous things that decide whether growth holds.

### Supporting — write these when they serve the reader, not the trend

Capped by the proportion rule below:

- **AI search (AEO/GEO)** — only framed as *how a brand gets found and named in
  AI answers*. The reader's brand is the subject, never the technology.
- **AI for marketers** — only when the post hands over a concrete task a small
  marketing team can run this week.
- **B2B demand generation** — for the secondary reader.

### Off-limits — do not write these

- **AI, automation or tooling as a subject in itself.** Workflow automation,
  chatbots, ops efficiency, "the state of AI". A D2C founder did not come to a
  growth agency to read about this, and it is why the blog went wrong before.
- **Agency navel-gazing.** What we believe, how we work, a day in our life, our
  philosophy. The About and Culture pages exist for this. A blog post that is
  about Upsure is an advert wearing a blog post's clothes.
- **Marketing commentary with no action in it.** Trend round-ups, predictions,
  hot takes, "X is dead".
- **Anything requiring a figure the agency cannot source.** See the house style.

---

## 3. The proportion rule

Across the **ten most recently published posts**:

| Band | Limit |
|---|---|
| Core categories | at least **6** |
| Any single supporting category | at most **2** |
| All supporting categories together | at most **4** |
| Off-limits | **0** |

`check-posts.mjs` fails the build on an off-limits category and warns as a
supporting band approaches its cap.

The point is not that AI search is unimportant — it is a real service and a
real question clients ask. The point is that three AI posts out of seven made
the blog look like it belonged to a different company.

---

## 4. Allowed categories

The `category` field must be one of these exactly. Adding a category means
editing this list and the `CATEGORIES` map in `scripts/check-posts.mjs`
together, deliberately.

| Category | Band | Covers |
|---|---|---|
| `quick-commerce` | core | Blinkit, Zepto, Instamart, BigBasket, Flipkart Minutes |
| `marketplaces` | core | Amazon, Flipkart, Myntra, Nykaa |
| `brand` | core | Positioning, identity, packaging, naming |
| `performance` | core | Paid media, measurement, budget |
| `influencer` | core | Creators, briefs, usage rights |
| `social` | core | Organic social for consumer brands |
| `d2c-ops` | core | Pricing, availability, returns, reviews |
| `ai-search` | supporting | AEO and GEO, framed around the brand |
| `ai-for-marketers` | supporting | A concrete task a marketing team can run |
| `b2b` | supporting | Demand generation for the secondary reader |

`agency` and `ai` were retired. They are the two bands the off-topic posts sat
in.

---

## 5. Before a post goes in the queue

A brief is ready when it answers all five:

1. **Reader** — which of the two, and at what stage?
2. **Monday test** — what do they do differently? One sentence.
3. **Category** — from the table above.
4. **Service** — which Upsure service does this support? A post supporting no
   service is a hobby.
5. **Evidence** — what in it is checkable, and where does that come from?

A brief that cannot answer 2 or 5 does not get written.
