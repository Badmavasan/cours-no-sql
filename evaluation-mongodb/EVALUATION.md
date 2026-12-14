# Evaluation — Sentiers: five exercises on MongoDB

**NoSQL databases · MongoDB · graded lab · about 3 hours of work · individual · 20 points · to hand in by Wednesday 16 December 2026, 21:00 (Paris time)**

Sentiers is an online shop that sells outdoor gear (tents, sleeping bags, backpacks, jackets, shoes, accessories) to customers in France and in neighbouring countries. It also has 19 stores. You are its new data analyst. The database holds the catalogue, the customers, two years of orders, the customer reviews and the stores.

There are **5 exercises of 3 questions each**. Each question says exactly what to compute and what to give back. Do them in order: exercises 3 and 5 modify the data, and the later questions assume the earlier ones are done.

Sentiers, its brands, customers and orders are fictional. The cities and store locations are real places.

## Setup

Everything runs in Docker, with the same commands on Windows, macOS and Linux. Details, MongoDB Compass and troubleshooting are in `README.md`. From the `evaluation-mongodb` folder:

```
docker compose up -d
docker logs eval-mongo-seed
```

The log must end with `✅ sentiers ready: 240 products, 1200 customers, 4373 orders, 2047 reviews, 19 stores`. Then connect MongoDB Compass to `mongodb://localhost:27019/`, or open a shell:

```
docker exec -it eval-mongo mongosh sentiers
```

To start again from fresh data, one command per line:

```
docker compose down -v
docker compose up -d
```

## What you hand in

**One zip file named after you, `lastname-firstname.zip`**, containing exactly two files:

1. **`answers.js`**: every query, in the order of the questions, each one preceded by a comment with the question number (`// 2.3`). It must run **from top to bottom on a freshly loaded database** without stopping:

   ```
   docker exec eval-mongo mongosh sentiers --quiet --file /eval/lastname-firstname/answers.js
   ```

   In a file, mongosh prints nothing by itself: wrap every result in `printjson( … )`, and add `.toArray()` after a `find()` or an `aggregate()`. A command that is meant to fail (question 3.2) must be inside `try { … } catch (e) { print(e.message) }`, otherwise the file stops there.
2. **`ANSWERS.pdf`** (or `ANSWERS.md`), **6 pages at most**: for each question, the result (figure or short table) and the sentences the question asks for. Do not copy the queries into it: they are in `answers.js`. Write your name at the top.

Create your folder `lastname-firstname` **inside `evaluation-mongodb`**: the container sees it as `/eval/lastname-firstname/` (see `README.md`).

**Where and when**: upload the zip to this folder before **Wednesday 16 December 2026, 21:00 (Paris time, CET)**:

https://drive.google.com/drive/folders/1ihRBzhMt752rJcJIPwmfxQbVV0U0FE0t?usp=sharing

One zip per student. The name of the zip is your name (`lastname-firstname.zip`): it is how we know whose work it is. Nothing else in the zip (not the dataset). A zip uploaded after the deadline is not marked. Do not wait for Wednesday evening to check that the upload works.

## How it is marked

Each exercise is worth 4 points: **1 point** for its first question, **1.5 points** for each of the two others.

For each question we look at:

- the query: it runs, and it answers the question that was asked (right collection, right filter, right grouping);
- the result: the figures in `ANSWERS` are the ones `answers.js` produces on fresh data;
- the explanation, when the question asks for one: short, precise, and based on your figures.

We run `answers.js` on a freshly loaded database. A question whose query fails, or whose figures we cannot reproduce, loses its points. A question you did not finish still earns points for what is right: say where you stopped.

Course notes, your own lab work and the official MongoDB documentation are allowed. The work is individual: you work alone and hand in your own files.

## The data

Database `sentiers`, five collections. All ids are strings (`"P-0007"`, `"C-0005"`, `"O-00001"`, `"R-00001"`, `"S-14"`). All dates are in UTC. All amounts are in euros. The orders go from **1 January 2025 to 30 November 2026**.

### `products` (240 documents)

