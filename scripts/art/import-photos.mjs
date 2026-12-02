/**
 * Imports supplied artwork (PNG/JPG) into public/images/demo as sized WebP and
 * records it in src/content/media-manifest.json.
 *
 *   node scripts/art/import-photos.mjs                     import everything in MAP
 *   node scripts/art/import-photos.mjs hero-1              only these keys
 *   node scripts/art/import-photos.mjs post-x ./cover.png  a key not in MAP
 *
 * The third form is what the scheduled blog agent uses: it generates a cover,
 * saves it anywhere, and imports it under a new key without editing this file.
 * Pass `--bucket insight` to pick a size; blog covers default to `insight`.
 *
 * This is the only artwork pipeline. An earlier one rendered illustrated
 * isometric scenes from SVG; it was deleted once every image on the site was a
 * paper collage, because re-running it would have put the old style back.
 * Recover it from git history if that style is ever wanted again.
 *
 * Source files are multi-megabyte PNGs. Nothing of that size should reach the
 * site, so each one is resized to roughly twice its largest rendered width and
 * re-encoded as WebP.
 */
import { createHash } from "node:crypto";
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outDir = path.join(root, "public/images/demo");
const manifestPath = path.join(root, "src/content/media-manifest.json");
const SRC = path.join(root, "New Images");

/** Widest the image is ever rendered, doubled for high-density screens. */
const WIDTH = { hero: 640, pageHero: 960, service: 1280, insight: 1344 };

/**
 * media key -> [source file, size bucket].
 *
 * The mapping is by subject: the ring light goes to influencer marketing, the
 * magnifying glass to SEO, the stopwatch to quick commerce, and so on.
 */
const MAP = {
  // Hero collage. The two drawn to sit "inside a headline" take the two chips
  // set among the display lines; the laptop scene is the wider one by the CTAs.
  "hero-1": [
    "Hero Image/magnific_this-image-appears-very-small-inside-a-headline_JNET7HDOq4.png",
    "hero",
  ],
  "hero-2": [
    "Hero Image/magnific_this-image-appears-very-small-inside-a-headline_P3FDyv242C.png",
    "hero",
  ],
  "hero-3": [
    "Hero Image/magnific_rough-black-marker-circle-around-that-object_Bh61X9zoQR.png",
    "hero",
  ],

  // Service cards.
  "svc-brand-consulting": [
    "Service Card/magnific_dotted-handdrawn-route-line-in-black-marker_KLe6Kvnkqp.png",
    "service",
  ],
  "svc-branding": [
    "Service Card/magnific_add-handdrawn-crop-marks-at-the-four-corners_s7tGsScl8e.png",
    "service",
  ],
  "svc-personal-branding": ["Service Card/magnific_if-it-shows-a-person_cpUEcXQ0eP.png", "service"],
  "svc-pr": ["Service Card/magnific_handdrawn-soundwave-lines_79C07GUJAL.png", "service"],
  "svc-social": [
    "Service Card/magnific_two-empty-handdrawn-speech-bubbles_79C07MNJAL.png",
    "service",
  ],
  "svc-influencer": [
    "Service Card/magnific_handdrawn-ringlight-circle-in-black-marker_cpUEc1y0eP.png",
    "service",
  ],
  "svc-performance": [
    "Service Card/magnific_handdrawn-rising-line-graph_SyvYSh5Ub8.png",
    "service",
  ],
  "svc-seo": [
    "Service Card/magnific_large-handdrawn-magnifyingglass-outline_5jpNbv9Kxe.png",
    "service",
  ],
  "svc-ecommerce": ["Service Card/magnific_image-size-1600-x-1200-px_cpUEcOz0eP.png", "service"],
  "svc-ai": [
    "Service Card/magnific_thin-dotted-lines-and-small-handdrawn-nodes_3zkoi9OREY.png",
    "service",
  ],

  // Page heroes. Generated to match the supplied style rather than supplied;
  // see docs/art-style.md for the prompt and the palette it was matched to.
  "services-hero": ["Generated/services-hero-ten-services-one-team.png", "pageHero"],
  "about-1": ["Generated/about-hero-two-of-the-team.png", "pageHero"],
  "culture-hero": ["Generated/culture-hero-two-people-connected.png", "pageHero"],
  "ind-d2c": ["Generated/industry-d2c-products-to-cart.png", "pageHero"],
  "ind-b2b": ["Generated/industry-b2b-tick-and-rising-line.png", "pageHero"],

  // Insight covers, matched to the four posts the home carousel shows.
  "post-1": [
    "Insight Thumbnail/magnific__image-size-1600-x-900-px-169-landscape-use-the-att__76279.png",
    "insight",
  ],
  "post-6": [
    "Insight Thumbnail/magnific__image-size-1600-x-900-px-169-landscape-use-the-att__76280.png",
    "insight",
  ],
  "post-geo": [
    "Insight Thumbnail/magnific__image-size-1600-x-900-px-169-landscape-use-the-att__76281.png",
    "insight",
  ],
  "post-qc": [
    "Insight Thumbnail/magnific__image-size-1600-x-900-px-169-landscape-use-the-att__76282.png",
    "insight",
  ],
  "faq-chat": ["Generated/post-chatbots-question-mark.png", "insight"],
  "post-7": ["Generated/post-inside-upsure-desk.png", "insight"],
};

