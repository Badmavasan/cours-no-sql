# Evaluation — Boréal Fret: five problems on a freight network

**NoSQL databases · Neo4j and Cypher · graded lab · about 4 hours of work · individual · to hand in by Sunday 20 December 2026, 21:00 (Paris time)**

Boréal Fret is a road freight carrier. It moves food products between 3 ports, 6 warehouses, 5 cross-docks and 23 delivery depots in France, for 180 shops. You are its data analyst. This morning, five people came to you with five problems. None of them tells you which query to write: you have to work out **what to compute**, compute it, and come back with an answer that a manager can act on.

Boréal Fret is fictional. The cities are real; distances, durations, tolls, customers and shipments are invented.

## What you hand in

**One zip file named after you, `lastname-firstname.zip`**, containing exactly two files:

1. **`REPORT.pdf`: 5 pages at most**, everything included. For each problem:
   - how you understood it, and what you decided to compute;
   - the steps you followed, in order, and why (including the dead ends that taught you something);
   - the result: figures, a short table, and **a recommendation in one or two sentences**;
   - your assumptions and the limits of your answer.

   No query in the report. A page beyond the fifth is not read.
2. **`queries.txt`** (or `queries.cypher`): every Cypher query you ran to get the figures of the report, in order, grouped by problem (`Q1` … `Q5`), each one with a one-line comment. We will run some of them.

**Where and when**: send the zip by email, as an attachment, before **Sunday 20 December 2026, 21:00 (Paris time)**, to:

pro.badmavasan.kiroucehnassamy@gmail.com

Subject of the email: `NoSQL evaluation - lastname-firstname`.

One zip per student. The name of the zip is your name (`lastname-firstname.zip`): it is how we know whose work it is, so write your name inside `REPORT.pdf` too. Do not put the dataset or anything else in the zip. A zip received after the deadline is not marked.

## How it is marked

Each problem is worth 4 points:

| Points | What we look at |
|---|---|
| 1 | The problem is broken down into the right sub-questions |
| 1.5 | The queries are correct and the figures can be reproduced from `queries.txt` |
| 1 | The conclusion follows from the figures and answers the person who asked |
| 0.5 | Assumptions and limits are stated |

A wrong figure with sound reasoning earns more than a right figure with no explanation. A problem you did not finish still earns points for what you did find: say where you stopped.

## The data

Everything is in **Neo4j**, and everything is done in **Cypher**. Setup is in `README.md`.

```
docker compose up -d
docker logs eval-seed
```

The log must end with `✅ Neo4j ready: 2250 nodes`. Then open Neo4j Browser at http://localhost:7476 and choose "No authentication".

```
(:Hub {code, name, type})-[:ROUTE {km, hours, tollEur, maxTonnes}]->(:Hub)
(:Customer {id, name})-[:SERVED_BY]->(:Hub)

(:Shipment {id, status, weightKg, createdAt, promisedAt, deliveredAt, plannedRoute})
(:Shipment)-[:FROM]->(:Hub)      (:Shipment)-[:TO]->(:Hub)      (:Shipment)-[:FOR]->(:Customer)
(:Shipment)-[:SCAN {seq, arrivedAt, departedAt}]->(:Hub)
(:Shipment)-[:CONTAINS {units}]->(:Batch)

(:Supplier {id, name, country})-[:SUPPLIED]->(:Batch {id, kind, producedOn})
(:Batch)-[:OF_PRODUCT]->(:Product {id, name, kind, unitKg})
(:Batch)-[:USED_IN {kg}]->(:Batch)
```

### What the fields mean

