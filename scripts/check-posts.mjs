/**
 * Quality gate for blog posts. Runs in CI on any change to content/blog, and
 * locally with `npm run check:posts`.
 *
 * The frontmatter shape is already validated when the site builds (see
 * src/content/posts.ts). What this adds is editorial: the checks a reviewer
 * would otherwise have to remember, and one that matters more than the rest —
 * a post cannot publish a figure nobody has checked.
 *
 * Exit code 1 on any error. Warnings do not fail the build.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const DIR = path.join(process.cwd(), "content/blog");
const MIN_WORDS = 700;
const MAX_TITLE = 60;
const MAX_EXCERPT = 155;
const MIN_INTERNAL_LINKS = 2;

/**
 * Claims a reader would take as fact and a client could challenge: money,
 * percentages, multipliers, time savings, and the ratio words that stand in
 * for them. This does not catch every unverifiable sentence — it catches the
 * shapes the last content review actually found ("reply rates roughly
 * doubled", "8–15 hours per person").
 */
const FIGURE =
  /(?:₹|\$)\s?[\d,.]+\s*(?:lakh|crore|k|m|bn)?|[\d.]+\s?%|\b\d+x\b|\b\d[\d.,–—-]*\s?(?:hours?|minutes?|days?|weeks?)\b|\b(?:doubl|tripl|quadrupl|halv)(?:e|ed|ing)\b/gi;

/**
 * The categories the editorial charter allows, and which band each sits in.
 * Keep this in step with the table in content/style/editorial-charter.md —
 * adding a category is a deliberate edit in both places.
 *
 * `agency` and `ai` are deliberately absent. They were the two bands the
 * off-topic posts sat in, and leaving them out is what stops the drift
 * recurring: a post about AI tooling now fails the build rather than shipping.
 */
const CATEGORIES = {
  "quick-commerce": "core",
  marketplaces: "core",
  brand: "core",
  performance: "core",
  influencer: "core",
  social: "core",
  "d2c-ops": "core",
  "ai-search": "supporting",
  "ai-for-marketers": "supporting",
  b2b: "supporting",
};

/** Proportion rule, applied across the ten most recent posts. */
const WINDOW = 10;
const MAX_PER_SUPPORTING = 2;
const MAX_SUPPORTING_TOTAL = 4;

const errors = [];
const warnings = [];
const add = (list, file, message) => list.push(`${file}: ${message}`);

/** category and publishedAt per post, for the proportion rule below. */
const published = [];

/**
 * CI passes the files a pull request changed, so the standard applies to new
 * writing without a backlog of older posts blocking every merge. With no
 * arguments every post is checked.
 */
const only = process.argv
  .slice(2)
  .filter((a) => a.endsWith(".md"))
  .map((a) => path.basename(a));

const files = readdirSync(DIR)
  .filter((n) => n.endsWith(".md"))
  .filter((n) => !only.length || only.includes(n))
  .sort();

if (!files.length) {
  console.log("No posts found in content/blog — nothing to check.");
  process.exit(0);
}

