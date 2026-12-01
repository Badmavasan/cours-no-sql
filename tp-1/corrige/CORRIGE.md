# TP 1 — Corrigé

Chiffres obtenus en exécutant `q1.js` … `q5.js` dans l'ordre sur une base fraîchement importée (25 359 restaurants).

```bash
docker compose down -v && docker compose up -d
docker cp corrige tp-mongo:/corrige
for q in 1 2 3 4 5; do docker exec tp-mongo mongosh --quiet restaurants --file /corrige/q$q.js; done
```

Les chiffres de Q2 à Q5 dépendent des décisions de Q1. Un binôme qui a pris d'autres hypothèses, et les a écrites, aura des chiffres légèrement différents : c'est attendu, noter la cohérence et non l'égalité au chiffre près.

## Q1 · Audit et nettoyage

| Anomalie | Documents | Décision |
|---|---|---|
| `borough` = « Missing » | 51 | champ retiré (`$unset`), exclus des analyses par arrondissement |
| Nom vide (`""`) | 151 | ignoré, exclu des chaînes en Q4 |
| Enseigne Dunkin' Donuts sous plusieurs orthographes | 547 établissements, 34 orthographes | unifié en `Dunkin' Donuts` (341 documents modifiés) |
| Code postal qui ne fait pas 5 chiffres | 1 (chaîne vide) | champ retiré |
| Coordonnées vides (`[]`) | 2 | champ retiré |
| Coordonnées hors de New York | 231 | champ retiré |
| Restaurants jamais inspectés | 738 | gardés, exclus des questions sur les notes |
| Inspections à score `null` | 13 (toutes « Not Yet Graded ») | inspection retirée (`$pull`) |
| Inspections à score négatif | 13 (9 B, 2 C, 2 Z) | inspection retirée (`$pull`) |
| `cuisine` mal encodée : `CafÃ©/Coffee/Tea` | 2 | corrigé en `Café/Coffee/Tea` |

Valeurs de `grade`, par inspection : A 74 656 · B 12 603 · C 3 145 · Z 1 337 · P 1 197 · Not Yet Graded 525.

Points à vérifier dans les copies :

- **Dunkin'** : la règle retenue ici est « tout nom qui commence par *Dunkin* ». Elle absorbe les points de vente partagés (Baskin Robbins, Subway). Une règle plus stricte (seulement `Dunkin Donuts` et `Dunkin' Donuts`, soit 406 établissements) est acceptable si elle est écrite.
- **Jamais inspectés** : le compte passe de 738 à 752 après nettoyage, car 14 restaurants n'avaient que des inspections à score invalide. Un binôme qui le remarque mérite le point « hypothèses ».
- **Preuve** : chaque correction doit être suivie d'un comptage qui retombe à 0.

## Q1 · Requêtes

Chaque requête est autonome : à coller telle quelle dans mongosh (base `restaurants`) ou dans le shell de Compass. Le fichier `q1.js` contient les mêmes, dans le même ordre.

### Audit

```js
// 1.1 Arrondissements : les cinq de New York et « Missing » (51)
db.restaurants.aggregate([ { $sortByCount: "$borough" } ])

// 1.2 Noms vides (151)
db.restaurants.countDocuments({ name: "" })

// 1.3 Orthographes de l'enseigne de donuts (34 orthographes, 547 établissements)
db.restaurants.aggregate([ { $match: { name: /^dunkin/i } }, { $sortByCount: "$name" } ])

// 1.4 Codes postaux qui ne font pas 5 chiffres (1, une chaîne vide)
db.restaurants.find({ "address.zipcode": { $not: /^\d{5}$/ } }, { name: 1, borough: 1, "address.zipcode": 1 })

// 1.5 Coordonnées absentes (2 tableaux vides)
db.restaurants.countDocuments({ "address.coord": { $size: 0 } })

// 1.6 Coordonnées hors de New York (231)
db.restaurants.countDocuments({ $or: [
  { "address.coord.0": { $lt: -74.3 } }, { "address.coord.0": { $gt: -73.6 } },
  { "address.coord.1": { $lt: 40.45 } }, { "address.coord.1": { $gt: 40.95 } } ] })

// 1.7 Restaurants jamais inspectés (738)
db.restaurants.countDocuments({ grades: { $size: 0 } })

// 1.8 Inspections à score null (13, toutes « Not Yet Graded »)
db.restaurants.aggregate([ { $unwind: "$grades" }, { $match: { "grades.score": null } }, { $sortByCount: "$grades.grade" } ])

// 1.9 Inspections à score négatif (13 : 9 B, 2 C, 2 Z)
db.restaurants.aggregate([ { $unwind: "$grades" }, { $match: { "grades.score": { $lt: 0 } } }, { $sortByCount: "$grades.grade" } ])

// 1.10 Problème d'encodage dans cuisine : « CafÃ©/Coffee/Tea » (2) à côté de « Café/Coffee/Tea »
db.restaurants.aggregate([ { $match: { cuisine: /^Caf/ } }, { $sortByCount: "$cuisine" } ])

// 1.11 Toutes les valeurs de grade et leur fréquence
db.restaurants.aggregate([ { $unwind: "$grades" }, { $sortByCount: "$grades.grade" } ])
```

