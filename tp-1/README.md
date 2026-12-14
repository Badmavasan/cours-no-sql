# Lab 1 — New York restaurants · setup and access with MongoDB Compass

Graded lab on MongoDB, in English. It follows session 1 (`cours-1`). The database runs in Docker, and the commands are the same on Windows, macOS and Linux. The only other tool is MongoDB Compass, the graphical interface of MongoDB (free, recommended).

## Files

| File | Role |
|---|---|
| `TP.md` | The assignment (5 questions, about 4 hours). |
| `docker-compose.yml` | MongoDB 7 on port **27018**, the automatic data import, and mongo-express on http://localhost:8082 (user `admin`, password `tp`). |
| `seed` service (in `docker-compose.yml`) | Imports the data into the `restaurants` database and creates the useful indexes. Runs at every `docker compose up -d` and does nothing if the database already holds data. |
| `data/download.sh` (macOS, Linux), `data/download.bat` (Windows) | Optional: downloads `restaurants.json` (the official MongoDB sample dataset, 25,359 restaurants, about 12 MB, not stored in git). Without it, the `seed` service downloads the file by itself. |
| `corrige/CORRIGE.md` | The reference solution: expected results, marking notes and the MongoDB queries of the 5 questions. |

## What you need

- **Windows 10 or 11**: [Docker Desktop](https://www.docker.com/products/docker-desktop/) with the WSL 2 engine (the default choice of the installer). Type the commands in **PowerShell** or in the **Command Prompt**.
- **macOS**: Docker Desktop, Intel or Apple Silicon (M1 and later). The MongoDB image exists for both. Type the commands in **Terminal**.
- **Linux**: Docker Engine with the Compose plugin (`docker compose version` must answer).
- **MongoDB Compass**, on the three systems: https://www.mongodb.com/products/tools/compass. On a Mac, pick the download that matches your processor (Apple Silicon or Intel). On Linux, the `.deb` (Ubuntu, Debian) or the `.rpm` (Fedora, Red Hat).

Give Docker at least 2 GB of memory (Docker Desktop → Settings → Resources). The first start downloads the MongoDB and mongo-express images, about 1 GB on disk.

## Start

Docker Desktop must be running (the whale icon is steady). Then, from the folder of the course:

```
cd tp-1
docker compose up -d
docker logs tp-seed
```

`docker logs tp-seed` must end with:

```
✅ restaurants imported: 25359. Compass: mongodb://localhost:27018/
```

If it ends with a `⏳` line, the data is still being downloaded or imported (up to one minute): wait 20 seconds and run `docker logs tp-seed` again. Do not start working before the ✅ line is there.

The ports are 27018 and 8082 so that this lab can run next to the lab of session 1 (`cours-1/lab`, ports 27017 and 8081).

Start again from fresh data (Q1 and Q4 modify the data), with one command per line:

```
docker compose down -v
docker compose up -d
```

Stop without losing anything: `docker compose stop`. Start again: `docker compose up -d`.

## Query the database with MongoDB Compass

1. **Open Compass** and click **Add new connection** (or the `+` next to *Connections*).
2. In the **URI** field, paste the address of the container:
   - this lab: `mongodb://localhost:27018/`
   - the lab of session 1 (Zwipe): `mongodb://localhost:27017/`

   No user name and no password: the containers run in development mode, without authentication, and only listen on your own computer.
3. Click **Connect** (or **Save & Connect**). The databases appear on the left (`restaurants`, or `zwipe`), then their collections.
4. Click a collection: the **Documents** tab shows the documents. The **Filter** bar takes exactly the syntax of `find()`, for example:

   ```js
   { borough: "Brooklyn", cuisine: "Pizza", "grades.0.grade": "A" }
   ```

   **Options** opens the projection, sort, skip and limit. **Explain** shows the query plan (look for `IXSCAN` versus `COLLSCAN`).
5. The **Aggregations** tab builds a pipeline stage by stage, with a preview of the documents after each stage. It is the best tool to **debug** an aggregation of the lab: add the stages one at a time and look at what comes out. **Export to language** gives the equivalent code in JavaScript, Python and other languages.
6. The **Schema** tab analyses a sample and shows, for each field, its types and how often it is present: useful for Q1 (missing fields, mixed types).
7. The **Indexes** tab lists the indexes and lets you create new ones. You must see `address.coord_2dsphere` there for Q5.
8. **Open MongoDB shell** (the `>_` icon next to the name of the connection) opens a shell inside Compass, with the same syntax as `mongosh`. Good for testing one query at a time.

**The `restaurants` database is not listed?** Compass only lists databases that hold data.

- Check the import: `docker logs tp-seed`. If there is no ✅ line, run `docker compose up -d` again (the import starts again by itself), then click the refresh icon in Compass.
- Check the port: the URI of this lab is `mongodb://localhost:27018/`. On 27017 (the default of Compass) you are connected to the lab of session 1, or to a MongoDB installed on your computer.

## Shell and files: mongosh in the container

An interactive shell, on the three systems:

```
docker exec -it tp-mongo mongosh restaurants
```

`db.restaurants.countDocuments()` must answer `25359`. Leave with `exit`.

Your answers are files `q1.js` … `q5.js`. The `tp-1` folder of your computer is visible inside the container as `/tp` (read-only). So create your folder **inside `tp-1`**, for example `tp-1/lastname1-lastname2/`, and run a file like this, with the same command on Windows, macOS and Linux:

```
docker exec tp-mongo mongosh restaurants --quiet --file /tp/lastname1-lastname2/q1.js
```

From the interactive shell, the same file runs with `load("/tp/lastname1-lastname2/q1.js")`.

**In a file, mongosh prints nothing by itself.** In the shell, typing a query shows its result; in a file, the result is computed and thrown away. Wrap every query whose result you want to see in `printjson( … )`:

```js
// 1.1 Boroughs
printjson(db.restaurants.aggregate([ { $sortByCount: "$borough" } ]).toArray())

// 1.7 Restaurants never inspected
printjson(db.restaurants.countDocuments({ grades: { $size: 0 } }))
```

`.toArray()` makes sure you get every document, not only the first batch of 20.

About the files:

- Write them with any text editor. [Visual Studio Code](https://code.visualstudio.com/) is free on the three systems.
- Save them as **UTF-8**. Windows line endings are fine.
- A file you save on your computer is immediately up to date in the container.

## Without Compass

- **mongo-express** (already started): http://localhost:8082, user `admin`, password `tp`. More limited, but nothing to install.
- The **MongoDB for VS Code** extension takes the same URI (`mongodb://localhost:27018/`) and runs *playgrounds* (`.mongodb.js` files) that show the result of each query.

## If it does not work

| Symptom | Likely cause | Fix |
|---|---|---|
| `Cannot connect to the Docker daemon`, or `error during connect … docker_engine` on Windows | Docker Desktop is not started | Start Docker Desktop, wait for the whale icon to be steady, try again |
| `docker compose` is not a command | Old Docker with Compose v1 | Use `docker-compose up -d` (with a hyphen), or update Docker |
| `dependency failed to start: container tp-mongo is unhealthy` | MongoDB took too long to start (first start, slow disk) | Run `docker compose up -d` again |
| `The token '&&' is not a valid statement separator` | Windows PowerShell 5 does not know `&&` | Type the commands one per line, as in this README |
| `port is already allocated` | Another program uses 27018 or 8082 | Stop it. Or change the left-hand number under `ports:` in `docker-compose.yml` (for example `"27019:27017"`) and use that port in Compass |
| `Ports are not available … access permissions` (Windows) | Windows reserved that port | Same fix: change the left-hand number under `ports:`. `netsh interface ipv4 show excludedportrange protocol=tcp` lists the reserved ports |
| `docker logs tp-seed` ends with `❌ Download failed` | Docker cannot reach the Internet (proxy, firewall) | Run `.\data\download.bat` (Windows) or `bash data/download.sh` (macOS, Linux) from `tp-1`, or copy `restaurants.json` into `data/` from a USB stick. Then `docker compose up -d` |
| Compass: `connect ECONNREFUSED ::1:27018` | `localhost` points to IPv6 on your machine | Use `mongodb://127.0.0.1:27018/` |
| Compass connects but `restaurants` is missing | Wrong port, or import not finished | See "The `restaurants` database is not listed?" above |
| `tp-mongo` stops by itself; `docker logs tp-mongo` mentions **AVX** | MongoDB 5 and later need a processor with AVX instructions; some virtual machines hide them | Run Docker on the computer itself, not in a virtual machine |
| `tp-mongo` stops by itself, exit code 137 | Not enough memory for Docker | Docker Desktop → Settings → Resources → Memory: 2 GB or more |
| `ENOENT: no such file or directory, open '/tp/…'` | Wrong path, or folder outside `tp-1` | The path starts with `/tp/`, then your folder name, with the same upper and lower case. The folder must be inside `tp-1` |
| `/tp/…` is right but still `ENOENT`, or `/tp` is empty | Docker cannot share the folder (often a folder synchronised by OneDrive or iCloud, or a network drive) | Move the course folder to a plain local folder such as `C:\nosql` or `~/nosql`, then `docker compose up -d`. Or use the two commands below this table |
| The file runs but prints nothing | No `printjson` | See "In a file, mongosh prints nothing by itself" above |
| `the input device is not a TTY` (Git Bash on Windows) | Git Bash and `docker exec -it` do not get along | Use PowerShell, or start the command with `winpty` |
| With Git Bash on Windows, `/tp/…` becomes `C:/Program Files/Git/tp/…` | Git Bash rewrites paths that start with `/` | Use PowerShell, or write the path with two slashes: `//tp/lastname1-lastname2/q1.js` |

Running your files without the shared folder, on any system (from `tp-1`):

```
docker cp lastname1-lastname2 tp-mongo:/tmp/
docker exec tp-mongo mongosh restaurants --quiet --file /tmp/lastname1-lastname2/q1.js
```

Run `docker cp` again after each change to your files.
