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
2. The analyzer splits the text into words, called tokens, and lowercases them.
3. Each token is added to the map, pointing back to that document.

- This happens every time a document is saved, not when someone searches.
- By default, a saved document usually becomes searchable about one second later.
- Filler words like "the" stay in the map unless you configure the analyzer to remove them.

**What if a word is missing from the map?**

- A missing word means no searchable document contains it.
- The search returns zero results — there is no fallback scan.
- Fallback scanning would defeat the purpose of the map.

> **Is it like a cache?** A cache is lazy — populated on first miss. The inverted index is eager — words are added when a document is saved, not when someone searches for them.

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

The analyzer prepares the words. Every time a document is saved, the analyzer splits its text into tokens, and each token is added to the map pointing back to that document. By default, the document usually becomes searchable about one second later.

</details>

## Chunk 2 — How Elasticsearch Organizes Data

1. One map on one machine works for 10,000 documents.
2. At 10 million documents, the data can outgrow one machine.
3. Elasticsearch solves this by splitting the data across many machines.
4. The split has three parts: documents, indexes and shards.

**Document: one item you save and search.**

- A document is a single JSON object: `{ "title": "...", "body": "...", "author": "..." }`.

**ES index: a named collection of documents.**

- An ES index is similar to a database table.
- You save to an ES index by name: `POST /articles/_doc`.
- An ES index is divided into pieces called shards.

**Shard: one piece of an ES index.**

- Each shard stores some of the documents.
- Each shard has its own inverted index, covering only its own documents.
- Shards are spread across machines, called **nodes**.
- One node can hold several shards.

**How does a document reach its shard?**

1. You save a document to the ES index `articles`.
2. Elasticsearch hashes the document's ID.
3. The hash picks one primary shard.
4. That shard stores the document and adds its words to its own inverted index.

- The same ID always gives the same hash, so Elasticsearch can find the document again without a lookup table.

```diagram
User Write → ES Index: POST
ES Index → Shard 1: docs 42, 87
ES Index → Shard 2: docs 118, 203
ES Index → Shard 3: doc 445
Shard 1 → Inverted Index A
Shard 2 → Inverted Index B
Shard 3 → Inverted Index C
```

**The word "index" now has three meanings:**

| Term | What it is |
|------|------------|
| Inverted index | The map of words → documents. It lives inside each shard. |
| ES index | A named collection of documents, divided into shards. |
| Lucene index | The storage format of one shard. Each shard is a Lucene index. |

> **Which one do people mean?** "Elasticsearch index" almost always means the ES index. "Inverted index" always means the map.

The documents are now spread across shards. The next question is: how does one search find the best matches across all of them?

### Quiz

**Q3.** A document is written to an Elasticsearch index named `articles`. Walk through where it ends up physically.

<details>
<summary>Answer</summary>

Elasticsearch hashes the document's ID, and the hash picks one primary shard of `articles`. That shard lives on one of the nodes. It stores the document and adds the document's words to its own inverted index.

</details>

**Q4.** The word "index" has three meanings in this lesson. Name all three.

<details>
<summary>Answer</summary>

1. **Inverted index** — the word → document IDs map. The core data structure of full-text search.
2. **ES index** — a named collection of documents, divided into shards.
3. **Lucene index** — the storage format of one shard. Each shard is a Lucene index.

</details>

## Chunk 3 — Query Execution and Relevance Scoring

1. Our documents are spread across 3 shards.
2. A user searches for "javascript" and "promises" and wants the 10 best matches.
3. Any shard could hold a match, so every shard must be searched.
4. There are two ways to collect the results:

**Option A: Every shard sends back its best matches as full documents.**

- This is inefficient: most of the documents sent are thrown away.
- With 3 shards sending 10 documents each, 30 full documents are sent and only 10 are shown.

**Option B: Every shard sends back only IDs and scores, then we fetch the winners.**

- This is efficient: only the final 10 documents are sent in full.
- An ID and a score are tiny compared with a full document.
- This approach is called **query then fetch**.

**Phase 1 — Query: find the winners**

1. One node receives the search. It is called the **coordinating node**.
2. The coordinating node sends the search to every shard.
3. Each shard looks up the words in its own inverted index.
4. Each shard scores its matching documents.
5. Each shard returns the IDs and scores of its own top 10.

**Phase 2 — Fetch: get the full documents**

1. The coordinating node merges the shards' results into one ranking.
2. The coordinating node fetches the full documents for only the final top 10.
3. The user receives those 10 documents.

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

**How does a shard score its matches?**

- Each shard uses a formula called **BM25**.
- **Term frequency:** a document scores higher when the search word appears in it often.
- **Inverse document frequency:** a rare word counts more than a common one. "sharding" counts a lot; "the" counts for almost nothing.
- **Length normalization:** a long document gets less credit for each match, so a 50,000-word article can't win on size alone.

> **Is BM25 machine learning?** No. BM25 is a fixed formula: rare words in short documents are strong signals.

That completes the path of a search: the words are looked up in each shard's map, the matches are scored, and only the best documents are fetched.

### Quiz

**Q5.** Why does Elasticsearch use a two-phase query instead of returning full documents from each shard in one round?

<details>
<summary>Answer</summary>

Fetching full document bodies is expensive. Phase 1 uses only IDs and scores to find the overall top 10. Phase 2 fetches full documents for only those 10. Without the split, every shard would send its best matches as full documents, and most of them would be thrown away.

</details>
