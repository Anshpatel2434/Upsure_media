# Upsure Media house style

Every blog post is drafted and reviewed against this file. It is not a style
preference — it is the standard the review script scores against, so a change
here changes what passes.

The numbers below were measured from the seven posts already published, not
invented. Where a rule says "most", it means the measured median.

---

## 1. What this writing is for

A post exists to make one specific reader think *"these people have actually
done this"*. That is the only test. A post that is accurate, well-structured
and tells the reader nothing they could not get from any other agency's blog
has failed, however clean the prose.

The November 2026 audit's verdict on the current blog was: *"the copy is clean
and well written, but it is generic — almost any agency in India could put it
on their site."* That is the failure mode to design against.

**The question for every paragraph: could a competitor publish this sentence
unchanged?** If yes, it is filler. Cut it or replace it with something only
Upsure can say — a specific platform behaviour, a real sequence of steps, a
decision and the reason behind it.

---

## 2. Voice, in measurements

| | Target | Measured in current posts |
|---|---|---|
| Median sentence | 12–16 words | 14 |
| Longest sentence | under 40 words | 54 (too long) |
| Short sentences (under 8 words) | 15–25% | 20% |
| Median paragraph | 35–50 words | 44 |
| Second person ("you", "your") | present throughout | 36% of sentences |
| First person plural ("we", "our") | used, but less than "you" | 23% of sentences |
| **Em-dashes** | **under 8% of sentences** | **19% — far too high** |

The em-dash number matters. One sentence in five currently uses one. It is the
single most recognisable tell of machine-written English, and cutting it is the
cheapest credibility win available. Use a full stop, a colon, or brackets.

Write to the reader as "you". Talk about the agency as "we", but less often —
a post about what the reader should do beats a post about what we do.

---

## 3. Structure

- **Open with the answer.** First paragraph states the conclusion. No throat-clearing, no "in today's landscape".
- **`## ` headings carry meaning.** The measured pattern is `Topic: the clause that explains it` — "Brand strategy: deciding what you are before deciding what you look like". A heading that reads "Introduction" or "Conclusion" is wasted.
- **One idea per paragraph**, 35–50 words.
- **Close with a next step**, not a summary of what was just said.
- **700 words minimum.** Under that there is no room for specifics, and the check will reject it.
- **Two internal links minimum**, to the service or industry pages the post actually relates to.

---

## 4. Claims and numbers

This is the rule that matters most, and the one with history behind it. Three
invented figures reached the live site before anyone noticed: "reply rates
roughly doubled", "8–15 hours per person", "a 6-hour reporting task down to 6
minutes". None could be traced to a client or a source.

- **Every figure needs a source you could show a client.** Client data with permission, a named public report, or the platform's own documentation.
- A post carrying any figure must set `verified: true` in its frontmatter. The check refuses to publish otherwise.
- **No invented client anecdotes.** "One client's win-back flow…" is not usable unless that client exists and has agreed.
- Where a real number is not available, write the mechanism instead of a fake measurement. "Fewer manual steps between a lead arriving and a reply" beats a made-up percentage.
- **Never name a client** the agency cannot evidence a relationship with.

---

## 5. Words and constructions to avoid

Cut on sight:

> in today's fast-paced landscape · delve · unlock · elevate · seamless ·
> robust · game-changer · leverage (as a verb) · navigate the · ever-evolving ·
> at the end of the day · it's not just X, it's Y · take your X to the next
> level · dive deep · a testament to · when it comes to · in order to ·
> crucial · pivotal · revolutionise · supercharge · best-in-class

Also avoid:

- **The rule of three as a reflex.** "Strategy, creative and growth" in every other sentence reads as a tic.
- **Hedges that say nothing.** "Arguably", "it could be said", "many would agree".
- **Rhetorical question openers.** "Ever wondered why…?"
- **Sentences that only restate the heading.**
- **Service names that no longer exist.** The ten current services are in `src/content/data.ts`; "Growth marketing", "Applied AI", "Design Services" and "Consulting & Advisory" are retired.

---

## 6. Spelling and formatting

- **British English**: optimise, organisation, programme, analyse, behaviour.
- **₹ with Indian numbering**: ₹2 lakh, ₹1.5 crore. Not "200,000 INR".
- **Dates**: 8 Nov 2026.
- **Platform names as they write them**: Blinkit, Zepto, Instamart, Meta, Google, Flipkart, Nykaa, Myntra.
- **Sentence case for headings**, not Title Case.
- Markdown only: `##`, `###`, `-` lists, `1.` lists, `>` quotes, `**bold**`, `[text](/link)`. No HTML, no images in the body.

---

## 7. What a good paragraph looks like

From the quick-commerce post — specific, sequenced, no filler:

> To launch a D2C brand on Blinkit, Zepto and Instamart, get your catalogue,
> pricing and compliance documents ready, apply through each platform's seller
> process, and launch one or two cities first. Win availability and ratings
> there, then expand city by city.

Why it works: it answers the question in the first sentence, names the actual
platforms, gives a real order of operations, and commits to a position (start
narrow) rather than hedging.

Against a weaker one, from the same body of work:

> We run growth programmes for brands every day with AI woven through the
> stack, so consider this a field report.

Why it is weak: "woven through the stack" is decoration, "every day" is
unverifiable, and any agency could write the sentence.
