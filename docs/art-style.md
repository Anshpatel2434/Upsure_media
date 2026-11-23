# Upsure Media artwork style

The site's artwork is editorial paper collage: black-and-white photographic
cutouts annotated with hand-drawn marker. This file records the style precisely
enough to generate a matching image, so new pages do not drift back towards
stock illustration.

---

## Measured palette

Sampled from the supplied files, not chosen:

| | Value | Note |
|---|---|---|
| Paper background | `#f1ebe4` | Within two points of the site's own `paper-2` (`#f1eee6`), which is why the art sits on the page without a visible edge |
| Marker red | `#fc3e0f` | Vermilion, chisel-tip. The only colour in the image besides black and paper |
| Photography | Pure greyscale | High contrast, fine film grain |

Three colours total. A fourth breaks it.

## The elements

- **Subject** — a single person, photographed in black and white, cut out as if
  with scissors: a torn deckled paper edge with a thin white paper border, and a
  very soft drop shadow onto the paper.
- **Annotation** — one clear marker motif, not several. A circle, an arrow, a
  graph line, a speech bubble. Drawn confidently and slightly imperfectly, as if
  by hand over a printed photo, and allowed to overlap the cutout.
- **Emphasis ticks** — three or four short red strokes radiating from the motif.
- **Negative space** — most of the frame. The supplied files leave half to two
  thirds of the canvas empty.
- **Flat** — no perspective, no gradient, no 3-D rendering. The predecessor
  artwork was isometric 3-D rooms; this is its opposite.

## Composition

Subject to one side, annotation in the open space opposite. Keep it to **one
idea**: every supplied file has a single readable motif, which is what lets them
survive being rendered at 200–400px.

## Prompt that produced `services-hero`

Generated with a style reference attached — one of the supplied service-card
files — rather than describing the style from scratch. The reference does the
heavy lifting; the prompt sets the subject.

> Editorial paper-collage illustration on a warm cream paper background
> (#f1ebe4) with a subtle paper-tooth texture.
>
> Left third: a high-contrast black-and-white photographic portrait of a
> confident woman in her early thirties with dark curly hair loosely tied up,
> wearing a dark blazer, arms folded, looking right across the frame with a calm
> half-smile. She is cut out like a physical photograph with a torn deckled
> paper edge and a thin white paper border, pasted onto the cream background with
> a very soft drop shadow. Fine film grain in the photograph.
>
> Right two thirds: five small simple hand-drawn black marker icons scattered in
> a loose row — a paint swatch fan, a speech bubble, a small bar chart, a price
> tag, a lightbulb — drawn in thin black brush-marker outline, slightly
> imperfect and sketchy. One large rough hand-drawn circle in bright vermilion
> orange-red (#fc3e0f) chisel-tip marker lassoes all five icons together in a
> single confident stroke that overlaps them. A few short red marker emphasis
> ticks radiate outside the circle.
>
> Generous negative space. Flat two-dimensional collage, no perspective, no
> gradient. Exactly three colours: black, warm cream paper, and vermilion red.
> No text, no letters, no numbers, no logos, no watermark.

Four variations were generated and judged **at the size the slot actually
renders** (408×227 for a page hero), not at full resolution. That matters: a
composition that looks balanced at 2560px can turn to mush at 400px. The one
chosen was the only one whose lasso enclosed every icon.

## Known gap

The generated image is a **different person** from the woman in the supplied
set. A style reference carries the treatment, not the face. To keep one
recurring figure across the site, attach a character reference built from the
supplied photographs instead of, or alongside, the style reference.

Decide whether that consistency is wanted before generating more: a single
recurring face reads as a brand, several different faces read as stock.

## Importing

`node scripts/art/import-photos.mjs <key>` resizes to roughly twice the largest
rendered width, converts to WebP, writes a content-hashed filename and a blur
placeholder, and updates `src/content/media-manifest.json`. Sources live in
`New Images/`, which is gitignored — only the derived WebP belongs in the repo.
Alt text is content and lives in the `media` map in `src/content/data.ts`.
