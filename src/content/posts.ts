import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { z } from "zod";

/**
 * Blog posts, read from `content/blog/*.md` at build time.
 *
 * Posts used to live as objects inside data.ts with their bodies in escaped
 * template literals, which meant only a developer could publish and a stray
 * backtick broke the build. One file per post means writing a post is writing
 * Markdown, and a bad post fails its own check instead of the whole site.
 *
 * Frontmatter is parsed here rather than with a library: the shape is small
 * and fixed, and the site already renders this Markdown dialect with its own
 * `Prose` component (see components/ui/prose.tsx).
 */

const DIR = path.join(process.cwd(), "content/blog");

export const postFrontmatter = z.object({
  title: z.string().min(1).max(120),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be lower-case words joined by hyphens"),
  category: z.string().min(1),
  tags: z.array(z.string()).default([]),
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "publishedAt must be YYYY-MM-DD"),
  updatedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  cover: z.string().min(1),
  /**
   * What the cover image shows, for a screen reader. Optional only because the
   * older posts predate it and fall back to the alt text in data.ts's media
   * map. New posts set it: it keeps a post's words and its picture in one
   * file, so publishing one never means editing TypeScript.
   */
  coverAlt: z.string().min(1).max(200).optional(),
  /** `howto` adds HowTo schema on top of Article. */
  type: z.enum(["article", "howto"]).default("article"),
  excerpt: z.string().min(1).max(300),
  /**
   * Set once a human has checked every figure in the post against a source.
   * The content check refuses to publish unverified numbers (see
   * scripts/check-posts.mjs).
   */
  verified: z.boolean().default(false),
});

export type PostFrontmatter = z.infer<typeof postFrontmatter>;
export type PostFile = PostFrontmatter & { content: string; file: string };

/** Scalar YAML: strings, quoted strings, booleans and `[a, b]` lists. */
function parseValue(raw: string): string | boolean | string[] {
  const value = raw.trim();
  if (value.startsWith("[") && value.endsWith("]")) {
    const inner = value.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(",").map((part) => String(parseValue(part)));
  }
  if (value === "true") return true;
  if (value === "false") return false;
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    try {
      return JSON.parse(value.startsWith("'") ? `"${value.slice(1, -1)}"` : value) as string;
    } catch {
      return value.slice(1, -1);
    }
  }
  return value;
}

/** Splits a `---` fenced header from the body. */
export function parsePost(source: string, file: string): PostFile {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source);
  if (!match) throw new Error(`${file}: missing --- frontmatter block`);
  const [, header, body] = match;

  const fields: Record<string, unknown> = {};
  for (const line of header!.split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const at = line.indexOf(":");
    if (at === -1) throw new Error(`${file}: cannot read frontmatter line "${line}"`);
    fields[line.slice(0, at).trim()] = parseValue(line.slice(at + 1));
  }

  const parsed = postFrontmatter.safeParse(fields);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    throw new Error(`${file}: ${problems.join("; ")}`);
  }
  const content = body!.trim();
  if (!content) throw new Error(`${file}: the post has no body`);
  return { ...parsed.data, content, file };
}

/** Every post, newest first. Throws at build time on a malformed file. */
export function readPosts(): PostFile[] {
  let names: string[];
  try {
    names = readdirSync(DIR).filter((n) => n.endsWith(".md"));
  } catch {
    return [];
  }

  const posts = names.map((name) =>
    parsePost(readFileSync(path.join(DIR, name), "utf8"), `content/blog/${name}`),
  );

  const seen = new Map<string, string>();
  for (const post of posts) {
    const clash = seen.get(post.slug);
    if (clash) throw new Error(`Duplicate slug "${post.slug}" in ${clash} and ${post.file}`);
    seen.set(post.slug, post.file);
  }

  return posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