```js
{
  _id: "P-0007", name: "Halvard Cumulus 2", category: "tents", brand: "Halvard",
  price: 279.9,
  tags: ["family", "ultralight", "freestanding"],
  attributes: { capacity: 2, weightKg: 1.6, seasons: 3 },
  variants: [ { sku: "P-0007-ORG", color: "orange", stock: 23 },
              { sku: "P-0007-GRY", color: "grey", stock: 14 } ],
  active: true, createdAt: ISODate("2023-06-15T00:00:00Z")
}
```

- `category` is one of `tents`, `sleeping-bags`, `backpacks`, `jackets`, `shoes`, `accessories`.
- `attributes` depends on the category: `capacity` (people), `weightKg` and `seasons` for a tent; `comfortTempC`, `weightKg` and `fill` for a sleeping bag; `volumeL` for a backpack; `waterproofMm` for a jacket; `waterproof` and `dropMm` for shoes; `type` for an accessory.
- `variants`: one entry per version on sale, with its own `stock`. Jackets and shoes have a `size` (`"XS"` … `"XXL"` for jackets, `38` … `46` for shoes); the other products only have a `color`.
- `active: false`: the product is no longer sold.

### `customers` (1,200 documents)

```js
{
  _id: "C-0005", firstName: "Arthur", lastName: "Leroy", email: "arthur.leroy5@example.com",
  addresses: [ { label: "home", city: "Paris", zip: "75061", country: "FR" },
               { label: "work", city: "Montpellier", zip: "34067", country: "FR" } ],
  createdAt: ISODate("2026-05-14T15:03:00Z"), marketingOptIn: false,
  loyalty: { tier: "bronze", points: 0 }
}
```

- The first address is always the home address. `country` is an ISO code (`FR`, `BE`, `CH`, `DE`, `ES`, `IT`).
- `loyalty.tier` is `bronze`, `silver` or `gold`.

### `orders` (4,373 documents)

```js
{
  _id: "O-00001", customerId: "C-0860", createdAt: ISODate("2025-01-01T07:26:12Z"), status: "delivered",
  items: [
    { productId: "P-0056", name: "Brisaval Givre 8", category: "sleeping-bags", sku: "P-0056-YLW", color: "yellow", qty: 2, unitPrice: 369.95 },
    { productId: "P-0192", name: "Brisaval Scree Low", category: "shoes", sku: "P-0192-44-GRN", size: 44, color: "green", qty: 1, unitPrice: 194.95 },
    …
  ],
  shipping: { method: "home", city: "Marseille", country: "FR", cost: 0 },
  payment: { method: "card", amount: 1432.75 },
  statusHistory: [ { status: "pending", at: ISODate("2025-01-01T07:26:12Z") },
                   { status: "shipped", at: ISODate("2025-01-02T01:26:12Z") },
                   { status: "delivered", at: ISODate("2025-01-05T11:26:12Z") } ]
}
```

- `status` is `pending`, `shipped`, `delivered`, `cancelled` or `returned`.
- Each line of `items` is a copy of the product at the time of the order: `unitPrice` is the price actually paid for one unit (discounts included).
- `payment.amount` = the sum of `qty × unitPrice` over the lines, plus `shipping.cost`.

### `reviews` (2,047 documents)

```js
{
  _id: "R-00001", productId: "P-0068", customerId: "C-0189", rating: 3,
  title: "Mixed feelings", body: "Heavier than I expected.",
  createdAt: ISODate("2025-01-12T16:35:57Z"), helpfulVotes: 1, verifiedPurchase: true
}
```

- `rating` goes from 1 (worst) to 5 (best). `helpfulVotes` is the number of readers who found the review helpful.

### `stores` (19 documents)

```js
{
  _id: "S-14", name: "Sentiers Lyon Confluence", city: "Lyon", country: "FR",
  location: { type: "Point", coordinates: [4.8186, 45.7417] },
  services: ["click-collect", "repair"], openedOn: ISODate("2016-12-27T00:00:00Z")
}
```

- `location` is a GeoJSON point: **longitude first**, then latitude.

### Definitions used in exercises 2 and 5

- **Sold order**: an order whose `status` is `delivered` or `shipped`. Pending, cancelled and returned orders do not count.
- **Revenue** of an order: the sum of `qty × unitPrice` over its `items`. Shipping is not included.
- **2026**: from 1 January 2026 to 30 November 2026 (the end of the data), based on the order's `createdAt`.
- Round amounts to 2 decimals and percentages to 1 decimal (`$round`).

