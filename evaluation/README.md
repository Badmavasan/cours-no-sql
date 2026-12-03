# Evaluation — Boréal Fret · setup on Windows, macOS and Linux

Graded lab on Neo4j and Cypher, in English, individual. The subject is `EVALUATION.md` (to hand in by Sunday 6 December 2026, 23:00). Everything runs in Docker and the commands are the same on the three systems.

**Do the setup early** (the first start downloads the Neo4j image, about 600 MB, unless you already have it from the lab of session 2).

## Files

| File | Role |
|---|---|
| `EVALUATION.md` | The subject: five problems, what to hand in, how it is marked. |
| `docker-compose.yml` | Neo4j 5.26 Community on ports **7476** (Browser) and **7689** (Bolt), plus the automatic data loading. |
| `seed-neo4j.cypher` | The "Boréal Fret" dataset: 2,250 nodes and 17,250 relationships. Fictional data on real cities. |

## What you need

- **Windows 10 or 11**: Docker Desktop with the WSL 2 engine. Type the commands in **PowerShell** or in the **Command Prompt**.
- **macOS**: Docker Desktop, Intel or Apple Silicon. Type the commands in **Terminal**.
- **Linux**: Docker Engine with the Compose plugin.

Give Docker at least 2 GB of memory (Docker Desktop → Settings → Resources).

## Start

```
cd evaluation
docker compose up -d
docker logs eval-seed
```

The log must end with:

```
✅ Neo4j ready: 2250 nodes. Neo4j Browser: http://localhost:7476
```

If the log is empty, Neo4j is still starting. If it ends with `⏳ Loading…`, the data is still being loaded (about one minute). Wait 30 seconds and ask again: do not start working before the ✅ line is there.

Start again from fresh data: `docker compose down -v`, then `docker compose up -d`. Stop without losing anything: `docker compose stop`.

This stack uses its own ports, so it runs next to the labs of the course (7474/7687 and 7475/7688).

## Query the graph

- **Neo4j Browser**: http://localhost:7476. Check that **Connect URL** is `bolt://localhost:7689`, choose **No authentication**, click **Connect**. `CALL db.schema.visualization()` draws the model.
- **Shell**: `docker exec -it eval-neo4j cypher-shell` (every statement ends with `;`, leave with `:exit`).
- **Run a file**: `docker exec eval-neo4j cypher-shell --format plain -f /eval/lastname-firstname/queries.cypher`

The `evaluation` folder of your computer is visible inside the container as `/eval` (read-only). Create your folder `lastname-firstname` inside `evaluation` and the "run a file" command works as written, on every system.

Save your files as plain **UTF-8** (not "UTF-8 with BOM"). Windows line endings are fine.

## If it does not work

| Symptom | Likely cause | Fix |
|---|---|---|
| `Cannot connect to the Docker daemon`, or `error during connect` on Windows | Docker Desktop is not started | Start it, wait for the whale icon to be steady |
| `docker compose` is not a command | Old Docker with Compose v1 | `docker-compose up -d` (with a hyphen), or update Docker |
| `port is already allocated` | Another program uses 7476 or 7689 | Stop it, or change the left-hand number under `ports:` in `docker-compose.yml`, and the port in `NEO4J_server_bolt_advertised__address` |
| Neo4j Browser asks for a password | Default authentication type | Choose **No authentication** |
| Neo4j Browser cannot connect | Connect URL points to another lab | Set it to `bolt://localhost:7689` |
| The graph is empty | Loading has not run, or failed | `docker logs eval-seed`, then `docker compose up -d` again |
| `eval-seed` says `not found` | Docker cannot share the folder (OneDrive, iCloud, network drive) | Move the course folder to a plain local folder (`C:\nosql`, `~/nosql`), or use the two commands below |
| A query never returns | Variable-length path with no upper bound | `docker restart eval-neo4j`. The data is kept |
| `eval-neo4j` stops by itself | Not enough memory for Docker | Docker Desktop → Settings → Resources → Memory: 2 GB or more |
| `Invalid input` at line 1, column 1 when running a file | The file is not plain UTF-8 (BOM, UTF-16) | In VS Code: encoding at the bottom right → **Save with Encoding** → **UTF-8** |
| With Git Bash on Windows, `/eval/…` becomes `C:/Program Files/Git/eval/…` | Git Bash rewrites paths | Use PowerShell, or write `//eval/…` |

Loading the data without the shared folder, on any system:

```
docker cp seed-neo4j.cypher eval-neo4j:/tmp/seed.cypher
docker exec eval-neo4j cypher-shell -f /tmp/seed.cypher
```
