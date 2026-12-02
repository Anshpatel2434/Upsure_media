/**
 * Editorial review for a blog post: scores a draft against the house style and
 * the editorial charter, and says what to fix.
 *
 *   npm run review:post -- content/blog/2026-12-01-my-post.md
 *   npm run review:post -- content/blog/*.md
 *
 * This is the judgement half of the pipeline. scripts/check-posts.mjs catches
 * what a regex can catch — word count, headings, category, unsourced figures.
 * This catches what it cannot: whether the post is written for the reader in
 * the charter, and whether it says anything only Upsure could say.
 *
 * It needs no API key. It shells out to the Claude Code CLI, which
 * authenticates with whatever account is already logged in there. Without a
 * logged-in CLI it exits 0 with a notice rather than failing a build, so a
 * machine that cannot review is never a machine that cannot merge.
 *
 * The rubric itself is not in this file. It lives in
 * content/style/review-rubric.md, because the scheduled writing agent reads the
 * same rubric to review its own draft before opening a pull request, and two
 * copies of a standard become two different standards.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MODEL = "claude-opus-5-5";
const PASS_MARK = 80;
const AUDIENCE_FLOOR = 70;

const DOCS = {
  rubric: "content/style/review-rubric.md",
  style: "content/style/house-style.md",
  charter: "content/style/editorial-charter.md",
};

/** Tools the reviewer has no use for. Fewer tools, less to go wrong. */
const NO_TOOLS = [
  "Bash",
  "Edit",
  "Write",
  "Glob",
  "Grep",
  "WebSearch",
  "WebFetch",
  "Task",
  "Agent",
  "Skill",
  "TodoWrite",
  "NotebookEdit",
].join(",");

function readDoc(key) {
  try {
    return readFileSync(path.join(process.cwd(), DOCS[key]), "utf8");
  } catch {
    console.error(`Could not read ${DOCS[key]} — the review needs it.`);
    process.exit(1);
  }
}

export function splitPost(file) {
  const source = readFileSync(file, "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source);
  if (!match) throw new Error(`${file}: missing --- frontmatter block`);
  return { frontmatter: match[1], body: match[2].trim() };
}

/** Run the Claude Code CLI in print mode and hand back what it said. */
function runClaude(prompt) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "claude",
      [
        "-p",
        "--output-format",
        "json",
        "--model",
        MODEL,
        "--disable-slash-commands",
        "--disallowed-tools",
        NO_TOOLS,
        "--exclude-dynamic-system-prompt-sections",
      ],
      { stdio: ["pipe", "pipe", "pipe"], shell: process.platform === "win32" },
    );

    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) =>
      reject(
        new Error(
          e.code === "ENOENT"
            ? "the `claude` command was not found on PATH"
            : `could not start the Claude CLI: ${e.message}`,
        ),
      ),
    );
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(err.trim() || `Claude CLI exited ${code}`));
      resolve(out);
    });

    child.stdin.write(prompt);
    child.stdin.end();
  });
}

/**
 * The CLI wraps the reply in its own JSON envelope, and the model may wrap its
 * JSON in a fence inside that. Peel both.
 */
function parseResult(raw) {
  let envelope;
  try {
    envelope = JSON.parse(raw);
  } catch {
    throw new Error(`the Claude CLI did not return JSON:\n${raw.slice(0, 400)}`);
  }
  const text = String(envelope.result ?? "").trim();
  if (/^not logged in/i.test(text)) throw new Error("NOT_LOGGED_IN");

  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  const body = (fenced ? fenced[1] : text).trim();
  try {
    return JSON.parse(body);
  } catch {
    throw new Error(`the reviewer did not return the rubric's JSON:\n${body.slice(0, 400)}`);
  }
}

const bar = (n) => "█".repeat(Math.round(n / 10)).padEnd(10, "·");
const COLOUR = { blocker: "\u001b[31m", major: "\u001b[33m", minor: "\u001b[90m" };
const RESET = "\u001b[0m";

