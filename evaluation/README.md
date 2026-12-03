# Evaluation — Boréal Fret · setup on Windows, macOS and Linux

Graded lab, in English. The subject is `EVALUATION.md` (to hand in by Sunday 6 December 2026, 23:00). The same fictional dataset is loaded into **MongoDB** and into **Neo4j**; everything runs in Docker and the commands are the same on the three systems.

**Do the setup early** (the first start downloads about 1.3 GB of images).

## Files

| File | Role |
|---|---|
| `EVALUATION.md` | The subject: five problems, what to hand in, how it is marked. |
| `docker-compose.yml` | Neo4j 5.26 (ports **7476** and **7689**), MongoDB 7 (port **27019**), and the automatic data loading. |
| `seed-neo4j.cypher`, `seed-mongo.js` | The "Boréal Fret" dataset, once for each database. |

## What you need

- **Windows 10 or 11**: Docker Desktop with the WSL 2 engine. Type the commands in **PowerShell** or in the **Command Prompt**.
- **macOS**: Docker Desktop, Intel or Apple Silicon. Type the commands in **Terminal**.
- **Linux**: Docker Engine with the Compose plugin.

Give Docker at least 3 GB of memory (Docker Desktop → Settings → Resources): two databases run at the same time.

## Start

```
cd evaluation
docker compose up -d
docker logs eval-seed-neo4j
docker logs eval-seed-mongo
```

The two logs must end with:

```
✅ Neo4j ready: 2250 nodes. Neo4j Browser: http://localhost:7476
✅ MongoDB ready: 1730 shipments, 276 batches, 37 hubs
```

If a log is empty, the database is still starting. If it ends with `⏳ Loading…`, the data is still being loaded (Neo4j takes about one minute). Wait 30 seconds and ask again: do not start working before both ✅ lines are there.

Start again from fresh data: `docker compose down -v`, then `docker compose up -d`. Stop without losing anything: `docker compose stop`.

This stack uses its own ports, so it runs next to the labs of the course (27017, 27018, 7474/7687, 7475/7688).

## Neo4j

- **Neo4j Browser**: http://localhost:7476. Check that **Connect URL** is `bolt://localhost:7689`, choose **No authentication**, click **Connect**.
- **Shell**: `docker exec -it eval-neo4j cypher-shell` (every statement ends with `;`, leave with `:exit`).
- **Run a file**: `docker exec eval-neo4j cypher-shell --format plain -f /eval/name1-name2/q2.cypher`

## MongoDB

- **MongoDB Compass**: new connection, URI `mongodb://localhost:27019/`, database `boreal`. No user, no password.
- **Shell**: `docker exec -it eval-mongo mongosh boreal`
- **Run a file**: `docker exec eval-mongo mongosh --quiet boreal --file /eval/name1-name2/q1.js`

The `evaluation` folder of your computer is visible inside both containers as `/eval` (read-only). Create your folder `name1-name2` inside `evaluation` and the two "run a file" commands work as written, on every system.

Save your files as plain **UTF-8** (not "UTF-8 with BOM"). Windows line endings are fine.

## If it does not work

| Symptom | Likely cause | Fix |
|---|---|---|
| `Cannot connect to the Docker daemon`, or `error during connect` on Windows | Docker Desktop is not started | Start it, wait for the whale icon to be steady |
| `docker compose` is not a command | Old Docker with Compose v1 | `docker-compose up -d` (with a hyphen), or update Docker |
| `port is already allocated` | Another program uses 7476, 7689 or 27019 | Stop it, or change the left-hand number under `ports:` in `docker-compose.yml` (for Neo4j, also the port in `NEO4J_server_bolt_advertised__address`) |
| Neo4j Browser asks for a password | Default authentication type | Choose **No authentication** |
| Neo4j Browser cannot connect | Connect URL points to another lab | Set it to `bolt://localhost:7689` |
| Compass shows no `boreal` database | Wrong port, or loading not finished | URI `mongodb://localhost:27019/`, then `docker logs eval-seed-mongo` |
| A database is empty | Loading has not run, or failed | Read the two `docker logs`, then `docker compose up -d` again |
| A seed says `not found` | Docker cannot share the folder (OneDrive, iCloud, network drive) | Move the course folder to a plain local folder (`C:\nosql`, `~/nosql`), or use the commands below |
| A Cypher query never returns | Variable-length path with no upper bound | `docker restart eval-neo4j`. The data is kept |
| A container stops by itself | Not enough memory for Docker | Docker Desktop → Settings → Resources → Memory: 3 GB or more |
| `Invalid input` at line 1, column 1 when running a `.cypher` file | The file is not plain UTF-8 (BOM, UTF-16) | In VS Code: encoding at the bottom right → **Save with Encoding** → **UTF-8** |
| With Git Bash on Windows, `/eval/…` becomes `C:/Program Files/Git/eval/…` | Git Bash rewrites paths | Use PowerShell, or write `//eval/…` |

Loading the data without the shared folder, on any system:

```
docker cp seed-neo4j.cypher eval-neo4j:/tmp/seed.cypher
docker exec eval-neo4j cypher-shell -f /tmp/seed.cypher
docker cp seed-mongo.js eval-mongo:/tmp/seed.js
docker exec eval-mongo mongosh --quiet --file /tmp/seed.js
```
