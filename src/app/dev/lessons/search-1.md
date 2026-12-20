---
title: "Search — Session 1"
topic: "Elasticsearch / Search"
order: 1
chunks: 2
source: "2.data-layer/elasticsearch/01-how-search-works.md"
---

## Chunk 1 — How Elasticsearch Stores Data

Elasticsearch stores data as JSON documents inside an **index**. An index is roughly analogous to a database table, but it is schema-flexible — fields can be added at index time without altering a fixed schema.

Under the hood, each index is split into **shards**. A shard is a self-contained Lucene index. Shards let Elasticsearch distribute data across nodes and parallelize queries. By default, writes go to the primary shard first, then replicate to replica shards for redundancy.

The core data structure that makes full-text search fast is the **inverted index**. Rather than storing "document A contains word X," Elasticsearch stores "word X appears in documents A, C, D." This reversal lets it jump directly to the document list for any term — O(1) lookup instead of a full scan.

```diagram
Index → Shard 1: primary
Index → Shard 2: primary
Index → Shard 3: replica
Shard 1 → Documents
Shard 2 → Documents
Shard 3 → Documents
```

Writes go to the index pointer, which routes to the correct shard. Documents (the actual data) live only in the shards — the index node holds no content itself.

## Chunk 2 — Query Execution

When you send a search request, Elasticsearch coordinates across shards in two phases:

1. **Query phase** — each shard runs the query locally and returns the top N matching document IDs and scores.
2. **Fetch phase** — the coordinating node collects the global top N IDs and fetches the full documents from the relevant shards.

Relevance scoring uses **BM25** by default. BM25 ranks documents based on term frequency (how often the term appears in the document) and inverse document frequency (how rare the term is across all documents), with a length normalization factor to avoid unfairly ranking short documents higher.

## Quiz

**Q1.** What is an inverted index and why does it make full-text search faster than a row scan?

<details>
<summary>Answer</summary>

An inverted index maps each unique term to the list of documents containing it. Instead of scanning every document to find matches, Elasticsearch looks up the term directly and gets the document list immediately — O(1) rather than O(n).

</details>

**Q2.** Describe the two phases of Elasticsearch query execution.

<details>
<summary>Answer</summary>

The query phase runs the search locally on each shard and returns top document IDs with scores. The fetch phase collects the global top IDs and retrieves the full documents from the appropriate shards.

</details>