export function report(file, result) {
  console.log(`\n${"─".repeat(72)}\n${file}\n${"─".repeat(72)}`);
  console.log(`  ${bar(result.overall)}  ${result.overall}/100   ${result.verdict.toUpperCase()}`);
  console.log(`\n  ${result.summary}\n`);

  for (const [name, { score, reason }] of Object.entries(result.scores ?? {})) {
    const flag = name === "audience_fit" && score < AUDIENCE_FLOOR ? "  ← blocking" : "";
    console.log(`  ${bar(score)} ${String(score).padStart(3)}  ${name}${flag}`);
    console.log(`              ${reason}`);
  }

  if (result.findings?.length) {
    console.log(`\n  Findings\n`);
    for (const f of result.findings) {
      console.log(`  ${COLOUR[f.severity] ?? ""}[${f.severity}]${RESET} "${f.quote}"`);
      console.log(`      ${f.problem}`);
      console.log(`      → ${f.fix}\n`);
    }
  }
  if (result.strongest_line) console.log(`  Keep: "${result.strongest_line}"\n`);
}

/** True when the post clears the bar in the rubric. */
export function passes(result) {
  return (
    result.verdict === "publish" &&
    result.overall >= PASS_MARK &&
    (result.scores?.audience_fit?.score ?? 0) >= AUDIENCE_FLOOR
  );
}

function buildPrompt({ rubric, style, charter }, file, frontmatter, body) {
  return [
    "You are the editor for Upsure Media, a brand and growth agency in Ahmedabad",
    "working with D2C and B2B brands in India. Review the draft below against the",
    "rubric, the charter and the house style, and return only the JSON the rubric",
    "specifies — no preamble, no fence, no commentary.",
    "",
    "Be exacting about three things above all:",
    "",
    "1. Audience fit. A post about the agency, or about technology as a subject,",
    "   fails however well written it is. This is a blocking dimension.",
    "2. Generic writing. 'Clean and could have come from any agency' is a failing",
    "   post, not a passing one. Say so plainly.",
    "3. Unverifiable claims. This blog has published invented client results",
    "   before. Any figure, any 'one client...' anecdote, any outcome with no",
    "   source is a blocker, however plausible it sounds.",
    "",
    "Quote exactly from the draft — never paraphrase a quote. Every finding needs",
    "a fix the writer can apply, not a direction to think about.",
    "",
    `# Rubric\n\n${rubric}`,
    `# Editorial charter\n\n${charter}`,
    `# House style\n\n${style}`,
    `# The draft: ${file}`,
    `\nFrontmatter:\n${frontmatter}`,
    `\nBody:\n\n${body}`,
  ].join("\n");
}

async function main() {
  const files = process.argv.slice(2).filter((a) => a.endsWith(".md"));
  if (!files.length) {
    console.error("Usage: npm run review:post -- content/blog/<post>.md");
    process.exit(1);
  }

  const docs = { rubric: readDoc("rubric"), style: readDoc("style"), charter: readDoc("charter") };
  let failed = 0;

  for (const file of files) {
    try {
      const { frontmatter, body } = splitPost(file);
      const raw = await runClaude(buildPrompt(docs, file, frontmatter, body));
      const result = parseResult(raw);
      report(file, result);
      if (!passes(result)) failed += 1;
    } catch (error) {
      if (error.message === "NOT_LOGGED_IN" || /not found on PATH/.test(error.message)) {
        console.warn(
          `\nThe editorial review was skipped: ${
            error.message === "NOT_LOGGED_IN"
              ? "the Claude CLI is not logged in"
              : "the Claude CLI is not installed"
          }.\n` +
            "Install Claude Code and sign in to enable it. No API key is needed.\n" +
            "The mechanical checks in `npm run check:posts` are unaffected.\n",
        );
        process.exit(0);
      }
      console.error(`\n${file}: ${error.message}`);
      failed += 1;
    }
  }

  console.log(
    failed
      ? `\n${failed} of ${files.length} post(s) did not reach ${PASS_MARK}/100. See the findings above.`
      : `\nAll ${files.length} post(s) cleared ${PASS_MARK}/100.`,
  );
  process.exit(failed ? 1 : 0);
}

// Importable for tests; the CLI runs only when this file is the entry point.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