async function importOne(key, [file, bucket]) {
  // A MAP entry is relative to New Images/; an explicit path from the command
  // line is used as given, so a generated cover can live anywhere.
  const from = path.isAbsolute(file) || file.startsWith(".") ? file : path.join(SRC, file);
  const source = await readFile(from);
  const resized = sharp(source).resize({ width: WIDTH[bucket], withoutEnlargement: true });
  const webp = await resized.clone().webp({ quality: 82, effort: 6 }).toBuffer();
  const { width, height } = await sharp(webp).metadata();

  const name = `${key}-${createHash("sha1").update(webp).digest("hex").slice(0, 8)}.webp`;
  const stale = new RegExp(`^${key}(-[0-9a-f]{8})?\\.webp$`);
  for (const f of await readdir(outDir)) if (stale.test(f)) await rm(path.join(outDir, f));
  await writeFile(path.join(outDir, name), webp);

  const blur = await sharp(source).resize(16).webp({ quality: 40 }).toBuffer();
  return {
    entry: {
      file: `/images/demo/${name}`,
      width,
      height,
      blur: `data:image/webp;base64,${blur.toString("base64")}`,
    },
    from: source.length,
    to: webp.length,
  };
}

const argv = process.argv.slice(2);
const bucketFlag = argv.indexOf("--bucket");
const bucket = bucketFlag === -1 ? "insight" : argv[bucketFlag + 1];
const positional = argv.filter(
  (a, i) =>
    !a.startsWith("--") && (bucketFlag === -1 || (i !== bucketFlag && i !== bucketFlag + 1)),
);

/**
 * `<key> <path>` imports a one-off file under a new key. Anything else is a
 * list of keys already in MAP, or nothing, which means all of them.
 */
const adhoc = positional.length === 2 && /[/\\.]/.test(positional[1]) ? positional[1] : undefined;
const keys = adhoc ? [positional[0]] : positional.length ? positional : Object.keys(MAP);
if (adhoc) {
  if (!WIDTH[bucket]) {
    console.error(`Unknown bucket "${bucket}". Known: ${Object.keys(WIDTH).join(", ")}`);
    process.exit(1);
  }
  MAP[positional[0]] = [adhoc, bucket];
}

const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

let before = 0;
let after = 0;
for (const key of keys) {
  if (!MAP[key]) {
    console.error(`Unknown key "${key}". Known keys: ${Object.keys(MAP).join(", ")}`);
    process.exit(1);
  }
  const { entry, from, to } = await importOne(key, MAP[key]);
  manifest[key] = entry;
  before += from;
  after += to;
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  console.log(`  ${key.padEnd(22)} ${entry.width}x${entry.height}  ${kb(from)} -> ${kb(to)}`);
}

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  `\nImported ${keys.length} image(s): ${Math.round(before / 1024 / 1024)} MB -> ${Math.round(after / 1024)} KB.`,
);
