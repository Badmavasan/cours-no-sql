# Lab 1 — New York restaurants · answer key

Figures obtained by running `q1.js` … `q5.js` in order on a freshly imported database (25,359 restaurants). From `tp-1/`, on Linux or macOS:

```bash
docker compose down -v
docker compose up -d
docker logs tp-seed      # wait for the line "✅ restaurants imported: 25359" before going on
for q in 1 2 3 4 5; do docker exec -i tp-mongo mongosh --quiet restaurants < corrige/q$q.js; done
```

Each file is piped into mongosh, which prints the result of every statement. `--file` would print nothing: the queries are not wrapped in `printjson(…)`.

Q2 to Q5 figures depend on the Q1 decisions. A pair that made other assumptions, and wrote them down, will get slightly different figures: this is expected. Mark consistency, not an exact match of the figures.

## Q1 · Audit and clean-up

| Anomaly | Documents | Decision |
|---|---|---|
| `borough` = "Missing" | 51 | field removed (`$unset`), excluded from the analyses by borough |
| Empty name (`""`) | 151 | ignored, excluded from chains in Q4 |
| The Dunkin' Donuts brand under several spellings | 547 outlets, 34 spellings | unified as `Dunkin' Donuts` (341 documents modified) |
| Zip code that is not 5 digits | 1 (empty string) | field removed |
| Empty coordinates (`[]`) | 2 | field removed |
| Coordinates outside New York | 231 | field removed |
| Restaurants never inspected | 738 | kept, excluded from the questions on grades |
| Inspections with a `null` score | 13 (all "Not Yet Graded") | inspection removed (`$pull`) |
| Inspections with a negative score | 13 (9 B, 2 C, 2 Z) | inspection removed (`$pull`) |
| Badly encoded `cuisine`: `CafÃ©/Coffee/Tea` | 2 | fixed to `Café/Coffee/Tea` |

`grade` values, per inspection: A 74,656 · B 12,603 · C 3,145 · Z 1,337 · P 1,197 · Not Yet Graded 525.

Marking notes:

- **Dunkin'**: the rule used here is "any name that starts with *Dunkin*". It also takes in the shared outlets (Baskin Robbins, Subway). A stricter rule (only `Dunkin Donuts` and `Dunkin' Donuts`, 406 outlets) is acceptable if it is written down.
- **Never inspected**: the count goes from 738 to 752 after the clean-up, because 14 restaurants only had inspections with an invalid score. A pair that notices it deserves the "assumptions" point.
- **Proof**: each fix must be followed by a count that drops to 0.

## Q1 · Queries

Each query stands alone: paste it as it is into mongosh (database `restaurants`) or into the Compass shell. `q1.js` contains the same queries, in the same order.

### Audit

```js
// 1.1 Boroughs: the five New York boroughs and "Missing" (51)
db.restaurants.aggregate([ { $sortByCount: "$borough" } ])

// 1.2 Empty names (151)
db.restaurants.countDocuments({ name: "" })

// 1.3 Spellings of the donut brand (34 spellings, 547 outlets)
db.restaurants.aggregate([ { $match: { name: /^dunkin/i } }, { $sortByCount: "$name" } ])

// 1.4 Zip codes that are not 5 digits (1, an empty string)
db.restaurants.find({ "address.zipcode": { $not: /^\d{5}$/ } }, { name: 1, borough: 1, "address.zipcode": 1 })

// 1.5 Missing coordinates (2 empty arrays)
db.restaurants.countDocuments({ "address.coord": { $size: 0 } })

// 1.6 Coordinates outside New York (231)
db.restaurants.countDocuments({ $or: [
  { "address.coord.0": { $lt: -74.3 } }, { "address.coord.0": { $gt: -73.6 } },
  { "address.coord.1": { $lt: 40.45 } }, { "address.coord.1": { $gt: 40.95 } } ] })

// 1.7 Restaurants never inspected (738)
db.restaurants.countDocuments({ grades: { $size: 0 } })

// 1.8 Inspections with a null score (13, all "Not Yet Graded")
db.restaurants.aggregate([ { $unwind: "$grades" }, { $match: { "grades.score": null } }, { $sortByCount: "$grades.grade" } ])

// 1.9 Inspections with a negative score (13: 9 B, 2 C, 2 Z)
db.restaurants.aggregate([ { $unwind: "$grades" }, { $match: { "grades.score": { $lt: 0 } } }, { $sortByCount: "$grades.grade" } ])

// 1.10 Encoding problem in cuisine: "CafÃ©/Coffee/Tea" (2) next to "Café/Coffee/Tea"
db.restaurants.aggregate([ { $match: { cuisine: /^Caf/ } }, { $sortByCount: "$cuisine" } ])

// 1.11 All grade values and their frequency
db.restaurants.aggregate([ { $unwind: "$grades" }, { $sortByCount: "$grades.grade" } ])
```

