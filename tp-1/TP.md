# Lab 1 — The restaurants of New York

**NoSQL databases · MongoDB · graded lab · about 4 hours · in pairs**

You are a data analyst at the health department of the City of New York. You are given the export of the health inspections of the city's restaurants (25,359 restaurants, inspections from 2010 to 2015) and five questions that management wants answered with figures that are **reliable**. The data is real, so it is dirty. The work is as much about breaking each question down into steps as about writing the queries.

## Getting started

Setup on Windows, macOS and Linux, MongoDB Compass and troubleshooting: see `README.md`. In short, from the folder of the course:

```
cd tp-1
docker compose up -d
docker logs tp-seed
docker exec -it tp-mongo mongosh restaurants
```

`docker logs tp-seed` must end with `✅ restaurants imported: 25359` (about one minute the first time). MongoDB Compass connects to `mongodb://localhost:27018/`. Web interface: http://localhost:8082 (user `admin`, password `tp`).

To start again from fresh data, one command per line:

```
docker compose down -v
docker compose up -d
```

A document looks like this:

```js
{
  address: { building: '1007', coord: [ -73.856077, 40.848447 ], street: 'Morris Park Ave', zipcode: '10462' },
  borough: 'Bronx',
  cuisine: 'Bakery',
  grades: [ { date: ISODate('2014-03-03'), grade: 'A', score: 2 },
            { date: ISODate('2013-09-11'), grade: 'A', score: 6 }, … ],
  name: 'Morris Park Bake Shop',
  restaurant_id: '30075445'
}
```

The `score` is the number of violation points found during an inspection: **the lower, the better** (0-13 → A, 14-27 → B, 28 and more → C). The grades `Z`, `P` and `Not Yet Graded` are administrative codes (grade pending), not errors.

## What we expect from you

For each question, a file `qN.js` that runs in mongosh, and one short report `REPORT.md` with, for each question:

1. **The breakdown**: the sub-questions you identified, in order.
2. **The queries**, with comments. One query per sub-question, not one 80-line query.
3. **The results** (figures, tables) and **one sentence of interpretation**.
4. **The assumptions** you had to make (exclusions, definitions, thresholds).

Run a file with `docker exec tp-mongo mongosh restaurants --quiet --file /tp/lastname1-lastname2/q1.js` (your folder must be inside `tp-1`, see `README.md`). In a file, mongosh prints nothing by itself: wrap each query whose result you want in `printjson( … )`.

Marking: 4 points per question, including 1 for the breakdown and 1 for the stated assumptions. A good figure with no written assumptions is worth less than a debatable figure that is well justified.

---

## Q1 · Audit and clean-up (do it first: the other questions depend on it)

Before analysing, list what is wrong. Produce a **table of anomalies** with, for each one, the number of documents concerned and the decision you took (fix, exclude, ignore).

Things to check, at least:

- the boroughs (`borough`): the five boroughs of New York, and…?
- restaurant names that are empty, or written in several ways (look for a famous donut chain);
- zip codes that do not have 5 digits;
- GPS coordinates that are missing, or not in New York (New York lies roughly between longitudes −74.3 and −73.6 and latitudes 40.45 and 40.95);
- restaurants that were never inspected;
- scores that are `null` or negative;
- an encoding problem in one value of `cuisine`;
- the full list of the values of `grade` and their frequency.

Then **apply your fixes** with `updateMany` (normalised names, encoding, removal of wrong coordinates, removal of inspections with an invalid score…) and **prove** with a query that each fixed anomaly is gone.

> The expected answers to Q2 to Q5 assume these fixes are applied: the names of the donut chain unified, coordinates outside New York removed, borough "Missing" removed, inspections with an invalid score removed from the array.

## Q2 · Rankings by borough

Management wants to know "who eats what, where".

- **a.** For each borough: the total number of restaurants, and its 3 most frequent cuisines with their share in % of the borough's total.
- **b.** The top 3 does not say much ("American" everywhere). Compute an **over-representation index**: the share of a cuisine in a borough divided by its share in the whole city. An index of 3 means "three times more present here than on average". Only keep the cuisines that have at least 50 restaurants in the city. Give the top 10 (borough, cuisine) pairs.

Hints: you need two aggregations (city, borough) and you will have to **combine** them. Several ways: two queries and a computation in JavaScript in mongosh, `$facet`, or an intermediate collection with `$out`. Choose one, and say why.

## Q3 · Grades over time

Each restaurant has several inspections. This whole question is based on the **last inspection** of each restaurant.

- **a.** The `grades` arrays seem sorted by date, most recent first. Prove it (or prove the opposite) with a query: how many restaurants have a first inspection in the array that is not the most recent one? Then decide whether you can use `grades[0]` or whether you must sort.
- **b.** For each year of last inspection, the distribution in % of grades A, B and C.
- **c.** The restaurants **in decline**: last grade C although they had at least one A before. How many? Give the 10 worst (highest score) with name, borough, cuisine, score and date.
- **d.** The **spotless** ones: at least 4 inspections, all A. For each borough, their share in % among the restaurants with at least 4 inspections. Which borough is the cleanest?

Hints: `$sortArray`, `$first`, `$year`, `$filter`, `$size`, `$elemMatch`. Watch out for restaurants with no inspection, and for grades that are neither A, B nor C.

## Q4 · Chains versus independents

Working definition: a **chain** is a restaurant name (normalised: lower case, spaces trimmed) that appears at least 10 times.

- **a.** Build a collection `chains` (one document per chain) with: number of restaurants, number of boroughs covered, average score at the last inspection, share of A in %. Use `$merge` or `$out`.
- **b.** The top 10 chains by number of restaurants.
- **c.** Add to every restaurant a field `chain: true/false`. (Two `updateMany`, or one clever one.)
- **d.** For each borough: average score and share of A at the last inspection, for chains on one side and independents on the other. Which ones are cleaner?
- **e.** The least clean and the cleanest chain (average score), among those with at least 10 last inspections graded A, B or C.

Hints: `$toLower`, `$trim`, `$addToSet`, `$merge`, `distinct`, `$expr` with `$in`. Empty names are not a chain.

## Q5 · Geography

The collection has a `2dsphere` index on `address.coord` (check with `getIndexes()`). Times Square is at `[-73.9855, 40.7580]`, Columbia University at `[-73.9626, 40.8075]`.

- **a.** How many restaurants within 500 m of Times Square, and which are the 5 most frequent cuisines in that circle?
- **b.** The 5 pizzerias (`cuisine: "Pizza"`) graded A at their last inspection that are closest to Columbia, with the distance in metres, rounded.
- **c.** For each borough, the zip code with the most restaurants, and the dominant cuisine in that zip code.
- **d.** For each borough, the restaurant farthest from Times Square, and its distance in km. One of the results is strange: which one, and why?

Hints: `$geoNear` (it must be the **first** stage of the pipeline, and only one per pipeline), `distanceField`, `maxDistance`, `query`, `$facet`. If you did not clean the coordinates in Q1, `$geoNear` will remind you.

---

## What to hand in

A folder `lastname1-lastname2/` (inside `tp-1`) with `q1.js` … `q5.js` and `REPORT.md`, and nothing else (not the dataset). The files must run in order on a freshly imported database.
