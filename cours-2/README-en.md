# NoSQL course — Session 2: "Graphs: when the relationships are the data"

English version of `README.md`. Session from 9:00 to 13:45 (3 hours of class, then a lab on your own): ice-breaker "Your friends liked" (answer by hand from a table, then from a drawing), what a hop costs, the property graph model, Neo4j from the machine to the node, three Cypher hands-on parts (reading, traversing, writing and remodelling), traps, when (not) to choose a graph.

The graph is the "Zwipe" dataset of session 1: same 50 users, same follows, same 200 videos. We finally handle the use case U3 left aside ("friends of friends"). Identifiers in the data are in French, as in session 1; a glossary is at the top of `lab/exercises-en.md`.

## Contents

| File | Role |
|---|---|
| `slides/nosql-session-2-en.pdf` | The deck in English (84 screens, 16:9, all animations unfolded). |
| `slides/nosql-seance-2.pdf` | The same deck in French. |
| `lab/docker-compose.yml` | Neo4j 5.26 Community + automatic data loading. |
| `lab/seed.cypher` | Deterministic "Zwipe" graph (278 nodes, 1,946 relationships). |
| `lab/generer-seed.js` | Teacher tool: regenerates `seed.cypher` with the same random draw as `cours-1/lab/seed.js`. |
| `lab/exercises-en.md` | Student exercise sheet in English (blocks A to D), expected results folded. French: `lab/exercices.md`. |
| `lab/solutions-en.md`, `lab/solutions.cypher` | Teacher answer key, replayable. French: `lab/solutions.md`. |

## Presenting

Open `slides/nosql-session-2-en.pdf` in full screen (one page = one screen). The interactive source deck (reveal.js, ice-breaker timer, dark mode) is not versioned here.

## Lab

The commands are identical on Windows (PowerShell or Command Prompt), macOS (Intel and Apple Silicon) and Linux. Only prerequisite: Docker Desktop, or Docker Engine with the Compose plugin.

```bash
cd lab
docker compose up -d                                            # Neo4j + data loading (~30 s)
docker logs zwipe-graph-seed                                    # must end with: ✅ Graphe Zwipe prêt
docker exec -it zwipe-neo4j cypher-shell                        # shell (quit with :exit)
docker exec zwipe-neo4j cypher-shell -f /lab/seed.cypher        # reload the data
docker compose down -v                                          # erase everything
```

Graphical interface, with nothing to install: **Neo4j Browser** at http://localhost:7474. Choose **No authentication**, then **Connect**. (With Neo4j Desktop or a driver: `bolt://localhost:7687`, no authentication.)

The seed is deterministic: the outputs shown in the slides and the expected results of the exercises match exactly what students get. Reload it after block C of the exercises.

This lab runs at the same time as those of session 1: it uses ports 7474 and 7687, not 27017 or 27018.

## If it does not work

| Symptom | Likely cause | Fix |
|---|---|---|
| The Browser asks for a password | Default authentication mode | Choose **No authentication** in the list, leave the fields empty |
| The graph is empty | Loading has not run (yet) | `docker logs zwipe-graph-seed`, then `docker compose up -d` again |
| `port is already allocated` | A local Neo4j Desktop is using 7474 or 7687 | Quit it, then `docker compose up -d` |
| A query never returns | Variable-length path without a bound (`*`) | `docker restart zwipe-neo4j`; the data is kept |
| Neo4j stops by itself at startup | Less than 2 GB of memory given to Docker Desktop | Docker Desktop settings → Resources → Memory |
