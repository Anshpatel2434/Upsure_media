/**
 * Editorial review for a blog post: scores a draft against the house style and
 * says what to fix.
 *
 *   npm run review:post -- content/blog/2026-12-01-my-post.md
 *   npm run review:post -- content/blog/*.md
 *
 * This is the judgement half of the pipeline. scripts/check-posts.mjs catches
 * what a regex can catch — word count, headings, unsourced figures. This
 * catches what it cannot: whether the post says anything only Upsure could
 * say, or whether it is competent filler.
 *
 * Needs a credential: ANTHROPIC_API_KEY, or `ant auth login`. Without one it
 * exits 0 with a notice rather than failing a build.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-5-5";
/** Below this, the draft goes back to the writer. */
const PASS_MARK = 70;
const STYLE_GUIDE = path.join(process.cwd(), "content/style/house-style.md");

export const DIMENSIONS = {
  specificity:
    "Could a competing agency publish this unchanged? Score low when the post " +
    "is accurate but generic, high when it names real platforms, sequences, " +
    "numbers, trade-offs or decisions that only this agency would know.",
  evidence:
    "Is every claim something a client could check? Score low for invented " +
    "anecdotes, unsourced figures, or vague superlatives; high when claims are " +
    "sourced, mechanical, or honestly hedged.",
  voice:
    "Does it match the house style — sentence length, second person, few " +
    "em-dashes, no banned phrases, British spelling, sentence-case headings?",
  usefulness:
    "Would the target reader act differently after reading it? Score low for " +
    "restatement of common knowledge, high for a usable sequence or decision rule.",
  structure:
    "Does it open with the answer, use meaningful headings, keep paragraphs " +
    "tight, and close with a next step?",
};

export const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["overall", "verdict", "summary", "scores", "findings", "strongest_line"],
  properties: {
    overall: { type: "integer", minimum: 0, maximum: 100 },
    verdict: { type: "string", enum: ["publish", "revise", "rewrite"] },
    summary: { type: "string", description: "Two sentences, plain English." },
    scores: {
      type: "object",
      additionalProperties: false,
      required: Object.keys(DIMENSIONS),
      properties: Object.fromEntries(
        Object.keys(DIMENSIONS).map((k) => [
          k,
          {
            type: "object",
            additionalProperties: false,
            required: ["score", "reason"],
            properties: {
              score: { type: "integer", minimum: 0, maximum: 100 },
              reason: { type: "string" },
            },
          },
        ]),
      ),
    },
    findings: {
      type: "array",
      maxItems: 12,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["severity", "quote", "problem", "fix"],
        properties: {
          severity: { type: "string", enum: ["blocker", "major", "minor"] },
          quote: { type: "string", description: "The exact sentence, copied from the draft." },
          problem: { type: "string" },
          fix: { type: "string", description: "A concrete rewrite or cut, not advice." },
        },
      },
    },
    strongest_line: {
      type: "string",
      description: "The one sentence most worth keeping, quoted exactly.",
    },
  },
};

const SYSTEM = `You are the editor for Upsure Media, a brand and growth agency in Ahmedabad working with D2C and B2B brands in India.

You review drafts before publication. You are the last reader before a prospective client, and that client is sceptical: they have read a hundred agency blogs that said nothing.

Judge against the house style below, which is the agency's own standard.

Be exacting about two things above all:

1. Generic writing. "Clean, well written and could have come from any agency" is a failing post, not a passing one. Say so plainly when it happens.
2. Unverifiable claims. This blog has published invented client results before. Any figure, any "one client..." anecdote, any outcome with no source is a blocker, however plausible it sounds.

Quote exactly from the draft — never paraphrase a quote. Every finding needs a fix the writer can apply, not a direction to think about. Praise only what is genuinely good; an inflated score is worse than a harsh one, because it ships the post.`;

function readStyleGuide() {
  try {
    return readFileSync(STYLE_GUIDE, "utf8");
  } catch {
    console.error(`Could not read ${STYLE_GUIDE} — the review needs the house style.`);
    process.exit(1);
  }
}

