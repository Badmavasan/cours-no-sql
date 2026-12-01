# Exercices — Séance 2 · Neo4j et Cypher sur le graphe « Zwipe »

Prérequis : `docker compose up -d` dans le dossier `lab`, puis attendre que `docker logs zwipe-graph-seed` affiche `✅ Graphe Zwipe prêt`.

Deux façons de taper vos requêtes, au choix, identiques sous Windows, macOS et Linux :

- **Neo4j Browser** (conseillé, rien à installer) : http://localhost:7474, choisir **No authentication**, puis **Connect**. Vous voyez le graphe.
- **cypher-shell** : `docker exec -it zwipe-neo4j cypher-shell`. Chaque requête se termine par `;`. Quitter avec `:exit`.

Le graphe contient les **mêmes** utilisateurs, abonnements et vidéos que la base MongoDB de la séance 1 :

```
(:User)-[:SUIT {depuis}]->(:User)            (:Video)-[:A_POUR_TAG]->(:Hashtag)
(:User)-[:A_PUBLIE]->(:Video)                (:Video)-[:UTILISE]->(:Son)
(:User)-[:A_AIME {le}]->(:Video)             (:Video)-[:EN_DUO_AVEC {type}]->(:User)
```

Propriétés : `User` (`id`, `pseudo`, `pays`, `age`, `bio`, `badges`, `premium`, `inscritLe`), `Video` (`id`, `titre`, `duree`, `vues`, `publieLe`, `ville`, `filtre`, `sousTitres`), `Hashtag` (`nom`), `Son` (`titre`, `artiste`). Certaines sont absentes sur certains nœuds.

Chaque réponse attendue est repliée sous « Résultat attendu ». Essayez avant d'ouvrir. Si vous avez cassé le graphe, rechargez-le, il est déterministe :

```
docker exec zwipe-neo4j cypher-shell -f /lab/seed.cypher
```

---

## Bloc A · Motifs (trouver, filtrer, compter)

**A1.** Les pseudos des comptes que `lea.scrolls` suit, par ordre alphabétique.
<details><summary>Résultat attendu</summary>

```
ambre.sun, ayoub.drip, enzo.drift, lina.v, margot.lyon, ninon.bio
```
</details>

**A2.** Combien de comptes suivent `lea.scrolls` ? (Attention au sens de la flèche.)
<details><summary>Résultat attendu</summary>

`9`
</details>

**A3.** Combien d'utilisateurs français ont strictement moins de 20 ans ?
<details><summary>Résultat attendu</summary>

`8`, comme l'exercice A2 de la séance 1 : ce sont les mêmes données.
</details>

**A4.** Les 3 vidéos les plus vues publiées par `lea.scrolls`. `titre` et `vues`.
<details><summary>Résultat attendu</summary>

```
Je réponds à vos commentaires              2458286
Day in my life (version étudiant fauché)   1645871
Tuto : paraître productif                  1273903
```
</details>

**A5.** Les 5 hashtags les plus utilisés, avec leur nombre de vidéos.
<details><summary>Résultat attendu</summary>

```
#etudiant   39
#sneakers   37
#lego       36
#humour     33
#tuto       32
```
</details>

**A6.** Combien de **paires** d'utilisateurs se suivent mutuellement ? (Une paire compte une fois, pas deux.)
<details><summary>Résultat attendu</summary>

`17`
</details>

**A7.** Quel utilisateur n'a publié aucune vidéo ? Indice : un motif peut servir de condition dans `WHERE NOT`.
<details><summary>Résultat attendu</summary>

`kylian.pas.mbappe` (un seul)
</details>

**A8.** Les 3 sons les plus utilisés : titre, artiste, nombre de vidéos. Que remarquez-vous sur le troisième ?
<details><summary>Résultat attendu</summary>

```
Pas de panique   Les Index       34
Goal 2026        Stadium Kids    27
son original     null            26
```

« son original » n'a pas de propriété `artiste` : une propriété absente vaut `null`. Il n'y a pas de colonne vide à stocker.
</details>

---

## Bloc B · Parcourir (plusieurs sauts, chemins, recommandations)

