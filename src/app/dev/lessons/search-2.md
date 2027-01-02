---
title: "Search — Session 2"
topic: "Elasticsearch / Search"
order: 2
chunks: 3
source: "Run on Elasticsearch 8.13.0; every result shown is real"
---

### Open the dashboard

- **On the Mac:** [localhost:5601](http://localhost:5601)
- **On the iPad:** run this on the Mac to see the address, then bookmark it on the iPad. Both must be on the same Wi-Fi.

```
echo "http://$(scutil --get LocalHostName).local:5601"
```

- **Username:** `elastic`, on both.
- **Password:** the same on both. It was made for this practice setup, so it isn't your password for this site. Run this on the Mac to see it, then save the part after `=` in your Passwords app:

```
grep '^LAB_PASSWORD=' ~/Desktop/apps/elasticsearch-lab/.env
```

- **Page won't open?** The Mac may be asleep, or the programs may be stopped. Chunk 4 shows how to start them.

## Chunk 4 — Start Elasticsearch and Open Its Dashboard

1. Session 1 explained how search works.
2. In this session you do it yourself, with the same five articles.
3. You need two programs, and both run on your Mac:

- **Elasticsearch** stores the documents and runs the searches. It has no screens, only requests and answers.
- **Kibana** is the dashboard: web pages where you type requests and read the answers.

```diagram
Your browser → Kibana: what you type
Kibana → Elasticsearch: the request
```

- Later, your own code will send requests straight to Elasticsearch, without Kibana.

**Start them**

Everything is already on your Mac. This script starts both programs:

1. On the Mac, open **Docker Desktop**. Docker runs each program in its own box, called a *container*, separate from your other programs.
2. Open **Terminal** and run this:

```
~/Desktop/apps/elasticsearch-lab/start.sh
```

3. Wait for "Ready", usually under a minute.
4. Open the dashboard and sign in, using the box at the top of this page. If a welcome page appears, choose **Explore on my own**.

- From step 4 on, you can do everything on the iPad. It must be on the same Wi-Fi as the Mac, and the Mac must stay awake.

**Find the place to type requests**

1. Open the menu (three lines, top left).
2. Near the bottom, under **Management**, choose **Dev Tools**. This page is called the *Console*.
3. Clear the example text, type this, and press the green play button beside it:

```
GET /
```

The answer appears on the other side. It includes these lines:

```
"version": { "number": "8.13.0", ... },
"tagline": "You Know, for Search"
```

- `GET` means "show me something". `/` means Elasticsearch itself.
- That answer came from Elasticsearch, so everything is working.

> **When you're finished for the day,** run `~/Desktop/apps/elasticsearch-lab/stop.sh`. Your documents are kept for next time.

Elasticsearch is running, but it's empty. The next question is: how do you put articles in and search them?

### Quiz

**Q1.** What does Elasticsearch do, what does Kibana do, and which one could your own app work without?

<details>
<summary>Answer</summary>

Elasticsearch stores the documents and runs the searches. Kibana is a dashboard that passes your requests to Elasticsearch and shows the answers. An app can work without Kibana, because its code sends requests straight to Elasticsearch.

</details>

**Q2.** You ran `GET /` and saw the version number. What does that prove?

<details>
<summary>Answer</summary>

That Elasticsearch is running and that Kibana can reach it. The request went from the browser to Kibana to Elasticsearch, and the answer came all the way back.

</details>

## Chunk 5 — Save Documents and Search Them

1. You'll create `articles`, save five articles in it, and search them.
2. Paste each request into the Console and press its play button.

> **On an iPad,** paste instead of typing. The iPad can turn straight quotes into curly ones, and JSON doesn't accept those. To stop that, turn off **Smart Punctuation** in the iPad's keyboard settings.

**Step 1: create the ES index**

```
PUT /articles
{
  "settings": { "number_of_shards": 3, "number_of_replicas": 0 }
}
```

- `PUT` means "save this here". The part in `{ }` is the *body*: the details, as JSON.
- We ask for 3 shards to match Session 1, and no copies because there is only one machine.
- `"acknowledged": true` means it worked. If it says `articles` already exists, you've done this step.

**Step 2: save the articles**

```
PUT /articles/_doc/42
{ "title": "JavaScript promises explained" }

PUT /articles/_doc/87
{ "title": "JavaScript arrays" }

PUT /articles/_doc/203
{ "title": "Debugging JavaScript in the browser" }

PUT /articles/_doc/118
{ "title": "Promises and contracts in law" }

PUT /articles/_doc/445
{ "title": "Keeping promises to your team" }
```

- Run them one at a time, or select all five and press play once.
- `_doc` means "a document", and the number is its ID.
- `"result": "created"` means a new document was saved. `"updated"` means that ID already existed.
- You didn't have to define `title` first. Elasticsearch adds a field the first time it sees one.

**Step 3: search**

```
GET /articles/_search
{
  "query": { "match": { "title": "javascript promises" } }
}
```

- `match` means "find these words", and `title` is where to look.
- Session 1's `?q=` was a shortcut. This JSON form gives you more control.

**Read the answer**

This is the real answer, shortened and with the scores rounded:

```
"hits": {
  "total": { "value": 5 },
  "hits": [
    { "_id": "42", "_score": 0.98, "_source": { "title": "JavaScript promises explained" } },
    { "_id": "87", "_score": 0.84, "_source": { "title": "JavaScript arrays" } },
    ...
  ]
}
```

| Part | What it is |
|------|------------|
| outer `hits` | The results section |
| `total` | How many documents matched |
| inner `hits` | The list of matches |
| `_id` | Which document |
| `_score` | How good the match is. Best comes first. |
| `_source` | The document you saved |

> **Before Chunk 6,** you need exactly these five articles, each saved once, or your numbers won't match. To start again, run `DELETE /articles` and repeat steps 1 and 2. It removes everything in `articles`, with no undo.

You've searched your own documents. The next question is: can you see the shards, maps and scores from Session 1 for yourself?

### Quiz

**Q3.** You want to save an article with the ID 500 and the title "Learning CSS". Write the request here, but don't run it.

<details>
<summary>Answer</summary>

PUT /articles/_doc/500
{ "title": "Learning CSS" }

PUT saves it, articles is the ES index, _doc means a document, and 500 is the ID.

</details>

**Q4.** In a search answer, what do `_score` and `_source` tell you?

<details>
<summary>Answer</summary>

_score says how good the match is, and results are listed from the highest score down. _source is the original document that was saved, such as the article's title.

</details>

## Chunk 6 — See Your Shards, Maps and Scores

1. Your five articles are saved and searchable.
2. Session 1 made claims about shards, maps and scores.
3. You can check each one. Guess the answer before you press play.

**Are the articles split into 3 shards?**

```
GET /_cat/shards/articles?v&h=shard,docs,node
```

```
shard docs node
0        2 6da245ea1623
1        1 6da245ea1623
2        2 6da245ea1623
```

- `docs` counts the documents in each shard: 2, 1 and 2, as in Session 1's picture.
- The `node` name is made up by Docker, so yours will differ. It's the same on every line, because you have one node, not two.
- `_cat` answers with a plain table instead of JSON. `v` adds the headings, and `h` picks the columns.

**Which words did article 42 add to the map?**

```
GET /articles/_termvectors/42?fields=title
```

- Look under `terms`: `explained`, `javascript` and `promises`. They're lowercase, as Session 1 said.
- The rest is detail, such as each word's position in the title.
- This is one article's part of the map. Elasticsearch has no simple request that shows the whole map.

**Does "promise" find "promises"?**

```
GET /articles/_search
{ "query": { "match": { "title": "promise" } } }
```

- `total` is 0. The map holds `promises`, and `promise` isn't the same word.

**Do shards really judge rare words separately?**

In your search, 118 scored 0.59 and 445 scored 0.17, though both only have "promises". Now ask Elasticsearch to count words across all the shards first:

```
GET /articles/_search?search_type=dfs_query_then_fetch
{ "query": { "match": { "title": "javascript promises" } } }
```

| Article | Each shard alone | All shards together |
|------|------------|------------|
| 42 | 0.98 | 1.20 |
| 87 | 0.84 | 0.68 |
| 118 | 0.59 | 0.49 |
| 203 | 0.29 | 0.49 |
| 445 | 0.17 | 0.49 |

- 118 and 445 now score the same: each has the word once, in a title of five words.
- A higher number doesn't mean a better search. Only the order within a column matters.
- `dfs` is the part that means "count across all shards first". It adds extra work, and large sites rarely need it.

You've now seen the split, the map and the scores working. But "promise" finds nothing, and a real user would call that broken. The next question is: how do you make the results better?

### Quiz

**Q5.** All three of your shards show the same node name. Why, and what would be different with a second machine?

<details>
<summary>Answer</summary>

There is only one running copy of Elasticsearch, so one node holds all three shards. With a second node, Elasticsearch could spread the shards over both, and the table would show two node names. It could also keep copies of shards on the other machine.

</details>

**Q6.** A search for "promise" finds nothing, even though three titles contain "promises". Explain why, using the map.

<details>
<summary>Answer</summary>

The map only holds the exact words the analyzer produced when the articles were saved, and that includes "promises" but not "promise". The search looks up "promise", finds no entry, and returns nothing. It doesn't go back and read the articles.

</details>
