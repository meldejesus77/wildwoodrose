---
title: "Search — Session 1"
topic: "Elasticsearch / Search"
order: 1
chunks: 3
source: "2.data-layer/elasticsearch/01-how-search-works.md"
---

## Chunk 1 — Finding Words Fast

1. A website has 10,000 articles.
2. Each article is saved as one **document**, with its own ID number.
3. A user searches for 2 words: "javascript" and "promises".
4. There are two ways to find the matching documents:

**Option A: Read all 10,000 documents, looking for those 2 words.**

- This is slow: every search reads every document.
- It gets worse as the site grows: 10 million documents means 10 million reads.

**Option B: Keep a map of words → documents, and look up the 2 words.**

- This is fast: a search looks up 2 words instead of reading 10,000 documents.
- Each word points to the IDs of the documents that contain it.

```
{
  "javascript": [42, 87, 203],
  "promises":   [42, 118, 445]
}
```

- This kind of map is called an **inverted index**.
- By default, a document with either word is a match, so this search finds 5 documents.
- Document 42 is in both lists, so it has both words and should come first. Chunk 3 explains the ranking.
- Elasticsearch keeps the original documents too, so it can show an article once it has the ID.

**Why is it called "inverted"?**

- A normal store goes from a document to its words: `42 → "JavaScript promises explained"`.
- An inverted index goes the other way, from a word to its documents: `"javascript" → [42, 87, 203]`.

**How does a word get into the map?**

1. You save a document.
2. An *analyzer* splits its text into words and makes them lowercase.
3. Each word is added to the map, pointing to that document's ID.

- This happens when a document is saved, not when someone searches.
- By default, a saved document can usually be found about one second later.
- The words a user types go through the same analyzer, so "JavaScript" also finds "javascript".

**What if a word isn't in the map?**

- The search finds nothing for that word. Elasticsearch doesn't go back and read every document to check.
- The word must match exactly: by default, "promise" doesn't find "promises". Session 3 fixes that.

So far there is one map covering every document. The next question is: what happens when there are too many documents for one machine?

### Quiz

**Q1.** You have 10,000 articles. What are the two ways to find the ones containing "javascript" and "promises", and why is one of them faster?

<details>
<summary>Answer</summary>

Option A reads every document on every search, so it slows down as the site grows. Option B looks the 2 words up in an inverted index, a map from each word to the IDs of the documents that contain it. Option B is faster because the reading was already done when the documents were saved.

</details>

**Q2.** How does a word get into the inverted index, and when does that happen?

<details>
<summary>Answer</summary>

When a document is saved, the analyzer splits its text into lowercase words, and each word is added to the map pointing to that document's ID. It happens on save, not on search. By default the document can usually be found about one second later.

</details>

## Chunk 2 — Splitting the Work Across Machines

1. The site grows from 10,000 articles to 10 million.
2. One machine may not be able to hold them all, or search them quickly.
3. The fix is to split the articles into groups and put the groups on different machines.

**First, the word "index" has two meanings.**

| Term | What it is |
|------|------------|
| Inverted index | The map of words → document IDs from Chunk 1. |
| ES index | A named collection of documents, like a table in a database. |

- You choose the ES index's name. We'll call ours `articles`, because it holds the site's articles.

**The pieces**

- **ES index:** the whole collection. It isn't inside one machine; its pieces can be spread over several.
- **Node:** one running copy of Elasticsearch, usually one per machine.
- **Shard:** one group of documents from an ES index. A node can hold several shards.
- **Document:** one article, saved as a JSON object.

Here is `articles` split into 3 shards, on 2 nodes:

```
Node A (machine 1)
├── Shard 0 of "articles"
│   ├── documents: 42, 445
│   └── its own map: { "javascript": [42], "promises": [42, 445] }
└── Shard 1 of "articles"
    ├── documents: 203
    └── its own map: { "javascript": [203] }

Node B (machine 2)
└── Shard 2 of "articles"
    ├── documents: 87, 118
    └── its own map: { "javascript": [87], "promises": [118] }
```

**What happened to the one big map from Chunk 1?**

- It was split too. Each shard has its own inverted index, covering only its own documents.
- Together, the 3 small maps hold the same information as the big one.

**How does Elasticsearch choose a shard for a document?**

1. You send article 42 to `articles` as JSON: `PUT /articles/_doc/42`. You can pick the ID, or let Elasticsearch create one.
2. Elasticsearch does a calculation on the ID, called a *hash*. For 42, the answer is shard 0.
3. The document is stored in shard 0.
4. Its words are added to shard 0's map.

- The choice looks random, but the same ID always gives the same shard. That's how Elasticsearch finds document 42 again later.

