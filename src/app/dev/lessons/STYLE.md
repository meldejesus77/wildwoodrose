# Lesson Chunk Style Guide

How to write a chunk for this app. Every new lesson and every rewrite should follow this.
References the education kit principles but is specific to this format.

---

## The Goal of a Chunk

A chunk leaves the reader with one durable mental model — not a list of facts,
but a structure they can reason from. If you can't state the mental model in one sentence,
the chunk is covering too much.

---

## 0. Sentence-Level Style (Most Important Rule)

Every sentence is a single proposition. A proposition is one of:
- A definition: "X is Y"
- A cause-effect: "X causes Y" / "X makes Y possible"
- A process step: "X happens, then Y happens"
- A contrast: "X does A; Y does B"
- A consequence: "therefore X" / "this means Y"

**One proposition per sentence. No exceptions.**

Sentences chain using the **known-new principle**: each sentence opens with
something the reader already holds from the previous sentence, then adds
exactly one new thing. The new thing becomes the known thing for the next sentence.

**Format: short lists, no paragraphs of prose.**
- **Numbered list** — only for a sequence, where order matters (setup steps, a process).
- **Bullets** — for facts about one thing, placed directly under the thing they describe.
- Start numbering again at 1 in each new section. Don't number facts across the whole chunk,
  and don't refer back to a line by its number.

**Example (correct style):**
```
1. We have 10,000 documents.
2. A user searches these documents for 2 keywords: "javascript" and "promises".
3. There are two ways to find the matching documents:

**Option A: Scan all 10,000 documents for those 2 words.**

- This is inefficient: every search reads all 10,000 documents.

**Option B: Keep a map of keywords → documents, then query the map.**

- This is efficient: we look up only the 2 keywords.
- Each keyword points to the list of documents that contain it.
- This kind of map is called an inverted index.
```

**Example (wrong style):**
```
Imagine you have 10,000 technical articles. A user types "javascript promises"
and you need to return the most relevant results in under 100ms. The naive approach
is to scan every article, but at 10 million articles this becomes impossible...
```

What's wrong: narration ("imagine"), subordinate clauses doing multiple jobs,
no known-new chain, no numbered propositions.

**No decorative prose.** No "imagine", no "the insight that makes X fast is",
no "it turns out that". State the fact directly.

---

## 1. Open With the Problem, Not the Solution

The first proposition of every chunk is the situation.
The concept is named only after the reader understands why it's needed.

**Pattern:**
1. Situation (concrete numbers)
2. Naive approach
3. Its cost / failure mode
4. Better approach
5. Name the better approach

**Example (bad):**
> An inverted index maps terms to document IDs. It is the core data structure in Elasticsearch.

The bad version names the solution first. The reader has no reason to care.

---

## 2. The Two-Path Contrast

When a concept is a *better way* of doing something, always present both paths explicitly.
The contrast is what makes the solution memorable.

**Format: finish one path before starting the next.**
- Path A: the obvious approach, then its verdict and cost directly underneath
- Path B: the smarter approach, then its verdict, why it wins, how it works, and its name

State each path **once**. Don't list both paths and then return to them for their costs:
the reader has to hold both in mind, look back, and read each one twice.

**Before (redundant — each path appears twice):**
```
Option A: Scan all documents.
Option B: Keep a map, then query the map.
4. Option A cost: ...
5. Option B cost: ...
6. That map is called an inverted index.
```

**After (each path is complete in one place):**
```
Option A: Scan all documents.
- Inefficient, because...
Option B: Keep a map, then query the map.
- Efficient, because...
- How it works...
- Its name...
```

**Lead with the verdict, then the reason.** Write "This is inefficient: every search reads
all 10,000 documents", not "Option A cost: proportional to document count".
Plain words come first; add O(n) notation only if the chunk needs it.

**Explain, then name, then contrast.** Say how the better path works, give its name, define it
in one sentence, then compare it with what the reader already knows
("this is the reverse of a typical store, which lists each document with its words").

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

In search-1, "index" gets its second meaning in Chunk 2, so the table opens that chunk.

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

**Pick the visual by what it shows:**

| To show | Use |
|---|---|
| Data (a map, a document, a result) | A plain code block with the real data |
| What sits inside what (node, shard, documents) | A tree in a code block |
| Something moving through steps | A `diagram`, or a short trace in a code block |

- An arrow diagram of data suggests a route: `index → Doc 42 → javascript` reads as if you reach a word through a document.
- Use results from a real run where you can, and say so.

---

## 6a. Lessons From Mel's Read-Through (2026-12-31)

- Introduce a named example before using it: say what `articles` is before writing `POST /articles`.
- When a new chunk changes an earlier picture, say so directly ("What happened to the one big map?").
- Settle an overloaded word at the start of the chunk that adds the second meaning, not at the end.
- Leave out terms the reader doesn't need yet (Lucene index).
- Say whether a thing is data, a program or a machine.
- End a session with what the reader would type to do it.
- Explain every number shown. If two results look inconsistent, the reader will notice.
- Say what is left out of a picture (copies, extra settings) when it matters later.
- An example request must do what its label says.
- Before publishing, have a reader who hasn't seen the drafting conversation review it (`/chunk-reviewer`), and put the answers in the chunk.
- Plan where lessons are going in `src/lib/devPath.ts` before writing the next one.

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
| Listing both options, then returning to them for costs | Every option is read twice; keep each verdict under its option |
| Cost before verdict ("proportional to document count") | Reader must work out whether that is good or bad |
| Vague links ("that map", "see line 5") | Reader has to look back; repeat the noun instead |
| One numbered list running through the whole chunk | Implies a sequence where there is none |
| Jargon before mental model | Reader has nothing to attach the term to |
| Multiple unconnected examples | Fragments attention; use one anchor throughout |
| Diagram before concept | Reader doesn't know what they're looking at |
| BM25 introduced at end of query section | Should be introduced when scoring first becomes relevant |
| Passive framing ("Elasticsearch uses...") | Active framing ("When you run a search, ES...") is more direct |
| Chunk ends abruptly | Missing bridge leaves the reader without forward momentum |