### Corrections

```js
// 2.1 borough "Missing": field removed (51 modified)
db.restaurants.updateMany({ borough: "Missing" }, { $unset: { borough: "" } })

// 2.2 Donut brand unified (341 modified). Assumption: any name that starts with "Dunkin".
db.restaurants.updateMany({ name: { $regex: /^dunkin/i, $ne: "Dunkin' Donuts" } }, { $set: { name: "Dunkin' Donuts" } })

// 2.3 Empty zip code: field removed (1 modified)
db.restaurants.updateMany({ "address.zipcode": "" }, { $unset: { "address.zipcode": "" } })

// 2.4 Empty coordinates: field removed (2 modified)
db.restaurants.updateMany({ "address.coord": { $size: 0 } }, { $unset: { "address.coord": "" } })

// 2.5 Coordinates outside New York: field removed (231 modified)
db.restaurants.updateMany({ $or: [
  { "address.coord.0": { $lt: -74.3 } }, { "address.coord.0": { $gt: -73.6 } },
  { "address.coord.1": { $lt: 40.45 } }, { "address.coord.1": { $gt: 40.95 } } ] },
  { $unset: { "address.coord": "" } })

// 2.6 Inspections with a null score: removed from the array (13 modified)
db.restaurants.updateMany({ "grades.score": null }, { $pull: { grades: { score: null } } })

// 2.7 Inspections with a negative score: removed from the array (13 modified)
db.restaurants.updateMany({ "grades.score": { $lt: 0 } }, { $pull: { grades: { score: { $lt: 0 } } } })

// 2.8 cuisine encoding fixed (2 modified)
db.restaurants.updateMany({ cuisine: "CafÃ©/Coffee/Tea" }, { $set: { cuisine: "Café/Coffee/Tea" } })

// Not fixed, by decision: empty names (excluded from chains in Q4), restaurants never inspected (excluded from Q3).
```

### Proofs (each count must be 0)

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

