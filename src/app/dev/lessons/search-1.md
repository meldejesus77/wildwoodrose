---
title: "Search — Session 1"
topic: "Elasticsearch / Search"
order: 1
chunks: 3
source: "2.data-layer/elasticsearch/01-how-search-works.md"
---

## Chunk 1 — The Core Problem: Finding Words Fast

1. We have 10,000 documents.
2. A user searches these documents for 2 keywords: "javascript" and "promises".
3. There are two ways to find the matching documents:

**Option A: Scan all 10,000 documents for those 2 words.**

- This is inefficient: every search reads all 10,000 documents.
- The work grows with the collection: 10M documents means 10M scans.

**Option B: Keep a map of keywords → documents, then query the map.**

- This is efficient: we look up only the 2 keywords, no matter how many documents exist.
- Each keyword points to the list of documents that contain it.
- This kind of map is called an **inverted index**.

**Why is it called "inverted"?**

- A typical store lists each document with the words it contains.
- An inverted index is the reverse: it lists each word with the documents that contain it.

```diagram
Inverted Index → javascript: [Doc 42, Doc 87, Doc 203]
Inverted Index → promises: [Doc 42, Doc 118, Doc 445]
Search: javascript AND promises → Doc 42
```

Doc 42 is the match because it is the only document in both lists.

**What builds the map?**

1. Every time a document is saved, it passes through an *analyzer*.
2. The analyzer splits the text into tokens, lowercases them, and removes filler words ("the", "a").
3. Each token is added to the map, pointing back to that document.

- This happens on every write, before the save is confirmed.
- The map is always current.

**What if a word is missing from the map?**

- A missing word means no indexed document contains it.
- The search returns zero results — there is no fallback scan.
- Fallback scanning would defeat the purpose of the map.

> **Is it like a cache?** A cache is lazy — populated on first miss. The inverted index is eager — every word is in the map before any search runs. There are no misses.

One map on one machine works for 10,000 documents. The next question is: what happens when there are too many documents for one machine?

### Quiz

**Q1.** You have 10,000 articles. What are the two approaches to finding which ones contain "javascript promises", and what is the key cost difference?

<details>
<summary>Answer</summary>

Option A: scan every document — O(n), gets slower as the corpus grows. Option B: look up each word in an inverted index — O(1) lookups regardless of corpus size. The inverted index trades write-time cost (building the map) for constant-time reads at search time.

</details>

**Q2.** What builds the inverted index, and when does it get updated?

<details>
<summary>Answer</summary>

The analyzer builds it. Every time a document is saved, ES tokenizes the text and adds each token to the map pointing back to that document. This happens on every write before the save is confirmed — the map is always current.

</details>

## Chunk 2 — How Elasticsearch Organizes Data

1. One inverted index on one machine has a size limit.
2. At 10M documents, the data must be split across many machines.
3. Elasticsearch uses three concepts to structure that split: document, index, shard.

- A **document** is a single JSON object: `{ "title": "...", "body": "...", "author": "..." }`.
- An **ES index** is a named collection of documents — analogous to a database table.
  - You write to it by name: `POST /articles/_doc`.
  - It holds no content itself — it is a routing table: document ID → shard.
- A **shard** is one machine in the cluster.
  - It stores a subset of the documents.
  - It maintains its own inverted index over that subset.
  - Each document belongs to exactly one primary shard, assigned by hashing its ID.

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

### Quiz

**Q3.** A document is written to an Elasticsearch index named `articles`. Walk through where it ends up physically.

<details>
<summary>Answer</summary>

The ES index routes the document to a shard by hashing its ID. The shard stores the document and updates its own inverted index. The ES index records which shard owns that document ID.

</details>

**Q4.** The word "index" has three meanings in this lesson. Name all three.

<details>
<summary>Answer</summary>

1. **Inverted index** — the word → document IDs map. The core data structure of full-text search.
2. **ES index** — a named collection of documents; a routing layer, not a storage layer.
3. **Lucene index** — the internal storage format inside each shard.

</details>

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

The split exists because fetching full document bodies is expensive. Phase 1 uses only IDs and scores to narrow 10 million candidates down to 10. Phase 2 fetches full bodies for only those 10.

**How does each shard score its matches — BM25**

Each shard scores matching documents using **BM25**, the standard relevance formula. A document scores higher when:

- The search term appears often in that document relative to its length (**term frequency**)
- The search term is rare across all documents — "the" scores near zero; "sharding" scores high (**inverse document frequency**)
- The document is not unusually long — length normalization prevents a 50,000-word article from winning purely by volume

BM25 is not machine learning. It is a formula that captures the intuition that rare words in short documents are strong signals.

### Quiz

**Q5.** Why does Elasticsearch use a two-phase query instead of returning full documents from each shard in one round?

<details>
<summary>Answer</summary>

Fetching full document bodies is expensive. Phase 1 uses only IDs and scores to narrow millions of candidates to N globally. Phase 2 fetches full bodies for only those N. Without the split, every shard would transmit full document bodies for every potential match.

</details>
