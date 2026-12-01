// ============================================================
//  solutions.cypher — corrigé rejouable des exercices de la séance 2
//  Usage : docker exec zwipe-neo4j cypher-shell --format plain -f /lab/solutions.cypher
//  Le bloc C modifie le graphe : le script recharge le seed à la fin… en le relançant :
//          docker exec zwipe-neo4j cypher-shell -f /lab/seed.cypher
// ============================================================

// ---------- Bloc A · Motifs ----------
// A1
MATCH (:User {pseudo: 'lea.scrolls'})-[:SUIT]->(x:User)
RETURN x.pseudo AS A1_abonnement ORDER BY A1_abonnement;

// A2
MATCH (:User {pseudo: 'lea.scrolls'})<-[:SUIT]-(x:User)
RETURN count(x) AS A2_abonnes;

// A3
MATCH (u:User) WHERE u.pays = 'FR' AND u.age < 20
RETURN count(u) AS A3_fr_moins_de_20;

// A4
MATCH (:User {pseudo: 'lea.scrolls'})-[:A_PUBLIE]->(v:Video)
RETURN v.titre AS A4_titre, v.vues AS vues ORDER BY vues DESC LIMIT 3;

// A5
MATCH (h:Hashtag)<-[:A_POUR_TAG]-(v:Video)
RETURN h.nom AS A5_hashtag, count(v) AS videos ORDER BY videos DESC, A5_hashtag LIMIT 5;

// A6
MATCH (a:User)-[:SUIT]->(b:User)-[:SUIT]->(a)
WHERE a.id < b.id
RETURN count(*) AS A6_paires_reciproques;

// A7
MATCH (u:User) WHERE NOT (u)-[:A_PUBLIE]->(:Video)
RETURN u.pseudo AS A7_sans_video;

// A8
MATCH (s:Son)<-[:UTILISE]-(v:Video)
RETURN s.titre AS A8_son, s.artiste AS artiste, count(v) AS videos ORDER BY videos DESC LIMIT 3;

// ---------- Bloc B · Parcourir ----------
// B1
MATCH (lea:User {pseudo: 'lea.scrolls'})-[:SUIT]->(:User)-[:SUIT]->(fof:User)
WHERE fof <> lea AND NOT (lea)-[:SUIT]->(fof)
RETURN count(DISTINCT fof) AS B1_personnes, count(*) AS chemins;

// B2
MATCH (lea:User {pseudo: 'lea.scrolls'})-[:SUIT]->(ami:User)-[:A_AIME]->(v:Video)
WHERE NOT (lea)-[:A_AIME]->(v) AND NOT (lea)-[:A_PUBLIE]->(v)
WITH v, count(ami) AS amis
RETURN v.titre AS B2_titre, amis, v.vues AS vues ORDER BY amis DESC, vues DESC LIMIT 5;

// B3
MATCH (lea:User {pseudo: 'lea.scrolls'})
MATCH p = shortestPath((lea)-[:SUIT*]->(x:User))
WHERE x <> lea
RETURN length(p) AS B3_sauts, count(x) AS personnes ORDER BY B3_sauts;

// B4
MATCH p = shortestPath((:User {pseudo: 'lea.scrolls'})-[:SUIT*]->(:User {pseudo: 'aaron.tech'}))
RETURN [n IN nodes(p) | n.pseudo] AS B4_chemin, length(p) AS sauts;

MATCH p = allShortestPaths((:User {pseudo: 'lea.scrolls'})-[:SUIT*]->(:User {pseudo: 'aaron.tech'}))
RETURN count(p) AS B4_nombre_de_plus_courts_chemins;

// B5
MATCH (lea:User {pseudo: 'lea.scrolls'})-[:A_AIME]->(:Video)<-[:A_AIME]-(voisin:User)-[:A_AIME]->(reco:Video)
WHERE NOT (lea)-[:A_AIME]->(reco) AND NOT (lea)-[:A_PUBLIE]->(reco)
WITH reco, count(*) AS score
RETURN reco.titre AS B5_titre, score ORDER BY score DESC, reco.id LIMIT 5;