### Corrections

```js
// 2.1 borough « Missing » : champ retiré (51 modifiés)
db.restaurants.updateMany({ borough: "Missing" }, { $unset: { borough: "" } })

// 2.2 Enseigne de donuts unifiée (341 modifiés). Hypothèse : tout nom qui commence par « Dunkin ».
db.restaurants.updateMany({ name: { $regex: /^dunkin/i, $ne: "Dunkin' Donuts" } }, { $set: { name: "Dunkin' Donuts" } })

// 2.3 Code postal vide : champ retiré (1 modifié)
db.restaurants.updateMany({ "address.zipcode": "" }, { $unset: { "address.zipcode": "" } })

// 2.4 Coordonnées vides : champ retiré (2 modifiés)
db.restaurants.updateMany({ "address.coord": { $size: 0 } }, { $unset: { "address.coord": "" } })

// 2.5 Coordonnées hors de New York : champ retiré (231 modifiés)
db.restaurants.updateMany({ $or: [
  { "address.coord.0": { $lt: -74.3 } }, { "address.coord.0": { $gt: -73.6 } },
  { "address.coord.1": { $lt: 40.45 } }, { "address.coord.1": { $gt: 40.95 } } ] },
  { $unset: { "address.coord": "" } })

// 2.6 Inspections à score null : retirées du tableau (13 modifiés)
db.restaurants.updateMany({ "grades.score": null }, { $pull: { grades: { score: null } } })

// 2.7 Inspections à score négatif : retirées du tableau (13 modifiés)
db.restaurants.updateMany({ "grades.score": { $lt: 0 } }, { $pull: { grades: { score: { $lt: 0 } } } })

// 2.8 Encodage de cuisine corrigé (2 modifiés)
db.restaurants.updateMany({ cuisine: "CafÃ©/Coffee/Tea" }, { $set: { cuisine: "Café/Coffee/Tea" } })

// Non corrigés, par décision : noms vides (exclus des chaînes en Q4), restaurants jamais inspectés (exclus de Q3).
```

### Preuves (chaque compte doit valoir 0)

```js
db.restaurants.countDocuments({ borough: "Missing" })
db.restaurants.countDocuments({ name: { $regex: /^dunkin/i, $ne: "Dunkin' Donuts" } })
db.restaurants.countDocuments({ "address.zipcode": { $exists: true, $not: /^\d{5}$/ } })
db.restaurants.countDocuments({ "address.coord": { $size: 0 } })
db.restaurants.countDocuments({ $or: [
  { "address.coord.0": { $lt: -74.3 } }, { "address.coord.0": { $gt: -73.6 } },
  { "address.coord.1": { $lt: 40.45 } }, { "address.coord.1": { $gt: 40.95 } } ] })
db.restaurants.countDocuments({ "grades.score": null })
db.restaurants.countDocuments({ "grades.score": { $lt: 0 } })
db.restaurants.countDocuments({ cuisine: "CafÃ©/Coffee/Tea" })

// Effet de bord à signaler : les jamais inspectés passent de 738 à 752 (14 restaurants n'avaient que des inspections invalides).
db.restaurants.countDocuments({ grades: { $size: 0 } })
```

## Q2 · Le palmarès par arrondissement

