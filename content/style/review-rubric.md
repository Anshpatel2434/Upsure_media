# Editorial review rubric

What a draft is scored against before it is published. Three different readers
use this one file:

1. **The scheduled writing agent** reviews its own draft against it before
   opening a pull request. It is Claude, so it reads this directly — no API
   call and no credential.
2. **A person at a terminal** runs `npm run review:post -- <file>`, which pipes
   this rubric and the draft through the local Claude Code CLI.
3. **A person reading a pull request** uses it as the checklist.

CI does not run this. GitHub Actions has no Claude session, so it runs only the
mechanical gate in `scripts/check-posts.mjs`.

Source documents: [house-style.md](house-style.md) for voice,
[editorial-charter.md](editorial-charter.md) for audience and topic.

---

## Dimensions

Each is scored 0–100 with a one-sentence reason.

### audience_fit — **blocking**

Is this written for the reader in the charter, and does it pass the Monday
test? Score low when the post is about the agency, about technology as a
subject, or interesting without being usable. Score high when a D2C founder
would act on it this week.

**Below 70 is an automatic `rewrite` verdict regardless of every other score.**
This is the dimension the blog was missing, and the reason three posts about AI
tooling reached a site that sells brand growth to consumer brands.

### specificity

Could a competing agency publish this unchanged? Score low when the post is
accurate but generic, high when it names real platforms, sequences, numbers,
trade-offs or decisions that only this agency would know.

### evidence

Is every claim something a client could check? Score low for invented
anecdotes, unsourced figures, or vague superlatives; high when claims are
sourced, mechanical, or honestly hedged.

### voice

Does it match the house style — sentence length, second person, few em-dashes,
no banned phrases, British spelling, sentence-case headings?

### usefulness

Would the target reader act differently after reading it? Score low for
restatement of common knowledge, high for a usable sequence or decision rule.

### structure

Does it open with the answer, use meaningful headings, keep paragraphs tight,
and close with a next step?

---

## Verdicts

| Verdict | When |
|---|---|
| `publish` | Overall ≥ 80, `audience_fit` ≥ 70, and no blocker findings |
| `revise` | Overall 60–79, or any major finding, with `audience_fit` ≥ 70 |
| `rewrite` | Overall < 60, **or `audience_fit` < 70**, or any blocker finding |

The scheduled agent revises and re-reviews until it reaches `publish`, up to
three rounds. If it still cannot, it opens the pull request anyway with the
review pasted into the description and the verdict in the title, so a person
sees the failure rather than silence.

---

## Findings

Up to twelve, each with:

- **severity** — `blocker`, `major` or `minor`
- **quote** — the exact sentence, copied from the draft
- **problem** — what is wrong with it
- **fix** — a concrete rewrite or cut, not advice

A finding that says "consider tightening this" is not a finding. Write the
replacement sentence.

---

## Output shape

Return one JSON object and nothing else:

```json
{
  "overall": 0,
  "verdict": "publish | revise | rewrite",
  "summary": "Two sentences, plain English.",
  "scores": {
    "audience_fit": { "score": 0, "reason": "" },
    "specificity": { "score": 0, "reason": "" },
    "evidence": { "score": 0, "reason": "" },
    "voice": { "score": 0, "reason": "" },
    "usefulness": { "score": 0, "reason": "" },
    "structure": { "score": 0, "reason": "" }
  },
  "findings": [
    { "severity": "major", "quote": "", "problem": "", "fix": "" }
  ],
  "strongest_line": "The one sentence most worth keeping, quoted exactly."
}
```
