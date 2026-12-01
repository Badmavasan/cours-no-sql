# TP 2 — Lunaline, a rail network in a graph · setup and access with Neo4j Browser

Graded lab on Neo4j and Cypher, in English. It follows session 2 (`cours-2`). Everything runs in Docker: there is nothing else to install, and the commands are the same on Windows, macOS and Linux.

## Files

| File | Role |
|---|---|
| `TP.md` | The assignment (5 questions, about 4 hours). |
| `docker-compose.yml` | Neo4j 5.26 Community on ports **7475** (Browser) and **7688** (Bolt), plus the automatic data loading. |
| `seed.cypher` | The "Lunaline" dataset: 2,641 nodes and 5,888 relationships. Loaded by the `seed` service. Fictional data on real cities. |
| `seed` service (in `docker-compose.yml`) | Loads `seed.cypher` at the first start. Runs again at every `docker compose up -d` and does nothing if the graph already holds data. |

## What you need

- **Windows 10 or 11**: [Docker Desktop](https://www.docker.com/products/docker-desktop/) with the WSL 2 engine (the default choice of the installer). Type the commands in **PowerShell** or in the **Command Prompt**.
- **macOS**: Docker Desktop, Intel or Apple Silicon (M1 and later). The Neo4j image exists for both. Type the commands in **Terminal**.
- **Linux**: Docker Engine with the Compose plugin (`docker compose version` must answer).

Give Docker at least 2 GB of memory (Docker Desktop → Settings → Resources). The first start downloads the Neo4j image, about 600 MB.

## Start

Docker Desktop must be running (the whale icon is steady). Then, from the folder of the course:

```
cd tp-2
docker compose up -d
docker logs tp2-seed
```

`docker logs tp2-seed` must end with:

```
✅ Lunaline graph ready: 2641 nodes. Neo4j Browser: http://localhost:7475
```

If the log is empty, Neo4j is still starting: wait 30 seconds and run `docker logs tp2-seed` again.

The ports are 7475 and 7688 so that this lab can run next to the lab of session 2 (`cours-2/lab`, ports 7474 and 7687).

Start again from fresh data (Q1, Q4 and Q5 modify the graph):

```
docker compose down -v
docker compose up -d
```

Stop without losing anything: `docker compose stop`. Start again: `docker compose up -d`.

## Query the graph with Neo4j Browser

Neo4j Browser is the web interface shipped inside the Neo4j container. There is nothing to install.

1. Open http://localhost:7475 in Chrome, Edge, Firefox or Safari.
2. In the connection form, check that **Connect URL** is `bolt://localhost:7688` (or `neo4j://localhost:7688`). In **Authentication type**, choose **No authentication**. Click **Connect**.
3. Type a query in the bar at the top and run it with the ▶ button, or with **Ctrl + Enter** (Windows, Linux) or **⌘ + Enter** (macOS). Try:

   ```cypher
   MATCH (c:Customer {id: 82})-[r]-(x) RETURN c, r, x
   ```

4. Each result has several views on its left side: **Graph** (drag the nodes, double-click a node to expand it), **Table**, **Text**. Use **Table** or **Text** to copy figures into your report.
5. `CALL db.schema.visualization()` draws the model: labels and relationship types.
6. Prefix a query with `PROFILE` to see its plan and its database hits, or with `EXPLAIN` to see the plan without running it.
7. A yellow triangle next to a query is a **warning**: read it. It is how Neo4j tells you that a label or a relationship type does not exist.
8. The star icon on the left keeps your favourite queries. They are stored in your web browser, not in the container: your `.cypher` files are the real copy of your work.

Several statements can be run at once in the Browser if each one ends with a semicolon.

## Without the Browser: cypher-shell

```
docker exec -it tp2-neo4j cypher-shell
```

Every statement ends with `;`. Leave with `:exit`.

## Run a whole file

The `tp-2` folder of your computer is visible inside the container as `/tp` (read-only). So create your folder inside `tp-2`, for example `tp-2/name1-name2/`, and run a file like this, with the same command on Windows, macOS and Linux:

```
docker exec tp2-neo4j cypher-shell -f /tp/name1-name2/q1.cypher
```

Add `--format plain` after `cypher-shell` for a result that is easy to paste into a report.

About the files:

- Write them with any text editor. [Visual Studio Code](https://code.visualstudio.com/) is free on the three systems and has Cypher extensions.
- Save them as **UTF-8**, not "UTF-8 with BOM" (see the troubleshooting table). Windows line endings are fine.
- A file you save on your computer is immediately up to date in the container.

## If it does not work

| Symptom | Likely cause | Fix |
|---|---|---|
| `Cannot connect to the Docker daemon`, or `error during connect … docker_engine` on Windows | Docker Desktop is not started | Start Docker Desktop, wait for the whale icon to be steady, try again |
| `docker compose` is not a command | Old Docker with Compose v1 | Use `docker-compose up -d` (with a hyphen), or update Docker |
| `port is already allocated` | Another program uses 7475 or 7688 | Stop it. Or edit the two left-hand numbers under `ports:` in `docker-compose.yml`, and the port in `NEO4J_server_bolt_advertised__address` |
| The Browser asks for a user name and a password | Default authentication type | Choose **No authentication**, leave the fields empty |
| The Browser says it cannot connect (`ServiceUnavailable`) | The Connect URL points to 7687, the lab of session 2 | Set **Connect URL** to `bolt://localhost:7688` |
| The page http://localhost:7475 does not load | Neo4j is still starting, or stopped | `docker ps` must list `tp2-neo4j` as `healthy`. Otherwise `docker compose up -d`, then `docker logs tp2-neo4j` |
| The graph is empty | Loading has not run, or failed | `docker logs tp2-seed`, then `docker compose up -d` again |
| `tp2-seed` says `/tp/seed.cypher not found` | Docker cannot share the folder (often a folder synchronised by OneDrive or iCloud, or a network drive) | Move the course folder to a plain local folder such as `C:\nosql` or `~/nosql` and start again. Or use the two commands below this table |
| A query never returns | Variable-length path with no upper bound (`*`) | `docker restart tp2-neo4j`. The data is kept |
| `tp2-neo4j` stops by itself at start | Less than 2 GB of memory for Docker | Docker Desktop → Settings → Resources → Memory |
| `Invalid input` at line 1, column 1 when running a file | The file is not plain UTF-8: it starts with a BOM or is in UTF-16 (old Notepad, or a file written with `>` in Windows PowerShell) | In VS Code, click the encoding at the bottom right → **Save with Encoding** → **UTF-8** |
| With Git Bash on Windows, `/tp/…` becomes `C:/Program Files/Git/tp/…` | Git Bash rewrites paths that start with `/` | Use PowerShell, or write the path with two slashes: `//tp/name1-name2/q1.cypher` |
| `Node(…) already exists with label …` | A uniqueness constraint is doing its job | Read the message: the query tries to create a duplicate |

Loading the data without the shared folder, on any system:

```
docker cp seed.cypher tp2-neo4j:/tmp/seed.cypher
docker exec tp2-neo4j cypher-shell -f /tmp/seed.cypher
```

The same two commands, with your own file name, run your `.cypher` files if the shared folder does not work on your machine.

## Other clients

Neo4j Desktop, the Neo4j extension for VS Code and the drivers (Python, JavaScript, Java) all accept `bolt://localhost:7688` with no authentication. None of them is needed for this lab.
