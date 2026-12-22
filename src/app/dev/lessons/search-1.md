---
title: "Search — Session 1"
topic: "Elasticsearch / Search"
order: 1
chunks: 3
source: "2.data-layer/elasticsearch/01-how-search-works.md"
---

## Chunk 1 — The Core Problem: Finding Words Fast

Imagine you have 10,000 technical articles. A user types **"javascript promises"**. You need to return the most relevant articles in under 100ms.

The naive approach: scan every article, check whether "javascript" and "promises" appear, count occurrences, rank. At 10,000 articles this is slow. At 10 million it's impossible.

The insight that makes search fast is the **inverted index** — a data structure that flips the relationship:

- **Normal storage:** document → list of words it contains
- **Inverted index:** word → list of documents that contain it

```diagram
Normal → Doc 42: [javascript, promises, async]
Normal → Doc 87: [javascript, closures, scope]
Inverted → javascript: [42, 87, 203, ...]
Inverted → promises: [42, 118, 445, ...]
```

When the user searches "javascript promises", instead of scanning every document, you look up both words in the inverted index — two O(1) lookups — and intersect the two document lists. That is why full-text search is fast.

> **Note on the word "index":** This is the first place "index" gets overloaded. In the next chunk, Elasticsearch uses the same word for two more things. Each definition is listed separately — pay attention when you hit them.

## Chunk 2 — How Elasticsearch Organizes Data

Elasticsearch is a distributed system. It needs to store inverted indexes across many machines. Here is how it structures that:

A **document** is a single JSON object — one article, one product, one log entry. Fields like `{ "title": "...", "body": "...", "author": "..." }`.

An **ES index** (index #2) is a named collection of documents — analogous to a database table. You write a document into an ES index by name: `POST /articles/_doc`. The ES index holds no content itself; it is a routing table that maps each document to a shard.

A **shard** is a self-contained machine that stores a subset of the documents and maintains its own inverted index (index #3) over that subset. Each document is assigned to exactly one primary shard by hashing its ID.

```diagram
User Write → ES Index: POST /articles/_doc
ES Index → Shard 1: doc IDs 1–1000
ES Index → Shard 2: doc IDs 1001–2000
ES Index → Shard 3: doc IDs 2001–3000
Shard 1 → Lucene Inverted Index
Shard 2 → Lucene Inverted Index
Shard 3 → Lucene Inverted Index
```

**The three "index" terms, stated plainly:**

| Term | What it is |
|------|-----------|
| Inverted index | The data structure mapping words → document IDs. The core of full-text search. |
| ES index | A named collection of documents in Elasticsearch. A routing layer, not a storage layer. |
| Lucene index | The internal storage format inside each shard. Each shard *is* a Lucene index. Usually only relevant when debugging low-level shard behavior. |

When engineers say "Elasticsearch index" they almost always mean the ES index (the named collection). When they say "inverted index" they mean the data structure.

## Chunk 3 — Query Execution and Relevance Scoring

When you run a search, Elasticsearch can't ask one shard — the documents it needs might be spread across all of them. So it fans the query out in two phases:

**Phase 1 — Query:** Every shard searches its own inverted index for matching documents, scores them, and returns its top N document IDs with scores to a **coordinating node** (the node that received the original request).

**Phase 2 — Fetch:** The coordinating node merges the per-shard score lists into a global ranking, then asks the relevant shards for the full document bodies of only the final top N results.

```diagram
User Query → Coordinating Node
Coordinating Node → Shard 1: query phase
Coordinating Node → Shard 2: query phase
Coordinating Node → Shard 3: query phase
Shard 1 → Coordinating Node: top IDs + scores
Shard 2 → Coordinating Node: top IDs + scores
Shard 3 → Coordinating Node: top IDs + scores
Coordinating Node → User: merged results
```

The two-phase design exists because fetching full document bodies is expensive. Phase 1 uses only IDs and scores — cheap — to narrow 10M candidates down to 10. Phase 2 fetches full bodies for only those 10.

**How scoring works — BM25**

Each shard scores its matching documents using **BM25**, the standard relevance formula. It ranks a document higher when:

- The search term appears frequently in that document relative to its length (**term frequency**)
- The search term is rare across all documents — common words like *the* score near zero; specific words like *sharding* score high (**inverse document frequency**)
- The document is not unusually long — length normalization prevents a 50,000-word article from winning purely by volume

BM25 is not ML. It is a formula that captures the intuition that rare words in short documents are strong signals. Modern Elasticsearch can layer vector search on top of BM25, but BM25 remains the baseline for text relevance.

## Quiz

**Q1.** What is an inverted index and why does it make full-text search faster than scanning every document?

<details>
<summary>Answer</summary>

An inverted index maps each unique term to the list of document IDs containing it. A search looks up the term directly and gets the document list immediately — O(1) rather than O(n). No document bodies are read during the lookup.

</details>

**Q2.** A document is written to an Elasticsearch index named `articles`. Walk through where it ends up physically.

<details>
<summary>Answer</summary>

Elasticsearch routes the document to a shard by hashing its ID. The shard stores the document and updates its own inverted index. The ES index (the named collection) records which shard owns that document ID.

</details>

**Q3.** Why does Elasticsearch use a two-phase query (query phase, then fetch phase) instead of returning full documents from each shard in one round?

<details>
<summary>Answer</summary>

Fetching full document bodies is expensive. Phase 1 uses only IDs and scores to globally narrow candidates from millions to N. Phase 2 fetches full bodies for only those N. Without the split, every shard would transmit full document bodies for every potential match.

</details>

**Q4.** The word "index" appears three times in this lesson with three different meanings. Name all three.

<details>
<summary>Answer</summary>

1. **Inverted index** — the word-to-document-ID data structure that makes full-text search fast.
2. **ES index** — a named collection of documents in Elasticsearch; a routing layer, not a storage layer.
3. **Lucene index** — the internal storage format inside each shard (a shard *is* a Lucene index).

</details>
