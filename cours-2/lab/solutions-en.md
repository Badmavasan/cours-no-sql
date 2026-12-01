# Answer key — Session 2 · Neo4j and Cypher (teacher)

Checked against the seed of 1 December 2026 (278 nodes, 1,946 relationships). The file `solutions.cypher` replays everything in one command, identical on Windows, macOS and Linux:

`docker exec zwipe-neo4j cypher-shell --format plain -f /lab/solutions.cypher`

(then reload the seed, since block C writes and deletes: `docker exec zwipe-neo4j cypher-shell -f /lab/seed.cypher`).

## Block A

```cypher
// A1
MATCH (:User {pseudo: 'lea.scrolls'})-[:SUIT]->(x:User)
RETURN x.pseudo ORDER BY x.pseudo;                                   // 6 usernames
// A2
MATCH (:User {pseudo: 'lea.scrolls'})<-[:SUIT]-(x:User) RETURN count(x);   // 9
// A3
MATCH (u:User) WHERE u.pays = 'FR' AND u.age < 20 RETURN count(u);         // 8
// A4
MATCH (:User {pseudo: 'lea.scrolls'})-[:A_PUBLIE]->(v:Video)
RETURN v.titre, v.vues ORDER BY v.vues DESC LIMIT 3;
// A5
MATCH (h:Hashtag)<-[:A_POUR_TAG]-(v:Video)
RETURN h.nom, count(v) AS videos ORDER BY videos DESC, h.nom LIMIT 5;
// A6
MATCH (a:User)-[:SUIT]->(b:User)-[:SUIT]->(a)
WHERE a.id < b.id RETURN count(*);                                   // 17
//   without "a.id < b.id" you get 34: each pair is found in both directions
// A7
MATCH (u:User) WHERE NOT (u)-[:A_PUBLIE]->(:Video) RETURN u.pseudo;  // kylian.pas.mbappe
// A8
MATCH (s:Son)<-[:UTILISE]-(v:Video)
RETURN s.titre, s.artiste, count(v) AS videos ORDER BY videos DESC LIMIT 3;
```

Points to draw out:

- A2: the arrow reads like a sentence. `(lea)<-[:SUIT]-(x)` = "x follows Léa".
- A5: no `GROUP BY`. Everything that is not aggregated in `RETURN` is used as the grouping key.
- A8: `null` is not stored. A missing property and a `null` property are the same thing.

## Block B

```cypher
// B1
MATCH (lea:User {pseudo: 'lea.scrolls'})-[:SUIT]->(:User)-[:SUIT]->(fof:User)
WHERE fof <> lea AND NOT (lea)-[:SUIT]->(fof)
RETURN count(DISTINCT fof), count(*);                                // 19 people, 24 paths
// B2
MATCH (lea:User {pseudo: 'lea.scrolls'})-[:SUIT]->(ami:User)-[:A_AIME]->(v:Video)
WHERE NOT (lea)-[:A_AIME]->(v) AND NOT (lea)-[:A_PUBLIE]->(v)
WITH v, count(ami) AS amis
RETURN v.titre, amis, v.vues ORDER BY amis DESC, v.vues DESC LIMIT 5;
// B3
MATCH (lea:User {pseudo: 'lea.scrolls'})
MATCH p = shortestPath((lea)-[:SUIT*]->(x:User))
WHERE x <> lea
RETURN length(p) AS sauts, count(x) ORDER BY sauts;                   // 6, 19, 21, 2
// B4
MATCH p = shortestPath((:User {pseudo: 'lea.scrolls'})-[:SUIT*]->(:User {pseudo: 'aaron.tech'}))
RETURN [n IN nodes(p) | n.pseudo], length(p);                         // length 3
MATCH p = allShortestPaths((:User {pseudo: 'lea.scrolls'})-[:SUIT*]->(:User {pseudo: 'aaron.tech'}))
RETURN count(p);                                                      // 9
// B5
MATCH (lea:User {pseudo: 'lea.scrolls'})-[:A_AIME]->(:Video)<-[:A_AIME]-(voisin:User)-[:A_AIME]->(reco:Video)
WHERE NOT (lea)-[:A_AIME]->(reco) AND NOT (lea)-[:A_PUBLIE]->(reco)
WITH reco, count(*) AS score
RETURN reco.titre, score ORDER BY score DESC, reco.id LIMIT 5;
// B6
MATCH (h1:Hashtag)<-[:A_POUR_TAG]-(v:Video)-[:A_POUR_TAG]->(h2:Hashtag)
WHERE h1.nom < h2.nom
RETURN h1.nom, h2.nom, count(v) AS videos ORDER BY videos DESC, h1.nom, h2.nom LIMIT 3;
```