// Side effect to point out: never-inspected restaurants go from 738 to 752 (14 restaurants only had invalid inspections).
db.restaurants.countDocuments({ grades: { $size: 0 } })
```

## Q2 · Rankings by borough

**a.** Top 3 cuisines (restaurants with no borough excluded):

| Borough | Restaurants | 1 | 2 | 3 |
|---|---|---|---|---|
| Manhattan | 10,259 | American 31.2 % | Café/Coffee/Tea 6.6 % | Italian 6.1 % |
| Brooklyn | 6,086 | American 20.9 % | Chinese 12.5 % | Caribbean 5.2 % |
| Queens | 5,656 | American 18.4 % | Chinese 12.9 % | Latin 5.3 % |
| Bronx | 2,338 | American 17.6 % | Chinese 13.8 % | Pizza 8.4 % |
| Staten Island | 969 | American 25.2 % | Chinese 9.1 % | Italian 7.5 % |

**b.** Over-representation index, cuisines with at least 50 restaurants in the city:

| Index | Borough | Cuisine | Restaurants (in the borough / in the city) |
|---|---|---|---|
| 4.93 | Bronx | African | 31 / 68 |
| 3.24 | Staten Island | Pizza/Italian | 58 / 468 |
| 3.07 | Brooklyn | Russian | 65 / 88 |
| 3.00 | Staten Island | Ice Cream, Gelato, Yogurt, Ices | 40 / 348 |
| 2.92 | Bronx | Chicken | 108 / 401 |
| 2.85 | Queens | Korean | 167 / 262 |
| 2.67 | Queens | Peruvian | 40 / 67 |
| 2.38 | Bronx | Latin | 187 / 850 |
| 2.34 | Queens | Greek | 58 / 111 |
| 2.20 | Brooklyn | Jewish/Kosher | 167 / 315 |

The answer key uses a single aggregation with `$setWindowFields`. Two queries and a computation in JavaScript, `$facet` or `$out` are also valid; what matters is the justification.

## Q2 · Queries

Same principle as for Q1: standalone queries, identical to those in `q2.js`. They assume Q1 has been applied.

### a. Top 3 cuisines by borough

```js
// a.1 Total number of restaurants per borough
db.restaurants.aggregate([
  { $match: { borough: { $exists: true } } },
  { $sortByCount: "$borough" }
])

// a.2 Number of restaurants per (borough, cuisine) pair, from most to least frequent
db.restaurants.aggregate([
  { $match: { borough: { $exists: true } } },
  { $group: { _id: { borough: "$borough", cuisine: "$cuisine" }, n: { $sum: 1 } } },
  { $sort: { n: -1 } },
  { $limit: 20 }
])

// a.3 Answer: total and top 3, with their share in % of the borough total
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

### b. Over-representation index

```js
// b.1 Share of each cuisine in the whole city (cuisines with at least 50 restaurants)
db.restaurants.aggregate([
  { $match: { borough: { $exists: true } } },
  { $group: { _id: "$cuisine", n: { $sum: 1 } } },
  { $setWindowFields: { output: { cityTotal: { $sum: "$n" } } } },
  { $match: { n: { $gte: 50 } } },
  { $project: { n: 1, cityPct: { $round: [{ $multiply: [100, { $divide: ["$n", "$cityTotal"] }] }, 2] } } },
  { $sort: { n: -1 } }
])

// b.2 Answer: index = (share in the borough) / (share in the city), top 10.
// Choice: a single aggregation. $setWindowFields adds to each pair the three totals we need
// (borough, cuisine in the city, city), with no intermediate collection and no client-side computation.
db.restaurants.aggregate([
  { $match: { borough: { $exists: true } } },
  { $group: { _id: { borough: "$borough", cuisine: "$cuisine" }, n: { $sum: 1 } } },
  { $setWindowFields: { partitionBy: "$_id.borough", output: { boroughTotal: { $sum: "$n" } } } },
  { $setWindowFields: { partitionBy: "$_id.cuisine", output: { cityCuisineTotal: { $sum: "$n" } } } },
  { $setWindowFields: { output: { cityTotal: { $sum: "$n" } } } },
  { $match: { cityCuisineTotal: { $gte: 50 } } },
  { $project: { _id: 0, borough: "$_id.borough", cuisine: "$_id.cuisine", n: 1, cityCuisineTotal: 1,
      index: { $round: [{ $divide: [
        { $divide: ["$n", "$boroughTotal"] },
        { $divide: ["$cityCuisineTotal", "$cityTotal"] } ] }, 2] } } },
  { $sort: { index: -1 } },
  { $limit: 10 }
])
```

## Q3 · Grades over time

**a.** 0 restaurants have a `grades[0]` that is not the most recent inspection: the arrays are sorted by descending date, so `grades[0]` can be used. The answer key sorts anyway (`$sortArray`) so as not to depend on this property.

**b.** Last inspections graded A, B or C (Z, P and Not Yet Graded excluded):

