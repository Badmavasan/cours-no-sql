# Cours NoSQL

Cours de bases de données NoSQL en français : deux séances de cours (MongoDB, de l'architecture au document ; Neo4j et les graphes) et deux TP notés in English (MongoDB sur un jeu de données réel ; Neo4j).

## Structure

```
cours-no-sql/
├── cours-1/                      Séance 1 · 9h00 → 13h45
│   ├── slides/nosql-seance-1.pdf     Le deck (72 écrans, français)
│   ├── slides/nosql-session-1-en.pdf Same deck in English
│   ├── README.md                   Comment présenter et lancer le lab
│   └── lab/                        Hands-on « Zwipe » (MongoDB 7 en Docker, port 27017)
│       ├── docker-compose.yml
│       ├── seed.js                 Jeu de données déterministe
│       ├── exercices.md            Feuille étudiants
│       └── solutions.md, solutions.js
├── cours-2/                      Séance 2 · 9h00 → 13h45
│   ├── slides/nosql-seance-2.pdf     Le deck (84 écrans, français)
│   ├── slides/nosql-session-2-en.pdf Same deck in English
│   ├── README.md, README-en.md     Comment présenter et lancer le lab (français, English)
│   └── lab/                        Hands-on « Zwipe » en graphe (Neo4j 5 en Docker, ports 7474 et 7687)
│       ├── docker-compose.yml        Neo4j + chargement automatique des données
│       ├── seed.cypher             Mêmes utilisateurs, abonnements et vidéos qu'en séance 1
│       ├── exercices.md, exercises-en.md   Feuille étudiants (français, English)
│       └── solutions.md, solutions-en.md, solutions.cypher
├── tp-1/                         TP noté · New York restaurants (MongoDB, in English)
│   ├── TP.md                       The assignment (5 questions)
│   ├── README.md                   Setup on Windows, macOS and Linux, MongoDB Compass, troubleshooting
│   ├── docker-compose.yml          MongoDB 7 en Docker (port 27018), import automatique
│   ├── data/download.sh, .bat      Téléchargement manuel du jeu de données (facultatif ; .bat pour Windows)
│   └── corrige/CORRIGE.md          Reference solution: expected results and queries of the 5 questions
├── tp-2/                         TP noté · Lunaline, a rail network in a graph (Neo4j, in English)
│   ├── TP.md                       The assignment (5 questions)
│   ├── README.md                   Setup on Windows, macOS and Linux, Neo4j Browser, troubleshooting
│   ├── docker-compose.yml          Neo4j 5 en Docker (ports 7475 et 7688), chargement automatique
│   └── seed.cypher                 Jeu de données fictif (2 641 nœuds, 5 888 relations)
├── evaluation/                   Évaluation individuelle · Boréal Fret, five problems on a freight network (Neo4j, in English)
│   ├── EVALUATION.md               The subject, what to hand in, deadline and upload link
│   ├── README.md                   Setup on Windows, macOS and Linux, troubleshooting
│   ├── docker-compose.yml          Neo4j 5 en Docker (ports 7476 et 7689), chargement automatique
│   └── seed-neo4j.cypher           Jeu de données fictif (2 250 nœuds, 17 250 relations)
└── evaluation-mongodb/           Évaluation individuelle · Sentiers, an online outdoor shop (MongoDB, in English)
    ├── EVALUATION.md               The subject: 5 exercises × 3 questions, what to hand in, deadline and upload link
    ├── README.md                   Setup on Windows, macOS and Linux, MongoDB Compass, troubleshooting
    ├── docker-compose.yml          MongoDB 7 en Docker (port 27019), chargement automatique, mongo-express (8083)
    └── data/*.json                 Jeu de données fictif (240 produits, 1 200 clients, 4 373 commandes, 2 047 avis, 19 magasins)
```

## Démarrer

Prérequis : Docker et Docker Compose.

```bash
# Lab de la séance 1
cd cours-1/lab && docker compose up -d
docker exec zwipe-mongo mongosh --quiet zwipe --file /seed.js

# TP 1
cd tp-1 && docker compose up -d      # import automatique : docker logs tp-seed

# Lab de la séance 2
cd cours-2/lab && docker compose up -d   # chargement automatique : docker logs zwipe-graph-seed

# TP 2
cd tp-2 && docker compose up -d      # chargement automatique : docker logs tp2-seed

# Évaluation Neo4j
cd evaluation && docker compose up -d   # chargement automatique : docker logs eval-seed

# Évaluation MongoDB
cd evaluation-mongodb && docker compose up -d   # chargement automatique : docker logs eval-mongo-seed
```

Les commandes sont les mêmes sous Windows (PowerShell ou invite de commandes), macOS et Linux. Sous Windows PowerShell 5, `&&` n'existe pas : taper `cd …` puis `docker compose up -d` sur deux lignes.

Toutes les piles tournent en même temps : MongoDB sur 27017 (lab), 27018 (TP 1) et 27019 (évaluation MongoDB) ; Neo4j sur 7474 / 7687 (lab), 7475 / 7688 (TP 2) et 7476 / 7689 (évaluation Neo4j). Accès graphique : MongoDB Compass (voir `tp-1/README.md`) ou mongo-express sur http://localhost:8081, http://localhost:8082 et http://localhost:8083 ; Neo4j Browser sur http://localhost:7474, http://localhost:7475 et http://localhost:7476, « No authentication ».
