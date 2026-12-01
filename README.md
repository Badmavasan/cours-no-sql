# Cours NoSQL

Cours de bases de données NoSQL en français : deux séances de cours (MongoDB, de l'architecture au document ; Neo4j et les graphes) et un TP sur un jeu de données réel.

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
└── tp-1/                         TP noté · restaurants de New York
    ├── TP.md                       Énoncé (5 questions)
    ├── README.md                   Mise en route, accès avec MongoDB Compass
    ├── docker-compose.yml          MongoDB 7 en Docker (port 27018), import automatique
    ├── data/download.sh, .bat      Téléchargement manuel du jeu de données (facultatif ; .bat pour Windows)
    └── corrige/CORRIGE.md          Corrigé : résultats attendus et requêtes des 5 questions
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
```

Les commandes sont les mêmes sous Windows (PowerShell), macOS et Linux.

Les trois piles tournent en même temps (ports 27017, 27018, et 7474 / 7687 pour Neo4j). Accès graphique : MongoDB Compass (voir `tp-1/README.md`) ou mongo-express sur http://localhost:8081 et http://localhost:8082 ; Neo4j Browser sur http://localhost:7474 (« No authentication »).
