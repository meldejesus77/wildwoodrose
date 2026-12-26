# Lesson Chunk Style Guide

How to write a chunk for this app. Every new lesson and every rewrite should follow this.
References the education kit principles but is specific to this format.

---

## The Goal of a Chunk

A chunk should leave the reader with one durable mental model — not a list of facts,
but a structure they can reason from. If you can't state the mental model in one sentence,
the chunk is covering too much.

---

## 1. Open With the Problem, Not the Solution

The first paragraph of every chunk establishes *why* this concept exists.
State the concrete situation that makes the concept necessary before naming the concept.

**Pattern:**
1. Here is a real situation (concrete numbers, real stakes)
2. Here is the naive approach and why it breaks
3. Here is the insight that solves it — *then* name it

**Example (good):**
> You have 10,000 technical articles. A user types "javascript promises".
> The naive approach: scan every article. At 10M articles, that's impossible.
> The insight: flip the relationship — instead of storing what words a document contains,
> store which documents contain each word. That structure is called an **inverted index**.

**Example (bad):**
> An inverted index maps terms to document IDs. It is the core data structure in Elasticsearch.

The bad version names the solution first. The reader has no reason to care.

---

## 2. The Two-Path Contrast

When a concept is a *better way* of doing something, always present both paths explicitly.
The contrast is what makes the solution memorable.

**Format:**
- Path A: the obvious approach (and its cost)
- Path B: the smarter approach (and why it wins)

The reader should feel like they would have invented Path B themselves after seeing Path A fail.

---

## 3. One Concrete Anchor Per Chunk

Pick one specific scenario with real numbers and stick to it throughout the chunk.
Every concept introduced attaches to that same scenario.

- Use numbers that make the tradeoff vivid: "10,000 articles", "2 keywords", "under 100ms"
- Don't switch examples mid-chunk ("now imagine a different scenario...")
- The anchor from Chunk 1 can be extended in later chunks — don't replace it, build on it

---

## 4. Concept Order: C → IS → R → Ex → Diagram

Within a chunk, introduce elements in this order:

1. **C (Concept)** — the mental model, named and defined in one sentence after the problem setup
2. **IS (Interface/Structure)** — what it looks like concretely (a table, a code example, a diagram)
3. **R (Rule/Constraint)** — what governs or limits it
4. **Ex (Example)** — the concrete anchor applied to the concept
5. **Diagram** — visual follows the concept it illustrates, never precedes it
6. **G (Gotcha)** — surprises, common mistakes, or overloaded terms (use a blockquote)

Never introduce a diagram before the concept it represents.
Never state a rule before the concept it governs.

---

## 5. Name Every Overloaded Term Immediately

If a word is used with more than one meaning in the material, disambiguate it
the first time each meaning appears — not at the end, not in a footnote.

Use a table when three or more meanings exist:

| Term | What it means here |
|------|--------------------|
| ... | ... |

The search-1 lesson has three things called "index" — that table belongs in Chunk 2
when the second meaning is introduced, not held until the end.

---

## 6. Diagrams Are Illustrations, Not Introductions

A diagram should confirm and reinforce something the reader already understands in prose.
It should never be the first place a concept appears.

Diagram label rules:
- Keep node labels short (2-4 words)
- Edge labels describe the relationship or the data flowing, not the concept name
- If a node appears twice in a flow (plays two roles), use distinct names: "Coord Node" and "Coord Node (merge)"
- Avoid cycles in diagram data — use distinct node names for the same logical entity in different roles

---

## 7. Close With a Bridge

The last line of every chunk (before the quiz) should be a one-sentence bridge:
the question the *next* chunk will answer.

**Example:**
> Now that we know how a document gets stored, the question is: how does a search
> find the right documents across thousands of shards in under 100ms?

This gives the reader a reason to continue and primes their attention.

---

## 8. Quiz Questions Belong After Their Chunk

Questions appear immediately after the chunk that contains their answer — not held until the end.
This enables immediate recall while the concept is fresh.

Question types per chunk:
- **Recall** — one question per major concept introduced (C elements)
- **Application** — one question that asks the reader to trace through the mechanism (IS/Ex elements)
- **Gotcha** — one question per overloaded term or common mistake (G elements)
- **Synthesis** — cross-chunk questions go after the final chunk only

---

## 9. Length and Density

- A chunk should be readable in 3-5 minutes
- Aim for 200-400 words of prose (diagrams and tables are extra)
- If you're over 400 words, the chunk is covering two concepts — split it
- No concept should appear in two chunks; if it needs to be referenced again, link back

---

## Anti-Patterns to Avoid

| Anti-pattern | Why it fails |
|---|---|
| Jargon before mental model | Reader has nothing to attach the term to |
| Multiple unconnected examples | Fragments attention; use one anchor throughout |
| Diagram before concept | Reader doesn't know what they're looking at |
| BM25 introduced at end of query section | Should be introduced when scoring first becomes relevant |
| Passive framing ("Elasticsearch uses...") | Active framing ("When you run a search, ES...") is more direct |
| Chunk ends abruptly | Missing bridge leaves the reader without forward momentum |