> **Does a shard do anything, or is it just data?** A shard is data: documents plus their map. The Elasticsearch program on that node does the work. "The shard searches its map" is short for "the node searches that shard's map".

> **Who decides how many shards there are?** You do, when you create the ES index. The default is 1; we chose 3. Elasticsearch doesn't add more as the site grows. Changing the number later means copying the documents into a new ES index.

> **What if a machine fails?** Elasticsearch can keep a copy of each shard on another node. These copies are called *replicas*. Our picture leaves them out.

The articles are now in 3 groups with 3 separate maps. The next question is: how does one search find the best articles across all of them?

### Quiz

**Q3.** You save a new article to the ES index `articles`. What happens to it, step by step?

<details>
<summary>Answer</summary>

Elasticsearch hashes the document's ID, and the result picks one shard of `articles`. That shard sits on one of the nodes. The document is stored in that shard, and its words are added to that shard's own inverted index.

</details>

**Q4.** What is the difference between an ES index and an inverted index, and how many inverted indexes does `articles` have?

<details>
<summary>Answer</summary>

An ES index is a named collection of documents, such as `articles`. An inverted index is a map of words to document IDs. `articles` has 3 inverted indexes, because it has 3 shards and each shard has its own. (Strictly, each text field in a shard has its own map too, but one per shard is the right picture for now.)

</details>

## Chunk 3 — How One Search Runs

1. `articles` is split into 3 shards on 2 nodes.
2. A user searches for "javascript promises" and wants the 10 best articles.
3. Any shard could hold a good match, so all 3 must be searched.
4. There are two ways to collect the results:

**Option A: Every shard sends back its 10 best articles in full.**

- This is wasteful: up to 30 full articles are sent, and 20 are thrown away.

**Option B: Every shard sends back only IDs and scores. Then we fetch the 10 winners.**

- This is efficient: an ID and a score are tiny, and only 10 full articles are sent.
- This is called **query then fetch**.

**Who is in charge?**

- The search goes to one node, say Node A. For this search, Node A is the **coordinating node**.
- Any node can do this job. It isn't a special machine.
- Node A asks every shard of `articles`, including Shard 2 on the other machine.
- If a shard has copies, only one copy is asked.

**Phase 1, Query: find the winners**

```
Node A asks all 3 shards: "javascript promises?"

Shard 0 (Node A) → 42: 0.98,  445: 0.17
Shard 1 (Node A) → 203: 0.29
Shard 2 (Node B) → 87: 0.84,  118: 0.59

Node A merges them, best first:  42, 87, 118, 203, 445
```

- These are real scores from running this search on 5 short example titles.
- Document 42 has both words, and it comes first.

**Phase 2, Fetch: get the articles**

1. Node A asks for the full text of only the top 10, from the shards that hold them. Here there are just 5.
2. Node A sends them to the user.

**Where do the scores come from?**

Elasticsearch scores each match with a formula called **BM25**. It asks three questions:

- **How often is the word in this article?** More often scores higher.
- **How rare is the word?** A rare word like "sharding" counts for more than "the".
- **How long is the article?** A match in a short article counts for more than one in a long article.

> **Why does 118 score higher than 445, when both only have "promises"?** By default, each shard judges how rare a word is using only its own documents. "promises" is in both of Shard 0's documents, so it looks common there. It's in one of Shard 2's two, so it looks rarer. With thousands of articles per shard, this usually evens out.

> **Is BM25 the only way?** No, it's the default. You can make titles count for more, or search by meaning instead of exact words. Those come in later sessions.

**What this looks like when you use it**

| What you want | What you send |
|------|------------|
| Search for two words | `GET /articles/_search?q=javascript promises` |
| See the shards and their nodes, as a table | `GET /_cat/shards/articles?v` |

- You can send these from your code, or type them into a dashboard.
- The dashboard is a separate program called **Kibana**. There you can browse documents, list your ES indexes and try searches.

You now have the whole picture: save, split, search, score, fetch. The next question is: how do you do it yourself?

### Quiz

**Q5.** Why do shards send back IDs and scores first, instead of full articles?

<details>
<summary>Answer</summary>

Full articles are large, and many of them could be thrown away. IDs and scores are tiny and are enough to work out the overall top 10. Then only those 10 articles are fetched in full.

</details>

**Q6.** Your search arrives at Node A, but Shard 2 is on Node B. Is Shard 2 searched? Explain what Node A does.

<details>
<summary>Answer</summary>

Yes. Node A is the coordinating node for this search, so it asks every shard of `articles`, including Shard 2 on Node B. If a shard has copies, it asks one of them. It collects the IDs and scores, merges them into one ranking, fetches the full winning articles and sends them to the user.

</details>