**B1.** Les « amis d'amis » de `lea.scrolls` : les comptes suivis par ses abonnements, qu'elle ne suit pas déjà, et qui ne sont pas elle. Combien de personnes distinctes, et par combien de chemins ?
<details><summary>Résultat attendu</summary>

`19` personnes, `24` chemins. La différence vient des personnes atteignables par deux abonnements différents.
</details>

**B2.** Le cas d'usage U3 de la séance 1, « Tes amis ont aimé » : les vidéos aimées par les abonnements de `lea.scrolls`, qu'elle n'a pas déjà aimées et qu'elle n'a pas publiées, classées par nombre d'amis qui les ont aimées, puis par vues. Top 5 : `titre`, nombre d'amis, `vues`.
<details><summary>Résultat attendu</summary>

```
GRWM avant le partiel            2   2417130
Tuto : paraître productif        2   2229714
Bug SQL à 3h du matin            2   1896157
Drop de sneakers, j'ai pas eu    2   1727385
Unboxing du rien                 2   1155735
```

Si « Day in my life (version étudiant fauché) » arrive en tête avec 3 amis, vous recommandez à Léa sa propre vidéo.
</details>

**B3.** À combien de sauts de `lea.scrolls` se trouve chaque utilisateur, en suivant les abonnements dans le sens de la flèche ? Donnez le nombre de personnes à 1, 2, 3… sauts. Indice : `shortestPath` et `length`.
<details><summary>Résultat attendu</summary>

```
1 saut    6
2 sauts  19
3 sauts  21
4 sauts   2
```

48 personnes sur 49 : une seule n'est pas atteignable. Le réseau est un « petit monde ».
</details>

**B4.** Le plus court chemin d'abonnements de `lea.scrolls` vers `aaron.tech` : sa longueur, et les pseudos traversés. Combien y a-t-il de plus courts chemins différents ?
<details><summary>Résultat attendu</summary>

Longueur `3`. Un chemin possible : `lea.scrolls → enzo.drift → noah_2k8 → aaron.tech`. Il existe `9` plus courts chemins (`allShortestPaths`), le vôtre peut donc différer.
</details>

**B5.** Recommandation par goûts communs : les vidéos aimées par les utilisateurs qui ont aimé au moins une même vidéo que `lea.scrolls`, hors vidéos qu'elle a déjà aimées ou publiées. Score = nombre de chemins. Top 5.
<details><summary>Résultat attendu</summary>

```
Ratio + pas de base de données        11
Tuto : paraître productif             10
Transition fit check                   9
Ski à Milan-Cortina, vlog 1            9
Le but de la finale, mais en LEGO      9
```

(À égalité de score, tri par `id` de vidéo croissant.)
</details>

**B6.** Les 3 paires de hashtags qui apparaissent le plus souvent sur la même vidéo.
<details><summary>Résultat attendu</summary>

```
#etudiant   #vlog      10
#etudiant   #pourtoi    9
#fitcheck   #recette    9
```
</details>

---

## Bloc C · Écrire (CREATE, MERGE, SET, DELETE)

Faites ce bloc dans l'ordre, chaque étape dépend de la précédente.

**C1.** Créez votre profil avec `MERGE` : un `User` avec votre `pseudo` (unique), `id: 51`, votre `pays`, `badges: ['early']`, `inscritLe: date()`. Exécutez la requête **deux fois** : combien de nœuds portent votre pseudo ?
<details><summary>Résultat attendu</summary>

Un seul. `MERGE` cherche d'abord, et ne crée que si rien ne correspond. Mettez les propriétés dans `ON CREATE SET`.
</details>

**C2.** Abonnez-vous à `lea.scrolls` et à `aaron.tech`, avec une propriété `depuis: date()` sur la relation.
<details><summary>Résultat attendu</summary>

`2` relations `SUIT` créées.
</details>