**a.** Top 3 des cuisines (restaurants sans arrondissement exclus) :

| Arrondissement | Restaurants | 1 | 2 | 3 |
|---|---|---|---|---|
| Manhattan | 10 259 | American 31,2 % | Café/Coffee/Tea 6,6 % | Italian 6,1 % |
| Brooklyn | 6 086 | American 20,9 % | Chinese 12,5 % | Caribbean 5,2 % |
| Queens | 5 656 | American 18,4 % | Chinese 12,9 % | Latin 5,3 % |
| Bronx | 2 338 | American 17,6 % | Chinese 13,8 % | Pizza 8,4 % |
| Staten Island | 969 | American 25,2 % | Chinese 9,1 % | Italian 7,5 % |

**b.** Indice de sur-représentation, cuisines d'au moins 50 restaurants en ville :

| Indice | Arrondissement | Cuisine | Restaurants (dans l'arrondissement / en ville) |
|---|---|---|---|
| 4,93 | Bronx | African | 31 / 68 |
| 3,24 | Staten Island | Pizza/Italian | 58 / 468 |
| 3,07 | Brooklyn | Russian | 65 / 88 |
| 3,00 | Staten Island | Ice Cream, Gelato, Yogurt, Ices | 40 / 348 |
| 2,92 | Bronx | Chicken | 108 / 401 |
| 2,85 | Queens | Korean | 167 / 262 |
| 2,67 | Queens | Peruvian | 40 / 67 |
| 2,38 | Bronx | Latin | 187 / 850 |
| 2,34 | Queens | Greek | 58 / 111 |
| 2,20 | Brooklyn | Jewish/Kosher | 167 / 315 |

Le corrigé fait une seule agrégation avec `$setWindowFields`. Deux requêtes et un calcul en JavaScript, `$facet` ou `$out` sont aussi valables ; ce qui compte est la justification.

## Q2 · Requêtes

Même principe que pour Q1 : requêtes autonomes, identiques à celles de `q2.js`. Elles supposent Q1 appliquée.

### a. Top 3 des cuisines par arrondissement

```js
// a.1 Nombre total de restaurants par arrondissement
db.restaurants.aggregate([
  { $match: { borough: { $exists: true } } },
  { $sortByCount: "$borough" }
])

// a.2 Nombre de restaurants par couple (arrondissement, cuisine), du plus fréquent au moins fréquent
db.restaurants.aggregate([
  { $match: { borough: { $exists: true } } },
  { $group: { _id: { borough: "$borough", cuisine: "$cuisine" }, n: { $sum: 1 } } },
  { $sort: { n: -1 } },
  { $limit: 20 }
])

// a.3 Réponse : total et top 3 avec la part en % du total de l'arrondissement
db.restaurants.aggregate([
  { $match: { borough: { $exists: true } } },
  { $group: { _id: { borough: "$borough", cuisine: "$cuisine" }, n: { $sum: 1 } } },
  { $sort: { n: -1 } },
  { $group: { _id: "$_id.borough", total: { $sum: "$n" }, cuisines: { $push: { cuisine: "$_id.cuisine", n: "$n" } } } },
  { $project: { total: 1, top3: { $map: { input: { $slice: ["$cuisines", 3] }, as: "x", in: {
      cuisine: "$$x.cuisine", n: "$$x.n",
      pct: { $round: [{ $multiply: [100, { $divide: ["$$x.n", "$total"] }] }, 1] } } } } } },
  { $sort: { total: -1 } }
])
```

### b. Indice de sur-représentation

```js
// b.1 Part de chaque cuisine dans toute la ville (cuisines d'au moins 50 restaurants)
db.restaurants.aggregate([
  { $match: { borough: { $exists: true } } },
  { $group: { _id: "$cuisine", n: { $sum: 1 } } },
  { $setWindowFields: { output: { totalVille: { $sum: "$n" } } } },
  { $match: { n: { $gte: 50 } } },
  { $project: { n: 1, partVille: { $round: [{ $multiply: [100, { $divide: ["$n", "$totalVille"] }] }, 2] } } },
  { $sort: { n: -1 } }
])

// b.2 Réponse : indice = (part dans l'arrondissement) / (part dans la ville), top 10.
// Choix : une seule agrégation. $setWindowFields ajoute à chaque couple les trois totaux dont on a besoin
// (arrondissement, cuisine dans la ville, ville), sans collection intermédiaire ni calcul côté client.
db.restaurants.aggregate([
  { $match: { borough: { $exists: true } } },
  { $group: { _id: { borough: "$borough", cuisine: "$cuisine" }, n: { $sum: 1 } } },
  { $setWindowFields: { partitionBy: "$_id.borough", output: { totalArrondissement: { $sum: "$n" } } } },
  { $setWindowFields: { partitionBy: "$_id.cuisine", output: { cuisineVille: { $sum: "$n" } } } },
  { $setWindowFields: { output: { totalVille: { $sum: "$n" } } } },
  { $match: { cuisineVille: { $gte: 50 } } },
  { $project: { _id: 0, arrondissement: "$_id.borough", cuisine: "$_id.cuisine", n: 1, cuisineVille: 1,
      indice: { $round: [{ $divide: [
        { $divide: ["$n", "$totalArrondissement"] },
        { $divide: ["$cuisineVille", "$totalVille"] } ] }, 2] } } },
  { $sort: { indice: -1 } },
  { $limit: 10 }
])
```

## Q3 · Les notes dans le temps

**a.** 0 restaurant a un `grades[0]` qui n'est pas l'inspection la plus récente : les tableaux sont bien triés par date décroissante, `grades[0]` est utilisable. Le corrigé trie quand même (`$sortArray`) pour ne pas dépendre de cette propriété.

**b.** Dernières inspections notées A, B ou C (Z, P et Not Yet Graded exclus) :

| Année | Restaurants | A | B | C |
|---|---|---|---|---|
| 2011 | 1 | 0 % | 100 % | 0 % |
| 2012 | 4 | 75 % | 25 % | 0 % |
| 2013 | 352 | 97,2 % | 2,0 % | 0,9 % |
| 2014 | 21 169 | 90,3 % | 8,7 % | 1,0 % |
| 2015 | 1 233 | 99,8 % | 0,2 % | 0 % |

Interprétation attendue : 2011 et 2012 ne sont pas significatifs (5 restaurants), et l'export s'arrête le 20 janvier 2015, donc 2015 ne couvre que trois semaines.

**c.** 168 restaurants en déclin. Les 10 pires :

| Score | Nom | Arrondissement | Cuisine | Date |
|---|---|---|---|---|
| 90 | Concrete Restaurant | Manhattan | American | 2014-09-16 |
| 89 | West 79Th Street Boat Basin Cafe | Manhattan | American | 2014-06-27 |
| 86 | D & Y Restaurant | Brooklyn | Chinese | 2014-11-24 |
| 84 | Bistro Caterers | Manhattan | American | 2014-10-14 |
| 78 | Gal Bi Ma Eul | Queens | Korean | 2014-09-16 |
| 75 | Zymi Bar & Grill | Bronx | American | 2014-09-09 |
| 69 | Nanking | Queens | Asian | 2014-10-20 |
| 68 | Oaxaca Deli And Taqueria | Staten Island | Latin | 2014-07-30 |
| 67 | Incognito Bistro | Manhattan | Continental | 2014-08-19 |
| 66 | Natalie Bakery | Manhattan | Bakery | 2014-09-25 |

**d.** Irréprochables parmi les restaurants à au moins 4 inspections :

| Arrondissement | Irréprochables | Sur | Part |
|---|---|---|---|
| Staten Island | 253 | 517 | 48,9 % |
| Bronx | 672 | 1 437 | 46,8 % |
| Manhattan | 2 975 | 6 391 | 46,5 % |
| Queens | 1 455 | 3 356 | 43,4 % |
| Brooklyn | 1 462 | 3 466 | 42,2 % |

Staten Island est le plus propre, avec un écart faible (moins de 7 points entre le premier et le dernier).

## Q3 · Requêtes

Requêtes autonomes, identiques à celles de `q3.js`. Elles supposent Q1 appliquée. La dernière inspection est calculée en triant le tableau (`$sortArray` puis `$first`), sans supposer qu'il est déjà trié.

### a. Les tableaux grades sont-ils triés par date décroissante ?

```js
// a.1 Restaurants dont la première inspection du tableau n'est pas la plus récente (attendu : 0)
db.restaurants.countDocuments({
  "grades.0": { $exists: true },
  $expr: { $ne: [{ $first: "$grades.date" }, { $max: "$grades.date" }] }
})
// Conclusion : grades[0] est bien la dernière inspection. Les requêtes suivantes trient quand même, par sécurité.
```

### b. Répartition A / B / C par année de dernière inspection

```js
// b.1 Grade de la dernière inspection, toutes valeurs confondues (pour voir ce qu'il faut exclure)
db.restaurants.aggregate([
  { $match: { "grades.0": { $exists: true } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $sortByCount: "$last.grade" }
])

// b.2 Réponse. Hypothèse : les dernières notes Z, P et Not Yet Graded sont exclues.
db.restaurants.aggregate([
  { $match: { "grades.0": { $exists: true } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $match: { "last.grade": { $in: ["A", "B", "C"] } } },
  { $group: { _id: { $year: "$last.date" }, n: { $sum: 1 },
      A: { $sum: { $cond: [{ $eq: ["$last.grade", "A"] }, 1, 0] } },
      B: { $sum: { $cond: [{ $eq: ["$last.grade", "B"] }, 1, 0] } },
      C: { $sum: { $cond: [{ $eq: ["$last.grade", "C"] }, 1, 0] } } } },
  { $project: { n: 1,
      pctA: { $round: [{ $multiply: [100, { $divide: ["$A", "$n"] }] }, 1] },
      pctB: { $round: [{ $multiply: [100, { $divide: ["$B", "$n"] }] }, 1] },
      pctC: { $round: [{ $multiply: [100, { $divide: ["$C", "$n"] }] }, 1] } } },
  { $sort: { _id: 1 } }
])
```

### c. Restaurants en déclin

```js
// Dernière note C, et au moins un A lors d'une inspection antérieure.

// c.1 Combien ? (attendu : 168)
db.restaurants.aggregate([
  { $match: { "grades.0": { $exists: true } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $match: { "last.grade": "C" } },
  { $match: { $expr: { $gt: [{ $size: { $filter: { input: "$grades", as: "g", cond: {
      $and: [{ $eq: ["$$g.grade", "A"] }, { $lt: ["$$g.date", "$last.date"] }] } } } }, 0] } } },
  { $count: "enDeclin" }
])

// c.2 Les 10 pires (score le plus haut)
db.restaurants.aggregate([
  { $match: { "grades.0": { $exists: true } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $match: { "last.grade": "C" } },
  { $match: { $expr: { $gt: [{ $size: { $filter: { input: "$grades", as: "g", cond: {
      $and: [{ $eq: ["$$g.grade", "A"] }, { $lt: ["$$g.date", "$last.date"] }] } } } }, 0] } } },
  { $sort: { "last.score": -1, name: 1 } },
  { $limit: 10 },
  { $project: { _id: 0, name: 1, borough: 1, cuisine: 1, score: "$last.score",
      date: { $dateToString: { date: "$last.date", format: "%Y-%m-%d" } } } }
])
```

### d. Les irréprochables

```js
// Au moins 4 inspections, toutes A.

// d.1 Restaurants ayant au moins 4 inspections, par arrondissement (le dénominateur)
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "grades.3": { $exists: true } } },
  { $sortByCount: "$borough" }
])

// d.2 Réponse : part des irréprochables par arrondissement
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "grades.3": { $exists: true } } },
  { $group: { _id: "$borough", n: { $sum: 1 },
      irreprochables: { $sum: { $cond: [
        { $allElementsTrue: [{ $map: { input: "$grades", as: "g", in: { $eq: ["$$g.grade", "A"] } } }] }, 1, 0] } } } },
  { $project: { n: 1, irreprochables: 1,
      pct: { $round: [{ $multiply: [100, { $divide: ["$irreprochables", "$n"] }] }, 1] } } },
  { $sort: { pct: -1 } }
])
```

## Q4 · Chaînes contre indépendants

**a.** La collection `chaines` contient 67 chaînes, soit 2 763 établissements.

**b.** Top 10 :

| Établissements | Chaîne | Arrondissements | Score moyen | Part de A |
|---|---|---|---|---|
| 547 | dunkin' donuts | 5 | 7,62 | 98,7 % |
| 421 | subway | 5 | 8,18 | 97,0 % |
| 223 | starbucks coffee | 5 | 5,95 | 100 % |
| 209 | mcdonald's | 5 | 9,39 | 96,1 % |
| 88 | kennedy fried chicken | 4 | 10,50 | 92,9 % |
| 81 | crown fried chicken | 4 | 11,41 | 87,0 % |
| 80 | burger king | 5 | 9,35 | 96,1 % |
| 67 | domino's pizza | 5 | 9,51 | 91,7 % |
| 46 | popeyes chicken & biscuits | 5 | 9,13 | 95,5 % |
| 45 | little caesars | 5 | 7,57 | 97,7 % |

Sans l'unification de Q1, Dunkin' Donuts apparaît deux fois (206 et 200) et Subway passe en tête : c'est le signe que Q1 n'a pas été appliquée.

**c.** 2 763 restaurants ont `chaine: true`, 22 596 `chaine: false`. Le corrigé le fait en un seul `updateMany` avec un pipeline de mise à jour et `$in`.

**d.** Dernières inspections notées A, B ou C :

| Arrondissement | Chaînes : score / part de A | Indépendants : score / part de A |
|---|---|---|
| Bronx | 8,40 / 95,3 % | 10,39 / 89,5 % |
| Brooklyn | 7,86 / 96,3 % | 10,14 / 90,1 % |
| Manhattan | 7,93 / 97,8 % | 10,25 / 90,6 % |
| Queens | 8,36 / 97,0 % | 10,44 / 89,2 % |
| Staten Island | 8,33 / 97,6 % | 10,54 / 91,2 % |
| Ville | 8,09 / 97,0 % | 10,29 / 90,1 % |

Les chaînes sont plus propres dans les cinq arrondissements : environ 2 points de score en moins et 7 points de A en plus.

**e.** La moins propre est `yummy taco` (score moyen 13,10, 80 % de A, 10 établissements), devant `europa cafe` (12,92) et `crown fried chicken` (11,41). La plus propre est `juice generation` (4,90, 100 % de A, 11 établissements), devant `starbucks coffee` (5,95) et `juice press` (6,00).

## Q4 · Requêtes

Requêtes autonomes, identiques à celles de `q4.js`. Elles supposent Q1 appliquée (sinon Dunkin' Donuts apparaît deux fois). `a.1` doit être exécutée avant `b`, `c` et `e` ; `c.1` avant `d`.

### a. La collection chaines

```js
// a.1 Construire la collection (une ligne par chaîne). $out remplace la collection si elle existe déjà.
//     notes = nombre de dernières inspections réellement notées A, B ou C ; partA = part de A parmi elles.
db.restaurants.aggregate([
  { $match: { name: { $ne: "" } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $group: { _id: { $toLower: { $trim: { input: "$name" } } },
      etablissements: { $sum: 1 },
      boroughs: { $addToSet: "$borough" },
      scoreMoyen: { $avg: "$last.score" },
      notes: { $sum: { $cond: [{ $in: ["$last.grade", ["A", "B", "C"]] }, 1, 0] } },
      A: { $sum: { $cond: [{ $eq: ["$last.grade", "A"] }, 1, 0] } } } },
  { $match: { etablissements: { $gte: 10 } } },
  { $project: { etablissements: 1, notes: 1,
      arrondissements: { $size: "$boroughs" },
      scoreMoyen: { $round: ["$scoreMoyen", 2] },
      partA: { $cond: [{ $gt: ["$notes", 0] }, { $round: [{ $multiply: [100, { $divide: ["$A", "$notes"] }] }, 1] }, null] } } },
  { $out: "chaines" }
])

// a.2 Vérifier : nombre de chaînes et d'établissements couverts (attendu : 67 chaînes, 2 763 établissements)
db.chaines.aggregate([
  { $group: { _id: null, chaines: { $sum: 1 }, etablissements: { $sum: "$etablissements" } } }
])
```

### b. Top 10 des chaînes

```js
db.chaines.find().sort({ etablissements: -1, _id: 1 }).limit(10)
```

### c. Le champ chaine: true / false

```js
// c.1 Un seul updateMany, avec un pipeline de mise à jour : le nom normalisé est-il dans la liste des chaînes ?
db.restaurants.updateMany({}, [
  { $set: { chaine: { $in: [{ $toLower: { $trim: { input: "$name" } } }, db.chaines.distinct("_id")] } } }
])

// c.2 Vérifier (attendu : 2 763 true, 22 596 false)
db.restaurants.aggregate([ { $sortByCount: "$chaine" } ])
```

### d. Chaînes contre indépendants

```js
// Sur les dernières inspections notées A, B ou C.

// d.1 Par arrondissement
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "grades.0": { $exists: true } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $match: { "last.grade": { $in: ["A", "B", "C"] } } },
  { $group: { _id: { arrondissement: "$borough", chaine: "$chaine" },
      n: { $sum: 1 },
      score: { $avg: "$last.score" },
      A: { $sum: { $cond: [{ $eq: ["$last.grade", "A"] }, 1, 0] } } } },
  { $project: { n: 1, scoreMoyen: { $round: ["$score", 2] },
      partA: { $round: [{ $multiply: [100, { $divide: ["$A", "$n"] }] }, 1] } } },
  { $sort: { "_id.arrondissement": 1, "_id.chaine": -1 } }
])

// d.2 Pour toute la ville
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "grades.0": { $exists: true } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $match: { "last.grade": { $in: ["A", "B", "C"] } } },
  { $group: { _id: "$chaine",
      n: { $sum: 1 },
      score: { $avg: "$last.score" },
      A: { $sum: { $cond: [{ $eq: ["$last.grade", "A"] }, 1, 0] } } } },
  { $project: { n: 1, scoreMoyen: { $round: ["$score", 2] },
      partA: { $round: [{ $multiply: [100, { $divide: ["$A", "$n"] }] }, 1] } } },
  { $sort: { _id: -1 } }
])
```

### e. La chaîne la moins propre et la plus propre

```js
// Parmi celles qui ont au moins 10 dernières inspections notées A, B ou C.

// e.1 Les 3 moins propres (score moyen le plus haut)
db.chaines.find({ notes: { $gte: 10 } }).sort({ scoreMoyen: -1 }).limit(3)

// e.2 Les 3 plus propres (score moyen le plus bas)
db.chaines.find({ notes: { $gte: 10 } }).sort({ scoreMoyen: 1 }).limit(3)
```

## Q5 · Géographie

**a.** 548 restaurants à moins de 500 m de Times Square. Cuisines : American 249 · Café/Coffee/Tea 37 · Italian 32 · Japanese 20 · Other 16.

**b.** Pizzerias notées A les plus proches de Columbia :

| Distance | Nom | Rue |
|---|---|---|
| 453 m | Koronet Pizza | Broadway |
| 684 m | Giovanni'S Italian Pizzeria | Columbus Avenue |
| 720 m | Domino'S Pizza | Amsterdam Avenue |
| 778 m | Bad Horse Pizza | Frederick Douglass Boulevard |
| 842 m | Domino'S Pizza | West 125 Street |

Le filtre `cuisine: "Pizza"` va dans `query` de `$geoNear` ; la note A se filtre après, car elle porte sur la dernière inspection.

**c.** Code postal le plus dense :

| Arrondissement | Code postal | Restaurants | Cuisine dominante |
|---|---|---|---|
| Manhattan | 10003 | 684 | American (190) |
| Queens | 11354 | 377 | Chinese (123) |
| Brooklyn | 11211 | 361 | American (125) |
| Bronx | 10458 | 193 | American (34) |
| Staten Island | 10314 | 189 | American (55) |

**d.** Le plus éloigné de Times Square :

| Arrondissement | Distance | Nom | Adresse |
|---|---|---|---|
| Staten Island | 35,6 km | Angelina'S Ristorante | Main Street, 10307 |
| Manhattan | 27,9 km | Surf Shack | Dogwood Avenue, 11010 |
| Queens | 26,7 km | Dredsurfer Grill | Beach 17Th St, 11691 |
| Brooklyn | 22,8 km | Queens Dumplin And Everything Restaurant | Merrick Blvd, 11413 |
| Bronx | 20,3 km | Ihop | Boston Road, 10475 |

Le résultat bizarre est Manhattan : 27,9 km, alors que l'île fait environ 21 km de long et que Times Square est au milieu. Le code postal 11010 est à Franklin Square, sur Long Island, hors de la ville : le champ `borough` est faux, et le point passe quand même le filtre rectangulaire de Q1, qui est grossier. Accepter aussi la ligne Brooklyn (code postal 11413, qui est dans le Queens) si elle est argumentée de la même façon.

## Q5 · Requêtes

Requêtes autonomes, identiques à celles de `q5.js`. Elles supposent Q1 appliquée et l'index `2dsphere` présent (créé à l'import).

### 0. L'index géographique

```js
// 0.1 Vérifier que address.coord_2dsphere existe
db.restaurants.getIndexes()
```

### a. 500 m autour de Times Square

```js
// a.1 Nombre de restaurants et 5 cuisines les plus présentes, en une requête ($facet)
db.restaurants.aggregate([
  { $geoNear: { near: { type: "Point", coordinates: [-73.9855, 40.7580] },
      distanceField: "dist", maxDistance: 500, spherical: true } },
  { $facet: {
      total: [{ $count: "restaurants" }],
      cuisines: [{ $sortByCount: "$cuisine" }, { $limit: 5 }] } }
])
```

### b. Les 5 pizzerias notées A les plus proches de Columbia

```js
// b.1 Le filtre cuisine va dans « query » de $geoNear ; la note A porte sur la dernière inspection, donc après.
//     $geoNear renvoie déjà les documents du plus proche au plus lointain : pas de $sort à ajouter.
db.restaurants.aggregate([
  { $geoNear: { near: { type: "Point", coordinates: [-73.9626, 40.8075] },
      distanceField: "dist", query: { cuisine: "Pizza" }, spherical: true } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $match: { "last.grade": "A" } },
  { $limit: 5 },
  { $project: { _id: 0, name: 1, rue: "$address.street", metres: { $round: ["$dist", 0] } } }
])
```

### c. Le code postal le plus dense de chaque arrondissement

```js
// c.1 Nombre de restaurants par (arrondissement, code postal), les plus denses d'abord
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "address.zipcode": { $exists: true } } },
  { $group: { _id: { arrondissement: "$borough", zipcode: "$address.zipcode" }, restaurants: { $sum: 1 } } },
  { $sort: { restaurants: -1 } },
  { $limit: 10 }
])

// c.2 Réponse : pour chaque arrondissement, son code postal le plus dense et la cuisine dominante dans ce code postal
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "address.zipcode": { $exists: true } } },
  { $group: { _id: { b: "$borough", z: "$address.zipcode", c: "$cuisine" }, n: { $sum: 1 } } },
  { $sort: { n: -1 } },
  { $group: { _id: { b: "$_id.b", z: "$_id.z" },
      total: { $sum: "$n" }, cuisine: { $first: "$_id.c" }, cuisineN: { $first: "$n" } } },
  { $sort: { total: -1 } },
  { $group: { _id: "$_id.b",
      zipcode: { $first: "$_id.z" }, restaurants: { $first: "$total" },
      cuisineDominante: { $first: "$cuisine" }, restaurantsDeCetteCuisine: { $first: "$cuisineN" } } },
  { $sort: { restaurants: -1 } }
])
```

### d. Le restaurant le plus éloigné de Times Square, par arrondissement

```js
// d.1 $geoNear calcule la distance de chaque restaurant ; on garde le plus lointain de chaque arrondissement.
db.restaurants.aggregate([
  { $geoNear: { near: { type: "Point", coordinates: [-73.9855, 40.7580] },
      distanceField: "dist", query: { borough: { $exists: true } }, spherical: true } },
  { $sort: { dist: -1 } },
  { $group: { _id: "$borough",
      name: { $first: "$name" }, dist: { $first: "$dist" },
      rue: { $first: "$address.street" }, zipcode: { $first: "$address.zipcode" }, coord: { $first: "$address.coord" } } },
  { $project: { name: 1, rue: 1, zipcode: 1, coord: 1, km: { $round: [{ $divide: ["$dist", 1000] }, 1] } } },
  { $sort: { km: -1 } }
])
// Le résultat bizarre : Manhattan, à 27,9 km. Code postal 11010 = Franklin Square, sur Long Island, hors de la ville.
// Le champ borough est faux, et le point passe quand même le filtre rectangulaire de Q1.
```