for (const name of files) {
  const file = `content/blog/${name}`;
  const source = readFileSync(path.join(DIR, name), "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source);
  if (!match) {
    add(errors, file, "missing --- frontmatter block");
    continue;
  }
  const [, header, body] = match;
  const field = (key) => {
    const line = header.split(/\r?\n/).find((l) => l.trim().startsWith(`${key}:`));
    if (!line) return "";
    const raw = line.slice(line.indexOf(":") + 1).trim();
    return raw.replace(/^["']|["']$/g, "");
  };

  const slug = field("slug");
  const title = field("title");
  const excerpt = field("excerpt");
  const verified = field("verified") === "true";
  const category = field("category");

  if (!category) {
    add(errors, file, "no `category` field");
  } else if (!CATEGORIES[category]) {
    add(
      errors,
      file,
      `category "${category}" is not in the editorial charter. ` +
        `Allowed: ${Object.keys(CATEGORIES).join(", ")}. ` +
        `See content/style/editorial-charter.md.`,
    );
  } else {
    published.push({ file, category, publishedAt: field("publishedAt") });
  }

  if (slug && !name.endsWith(`${slug}.md`)) {
    add(errors, file, `filename does not end with the slug "${slug}.md"`);
  }
  if (title.length > MAX_TITLE) {
    add(warnings, file, `title is ${title.length} chars, over ${MAX_TITLE}`);
  }
  if (excerpt.length > MAX_EXCERPT) {
    add(errors, file, `excerpt is ${excerpt.length} chars, over ${MAX_EXCERPT}`);
  }

  const words = body.trim().split(/\s+/).length;
  if (words < MIN_WORDS) add(errors, file, `${words} words, under the ${MIN_WORDS} minimum`);

  if (!/^## /m.test(body)) add(errors, file, "no `## ` sections");
  if (/^# /m.test(body)) add(errors, file, "has a `# ` heading; the title is already the H1");

  const internal = [...body.matchAll(/\]\((\/[^)]*)\)/g)].map((m) => m[1]);
  if (internal.length < MIN_INTERNAL_LINKS) {
    add(
      errors,
      file,
      `${internal.length} internal link(s), needs ${MIN_INTERNAL_LINKS} to a service or industry page`,
    );
  }

  // The one that matters: no unverified numbers reach the site.
  const figures = [...body.matchAll(FIGURE)].map((m) => m[0].trim());
  if (figures.length && !verified) {
    const unique = [...new Set(figures)].slice(0, 6).join(", ");
    add(
      errors,
      file,
      `contains figures (${unique}) but is not marked \`verified: true\`. ` +
        `Check each one against a source you can show a client, then set the flag.`,
    );
  }
}

/**
 * The proportion rule from the charter. CI usually passes only the files a
 * pull request changed, but "at most two AI-search posts in the last ten" is a
 * question about the whole corpus, so this re-reads every post rather than
 * using the filtered list. A new post that tips a band over its cap fails here
 * even though nothing is wrong with the post itself.
 */
function checkProportion() {
  const all = readdirSync(DIR)
    .filter((n) => n.endsWith(".md"))
    .map((n) => {
      const source = readFileSync(path.join(DIR, n), "utf8");
      const header = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)?.[1] ?? "";
      const get = (key) => {
        const line = header.split(/\r?\n/).find((l) => l.trim().startsWith(`${key}:`));
        return line
          ? line
              .slice(line.indexOf(":") + 1)
              .trim()
              .replace(/^["']|["']$/g, "")
          : "";
      };
      return { name: n, category: get("category"), publishedAt: get("publishedAt") };
    })
    .filter((p) => CATEGORIES[p.category])
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, WINDOW);

  if (all.length < WINDOW) return; // Not enough published yet for the rule to mean anything.

  const counts = {};
  for (const p of all) counts[p.category] = (counts[p.category] ?? 0) + 1;

  const supporting = Object.entries(counts).filter(([c]) => CATEGORIES[c] === "supporting");
  const supportingTotal = supporting.reduce((n, [, c]) => n + c, 0);

  for (const [category, count] of supporting) {
    if (count > MAX_PER_SUPPORTING) {
      errors.push(
        `last ${WINDOW} posts: ${count} are "${category}", over the limit of ` +
          `${MAX_PER_SUPPORTING}. Publish a core-category post before another one.`,
      );
    } else if (count === MAX_PER_SUPPORTING) {
      warnings.push(
        `last ${WINDOW} posts: "${category}" is at its limit of ${MAX_PER_SUPPORTING}.`,
      );
    }
  }
  if (supportingTotal > MAX_SUPPORTING_TOTAL) {
    errors.push(
      `last ${WINDOW} posts: ${supportingTotal} are supporting categories, over the ` +
        `limit of ${MAX_SUPPORTING_TOTAL}. See content/style/editorial-charter.md.`,
    );
  }
}

checkProportion();

for (const w of warnings) console.warn(`warning  ${w}`);
for (const e of errors) console.error(`error    ${e}`);

console.log(
  `\nChecked ${files.length} post(s): ${errors.length} error(s), ${warnings.length} warning(s).`,
);
process.exit(errors.length ? 1 : 0);
