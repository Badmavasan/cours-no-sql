# Exercises — Session 2 · Neo4j and Cypher on the "Zwipe" graph

Prerequisite: `docker compose up -d` in the `lab` folder, then wait until `docker logs zwipe-graph-seed` shows `✅ Graphe Zwipe prêt` ("Zwipe graph ready").

Two ways to type your queries, your choice, identical on Windows, macOS and Linux:

- **Neo4j Browser** (recommended, nothing to install): http://localhost:7474, choose **No authentication**, then **Connect**. You see the graph.
- **cypher-shell**: `docker exec -it zwipe-neo4j cypher-shell`. Every query ends with `;`. Quit with `:exit`.

The graph contains the **same** users, follows and videos as the MongoDB database of session 1:

```
(:User)-[:SUIT {depuis}]->(:User)            (:Video)-[:A_POUR_TAG]->(:Hashtag)
(:User)-[:A_PUBLIE]->(:Video)                (:Video)-[:UTILISE]->(:Son)
(:User)-[:A_AIME {le}]->(:Video)             (:Video)-[:EN_DUO_AVEC {type}]->(:User)
```

Names are in French, as in session 1. Glossary:

| In the graph | Meaning | In the graph | Meaning |
|---|---|---|---|
| `SUIT` | follows | `pseudo` | username |
| `A_PUBLIE` | posted | `pays` | country |
| `A_AIME` | liked | `inscritLe` | signed up on |
| `A_POUR_TAG` | has tag | `titre`, `duree`, `vues` | title, duration (s), views |
| `UTILISE` | uses (a sound) | `publieLe`, `ville` | posted on, city |
| `EN_DUO_AVEC` | duet with | `nom`, `artiste` | name, artist |
| `depuis`, `le` | since, on (dates) | `Son` | sound |

Properties: `User` (`id`, `pseudo`, `pays`, `age`, `bio`, `badges`, `premium`, `inscritLe`), `Video` (`id`, `titre`, `duree`, `vues`, `publieLe`, `ville`, `filtre`, `sousTitres`), `Hashtag` (`nom`), `Son` (`titre`, `artiste`). Some are missing on some nodes.

Each expected answer is folded under "Expected result". Try before you open it. If you have broken the graph, reload it, it is deterministic:

```
docker exec zwipe-neo4j cypher-shell -f /lab/seed.cypher
```

---

## Block A · Patterns (find, filter, count)

**A1.** The usernames of the accounts that `lea.scrolls` follows, in alphabetical order.
<details><summary>Expected result</summary>

```
ambre.sun, ayoub.drip, enzo.drift, lina.v, margot.lyon, ninon.bio
```
</details>

**A2.** How many accounts follow `lea.scrolls`? (Mind the direction of the arrow.)
<details><summary>Expected result</summary>

`9`
</details>

**A3.** How many French users (`pays` = `'FR'`) are strictly under 20?
<details><summary>Expected result</summary>

`8`, like exercise A2 of session 1: it is the same data.
</details>

**A4.** The 3 most viewed videos posted by `lea.scrolls`. `titre` and `vues`.
<details><summary>Expected result</summary>

```
Je réponds à vos commentaires              2458286
Day in my life (version étudiant fauché)   1645871
Tuto : paraître productif                  1273903
```
</details>

**A5.** The 5 most used hashtags, with their number of videos.
<details><summary>Expected result</summary>

```
#etudiant   39
#sneakers   37
#lego       36
#humour     33
#tuto       32
```
</details>

**A6.** How many **pairs** of users follow each other? (A pair counts once, not twice.)
<details><summary>Expected result</summary>

`17`
</details>

**A7.** Which user has not posted any video? Hint: a pattern can be used as a condition in `WHERE NOT`.
<details><summary>Expected result</summary>

`kylian.pas.mbappe` (only one)
</details>

**A8.** The 3 most used sounds: title, artist, number of videos. What do you notice about the third one?
<details><summary>Expected result</summary>

```
Pas de panique   Les Index       34
Goal 2026        Stadium Kids    27
son original     null            26
```

"son original" has no `artiste` property: a missing property is `null`. There is no empty column to store.
</details>

---

## Block B · Traversing (several hops, paths, recommendations)

**B1.** The "friends of friends" of `lea.scrolls`: the accounts followed by the accounts she follows, that she does not already follow, and that are not herself. How many distinct people, and through how many paths?
<details><summary>Expected result</summary>

`19` people, `24` paths. The difference comes from people reachable through two different friends.
</details>

**B2.** Use case U3 of session 1, "Your friends liked": the videos liked by the accounts `lea.scrolls` follows, that she has not already liked and has not posted, ranked by number of friends who liked them, then by views. Top 5: `titre`, number of friends, `vues`.
<details><summary>Expected result</summary>

```
GRWM avant le partiel            2   2417130
Tuto : paraître productif        2   2229714
Bug SQL à 3h du matin            2   1896157
Drop de sneakers, j'ai pas eu    2   1727385
Unboxing du rien                 2   1155735
```

If "Day in my life (version étudiant fauché)" comes first with 3 friends, you are recommending Léa her own video.
</details>

**B3.** How many hops away from `lea.scrolls` is each user, following the arrows in their direction? Give the number of people at 1, 2, 3… hops. Hint: `shortestPath` and `length`.
<details><summary>Expected result</summary>

```
1 hop     6
2 hops   19
3 hops   21
4 hops    2
```

48 people out of 49: only one cannot be reached. The network is a "small world".
</details>

