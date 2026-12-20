---
title: "Search — Session 1"
topic: "Elasticsearch / Search"
order: 1
chunks: 2
source: "2.data-layer/elasticsearch/01-how-search-works.md"
---

## Chunk 1 — How Elasticsearch Stores Data

A **document** is a single JSON object — think of it as one row in a database table. It has fields: `{ "title": "...", "body": "...", "author": "..." }`. There is no fixed word count; a document can be a tweet or a full article.

An **index** is a named collection of documents (analogous to a database table). When you write a document, you write it into an index by name — e.g., `POST /articles/_doc`.

Under the hood, each index is split into **shards**. A shard is a self-contained Lucene index that holds a subset of the documents. Each document belongs to exactly one primary shard — Elasticsearch routes it there by hashing the document ID. Shards let the cluster distribute data and parallelize queries across machines.

```diagram
User Write → Index: POST /articles/_doc
Index → Shard 1: doc IDs 1–1000
Index → Shard 2: doc IDs 1001–2000
Index → Shard 3: doc IDs 2001–3000
Shard 1 → Lucene Segment
Shard 2 → Lucene Segment
Shard 3 → Lucene Segment
```

The **index** is a routing layer — it holds no document content itself. All content lives in the shards. Think of the index as an address book that says "document 42 lives in Shard 2."

The core data structure inside each shard is the **inverted index**. Rather than storing "document 42 contains the word *cache*," it stores "the word *cache* appears in documents 42, 87, 203." This reversal — term → list of document IDs — lets a search look up any word in O(1) time instead of scanning every document.

## Chunk 2 — Query Execution

When you run a search, Elasticsearch fans the query out across all shards in two phases:

1. **Query phase** — each shard searches its own inverted index, scores the matching documents using BM25, and returns the top N document IDs with scores to the coordinating node.
2. **Fetch phase** — the coordinating node merges the per-shard results into a global ranking, then fetches the full document bodies for the final top N.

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

**BM25** is the relevance formula. It ranks a document higher when:
- The search term appears frequently in that document (term frequency)
- The search term is rare across all documents (inverse document frequency — a word like *the* scores low, a word like *sharding* scores high)
- The document is not unusually long (length normalization prevents long documents from winning just by volume)

## Quiz

**Q1.** What is an inverted index and why does it make full-text search faster than a row scan?

<details>
<summary>Answer</summary>

An inverted index maps each unique term to the list of document IDs containing it. Instead of scanning every document to find matches, Elasticsearch looks up the term directly and gets the document list immediately — O(1) rather than O(n).

</details>

**Q2.** A document is written to an Elasticsearch index. Walk through where it ends up and how a later search finds it.

<details>
<summary>Answer</summary>

The index routes the document to a shard (by hashing its ID). The shard stores it and updates its inverted index. On search, all shards scan their inverted indexes in parallel, return top IDs to the coordinating node, which merges and fetches the final documents.

</details>