- **Hub**: `type` is `port`, `warehouse`, `crossdock` or `depot`. Shipments start from a port or a warehouse and end in a depot.
- **Route**: a road between two hubs, stored once in each direction. `hours` is the nominal driving time, `tollEur` the toll for a truck, `maxTonnes` the heaviest vehicle allowed. **A standard Boréal truck weighs 26 tonnes.**
- **Shipment**: `status` is `created` (not left yet), `in_transit` or `delivered`. `plannedRoute` is the list of the codes of the hubs it was planned to go through, origin first. `promisedAt` is the delivery date promised to the customer.
- **Scan**: one `SCAN` relationship per hub the shipment has reached so far, in order (`seq` starts at 0). The origin has only a departure, the destination only an arrival. A shipment that is on the road has left its last scanned hub (`departedAt` is set).
- **Batch**: `kind` is `raw` (bought from a supplier), `semi`, `finished` or `assortment`. `USED_IN` says which batches went into which: seeds become tahini, tahini becomes hummus, hummus goes into a gift box.
- Dates are local times with no time zone. `duration.inSeconds(a, b).seconds / 3600.0` gives the hours between two of them, `date.truncate('week', d)` the Monday of the week, `localdatetime('2026-11-02T00:00')` a date to compare with.

Two rules for every query:

- **Never write a variable-length path with no upper bound** over `ROUTE` (`-[:ROUTE*]->`) outside `shortestPath`. It does not finish. If Neo4j freezes: `docker restart eval-neo4j` (the data is kept). Whenever you choose a bound, justify it.
- No plugin is installed (no APOC, no Graph Data Science). Plain Cypher is enough.

You may write helper data into the graph (a property, a label, a relationship). Say so in the report. To start again from fresh data: `docker compose down -v`, then `docker compose up -d`.

---

## Q1 · "Our customers say we are late" (customer service)

> "Since the autumn the complaints have been piling up. The operations director says it is normal: we take on more and more long routes, and long routes are late. I am not sure. Tell me whether we really deliver later than before, **where** the time is lost, **since when**, and what you would fix first."

## Q2 · "A 40-tonne convoy from Le Havre to Nice" (planning)

> "A customer wants an industrial oven moved from the port of Le Havre to our depot in Nice. With its trailer the convoy weighs 40 tonnes, so it cannot take every road. I pay 0.50 € per kilometre plus the tolls. One driver, who by law drives 9 hours a day at most and can only spend the night in one of our hubs. Give me the route: the fastest, the cheapest, how many days each one takes, and the one you would choose. I also want to know what the weight costs us compared with a normal vehicle."

## Q3 · "Lyon is closed" (operations, this morning)

> "The Rhône has flooded the Lyon site. Nothing goes in, nothing comes out, nothing drives through Lyon for the next 48 hours. I need to know which shipments are concerned and, for each of them, whether we divert it or let it wait. A truck that is already on the road carries on to the next hub of its plan and takes its decision there; if that next hub is Lyon, it turns back to the hub it just left. And tell me if a destination becomes impossible to serve."

Shipments travel in standard trucks.

## Q4 · "Batch B-106 is contaminated" (quality)

> "The laboratory has just called: salmonella in batch **B-106**. I have to phone every shop that received anything made with it, directly or not, and stop what has not arrived yet. I need: what was made from this batch, how many shops to call and the ones to call first, and for each shipment still on its way, the hub where we can stop it. While you are at it: a shop complains about gift box **B-372**. Which raw batches and which suppliers could be the cause?"

## Q5 · "We keep three warehouses out of six" (management)

> "Six warehouses cost too much. Next year we keep three, and every delivery will start from the nearest of the three. Our commercial promise is a depot **within 6 hours of driving** from its warehouse. Based on what we delivered over the last three months, which three do we keep? I want the comparison of the options, not just a name, and I want to know what we lose compared with today."

---

## Practical points

- Work in a folder `lastname-firstname/` **inside `evaluation/`**: Neo4j can then read your files (`/eval/lastname-firstname/…` inside the container). See `README.md`. At the end, zip `REPORT.pdf` and `queries.txt` from that folder.
- Count about four hours for the five problems. A good strategy: 30 to 40 minutes per problem, the report written as you go, and the last 30 minutes to tidy `queries.txt`. Do not wait for Sunday evening to send it.
- Course notes, your own lab work and the official documentation are allowed. The work is individual: you work alone and hand in your own report and queries.