| Year | Restaurants | A | B | C |
|---|---|---|---|---|
| 2011 | 1 | 0 % | 100 % | 0 % |
| 2012 | 4 | 75 % | 25 % | 0 % |
| 2013 | 352 | 97.2 % | 2.0 % | 0.9 % |
| 2014 | 21,169 | 90.3 % | 8.7 % | 1.0 % |
| 2015 | 1,233 | 99.8 % | 0.2 % | 0 % |

Expected interpretation: 2011 and 2012 are not significant (5 restaurants), and the export stops on 20 January 2015, so 2015 only covers three weeks.

**c.** 168 declining restaurants. The 10 worst:

| Score | Name | Borough | Cuisine | Date |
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

**d.** Spotless restaurants among those with at least 4 inspections:

| Borough | Spotless | Out of | Share |
|---|---|---|---|
| Staten Island | 253 | 517 | 48.9 % |
| Bronx | 672 | 1,437 | 46.8 % |
| Manhattan | 2,975 | 6,391 | 46.5 % |
| Queens | 1,455 | 3,356 | 43.4 % |
| Brooklyn | 1,462 | 3,466 | 42.2 % |

Staten Island is the cleanest, with a small gap (less than 7 points between the first and the last).

## Q3 · Queries

Standalone queries, identical to those in `q3.js`. They assume Q1 has been applied. The last inspection is computed by sorting the array (`$sortArray` then `$first`), without assuming it is already sorted.

### a. Are the grades arrays sorted by descending date?

```js
// a.1 Restaurants whose first inspection in the array is not the most recent one (expected: 0)
db.restaurants.countDocuments({
  "grades.0": { $exists: true },
  $expr: { $ne: [{ $first: "$grades.date" }, { $max: "$grades.date" }] }
})
// Conclusion: grades[0] is indeed the last inspection. The following queries sort anyway, to be safe.
```

### b. A / B / C breakdown by year of last inspection

```js
// b.1 Grade of the last inspection, all values (to see what has to be excluded)
db.restaurants.aggregate([
  { $match: { "grades.0": { $exists: true } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $sortByCount: "$last.grade" }
])

// b.2 Answer. Assumption: last grades Z, P and Not Yet Graded are excluded.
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

### c. Declining restaurants

```js
// Last grade C, and at least one A at an earlier inspection.

