# Corrigé — Séance 2 · Neo4j et Cypher (enseignant)

Vérifié contre le seed du 1er décembre 2026 (278 nœuds, 1 946 relations). Le fichier `solutions.cypher` rejoue tout en une commande, identique sous Windows, macOS et Linux :

`docker exec zwipe-neo4j cypher-shell --format plain -f /lab/solutions.cypher`

(puis recharger le seed, le bloc C écrit et supprime : `docker exec zwipe-neo4j cypher-shell -f /lab/seed.cypher`).

## Bloc A

```cypher
// A1
MATCH (:User {pseudo: 'lea.scrolls'})-[:SUIT]->(x:User)
RETURN x.pseudo ORDER BY x.pseudo;                                   // 6 pseudos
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
//   sans « a.id < b.id » on obtient 34 : chaque paire est trouvée dans les deux sens
// A7
MATCH (u:User) WHERE NOT (u)-[:A_PUBLIE]->(:Video) RETURN u.pseudo;  // kylian.pas.mbappe
// A8
MATCH (s:Son)<-[:UTILISE]-(v:Video)
RETURN s.titre, s.artiste, count(v) AS videos ORDER BY videos DESC LIMIT 3;
```

Points à faire dire :

- A2 : la flèche se lit comme une phrase. `(lea)<-[:SUIT]-(x)` = « x suit Léa ».
- A5 : pas de `GROUP BY`. Tout ce qui n'est pas agrégé dans `RETURN` sert de clé de regroupement.
- A8 : `null` n'est pas stocké. Une propriété absente et une propriété `null` sont la même chose.

## Bloc B

```cypher
// B1
MATCH (lea:User {pseudo: 'lea.scrolls'})-[:SUIT]->(:User)-[:SUIT]->(fof:User)
WHERE fof <> lea AND NOT (lea)-[:SUIT]->(fof)
RETURN count(DISTINCT fof), count(*);                                // 19 personnes, 24 chemins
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
RETURN [n IN nodes(p) | n.pseudo], length(p);                         // longueur 3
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

Points à faire dire :

- B2 : sans `NOT (lea)-[:A_PUBLIE]->(v)`, la vidéo n° 1 est celle de Léa (3 amis l'ont aimée). C'est le bug de recommandation le plus classique.
- B2 : le `WITH v, count(ami)` est obligatoire avant de trier sur `v.vues`. Après une agrégation, seules les clés de regroupement restent visibles.
- B3 : la seule personne non atteignable depuis Léa est `emma.books`.
- B3 : ne **jamais** écrire `(lea)-[:SUIT*]->(x)` sans `shortestPath` ni borne. Sur ce petit graphe : 211 chemins jusqu'à 3 sauts, 1 289 jusqu'à 4, 42 906 jusqu'à 6, et la requête sans borne ne rend pas la main. Si un étudiant bloque son Neo4j : `docker restart zwipe-neo4j`.
- B4 : `shortestPath` en renvoie un seul, pas forcément le même d'une machine à l'autre. Accepter tout chemin de longueur 3.

## Bloc C

```cypher
// C1  (à exécuter deux fois)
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
// C4  (à exécuter deux fois)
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

Points à faire dire :

- C1 : `MERGE` sur la **clé** seulement (`pseudo`), le reste dans `ON CREATE SET`. `MERGE (u:User {pseudo: 'x', pays: 'FR'})` recrée un nœud si le pays diffère… et ici la contrainte d'unicité le refuse.
- C3 : si un étudiant écrit `MERGE (moi)-[:A_PUBLIE]->(v:Video {…})-[:A_POUR_TAG]->(h:Hashtag {nom: '#nosql'})`, il obtient une violation de contrainte. `MERGE` cherche le motif **entier** ; s'il ne le trouve pas, il crée **tout**, y compris un second `#nosql`. Un `MERGE` par élément.
- C5 : c'est la discussion de modélisation de la séance. Tant qu'on filtre seulement (`WHERE u.pays = 'FR'`), une propriété suffit. Dès qu'on traverse (« les créateurs populaires dans mon pays »), un nœud.
- C6 : pas de `ON DELETE CASCADE` ici non plus, mais `DETACH DELETE` fait la moitié du travail (les relations). Les nœuds voisins restent.

## Bloc D

| | Requête piège | Correcte | Pourquoi |
|---|---|---|---|
| D1 | 35 | 44 | `null <> 18` vaut `null`, la ligne est écartée. 9 utilisateurs sans âge. Inverse de MongoDB (séance 1, C1 : 44 puis 35). |
| D2 | 15 | 6 | Motif sans flèche : les deux sens. 6 abonnements + 9 abonnés. |
| D3 | 0 | 6 | Type de relation sensible à la casse. Avertissement seulement (visible dans le Browser, en jaune). |
| D4 | 36 et 36 | 3 et 12 | Deux motifs dans le même `MATCH` : produit des lignes. `count(DISTINCT …)` ou `WITH`. |

Version « en deux temps » de D4, plus lisible et plus rapide sur de gros volumes :

```cypher
MATCH (u:User {pseudo: 'margot.lyon'})
OPTIONAL MATCH (u)-[:A_PUBLIE]->(v:Video)
WITH u, count(v) AS videos
OPTIONAL MATCH (u)<-[:SUIT]-(f:User)
RETURN videos, count(f) AS abonnes;                                   // 3, 12
```