// B6
MATCH (h1:Hashtag)<-[:A_POUR_TAG]-(v:Video)-[:A_POUR_TAG]->(h2:Hashtag)
WHERE h1.nom < h2.nom
RETURN h1.nom AS B6_hashtag1, h2.nom AS hashtag2, count(v) AS videos ORDER BY videos DESC, B6_hashtag1, hashtag2 LIMIT 3;

// ---------- Bloc C · Écrire ----------
// C1
MERGE (moi:User {pseudo: 'prof.nosql'})
ON CREATE SET moi.id = 51, moi.pays = 'FR', moi.badges = ['early'], moi.inscritLe = date('2026-12-01')
RETURN moi.pseudo AS C1_pseudo, moi.id AS id;

// C2
MATCH (moi:User {pseudo: 'prof.nosql'})
MATCH (cible:User) WHERE cible.pseudo IN ['lea.scrolls', 'aaron.tech']
MERGE (moi)-[s:SUIT]->(cible)
ON CREATE SET s.depuis = date('2026-12-01')
RETURN count(s) AS C2_abonnements;

// C3
MATCH (moi:User {pseudo: 'prof.nosql'})
CREATE (moi)-[:A_PUBLIE]->(v:Video {id: 2001, titre: 'Ma première requête Cypher', duree: 42, vues: 0, publieLe: date('2026-12-01')})
WITH v
UNWIND ['#nosql', '#neo4j'] AS nom
MERGE (h:Hashtag {nom: nom})
MERGE (v)-[:A_POUR_TAG]->(h)
RETURN count(h) AS C3_hashtags_lies;

MATCH (h:Hashtag) RETURN count(h) AS C3_hashtags_au_total;

// C4 (exécuté deux fois : MERGE ne crée pas de doublon)
MATCH (moi:User {pseudo: 'prof.nosql'}), (v:Video {id: 1158})
MERGE (moi)-[a:A_AIME]->(v) ON CREATE SET a.le = date('2026-12-01');
MATCH (moi:User {pseudo: 'prof.nosql'}), (v:Video {id: 1158})
MERGE (moi)-[a:A_AIME]->(v) ON CREATE SET a.le = date('2026-12-01');
MATCH (:User {pseudo: 'prof.nosql'})-[a:A_AIME]->(:Video {id: 1158})
RETURN count(a) AS C4_relations_A_AIME;

// C5
MATCH (u:User)
MERGE (p:Pays {code: u.pays})
MERGE (u)-[:HABITE]->(p);
MATCH (p:Pays)<-[:HABITE]-(u:User)
RETURN p.code AS C5_pays, count(u) AS habitants ORDER BY habitants DESC, C5_pays LIMIT 3;

// C6 : d'abord la vidéo, puis le profil. « DELETE moi » seul échoue tant qu'il reste des relations.
MATCH (:User {pseudo: 'prof.nosql'})-[:A_PUBLIE]->(v:Video) DETACH DELETE v;
MATCH (moi:User {pseudo: 'prof.nosql'}) DETACH DELETE moi;
MATCH (n) WHERE (n:User AND n.pseudo = 'prof.nosql') OR (n:Video AND n.id = 2001)
RETURN count(n) AS C6_il_reste;

// ---------- Bloc D · Pièges ----------
// D1
MATCH (u:User) WHERE u.age <> 18 RETURN count(u) AS D1_piege;
MATCH (u:User) WHERE u.age IS NULL OR u.age <> 18 RETURN count(u) AS D1_correct;

// D2
MATCH (:User {pseudo: 'lea.scrolls'})-[:SUIT]-(x:User) RETURN count(x) AS D2_piege;
MATCH (:User {pseudo: 'lea.scrolls'})-[:SUIT]->(x:User) RETURN count(x) AS D2_correct;

// D3
MATCH (:User {pseudo: 'lea.scrolls'})-[:Suit]->(x:User) RETURN count(x) AS D3_piege;

// D4
MATCH (u:User {pseudo: 'margot.lyon'})-[:A_PUBLIE]->(v:Video), (u)<-[:SUIT]-(f:User)
RETURN count(v) AS D4_piege_videos, count(f) AS D4_piege_abonnes;
MATCH (u:User {pseudo: 'margot.lyon'})-[:A_PUBLIE]->(v:Video), (u)<-[:SUIT]-(f:User)
RETURN count(DISTINCT v) AS D4_correct_videos, count(DISTINCT f) AS D4_correct_abonnes;