// c.1 How many? (expected: 168)
db.restaurants.aggregate([
  { $match: { "grades.0": { $exists: true } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $match: { "last.grade": "C" } },
  { $match: { $expr: { $gt: [{ $size: { $filter: { input: "$grades", as: "g", cond: {
      $and: [{ $eq: ["$$g.grade", "A"] }, { $lt: ["$$g.date", "$last.date"] }] } } } }, 0] } } },
  { $count: "declining" }
])

// c.2 The 10 worst (highest score)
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

### d. Spotless restaurants

```js
// At least 4 inspections, all A.

// d.1 Restaurants with at least 4 inspections, by borough (the denominator)
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "grades.3": { $exists: true } } },
  { $sortByCount: "$borough" }
])

// d.2 Answer: share of spotless restaurants by borough
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "grades.3": { $exists: true } } },
  { $group: { _id: "$borough", n: { $sum: 1 },
      spotless: { $sum: { $cond: [
        { $allElementsTrue: [{ $map: { input: "$grades", as: "g", in: { $eq: ["$$g.grade", "A"] } } }] }, 1, 0] } } } },
  { $project: { n: 1, spotless: 1,
      pct: { $round: [{ $multiply: [100, { $divide: ["$spotless", "$n"] }] }, 1] } } },
  { $sort: { pct: -1 } }
])
```

## Q4 · Chains versus independents

**a.** The `chains` collection holds 67 chains, i.e. 2,763 outlets.

**b.** Top 10:

| Outlets | Chain | Boroughs | Average score | Share of A |
|---|---|---|---|---|
| 547 | dunkin' donuts | 5 | 7.62 | 98.7 % |
| 421 | subway | 5 | 8.18 | 97.0 % |
| 223 | starbucks coffee | 5 | 5.95 | 100 % |
| 209 | mcdonald's | 5 | 9.39 | 96.1 % |
| 88 | kennedy fried chicken | 4 | 10.50 | 92.9 % |
| 81 | crown fried chicken | 4 | 11.41 | 87.0 % |
| 80 | burger king | 5 | 9.35 | 96.1 % |
| 67 | domino's pizza | 5 | 9.51 | 91.7 % |
| 46 | popeyes chicken & biscuits | 5 | 9.13 | 95.5 % |
| 45 | little caesars | 5 | 7.57 | 97.7 % |

Without the Q1 unification, Dunkin' Donuts appears twice (206 and 200) and Subway comes first: a sign that Q1 was not applied.

**c.** 2,763 restaurants have `chain: true`, 22,596 have `chain: false`. The answer key does it with a single `updateMany`, using an update pipeline and `$in`.

**d.** Last inspections graded A, B or C:

| Borough | Chains: score / share of A | Independents: score / share of A |
|---|---|---|
| Bronx | 8.40 / 95.3 % | 10.39 / 89.5 % |
| Brooklyn | 7.86 / 96.3 % | 10.14 / 90.1 % |
| Manhattan | 7.93 / 97.8 % | 10.25 / 90.6 % |
| Queens | 8.36 / 97.0 % | 10.44 / 89.2 % |
| Staten Island | 8.33 / 97.6 % | 10.54 / 91.2 % |
| City | 8.09 / 97.0 % | 10.29 / 90.1 % |

Chains are cleaner in all five boroughs: about 2 points lower in score and 7 points more A.

**e.** The least clean is `yummy taco` (average score 13.10, 80 % A, 10 outlets), followed by `europa cafe` (12.92) and `crown fried chicken` (11.41). The cleanest is `juice generation` (4.90, 100 % A, 11 outlets), followed by `starbucks coffee` (5.95) and `juice press` (6.00).

## Q4 · Queries

Standalone queries, identical to those in `q4.js`. They assume Q1 has been applied (otherwise Dunkin' Donuts appears twice). `a.1` must be run before `b`, `c` and `e`; `c.1` before `d`.

### a. The chains collection

```js
// a.1 Build the collection (one document per chain). $out replaces the collection if it already exists.
//     graded = number of last inspections actually graded A, B or C; pctA = share of A among them.
db.restaurants.aggregate([
  { $match: { name: { $ne: "" } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $group: { _id: { $toLower: { $trim: { input: "$name" } } },
      outlets: { $sum: 1 },
      boroughs: { $addToSet: "$borough" },
      avgScore: { $avg: "$last.score" },
      graded: { $sum: { $cond: [{ $in: ["$last.grade", ["A", "B", "C"]] }, 1, 0] } },
      A: { $sum: { $cond: [{ $eq: ["$last.grade", "A"] }, 1, 0] } } } },
  { $match: { outlets: { $gte: 10 } } },
  { $project: { outlets: 1, graded: 1,
      boroughCount: { $size: "$boroughs" },
      avgScore: { $round: ["$avgScore", 2] },
      pctA: { $cond: [{ $gt: ["$graded", 0] }, { $round: [{ $multiply: [100, { $divide: ["$A", "$graded"] }] }, 1] }, null] } } },
  { $out: "chains" }
])

// a.2 Check: number of chains and of outlets covered (expected: 67 chains, 2,763 outlets)
db.chains.aggregate([
  { $group: { _id: null, chains: { $sum: 1 }, outlets: { $sum: "$outlets" } } }
])
```

### b. Top 10 chains

```js
db.chains.find().sort({ outlets: -1, _id: 1 }).limit(10)
```

### c. The chain: true / false field

```js
// c.1 A single updateMany, with an update pipeline: is the normalised name in the list of chains?
db.restaurants.updateMany({}, [
  { $set: { chain: { $in: [{ $toLower: { $trim: { input: "$name" } } }, db.chains.distinct("_id")] } } }
])

// c.2 Check (expected: 2,763 true, 22,596 false)
db.restaurants.aggregate([ { $sortByCount: "$chain" } ])
```

### d. Chains versus independents

```js
// On last inspections graded A, B or C.

// d.1 By borough
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "grades.0": { $exists: true } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $match: { "last.grade": { $in: ["A", "B", "C"] } } },
  { $group: { _id: { borough: "$borough", chain: "$chain" },
      n: { $sum: 1 },
      score: { $avg: "$last.score" },
      A: { $sum: { $cond: [{ $eq: ["$last.grade", "A"] }, 1, 0] } } } },
  { $project: { n: 1, avgScore: { $round: ["$score", 2] },
      pctA: { $round: [{ $multiply: [100, { $divide: ["$A", "$n"] }] }, 1] } } },
  { $sort: { "_id.borough": 1, "_id.chain": -1 } }
])

// d.2 For the whole city
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "grades.0": { $exists: true } } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $match: { "last.grade": { $in: ["A", "B", "C"] } } },
  { $group: { _id: "$chain",
      n: { $sum: 1 },
      score: { $avg: "$last.score" },
      A: { $sum: { $cond: [{ $eq: ["$last.grade", "A"] }, 1, 0] } } } },
  { $project: { n: 1, avgScore: { $round: ["$score", 2] },
      pctA: { $round: [{ $multiply: [100, { $divide: ["$A", "$n"] }] }, 1] } } },
  { $sort: { _id: -1 } }
])
```

### e. The least clean and the cleanest chain

```js
// Among chains with at least 10 last inspections graded A, B or C.

// e.1 The 3 least clean (highest average score)
db.chains.find({ graded: { $gte: 10 } }).sort({ avgScore: -1 }).limit(3)

// e.2 The 3 cleanest (lowest average score)
db.chains.find({ graded: { $gte: 10 } }).sort({ avgScore: 1 }).limit(3)
```

## Q5 · Geography

**a.** 548 restaurants within 500 m of Times Square. Cuisines: American 249 · Café/Coffee/Tea 37 · Italian 32 · Japanese 20 · Other 16.

**b.** Pizzerias graded A closest to Columbia:

| Distance | Name | Street |
|---|---|---|
| 453 m | Koronet Pizza | Broadway |
| 684 m | Giovanni'S Italian Pizzeria | Columbus Avenue |
| 720 m | Domino'S Pizza | Amsterdam Avenue |
| 778 m | Bad Horse Pizza | Frederick Douglass Boulevard |
| 842 m | Domino'S Pizza | West 125 Street |

The `cuisine: "Pizza"` filter goes in the `query` of `$geoNear`; grade A is filtered afterwards, because it applies to the last inspection.

**c.** Densest zip code:

| Borough | Zip code | Restaurants | Top cuisine |
|---|---|---|---|
| Manhattan | 10003 | 684 | American (190) |
| Queens | 11354 | 377 | Chinese (123) |
| Brooklyn | 11211 | 361 | American (125) |
| Bronx | 10458 | 193 | American (34) |
| Staten Island | 10314 | 189 | American (55) |

**d.** Furthest from Times Square:

| Borough | Distance | Name | Address |
|---|---|---|---|
| Staten Island | 35.6 km | Angelina'S Ristorante | Main Street, 10307 |
| Manhattan | 27.9 km | Surf Shack | Dogwood Avenue, 11010 |
| Queens | 26.7 km | Dredsurfer Grill | Beach 17Th St, 11691 |
| Brooklyn | 22.8 km | Queens Dumplin And Everything Restaurant | Merrick Blvd, 11413 |
| Bronx | 20.3 km | Ihop | Boston Road, 10475 |

The odd result is Manhattan: 27.9 km, while the island is about 21 km long and Times Square is in the middle. Zip code 11010 is in Franklin Square, on Long Island, outside the city: the `borough` field is wrong, and the point still passes the rectangular filter of Q1, which is coarse. Also accept the Brooklyn row (zip code 11413, which is in Queens) if it is argued the same way.

## Q5 · Queries

Standalone queries, identical to those in `q5.js`. They assume Q1 has been applied and the `2dsphere` index exists (created at import).

### 0. The geospatial index

```js
// 0.1 Check that address.coord_2dsphere exists
db.restaurants.getIndexes()
```

### a. 500 m around Times Square

```js
// a.1 Number of restaurants and the 5 most common cuisines, in one query ($facet)
db.restaurants.aggregate([
  { $geoNear: { near: { type: "Point", coordinates: [-73.9855, 40.7580] },
      distanceField: "dist", maxDistance: 500, spherical: true } },
  { $facet: {
      total: [{ $count: "restaurants" }],
      cuisines: [{ $sortByCount: "$cuisine" }, { $limit: 5 }] } }
])
```

### b. The 5 pizzerias graded A closest to Columbia

```js
// b.1 The cuisine filter goes in the "query" of $geoNear; grade A applies to the last inspection, so it comes after.
//     $geoNear already returns documents from nearest to furthest: no $sort needed.
db.restaurants.aggregate([
  { $geoNear: { near: { type: "Point", coordinates: [-73.9626, 40.8075] },
      distanceField: "dist", query: { cuisine: "Pizza" }, spherical: true } },
  { $set: { last: { $first: { $sortArray: { input: "$grades", sortBy: { date: -1 } } } } } },
  { $match: { "last.grade": "A" } },
  { $limit: 5 },
  { $project: { _id: 0, name: 1, street: "$address.street", metres: { $round: ["$dist", 0] } } }
])
```

### c. The densest zip code in each borough

```js
// c.1 Number of restaurants per (borough, zip code), densest first
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "address.zipcode": { $exists: true } } },
  { $group: { _id: { borough: "$borough", zipcode: "$address.zipcode" }, restaurants: { $sum: 1 } } },
  { $sort: { restaurants: -1 } },
  { $limit: 10 }
])

// c.2 Answer: for each borough, its densest zip code and the top cuisine in that zip code
db.restaurants.aggregate([
  { $match: { borough: { $exists: true }, "address.zipcode": { $exists: true } } },
  { $group: { _id: { b: "$borough", z: "$address.zipcode", c: "$cuisine" }, n: { $sum: 1 } } },
  { $sort: { n: -1 } },
  { $group: { _id: { b: "$_id.b", z: "$_id.z" },
      total: { $sum: "$n" }, cuisine: { $first: "$_id.c" }, cuisineN: { $first: "$n" } } },
  { $sort: { total: -1 } },
  { $group: { _id: "$_id.b",
      zipcode: { $first: "$_id.z" }, restaurants: { $first: "$total" },
      topCuisine: { $first: "$cuisine" }, topCuisineRestaurants: { $first: "$cuisineN" } } },
  { $sort: { restaurants: -1 } }
])
```

### d. The restaurant furthest from Times Square, by borough

```js
// d.1 $geoNear computes the distance of each restaurant; we keep the furthest one in each borough.
db.restaurants.aggregate([
  { $geoNear: { near: { type: "Point", coordinates: [-73.9855, 40.7580] },
      distanceField: "dist", query: { borough: { $exists: true } }, spherical: true } },
  { $sort: { dist: -1 } },
  { $group: { _id: "$borough",
      name: { $first: "$name" }, dist: { $first: "$dist" },
      street: { $first: "$address.street" }, zipcode: { $first: "$address.zipcode" }, coord: { $first: "$address.coord" } } },
  { $project: { name: 1, street: 1, zipcode: 1, coord: 1, km: { $round: [{ $divide: ["$dist", 1000] }, 1] } } },
  { $sort: { km: -1 } }
])
// The odd result: Manhattan, at 27.9 km. Zip code 11010 = Franklin Square, on Long Island, outside the city.
// The borough field is wrong, and the point still passes the rectangular filter of Q1.
```
