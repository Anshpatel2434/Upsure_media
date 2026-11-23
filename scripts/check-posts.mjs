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

const errors = [];
const warnings = [];
const add = (list, file, message) => list.push(`${file}: ${message}`);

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

for (const w of warnings) console.warn(`warning  ${w}`);
for (const e of errors) console.error(`error    ${e}`);

console.log(
  `\nChecked ${files.length} post(s): ${errors.length} error(s), ${warnings.length} warning(s).`,
);
process.exit(errors.length ? 1 : 0);
