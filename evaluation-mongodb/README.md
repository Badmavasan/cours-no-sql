# Evaluation — Sentiers (MongoDB) · setup on Windows, macOS and Linux

Graded lab on MongoDB, in English, individual. The subject is `EVALUATION.md` (to hand in by Wednesday 16 December 2026, 21:00, Paris time). The database runs in Docker, and the commands are the same on Windows, macOS and Linux. The only other tool is MongoDB Compass, the graphical interface of MongoDB (free, recommended).

**Do the setup early.** The first start downloads the MongoDB image (about 1 GB on disk) unless you already have it from lab 1.

## Files

| File | Role |
|---|---|
| `EVALUATION.md` | The subject: 5 exercises, what to hand in, how it is marked. |
| `docker-compose.yml` | MongoDB 7 on port **27019**, the automatic data loading, and mongo-express on http://localhost:8083 (user `admin`, password `eval`). |
| `data/*.json` | The dataset: one file per collection, one document per line. Loaded by the `seed` service. |
| `seed` service (in `docker-compose.yml`) | Loads the five collections into the `sentiers` database at the first start. Runs at every `docker compose up -d` and does nothing if the database already holds data. |

## What you need

- **Windows 10 or 11**: [Docker Desktop](https://www.docker.com/products/docker-desktop/) with the WSL 2 engine (the default choice of the installer). Type the commands in **PowerShell** or in the **Command Prompt**.
- **macOS**: Docker Desktop, Intel or Apple Silicon (M1 and later). The MongoDB image exists for both. Type the commands in **Terminal**.
- **Linux**: Docker Engine with the Compose plugin (`docker compose version` must answer).
- **MongoDB Compass**, on the three systems: https://www.mongodb.com/products/tools/compass. On a Mac, pick the download that matches your processor (Apple Silicon or Intel). On Linux, the `.deb` (Ubuntu, Debian) or the `.rpm` (Fedora, Red Hat).

Give Docker at least 2 GB of memory (Docker Desktop → Settings → Resources).

## Start

Docker Desktop must be running (the whale icon is steady). Then, from the folder of the course:

```
cd evaluation-mongodb
docker compose up -d
docker logs eval-mongo-seed
```

`docker logs eval-mongo-seed` must end with:

```
✅ sentiers ready: 240 products, 1200 customers, 4373 orders, 2047 reviews, 19 stores. Compass: mongodb://localhost:27019/
```

If it ends with a `⏳ Loading …` line, the data is still being loaded (about 30 seconds): wait and run `docker logs eval-mongo-seed` again. Do not start working before the ✅ line is there.

The ports are 27019 and 8083 so that this stack can run next to the labs of the course (27017 and 27018, 8081 and 8082).

Start again from fresh data (exercises 3 and 5 modify the data), with one command per line:

```
docker compose down -v
docker compose up -d
```

Stop without losing anything: `docker compose stop`. Start again: `docker compose up -d`.

## Query the database with MongoDB Compass

1. **Open Compass** and click **Add new connection** (or the `+` next to *Connections*).
2. In the **URI** field, paste `mongodb://localhost:27019/`. No user name and no password: the container runs in development mode, without authentication, and only listens on your own computer.
3. Click **Connect** (or **Save & Connect**). The `sentiers` database appears on the left, with its five collections.
4. Click a collection: the **Documents** tab shows the documents. The **Filter** bar takes exactly the syntax of `find()`, for example `{ category: "tents", active: true }`. **Options** opens the projection, sort and limit. **Explain** shows the query plan (exercise 4).
5. The **Aggregations** tab builds a pipeline stage by stage, with a preview of the documents after each stage: the best tool to debug an aggregation.
6. The **Indexes** tab lists the indexes of a collection.
7. **Open MongoDB shell** (the `>_` icon next to the name of the connection) opens a shell inside Compass, with the same syntax as `mongosh`.

## Shell and answers.js: mongosh in the container

An interactive shell, on the three systems:

```
docker exec -it eval-mongo mongosh sentiers
```

`db.orders.countDocuments()` must answer `4373`. Leave with `exit`.

Your answers go in one file, `answers.js`. The `evaluation-mongodb` folder of your computer is visible inside the container as `/eval` (read-only). So create your folder **inside `evaluation-mongodb`**, for example `evaluation-mongodb/dupont-marie/`, and run your file like this, with the same command on Windows, macOS and Linux:

```
docker exec eval-mongo mongosh sentiers --quiet --file /eval/dupont-marie/answers.js
```

From the interactive shell, the same file runs with `load("/eval/dupont-marie/answers.js")`.

**In a file, mongosh prints nothing by itself.** In the shell, typing a query shows its result; in a file, the result is computed and thrown away. Wrap every result in `printjson( … )`, and add `.toArray()` after a `find()` or an `aggregate()` to get every document:

```js
// 1.1
printjson(db.products.countDocuments())
printjson(db.products.aggregate([ { $sortByCount: "$category" } ]).toArray())
```

A command that is expected to fail stops the whole file, unless it is caught:

```js
// 3.2 a
try {
  db.products.insertOne({ _id: "P-TEST", name: "Test tent", category: "tents", price: "12,50", variants: [] })
} catch (e) {
  print(e.message)
}
```

About the file:

- Write it with any text editor. [Visual Studio Code](https://code.visualstudio.com/) is free on the three systems.
- Save it as **UTF-8**. Windows line endings are fine.
- A file you save on your computer is immediately up to date in the container.

## Without Compass

- **mongo-express** (already started): http://localhost:8083, user `admin`, password `eval`. More limited, but nothing to install.
- The **MongoDB for VS Code** extension takes the same URI (`mongodb://localhost:27019/`) and runs *playgrounds* (`.mongodb.js` files) that show the result of each query.

## If it does not work

| Symptom | Likely cause | Fix |
|---|---|---|
| `Cannot connect to the Docker daemon`, or `error during connect … docker_engine` on Windows | Docker Desktop is not started | Start Docker Desktop, wait for the whale icon to be steady, try again |
| `docker compose` is not a command | Old Docker with Compose v1 | Use `docker-compose up -d` (with a hyphen), or update Docker |
| `dependency failed to start: container eval-mongo is unhealthy` | MongoDB took too long to start (first start, slow disk) | Run `docker compose up -d` again |
| `The token '&&' is not a valid statement separator` | Windows PowerShell 5 does not know `&&` | Type the commands one per line, as in this README |
| `port is already allocated` | Another program uses 27019 or 8083 | Stop it. Or change the left-hand number under `ports:` in `docker-compose.yml` (for example `"27020:27017"`) and use that port in Compass |
| `Ports are not available … access permissions` (Windows) | Windows reserved that port | Same fix: change the left-hand number under `ports:`. `netsh interface ipv4 show excludedportrange protocol=tcp` lists the reserved ports |
| `eval-mongo-seed` says `/eval/data/… not found` | Docker cannot share the folder (often a folder synchronised by OneDrive or iCloud, or a network drive) | Move the course folder to a plain local folder such as `C:\nosql` or `~/nosql`, then `docker compose up -d`. Or use the commands at the end of this README |
| Compass: `connect ECONNREFUSED ::1:27019` | `localhost` points to IPv6 on your machine | Use `mongodb://127.0.0.1:27019/` |
| Compass connects but `sentiers` is missing | Wrong port, or loading not finished | The URI is `mongodb://localhost:27019/` (27017 and 27018 are the labs). Check `docker logs eval-mongo-seed`, then click the refresh icon |
| `eval-mongo` stops by itself; `docker logs eval-mongo` mentions **AVX** | MongoDB 5 and later need a processor with AVX instructions; some virtual machines hide them | Run Docker on the computer itself, not in a virtual machine |
| `eval-mongo` stops by itself, exit code 137 | Not enough memory for Docker | Docker Desktop → Settings → Resources → Memory: 2 GB or more |
| `ENOENT: no such file or directory, open '/eval/…'` | Wrong path, or folder outside `evaluation-mongodb` | The path starts with `/eval/`, then your folder name, with the same upper and lower case. The folder must be inside `evaluation-mongodb` |
| The file runs but prints nothing | No `printjson` | See "In a file, mongosh prints nothing by itself" above |
| The file stops at 3.2 with `Document failed validation` | The rejected insert is not inside `try … catch` | See the example above |
| `the input device is not a TTY` (Git Bash on Windows) | Git Bash and `docker exec -it` do not get along | Use PowerShell, or start the command with `winpty` |
| With Git Bash on Windows, `/eval/…` becomes `C:/Program Files/Git/eval/…` | Git Bash rewrites paths that start with `/` | Use PowerShell, or write the path with two slashes: `//eval/dupont-marie/answers.js` |

Loading the data without the shared folder, on any system (from `evaluation-mongodb`, one line per collection):

```
docker cp data eval-mongo:/tmp/data
docker exec eval-mongo mongoimport --db sentiers --collection products --drop --file /tmp/data/products.json
docker exec eval-mongo mongoimport --db sentiers --collection customers --drop --file /tmp/data/customers.json
docker exec eval-mongo mongoimport --db sentiers --collection orders --drop --file /tmp/data/orders.json
docker exec eval-mongo mongoimport --db sentiers --collection reviews --drop --file /tmp/data/reviews.json
docker exec eval-mongo mongoimport --db sentiers --collection stores --drop --file /tmp/data/stores.json
```

Running your file without the shared folder:

```
docker cp dupont-marie eval-mongo:/tmp/
docker exec eval-mongo mongosh sentiers --quiet --file /tmp/dupont-marie/answers.js
```

Run `docker cp` again after each change to your file.