**B4.** The shortest path of follows from `lea.scrolls` to `aaron.tech`: its length, and the usernames it goes through. How many different shortest paths are there?
<details><summary>Expected result</summary>

Length `3`. One possible path: `lea.scrolls → enzo.drift → noah_2k8 → aaron.tech`. There are `9` shortest paths (`allShortestPaths`), so yours may differ.
</details>

**B5.** Recommendation by shared tastes: the videos liked by the users who liked at least one video in common with `lea.scrolls`, excluding the videos she has already liked or posted. Score = number of paths. Top 5.
<details><summary>Expected result</summary>

```
Ratio + pas de base de données        11
Tuto : paraître productif             10
Transition fit check                   9
Ski à Milan-Cortina, vlog 1            9
Le but de la finale, mais en LEGO      9
```

(On equal scores, sorted by ascending video `id`.)
</details>

**B6.** The 3 pairs of hashtags that most often appear on the same video.
<details><summary>Expected result</summary>

```
#etudiant   #vlog      10
#etudiant   #pourtoi    9
#fitcheck   #recette    9
```
</details>

---

## Block C · Writing (CREATE, MERGE, SET, DELETE)

Do this block in order, each step depends on the previous one.

**C1.** Create your profile with `MERGE`: a `User` with your `pseudo` (unique), `id: 51`, your `pays`, `badges: ['early']`, `inscritLe: date()`. Run the query **twice**: how many nodes carry your username?
<details><summary>Expected result</summary>

Only one. `MERGE` searches first, and only creates if nothing matches. Put the properties in `ON CREATE SET`.
</details>

**C2.** Follow `lea.scrolls` and `aaron.tech`, with a `depuis: date()` property on the relationship.
<details><summary>Expected result</summary>

`2` `SUIT` relationships created.
</details>

**C3.** Post a video (`id: 2001`, `titre`, `duree`, `vues: 0`, `publieLe`) and tag it with `#nosql` (which exists) and `#neo4j` (which does not), without creating a duplicate hashtag.
<details><summary>Expected result</summary>

The graph now contains `21` hashtags, not 22: `MERGE (h:Hashtag {nom: …})` reused `#nosql` and created `#neo4j`.
</details>

**C4.** Like the most viewed video of `lea.scrolls` (`id: 1158`), with the date on the relationship. Run the query twice: how many `A_AIME` relationships between you and this video?
<details><summary>Expected result</summary>

`1` with `MERGE`. With `CREATE`, you would have `2`: Neo4j allows several relationships of the same type between two nodes.
</details>

**C5.** Remodelling. The country is a property. Turn it into a node: one `Pays {code}` node per value, and a `HABITE` ("lives in") relationship from each user to their country. Which are the 3 most represented countries?
<details><summary>Expected result</summary>

```
FR   22   (23 if you chose FR)
DZ    7
BE    5
```

Two `MERGE` clauses in a single query are enough. Property or node? A node as soon as you want to **go through** the value to link things.
</details>

**C6.** Delete your video cleanly, then your profile. First try `MATCH (moi:User {pseudo: '…'}) DELETE moi` and read the error.
<details><summary>Expected result</summary>

`Cannot delete node<…>, because it still has relationships.` You need `DETACH DELETE`, which deletes the node and its relationships. Delete the video first, otherwise it stays in the graph with no author. Then reload the seed.
</details>

---

## Block D · Traps (the result is wrong, there is no error)

Each query below "works" and returns a number. Run it, write the corrected version, and **explain the gap** in one sentence.

**D1.** "The users who are not 18": `MATCH (u:User) WHERE u.age <> 18 RETURN count(u)`
<details><summary>Expected result</summary>

`35` with the trap query, `44` if you also want those whose age is unknown (`u.age IS NULL OR u.age <> 18`). In Cypher, `null <> 18` is `null`, so the row is dropped. This is **the opposite** of trap C1 in session 1, where MongoDB counted the 9 users with no age. Neither database is wrong: you have to decide.
</details>

**D2.** "The accounts Léa follows": `MATCH (:User {pseudo: 'lea.scrolls'})-[:SUIT]-(x:User) RETURN count(x)`
<details><summary>Expected result</summary>

`15` with the trap query, `6` with the right one. Without an arrowhead, the pattern accepts both directions: 6 followed + 9 followers.
</details>

**D3.** "The accounts Léa follows", again: `MATCH (:User {pseudo: 'lea.scrolls'})-[:Suit]->(x:User) RETURN count(x)`
<details><summary>Expected result</summary>

`0`. Labels and relationship types are case-sensitive: `Suit` does not exist. No error, only a warning that nobody reads.
</details>

**D4.** "How many videos and how many followers does margot.lyon have?":
`MATCH (u:User {pseudo: 'margot.lyon'})-[:A_PUBLIE]->(v:Video), (u)<-[:SUIT]-(f:User) RETURN count(v), count(f)`
<details><summary>Expected result</summary>

`36` and `36` with the trap query, `3` and `12` with the right one. The two patterns combine: 3 videos × 12 followers = 36 rows. You need `count(DISTINCT …)`, or to count in two steps with `WITH`.
</details>

---

## Going further (optional)

- Prefix B2 with `PROFILE` and read the plan: how many "db hits"? Which node does the query start from, and thanks to which index?
- Rewrite B1 in SQL on `users` and `follows` tables. How many joins? And for 3 levels?
- Redo B3 in MongoDB (session 1) with `$graphLookup` on the `abonnements` array. Which of the two queries would you rather re-read in six months?
- Find the "niche influencers": for each hashtag, the author whose videos carrying that hashtag received the most `A_AIME`.
