# TP 2 — Lunaline, a rail network in a graph

**NoSQL databases · Neo4j and Cypher · about 4 hours · in pairs**

You are a data analyst at Lunaline, a rail operator that runs trains between 41 European cities. The company has just moved its data into Neo4j: the network, the customers, their bookings, the referral programme and the payment details. Management has five questions and wants answers with figures that **can be trusted**. The migration was done in a hurry, so the data is dirty. Splitting each question into steps matters as much as writing the queries.

Lunaline is fictional. The cities are real; the durations, customers and bookings are invented.

## Getting started

The commands are the same on Windows (PowerShell or Command Prompt), macOS and Linux. `README.md` has the details and a troubleshooting table.

```
cd tp-2
docker compose up -d
docker logs tp2-seed
```

The last line of the log must be `✅ Lunaline graph ready: 2641 nodes`. Then open **Neo4j Browser** at http://localhost:7475, choose **No authentication** and click **Connect**. If you prefer a shell: `docker exec -it tp2-neo4j cypher-shell`.

To start again from fresh data (you will need it: Q1, Q4 and Q5 modify the graph):

```
docker compose down -v
docker compose up -d
```

## The graph

```
(:Station {code, name, country})-[:LINK {minutes}]->(:Station)

(:Customer {id, name, email, country, birthYear, joined})
(:Customer)-[:BOOKED]->(:Trip {id, date, price, class, status})
(:Trip)-[:FROM]->(:Station)                    (:Trip)-[:TO]->(:Station)

(:Customer)-[:REFERRED {on}]->(:Customer)
(:Customer)-[:PAYS_WITH]->(:Card {fingerprint})
(:Customer)-[:HAS_PHONE]->(:Phone {hash})
```

- A `LINK` is a direct train between two stations, and `minutes` is its duration. Trains run both ways, so every link is **supposed** to be stored once in each direction.
- A `Trip` is one booking, from a station to a station. It may need several trains. `status` is `completed`, `cancelled` or `refunded`. `price` is in euros. `class` is 1 or 2.
- `(a)-[:REFERRED]->(b)` means "a brought b to Lunaline". `on` is the date.
- A `Card` or a `Phone` is one payment card or one phone number, stored as an anonymous code. Two customers attached to the same `Card` node pay with the same card.

Start by looking at it: `CALL db.schema.visualization()` in the Browser, then `MATCH (c:Customer {id: 82})-[r]-(x) RETURN c, r, x`.

## What we expect from you

For each question, a file `qN.cypher` and a short report `REPORT.md` with, for each question:

1. **The breakdown**: the sub-questions you identified, in order.
2. **The queries**, with comments (`// …`). One query per sub-question, not one query of 80 lines.
3. **The results** (figures, tables) and **one sentence of interpretation**.
4. **The assumptions** you had to make (exclusions, definitions, thresholds).

Marking: 4 points per question, of which 1 for the breakdown and 1 for written assumptions. A correct figure with no stated assumption is worth less than a debatable figure that is well justified.

Two rules for every query:

- **Never write a variable-length path with no upper bound** (`-[:LINK*]->`) outside `shortestPath` or `allShortestPaths`. On this graph it does not finish. If your Neo4j freezes: `docker restart tp2-neo4j` (the data is kept).
- No plugin is installed (no APOC, no Graph Data Science). Everything can be done in plain Cypher.

---

## Q1 · Audit and clean-up (do it first, the other questions depend on it)

Before any analysis, list what is wrong. Produce a **table of anomalies** with, for each one, the number of nodes or relationships concerned and your decision (fix, delete, ignore).

Things to check, at least:

- the labels and the relationship types that really exist, with their counts. Is every station a `Station`?
- stations that appear twice, stations with no country, stations with no link;
- links from a station to itself, links stored twice, links that exist in one direction only;
- the type of `minutes` on every link (number, text, missing);
- the values of `country` on customers: are they all two-letter codes?
- missing or impossible years of birth;
- customers who never booked;
- trips with no customer, trips that arrive where they started, negative prices;
- the complete list of `status` values.

Then **apply your corrections** and **prove** with a query that each corrected anomaly is gone. Finally, create the **uniqueness constraints** that would have prevented some of these errors, and compare the plan of `MATCH (c:Customer {id: 82}) RETURN c.name` before and after (prefix it with `PROFILE`): how many database hits each time?

> The expected answers of Q2 to Q5 assume these corrections:
>
> - the stations with a mistyped label get the label `Station`;
> - each duplicated station is merged into the real one: its trips are attached to the real station, then the duplicate is deleted;
> - self-links are deleted, links stored twice are kept once, and a missing direction is created with the same duration as the existing one;
> - every `minutes` is an integer; operations confirm that Salzburg – Ljubljana takes **260 minutes**;
> - customer countries are two capital letters (`FR`, `DE`…); impossible years of birth are removed (the property, not the customer);
> - trips with no customer and trips that arrive where they started are deleted; a negative price is a sign error (make it positive); `status` is in lower case;
> - customers who never booked are kept.

Hints: `CALL db.labels()`, `CALL db.relationshipTypes()`, `valueType()`, `toInteger()`, `toUpper()`, `=~` (regular expression), `collect()` then `tail()`, `FOREACH`, `SET n:Label`, `REMOVE n:Label`, `DETACH DELETE`, `CREATE CONSTRAINT … REQUIRE … IS UNIQUE`. A relationship cannot change its end node: create the new one, delete the old one.

## Q2 · The network