---

## Exercise 1 · First look at the data (find, projection, operators)

**1.1** (1 pt) Give the number of documents in each of the five collections. Then give the number of products per category, the most frequent first.

**1.2** (1.5 pt) A customer is looking for a light tent. Find the tents that:

- sleep 2 people or more (`attributes.capacity`),
- weigh 2 kg or less (`attributes.weightKg`),
- are still sold (`active`),
- have at least one variant in stock.

Return only `name`, `brand`, `price`, `attributes.capacity` and `attributes.weightKg` (and `_id`), sorted by weight, then by price, both ascending. How many tents is that? How many would there be without the last two conditions (`active` and stock)?

**1.3** (1.5 pt) Some prices were typed by hand and are **not stored as numbers**. Using `$type`, find these products: how many are there? Give their `_id`, `name` and `price`. Then show, with one query of your choice as evidence, what goes wrong when a price is stored this way (a filter, a sort or a computation that gives a wrong answer), and explain it in one or two sentences.

## Exercise 2 · Sales (aggregation pipeline)

Use the definitions above: sold orders only, revenue without shipping, 2026 = January to November.

**2.1** (1 pt) For each month of 2026: the month number, the number of sold orders, the revenue, and the average basket (revenue ÷ orders), in chronological order. Which month is the best, and what in the data explains it? (Look at the dates and the `unitPrice` of that month's orders.)

**2.2** (1.5 pt) The 5 products with the most **units** sold in 2026 (sum of `qty`): `productId`, product name, units and revenue. If two products sold the same number of units, the higher revenue comes first.

**2.3** (1.5 pt) For each category, in 2026: the revenue, its share of the total 2026 revenue in %, and the product of that category with the highest revenue (its id, name and revenue). Sort by revenue, highest first. Compare the answer with 2.2 in one sentence: why are the two rankings so different?

## Exercise 3 · Fix and protect the data (updates, validation)

**3.1** (1 pt) Convert the prices found in 1.3 into numbers (`"349,00"` must become `349`) with **one** `updateMany` that uses an aggregation pipeline (`$replaceAll`, `$toDouble`). Print the result of `updateMany` (`matchedCount`, `modifiedCount`). Then prove with a query that no price is left that is not a number, and list the converted products with their new price.

**3.2** (1.5 pt) Make sure it cannot happen again. Add a validation rule to `products` with `collMod` and `$jsonSchema`:

- `name`, `category`, `price` and `variants` are required;
- `name` is a string, `price` is a number (`bsonType: "number"`) greater than or equal to 0;
- `category` is one of the six categories;
- `variants` is an array.

Then prove that it works:

- **a.** inserting `{ _id: "P-TEST", name: "Test tent", category: "tents", price: "12,50", variants: [] }` is rejected (print the error message: use `try … catch`);
- **b.** none of the 240 existing products breaks the rule (count the products that do **not** match the schema: `$nor` with `$jsonSchema`; the answer must be 0).

**3.3** (1.5 pt) **Product recall.** The brand Korvo recalls its jackets in size XS. On every Korvo jacket, the **XS variants only** must get `stock: 0` and a new field `recalled: true`, in **one** `updateMany` with `arrayFilters`. The other sizes must not change.

Give:

- before the update: how many XS variants of Korvo jackets there are, and how many of them are in stock;
- the result of `updateMany` (`matchedCount`, `modifiedCount`);
- after the update: the number of Korvo XS variants still in stock (must be 0) and the number marked `recalled`;
- the proof that the other sizes did not change: the number of non-XS variants of Korvo jackets and their total stock, **before and after** the update (same figures), and the number of variants marked `recalled` that are not XS (must be 0).

## Exercise 4 · Indexes and performance

To read a plan, run the query with `.explain("executionStats")` and look at the stages of `queryPlanner.winningPlan` (`COLLSCAN`, `IXSCAN`, `FETCH`, `SORT`, `LIMIT`) and at `executionStats`: `totalKeysExamined`, `totalDocsExamined`, `nReturned`.

**4.1** (1 pt) The customer page shows the orders of a customer, the most recent first:

```js
db.orders.find({ customerId: "C-0681" }).sort({ createdAt: -1 })
```

Give the stages of the plan, the keys examined, the documents examined and the documents returned. Create the index that suits this query best, and give the same four pieces of information again. In one sentence: what did the index change?

**4.2** (1.5 pt) The finance team wants the 10 biggest delivered orders of a period:

```js
db.orders.find({ status: "delivered", createdAt: { $gte: ISODate("2025-11-01"), $lt: ISODate("2025-12-01") } })
         .sort({ "payment.amount": -1 }).limit(10)
```

Create these two indexes:

- `I1 = { status: 1, createdAt: 1, "payment.amount": -1 }`
- `I2 = { status: 1, "payment.amount": -1, createdAt: 1 }`

Run the query with each index in turn (`.hint(I1)`, `.hint(I2)`), first for **November 2025** (as above), then for **the whole year 2025** (`2025-01-01` to `2026-01-01`). Fill this table:

| Period | Index | Stages of the plan | Keys examined | Documents examined |
|---|---|---|---|---|
| November 2025 | I1 | | | |
| November 2025 | I2 | | | |
| Year 2025 | I1 | | | |
| Year 2025 | I2 | | | |

Which index does MongoDB choose by itself in each case (run the query without `hint`)? Explain the figures with the **ESR rule** (Equality, Sort, Range) in three to five sentences: which index follows it, and why does it not always win?

**4.3** (1.5 pt) Customers complain about **leaks**. Create a **text index** on the `title` and `body` of the reviews. Then:

- **a.** count the reviews that match the search `"leak"`;
- **b.** these reviews contain the words *leaks*, *leaking* and *leaked*, not only *leak*: why does the search find them? (one sentence);
- **c.** among the matching reviews **rated 2 or less**, the number of reviews and the average rating per product, with the product name (`$lookup` on `products`), the most reviews first. Which product would you check first?
- **d.** some matching reviews are rated 5: which product, and why? What would have gone wrong in (c) without the rating filter? (one or two sentences)

## Exercise 5 · Joins, geography and modelling

**5.1** (1 pt) The 10 customers with the highest revenue in 2026: their `_id`, first name, last name, country (of their home address), loyalty tier, number of sold orders in 2026 and revenue in 2026, highest revenue first. Use `$lookup` to get the customer details. How many of these 10 customers are **not** `gold`? Look at another field of these customers and explain in one or two sentences why their tier is out of date.

**5.2** (1.5 pt) A customer at **Grenoble railway station**, `[5.7144, 45.1913]` (longitude, latitude), needs their tent repaired. Create the index that `$geoNear` needs on `stores`. Then:

- **a.** the 3 nearest stores that offer the `repair` service, with name, city and distance in **km** rounded to 1 decimal, the nearest first;
- **b.** all the stores within **100 km**, whatever their services, with name, services and distance in km. Why is the nearest store not in the answer to (a)?

**5.3** (1.5 pt) The product page must show the **average rating**, the **number of reviews** and the **3 most helpful reviews** without reading the `reviews` collection. Write **one** aggregation on `reviews` that computes, for each product:

- `reviewSummary: { count, avgRating }` (average rounded to 1 decimal);
- `topReviews`: the 3 reviews with the most `helpfulVotes` (the most recent first in case of a tie), each with `rating`, `title`, `helpfulVotes` and `createdAt`;

and writes them into the matching product with `$merge` (`on: "_id"`, `whenMatched: "merge"`, `whenNotMatched: "discard"`). Print the product `P-0007` with its `name`, `reviewSummary` and `topReviews`, and the number of products that received a `reviewSummary`.

Then answer in four to six sentences:

- what this design duplicates, and when `reviewSummary` and `topReviews` must be recomputed;
- why Sentiers does not simply embed **all** the reviews inside each product document;
- what a customer reading the page of `P-0007` sees, compared with what you found in 4.3. Is the page honest?

---

## Practical points

- Check your setup early. If `docker logs eval-mongo-seed` does not end with ✅, see `README.md`, "If it does not work".
- Test each query in the shell or in Compass, then paste it into `answers.js` inside `printjson( … )`.
- Before you hand in, start from fresh data (`docker compose down -v`, then `docker compose up -d`, wait for ✅) and run `answers.js` from top to bottom once. This is exactly what we will do.