export function splitPost(file) {
  const source = readFileSync(file, "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source);
  if (!match) throw new Error(`${file}: missing --- frontmatter block`);
  return { frontmatter: match[1], body: match[2].trim() };
}

const bar = (n) => "█".repeat(Math.round(n / 10)).padEnd(10, "·");
const COLOUR = { blocker: "\u001b[31m", major: "\u001b[33m", minor: "\u001b[90m" };
const RESET = "\u001b[0m";

export function report(file, result) {
  console.log(`\n${"─".repeat(72)}\n${file}\n${"─".repeat(72)}`);
  console.log(`  ${bar(result.overall)}  ${result.overall}/100   ${result.verdict.toUpperCase()}`);
  console.log(`\n  ${result.summary}\n`);

  for (const [name, { score, reason }] of Object.entries(result.scores)) {
    console.log(`  ${bar(score)} ${String(score).padStart(3)}  ${name}`);
    console.log(`              ${reason}`);
  }

  if (result.findings.length) {
    console.log(`\n  Findings\n`);
    for (const f of result.findings) {
      console.log(`  ${COLOUR[f.severity] ?? ""}[${f.severity}]${RESET} "${f.quote}"`);
      console.log(`      ${f.problem}`);
      console.log(`      → ${f.fix}\n`);
    }
  }
  if (result.strongest_line) console.log(`  Keep: "${result.strongest_line}"\n`);
}

async function review(client, styleGuide, file) {
  const { frontmatter, body } = splitPost(file);

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 16000,
    system: [
      // The guide and the rubric are identical on every call, so cache them and
      // pay full price only for the draft itself.
      { type: "text", text: SYSTEM },
      { type: "text", text: `# House style\n\n${styleGuide}` },
      {
        type: "text",
        text:
          `# Scoring dimensions\n\n` +
          Object.entries(DIMENSIONS)
            .map(([k, v]) => `## ${k}\n${v}`)
            .join("\n\n"),
        cache_control: { type: "ephemeral" },
      },
    ],
    output_config: { effort: "high", format: { type: "json_schema", schema: SCHEMA } },
    messages: [
      {
        role: "user",
        content: `Review this draft.\n\nFrontmatter:\n${frontmatter}\n\nBody:\n\n${body}`,
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new Error(`the model declined to review this draft (${response.stop_details?.category})`);
  }
  const text = response.content.find((b) => b.type === "text")?.text ?? "";
  return JSON.parse(text);
}

// Importable for tests; the CLI runs only when this file is the entry point.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}

async function main() {
  const files = process.argv.slice(2).filter((a) => a.endsWith(".md"));
  if (!files.length) {
    console.error("Usage: npm run review:post -- content/blog/<post>.md");
    process.exit(1);
  }

  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    console.warn(
      "\nNo Anthropic credential found, so the editorial review was skipped.\n" +
        "Set ANTHROPIC_API_KEY, or run `ant auth login`, to enable it.\n" +
        "The mechanical checks in `npm run check:posts` still ran.\n",
    );
    process.exit(0);
  }

  const client = new Anthropic();
  const styleGuide = readStyleGuide();
  let failed = 0;

  for (const file of files) {
    try {
      const result = await review(client, styleGuide, file);
      report(file, result);
      const blockers = result.findings.filter((f) => f.severity === "blocker").length;
      if (result.overall < PASS_MARK || blockers) failed++;
    } catch (error) {
      if (error instanceof Anthropic.RateLimitError) {
        console.error(`${file}: rate limited — try again shortly.`);
      } else if (error instanceof Anthropic.AuthenticationError) {
        console.error(`${file}: the Anthropic credential was rejected.`);
      } else if (error instanceof Anthropic.APIError) {
        console.error(`${file}: API error ${error.status} — ${error.message}`);
      } else {
        console.error(`${file}: ${error.message}`);
      }
      failed++;
    }
  }

  console.log(
    failed
      ? `\n${failed} of ${files.length} draft(s) need work before publishing.\n`
      : `\nAll ${files.length} draft(s) cleared the ${PASS_MARK}/100 mark.\n`,
  );
  process.exit(failed ? 1 : 0);
}
