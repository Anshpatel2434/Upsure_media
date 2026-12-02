# The blog pipeline

How a post gets written, checked and published, and what the scheduled agent is
allowed to do on its own.

```
content/blog/queue.yml          the briefs, in publishing order
        │
        ▼
scheduled cloud routine          weekly: takes the next unpublished brief
        │
        ├── generates the cover if the brief has none
        ├── writes content/blog/<date>-<slug>.md
        ├── reviews it against content/style/review-rubric.md
        ├── runs npm run check:posts
        └── opens a pull request
                │
                ▼
        you merge → Vercel deploys
```

---

## The four documents

| File | Holds |
|---|---|
| [editorial-charter.md](../content/style/editorial-charter.md) | Who reads this, what we write about, what we never write about |
| [house-style.md](../content/style/house-style.md) | How the sentences work |
| [review-rubric.md](../content/style/review-rubric.md) | How a draft is scored, and the bar it has to clear |
| [queue.yml](../content/blog/queue.yml) | The briefs. The agent never invents a topic |

## The two gates

**`npm run check:posts`** — mechanical, no credential, runs in CI on every pull
request. Word count, headings, excerpt length, internal links, filename/slug
agreement, the category allow-list, the proportion rule, and the one that
matters: no figure reaches the site unless a person has set `verified: true`.

**`npm run review:post -- <file>`** — judgement. Needs no API key: it shells out
to the local Claude Code CLI. **This does not run in CI**, because GitHub
Actions has no Claude session and wiring one would mean holding an API key as a
repository secret. The scheduled agent runs the equivalent review on itself
before opening the pull request, which is where it matters.

---

## Covers

Every post has its own cover image, in the paper-collage style described in
[art-style.md](art-style.md).

**The agent generates its own cover when a brief has none.** The Magnific
connector is attached to the routine, and only Magnific — every other connector
on the account was deliberately removed, because an unattended weekly agent has
no business holding ad-account or voice credentials.

It is told to upload an existing cover from this repository as a style
reference first, so a new image matches rather than merely resembles. It judges
candidates at the size a card renders them, about 408px, not at full
resolution: a composition that looks balanced at 2560px often turns to mush
small. If generation fails it writes the post anyway, leaves the brief as
`needs-art`, and says so in the pull request rather than reusing another post's
cover.

Four briefs already carry a generated `coverKey`, so the first month runs
without the agent needing to make anything.

### Topping up the bank

Run on a machine with the image MCP available:

1. Generate the image from the brief's `cover:` line, following the prompt
   recipe in [art-style.md](art-style.md). Judge it at the size it renders
   (about 400px wide), not at full resolution.
2. Import it:
   ```
   node scripts/art/import-photos.mjs <key> <path-to.png> --bucket insight
   ```
3. Add `coverKey: <key>` to the brief in `queue.yml`.

### When generation fails

The pull request is titled `[needs review]` and says the cover is missing. The
brief stays `needs-art` so the next run does not assume it was done.

---

## What the scheduled agent does, in order

This is the contract. The routine's prompt is a condensed version of it.

1. **Take the brief.** First entry in `queue.yml` with `status: ready`. If none,
   stop and open nothing.
2. **Generate the cover** if the brief has no `coverKey`, and record the key
   and its alt text on the brief.
3. **Research.** Anything about platform mechanics — seller fees, commission,
   onboarding steps, image specs — is checked against the platform's own
   current documentation and linked. Platforms change these; last year's answer
   is a liability.
4. **Write** `content/blog/<publishedAt>-<slug>.md`, following the house style
   and the brief's `angle`, `monday` and `links`.
5. **Set `verified: false`.** Always. The agent may not certify its own figures.
   The gate then refuses any figure at all, which is the intended outcome: an
   unattended writer publishes no numbers. If the brief genuinely needs one, it
   is written as a linked quote from the source, not as a bare claim.
6. **Review** against `review-rubric.md`. Revise and re-review, up to three
   rounds, until the verdict is `publish`.
7. **Run `npm run check:posts -- <file>`** and fix anything it reports.
8. **Mark the brief `status: done`** in the same commit.
9. **Open a pull request** with the review summary in the description and the
   verdict in the title. Never merge it.

## What it must never do

- Merge its own pull request, or push to `main`.
- Set `verified: true`.
- Write a category outside the charter's list.
- Invent a client result, a figure, or an anecdote.
- Reuse another post's cover, or ship one that is not in the house style.
- Edit anything outside `content/blog/`, `public/images/demo/` and
  `src/content/media-manifest.json`.

---

## Running it by hand

The routine is a convenience, not the mechanism. Any of this works locally:

```
npm run check:posts                      # every post
npm run check:posts -- content/blog/x.md # one
npm run review:post -- content/blog/x.md # the editorial review
```

## Known limits

- **Cloud routines cannot reach your machine.** No local files and no local
  environment. They can use claude.ai connectors — which is how the agent
  reaches Magnific — but not MCP servers added locally with `claude mcp add`.
- **The review does not run in CI.** A human-written post pushed straight to
  `main` gets the mechanical gate only. Run `review:post` before you push.
- **The queue is finite.** Fifteen briefs is roughly four months at one a week.
  Top it up before it empties, or the agent correctly does nothing.
