---
title: "Search — Session 1"
topic: "Elasticsearch / Search"
order: 1
chunks: 3
source: "2.data-layer/elasticsearch/01-how-search-works.md"
---

## Chunk 1 — The Core Problem: Finding Words Fast

You have 10,000 technical articles. A user types **"javascript promises"**. You need results in under 100ms.

There are two ways to do this:

**Option A — Scan every document.** Open each article, check whether "javascript" and "promises" appear, count occurrences, rank. This works at 10,000 articles. At 10 million it takes minutes. It doesn't scale.

**Option B — Keep a map.** Before any search runs, build a lookup table: for every word that appears in any document, record which documents contain it. At search time, look up "javascript" in the map, look up "promises" in the map, intersect the two lists. Two lookups regardless of how many documents exist.

That map is called an **inverted index**.

```diagram
Inverted Index → javascript: [Doc 42, Doc 87, Doc 203]
Inverted Index → promises: [Doc 42, Doc 118, Doc 445]
Search Result → Doc 42: appears in both lists
```

The name comes from the direction: normal storage goes *document → words it contains*. The inverted index goes *word → documents that contain it*. Flipping that relationship is what makes search fast.

**What builds the map?** Every time a document is saved, Elasticsearch runs it through an *analyzer* — it splits the text into tokens, lowercases them, removes filler words like "the" and "a", and adds each token to the map pointing back to that document. This happens on every write, before the save is confirmed.

**What if a word isn't in the map?** It means no indexed document contains that word. The search returns zero results for that term — there is no fallback scan. That's intentional: the whole point of the map is to never scan documents.

> **Is it like a cache?** Close intuition, but inverted. A cache is *lazily* populated — on a miss, compute and store. The inverted index is *eagerly* populated — every word in every document is in the map before any search runs. There are no misses in the cache sense.

Now that we have a map, the question is: how does Elasticsearch store and distribute it across many machines?

## Chunk 2 — How Elasticsearch Organizes Data

The inverted index works for one machine. But at 10 million articles you need to split the data across many machines. Here is how Elasticsearch structures that.

A **document** is a single JSON object — one article, one product, one log entry: `{ "title": "...", "body": "...", "author": "..." }`.

An **ES index** is a named collection of documents — analogous to a database table. You write a document into an ES index by name: `POST /articles/_doc`. The ES index itself holds no content; it is a routing table that maps each document ID to a shard.

A **shard** is a self-contained machine that stores a subset of the documents and maintains its own inverted index over that subset. Each document belongs to exactly one primary shard, assigned by hashing its ID.

```diagram
User Write → ES Index: POST /articles/_doc
ES Index → Shard 1: doc IDs 1–1000
ES Index → Shard 2: doc IDs 1001–2000
ES Index → Shard 3: doc IDs 2001–3000
Shard 1 → Inverted Index A
Shard 2 → Inverted Index B
Shard 3 → Inverted Index C
```

The word "index" now has three meanings. This is the right place to be explicit:

| Term | What it is |
|------|------------|
| Inverted index | The word → document IDs map. The core data structure of full-text search. Lives inside each shard. |
| ES index | A named collection of documents. A routing layer — no content, just a map of doc ID → shard. |
| Lucene index | The internal storage format inside each shard. A shard *is* a Lucene index. Only relevant at low-level debugging. |

When engineers say "Elasticsearch index" they almost always mean the ES index. When they say "inverted index" they mean the data structure.

Now that documents are distributed across shards, how does a search query find the right ones — fast?

## Chunk 3 — Query Execution and Relevance Scoring

A search for "javascript promises" has to check all shards — the matching documents are spread across them. Elasticsearch handles this in two phases:

**Phase 1 — Query.** Every shard searches its own inverted index, scores the matching documents, and returns only the top N document IDs with scores to the **coordinating node** (the node that received the original request). No document bodies yet — just IDs and numbers.

**Phase 2 — Fetch.** The coordinating node merges the per-shard score lists into a global ranking, then fetches the full document bodies for only the final top N from the relevant shards.

```diagram
User Query → Coord Node
Coord Node → Shard 1: query phase
Coord Node → Shard 2: query phase
Coord Node → Shard 3: query phase
Shard 1 → Coord Node (merge): top IDs + scores
Shard 2 → Coord Node (merge): top IDs + scores
Shard 3 → Coord Node (merge): top IDs + scores
Coord Node (merge) → User: merged results
```

The split exists because fetching full document bodies is expensive. Phase 1 uses only IDs and scores to narrow 10 million candidates down to 10. Phase 2 fetches full bodies for only those 10. Without the split, every shard would send full article text for every potential match.

**How does each shard score its matches — BM25**

Each shard scores matching documents using **BM25**, the standard relevance formula. A document scores higher when:

- The search term appears often in that document relative to its length (**term frequency**)
- The search term is rare across all documents — "the" scores near zero; "sharding" scores high (**inverse document frequency**)
- The document is not unusually long — length normalization prevents a 50,000-word article from winning purely by volume

BM25 is not machine learning. It is a formula that captures the intuition that rare words in short documents are strong signals. Modern Elasticsearch can layer vector search on top of BM25, but BM25 remains the text relevance baseline.

## Quiz

**Q1.** You have 10,000 articles. What are the two approaches to finding which ones contain "javascript promises", and what is the key cost difference?

<details>
<summary>Answer</summary>

Option A: scan every document — O(n), gets slower as the corpus grows. Option B: look up each word in an inverted index — O(1) lookups regardless of corpus size. The inverted index trades write-time cost (building the map) for constant-time reads at search time.

</details>

**Q2.** What builds the inverted index, and when does it get updated?

<details>
<summary>Answer</summary>

The indexing pipeline (analyzer) builds it. Every time a document is saved, ES tokenizes the text and adds each token to the map pointing back to that document. This happens on every write before the save is confirmed — the index is always current.

</details>

**Q3.** A document is written to an Elasticsearch index named `articles`. Walk through where it ends up physically.

<details>
<summary>Answer</summary>

The ES index routes the document to a shard by hashing its ID. The shard stores the document and updates its own inverted index. The ES index records which shard owns that document ID.

</details>

**Q4.** Why does Elasticsearch use a two-phase query instead of returning full documents from each shard in one round?

<details>
<summary>Answer</summary>

Fetching full document bodies is expensive. Phase 1 uses only IDs and scores to narrow millions of candidates to N globally. Phase 2 fetches full bodies for only those N. Without the split, every shard would transmit full document bodies for every potential match.

</details>

**Q5.** The word "index" has three meanings in this lesson. Name all three.

<details>
<summary>Answer</summary>

1. **Inverted index** — the word → document IDs map. The core data structure of full-text search.
2. **ES index** — a named collection of documents; a routing layer, not a storage layer.
3. **Lucene index** — the internal storage format inside each shard.

</details>