- **a.** The number of stations per country (top 5), and the 5 **hubs**: the stations with the most direct neighbours.
- **b.** From Paris, how many stations are 1 hop away, 2 hops away, and so on? Which stations cannot be reached at all, and why? Which two stations of the network are the furthest apart, in hops?
- **c.** A customer wants to go from Amsterdam to Naples.
  - With as few trains as possible: how many hops, which route, how long in minutes?
  - Paris → Zurich first, as a warm-up: compare the route with the fewest hops and the **fastest** route. Are they the same?
  - Then the fastest route from Amsterdam to Naples: which route, how many minutes?
- **d.** Maintenance wants to close Hamburg for a month. Which stations can Paris no longer reach? Then generalise: which stations are **critical**, meaning that their closure cuts at least one other station off from Paris?

Hints: `shortestPath`, `allShortestPaths`, `length(p)`, `nodes(p)`, `relationships(p)`, `reduce(total = 0, l IN relationships(p) | total + l.minutes)`, a **bounded** path such as `[:LINK*..4]`, and `WHERE none(n IN nodes(p) WHERE …)` on a `shortestPath`. `shortestPath` counts hops, not minutes: to find the fastest route you must list candidate routes and sort them. Say which bound you chose, and why it is enough.

## Q3 · Trips and recommendations

Unless stated otherwise, count **completed** trips only.

- **a.** The 5 busiest city pairs, both directions together (Paris → Lyon and Lyon → Paris are the same pair), with the number of trips and the revenue. Then the revenue and average price by **country of departure**, top 5.
- **b.** The 5 best customers by amount spent, with their number of trips.
- **c.** Marketing wants to recommend a destination to the best customer (id 82). Call "destination" any station where one of her trips arrives, whatever its status. Find the travellers who share **at least 3 destinations** with her, then the destinations of those travellers that she has never been to, ranked by number of travellers. Top 5. Is the first recommendation a surprise?
- **d.** For all trips, whatever their status: how many trains does a trip need? Give the number of trips per number of hops between departure and arrival. One line of the result is odd: which one, and what do you think happened?

Hints: `CASE WHEN a.name < b.name …` to put a pair in a fixed order, `count(DISTINCT …)`, `WITH … WHERE`, `EXISTS { … }`, `OPTIONAL MATCH`. For d, compute the path once per **pair of stations**, not once per trip.

## Q4 · The referral programme

The rules of the programme are simple: (1) nobody refers themselves, (2) the referrer joined Lunaline **before** the person they brought, (3) a customer has one referrer at most, (4) there is no cycle (A brought B, who brought C, who brought A).

- **a.** For each rule, count the violations and show them. Then clean up: delete the referrals that break rule 1 or rule 2, and when a customer has several referrers keep the **earliest** referral (`on`). Check rule 4 again after the clean-up: what happened to the cycle, and why was that predictable?
- **b.** The 5 customers with the most direct referrals. Then the 5 customers with the largest **downline**: everyone they brought, directly or through others, at any depth. Are they the same people?
- **c.** The longest referral chain, from a customer nobody referred to a customer who referred nobody: its length and the names along it.
- **d.** The bonus. A customer earns 10 € for each **direct** referral who completed at least one trip, and 3 € for each **second-level** referral (referred by one of their referrals) who completed at least one trip. Top 5 earners, and the total Lunaline pays.
- **e.** Do referred customers travel more than the others? Compare the average number of completed trips and the average amount spent per customer. Do not forget the customers with no trip.

Hints: `[:REFERRED*]` is safe **after** the clean-up (why?), `[:REFERRED*2]`, `COUNT { … }`, `EXISTS { … }`, `OPTIONAL MATCH` followed by `count()`, `coalesce()`. Count level 1, pass the result through `WITH`, then count level 2: two `OPTIONAL MATCH` in a row multiply the rows.

## Q5 · Fraud rings

The fraud team suspects that some customers are the same people behind several accounts: they book, get refunded, and collect referral bonuses. Honest customers share things too (a couple, a family). Your job is to tell the two apart.

- **a.** How many cards are used by 1, 2, 3… customers? Same question for phones. Which card and which phone are the most shared, and by whom?
- **b.** How many **pairs** of customers share at least one card or phone? How many pairs share a card **and** a phone?
- **c.** A **group** is a set of customers connected by shared cards and phones, directly or through other customers (A shares a card with B, B shares a phone with C: A, B and C are one group). How many groups of each size? Choose the size from which you call a group a **ring**, justify it, then mark its members: label `Suspect` and a property `ring` (the smallest customer id of the ring). List the rings.
- **d.** Compare suspects and other customers: number of trips, share of **refunded** trips, refunded amount. Then the same ring by ring.
- **e.** Go back to Q4. How many referrals link two members of the same ring? Were the suspects referred by someone of their ring, by someone else, by nobody? How much referral bonus (rule of Q4 d) is paid to suspects? Write three sentences for the fraud team: what do the rings do, and which accounts would you look at first?

Hints: `[:PAYS_WITH|HAS_PHONE]` matches either type; without an arrowhead a pattern is followed in both directions; `min()` to give a group a name. Here an unbounded `[:PAYS_WITH|HAS_PHONE*0..]` path is acceptable, because the groups are tiny, but say why it would not be on a real database, and look for a second method (for example: every customer starts with their own id as group number, then repeatedly takes the smallest number among the customers they share something with, until nothing changes).

---

## Handing in

A folder `name1-name2/` containing `q1.cypher` … `q5.cypher` and `REPORT.md`, and nothing else (not the dataset).

Create that folder **inside `tp-2`**: Neo4j can then read it, and you can run a whole file with the same command on every system:

```
docker exec tp2-neo4j cypher-shell -f /tp/name1-name2/q1.cypher
```

Every statement of a `.cypher` file ends with a semicolon. The five files must run in order on a freshly loaded graph (`docker compose down -v`, then `docker compose up -d`). We will run them exactly that way.
