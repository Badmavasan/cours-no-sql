# Cours NoSQL — Séance 2 : « Graphes : quand les relations sont la donnée »

Séance en français, 9h00 → 13h45 (3h de cours puis lab en autonomie) : ice-breaker « Tes amis ont aimé » (répondre à la main depuis une table, puis depuis un dessin), ce que coûte un saut, le modèle de graphe de propriétés, Neo4j de la machine au nœud, trois hands-on Cypher (lire, parcourir, écrire et remodeler), pièges, quand (ne pas) choisir un graphe.

Le graphe est le jeu de données « Zwipe » de la séance 1 : mêmes 50 utilisateurs, mêmes abonnements, mêmes 200 vidéos. On traite enfin le cas d'usage U3 laissé de côté (« amis d'amis »).

## Contenu

| Fichier | Rôle |
|---|---|
| `slides/nosql-seance-2.pdf` | Le deck (84 écrans, 16:9, toutes les animations dépliées). |
| `slides/nosql-session-2-en.pdf` | Le même deck en anglais. |
| `lab/docker-compose.yml` | Neo4j 5.26 Community + chargement automatique des données. |
| `lab/seed.cypher` | Graphe « Zwipe » déterministe (278 nœuds, 1 946 relations). |
| `lab/generer-seed.js` | Outil enseignant : régénère `seed.cypher` avec le même tirage que `cours-1/lab/seed.js`. |
| `lab/exercices.md` | Feuille d'exercices étudiants (blocs A à D), résultats attendus repliés. |
| `lab/solutions.md`, `lab/solutions.cypher` | Corrigé enseignant, rejouable. |
| `README-en.md`, `lab/exercises-en.md`, `lab/solutions-en.md` | Versions anglaises de ce fichier, de la feuille d'exercices et du corrigé. |

## Présenter

Ouvrir `slides/nosql-seance-2.pdf` en plein écran (une page = un écran). Le deck source interactif (reveal.js, timer de l'ice-breaker, mode sombre) n'est pas versionné ici.

## Lab

Les commandes sont identiques sous Windows (PowerShell ou invite de commandes), macOS (Intel et Apple Silicon) et Linux. Seul prérequis : Docker Desktop, ou Docker Engine avec le plugin Compose.

```bash
cd lab
docker compose up -d                                            # Neo4j + chargement des données (~30 s)
docker logs zwipe-graph-seed                                    # doit finir par : ✅ Graphe Zwipe prêt
docker exec -it zwipe-neo4j cypher-shell                        # shell (quitter avec :exit)
docker exec zwipe-neo4j cypher-shell -f /lab/seed.cypher        # recharger les données
docker compose down -v                                          # tout effacer
```

Interface graphique, sans rien installer : **Neo4j Browser** sur http://localhost:7474. Choisir **No authentication**, puis **Connect**. (Avec Neo4j Desktop ou un driver : `bolt://localhost:7687`, sans authentification.)

Le seed est déterministe : les sorties affichées dans les slides et les résultats attendus des exercices correspondent exactement à ce que les étudiants obtiennent. Le recharger après le bloc C des exercices.

Ce lab tourne en même temps que ceux de la séance 1 : il utilise les ports 7474 et 7687, pas 27017 ni 27018.

## Si ça ne marche pas

| Symptôme | Cause probable | Remède |
|---|---|---|
| Le Browser demande un mot de passe | Mode d'authentification par défaut | Choisir **No authentication** dans la liste, laisser les champs vides |
| Le graphe est vide | Le chargement n'a pas (encore) tourné | `docker logs zwipe-graph-seed`, puis `docker compose up -d` à nouveau |
| `port is already allocated` | Un Neo4j Desktop local occupe 7474 ou 7687 | Le quitter, puis `docker compose up -d` |
| Une requête ne rend pas la main | Chemin de longueur variable sans borne (`*`) | `docker restart zwipe-neo4j` ; les données sont conservées |
| Neo4j s'arrête tout seul au démarrage | Moins de 2 Go de mémoire alloués à Docker Desktop | Réglages de Docker Desktop → Resources → Memory |