**C3.** Publiez une vidéo (`id: 2001`, `titre`, `duree`, `vues: 0`, `publieLe`) et taguez-la avec `#nosql` (qui existe) et `#neo4j` (qui n'existe pas), sans créer de doublon de hashtag.
<details><summary>Résultat attendu</summary>

Le graphe contient maintenant `21` hashtags, pas 22 : `MERGE (h:Hashtag {nom: …})` a réutilisé `#nosql` et créé `#neo4j`.
</details>

**C4.** Aimez la vidéo la plus vue de `lea.scrolls` (`id: 1158`), avec la date sur la relation. Lancez la requête deux fois : combien de relations `A_AIME` entre vous et cette vidéo ?
<details><summary>Résultat attendu</summary>

`1` avec `MERGE`. Avec `CREATE`, vous en auriez `2` : Neo4j autorise plusieurs relations du même type entre deux nœuds.
</details>

**C5.** Remodélisation. Le pays est une propriété. Transformez-le en nœud : un nœud `Pays {code}` par valeur, et une relation `HABITE` de chaque utilisateur vers son pays. Quels sont les 3 pays les plus représentés ?
<details><summary>Résultat attendu</summary>

```
FR   22   (23 si vous avez mis FR)
DZ    7
BE    5
```

Deux `MERGE` dans une seule requête suffisent. Propriété ou nœud ? Un nœud dès qu'on veut **passer par** la valeur pour relier des choses.
</details>

**C6.** Supprimez proprement votre vidéo, puis votre profil. Essayez d'abord `MATCH (moi:User {pseudo: '…'}) DELETE moi` et lisez l'erreur.
<details><summary>Résultat attendu</summary>

`Cannot delete node<…>, because it still has relationships.` Il faut `DETACH DELETE`, qui supprime le nœud et ses relations. Supprimez la vidéo d'abord, sinon elle reste dans le graphe sans auteur. Puis rechargez le seed.
</details>

---

## Bloc D · Pièges (le résultat est faux, pas d'erreur)

Chaque requête ci-dessous « marche » et renvoie un nombre. Exécutez-la, écrivez la version corrigée, et **expliquez l'écart** en une phrase.

**D1.** « Les utilisateurs qui n'ont pas 18 ans » : `MATCH (u:User) WHERE u.age <> 18 RETURN count(u)`
<details><summary>Résultat attendu</summary>

`35` avec la requête piège, `44` si l'on veut aussi ceux dont l'âge est inconnu (`u.age IS NULL OR u.age <> 18`). En Cypher, `null <> 18` vaut `null`, donc la ligne est écartée. C'est **l'inverse** du piège C1 de la séance 1, où MongoDB comptait les 9 utilisateurs sans âge. Aucune des deux bases n'a tort : il faut décider.
</details>

**D2.** « Les abonnements de Léa » : `MATCH (:User {pseudo: 'lea.scrolls'})-[:SUIT]-(x:User) RETURN count(x)`
<details><summary>Résultat attendu</summary>

`15` avec la requête piège, `6` avec la bonne. Sans flèche, le motif accepte les deux sens : 6 abonnements + 9 abonnés.
</details>

**D3.** « Les abonnements de Léa », encore : `MATCH (:User {pseudo: 'lea.scrolls'})-[:Suit]->(x:User) RETURN count(x)`
<details><summary>Résultat attendu</summary>

`0`. Les labels et les types de relation sont sensibles à la casse : `Suit` n'existe pas. Pas d'erreur, seulement un avertissement que personne ne lit.
</details>

**D4.** « Combien de vidéos et combien d'abonnés a margot.lyon ? » :
`MATCH (u:User {pseudo: 'margot.lyon'})-[:A_PUBLIE]->(v:Video), (u)<-[:SUIT]-(f:User) RETURN count(v), count(f)`
<details><summary>Résultat attendu</summary>

`36` et `36` avec la requête piège, `3` et `12` avec la bonne. Les deux motifs se combinent : 3 vidéos × 12 abonnés = 36 lignes. Il faut `count(DISTINCT …)`, ou compter en deux temps avec `WITH`.
</details>

---

## Pour aller plus loin (facultatif)

- Préfixez B2 par `PROFILE` et lisez le plan : combien de « db hits » ? Par quel nœud la requête commence-t-elle, et grâce à quel index ?
- Réécrivez B1 en SQL sur des tables `users` et `follows`. Combien de jointures ? Et pour 3 niveaux ?
- Refaites B3 dans MongoDB (séance 1) avec `$graphLookup` sur le tableau `abonnements`. Laquelle des deux requêtes reliriez-vous dans six mois ?
- Trouvez les « influenceurs de niche » : pour chaque hashtag, l'auteur dont les vidéos portant ce hashtag ont reçu le plus de `A_AIME`.