Points to draw out:

- B2: without `NOT (lea)-[:A_PUBLIE]->(v)`, video number 1 is Léa's own (3 friends liked it). It is the most classic recommendation bug.
- B2: the `WITH v, count(ami)` is required before sorting on `v.vues`. After an aggregation, only the grouping keys stay visible.
- B3: the only person who cannot be reached from Léa is `emma.books`.
- B3: **never** write `(lea)-[:SUIT*]->(x)` without `shortestPath` or a bound. On this small graph: 211 paths up to 3 hops, 1,289 up to 4, 42,906 up to 6, and the unbounded query never returns. If a student freezes their Neo4j: `docker restart zwipe-neo4j`.
- B4: `shortestPath` returns a single one, not necessarily the same from one machine to another. Accept any path of length 3.

## Block C

```cypher
// C1  (run twice)
MERGE (moi:User {pseudo: 'moi.nosql'})
ON CREATE SET moi.id = 51, moi.pays = 'FR', moi.badges = ['early'], moi.inscritLe = date();
// C2
MATCH (moi:User {pseudo: 'moi.nosql'})
MATCH (cible:User) WHERE cible.pseudo IN ['lea.scrolls', 'aaron.tech']
MERGE (moi)-[s:SUIT]->(cible) ON CREATE SET s.depuis = date();
// C3
MATCH (moi:User {pseudo: 'moi.nosql'})
CREATE (moi)-[:A_PUBLIE]->(v:Video {id: 2001, titre: 'Ma première requête Cypher', duree: 42, vues: 0, publieLe: date()})
WITH v
UNWIND ['#nosql', '#neo4j'] AS nom
MERGE (h:Hashtag {nom: nom})
MERGE (v)-[:A_POUR_TAG]->(h);
// C4  (run twice)
MATCH (moi:User {pseudo: 'moi.nosql'}), (v:Video {id: 1158})
MERGE (moi)-[a:A_AIME]->(v) ON CREATE SET a.le = date();
// C5
MATCH (u:User)
MERGE (p:Pays {code: u.pays})
MERGE (u)-[:HABITE]->(p);
MATCH (p:Pays)<-[:HABITE]-(u:User)
RETURN p.code, count(u) AS habitants ORDER BY habitants DESC LIMIT 3;
// C6
MATCH (:User {pseudo: 'moi.nosql'})-[:A_PUBLIE]->(v:Video) DETACH DELETE v;
MATCH (moi:User {pseudo: 'moi.nosql'}) DETACH DELETE moi;
```

Points to draw out:

- C1: `MERGE` on the **key** only (`pseudo`), the rest in `ON CREATE SET`. `MERGE (u:User {pseudo: 'x', pays: 'FR'})` creates a new node if the country differs… and here the uniqueness constraint rejects it.
- C3: if a student writes `MERGE (moi)-[:A_PUBLIE]->(v:Video {…})-[:A_POUR_TAG]->(h:Hashtag {nom: '#nosql'})`, they get a constraint violation. `MERGE` looks for the **whole** pattern; if it does not find it, it creates **everything**, including a second `#nosql`. One `MERGE` per element.
- C5: this is the modelling discussion of the session. As long as you only filter (`WHERE u.pays = 'FR'`), a property is enough. As soon as you traverse ("popular creators in my country"), a node.
- C6: no `ON DELETE CASCADE` here either, but `DETACH DELETE` does half the work (the relationships). The neighbouring nodes stay.

## Block D

| | Trap query | Correct | Why |
|---|---|---|---|
| D1 | 35 | 44 | `null <> 18` is `null`, the row is dropped. 9 users with no age. The opposite of MongoDB (session 1, C1: 44 then 35). |
| D2 | 15 | 6 | Pattern without an arrowhead: both directions. 6 followed + 9 followers. |
| D3 | 0 | 6 | Relationship type is case-sensitive. Warning only (visible in the Browser, in yellow). |
| D4 | 36 and 36 | 3 and 12 | Two patterns in the same `MATCH`: product of the rows. `count(DISTINCT …)` or `WITH`. |

"Two-step" version of D4, more readable and faster on large volumes:

```cypher
MATCH (u:User {pseudo: 'margot.lyon'})
OPTIONAL MATCH (u)-[:A_PUBLIE]->(v:Video)
WITH u, count(v) AS videos
OPTIONAL MATCH (u)<-[:SUIT]-(f:User)
RETURN videos, count(f) AS abonnes;                                   // 3, 12
```
