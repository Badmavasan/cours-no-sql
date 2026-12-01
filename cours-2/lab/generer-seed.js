// ============================================================
//  generer-seed.js — fabrique seed.cypher (outil enseignant, les étudiants n'en ont pas besoin)
//  Usage : node generer-seed.js > seed.cypher
//  Reprend le générateur pseudo-aléatoire et l'ordre de tirage de cours-1/lab/seed.js :
//  les 50 utilisateurs, leurs abonnements et les 200 vidéos sont EXACTEMENT ceux de la séance 1.
//  Les likes (absents du modèle document) sont tirés ensuite.
// ============================================================
let _seed = 2026;
function rnd() { _seed = (_seed * 1103515245 + 12345) % 2147483648; return _seed / 2147483648; }
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
function int(min, max) { return min + Math.floor(rnd() * (max - min + 1)); }
function some(arr, n) { const c = [...arr]; const out = []; while (out.length < n && c.length) out.push(c.splice(Math.floor(rnd() * c.length), 1)[0]); return out; }
function date(y, m, d, h) { return new Date(Date.UTC(y, m - 1, d, h || 12)); }
const jour = d => d.toISOString().slice(0, 10);

// ---------------- USERS (50) : identique à la séance 1 ----------------
const pseudos = ["lea.scrolls","theo_fc","inesss","mathis.cook","chloe.vibes","noah_2k8","camille.art","yanis.fit","zoe.ok","lucas.gg",
 "manon.study","enzo.drift","jade.pastel","hugo.beats","lina.v","raphael.mtl","sarah.lol","adam.ldn","louna.cam","tom.tennis",
 "emma.books","nathan.sneak","maelle.dz","ethan.gym","ambre.sun","gabriel.rap","romane.rt","mohamed.ff","alice.bake","jules.vlog",
 "clara.cine","ayoub.drip","lola.paris","sacha.gamer","ninon.bio","ilyes.foot","juliette.ok","kylian.pas.mbappe","anna.ski","aaron.tech",
 "margot.lyon","rayan.bx","eva.sports","leo.skate","nour.med","axel.dj","maya.plant","oscar.chess","salome.danse","bilal.street"];
const pays = ["FR","FR","FR","FR","BE","CH","CA","MA","SN","DZ","TN","FR"];
const badges = ["createur","verifie","early","top-commentateur","live-star","cdm2026","milan-cortina"];
const bios = ["pas là pour être là","je poste quand je veux","contenu 100% authentique (faux)","team pasta","mon chat gère ce compte",
 "ex-étudiant en SQL, en reconversion","on dit pas 'réseaux sociaux', on dit 'le feed'","allergique aux jointures","ici pour les sons, pas pour les gens"];

const users = [];
for (let i = 1; i <= 50; i++) {
  const u = { id: i, pseudo: pseudos[i - 1], pays: pick(pays), abonnements: [], badges: some(badges, int(0, 3)),
              inscritLe: date(2026, int(1, 10), int(1, 28), int(0, 23)) };
  if (rnd() > 0.15) u.age = int(16, 34);
  if (rnd() > 0.4) u.bio = pick(bios);
  if (rnd() > 0.7) u.premium = { depuis: date(2026, int(3, 10), int(1, 28)), plan: pick(["mensuel", "annuel"]) };
  users.push(u);
}
for (const u of users) {
  const n = int(2, 9);
  u.abonnements = some(users.filter(v => v.id !== u.id), n).map(v => v.id);
}

// ---------------- VIDEOS (200) : identique à la séance 1 ----------------
const titres = ["POV : tu révises le NoSQL la veille","Ce son va rester dans ta tête","Recette en 15 sec (promis)","Mon chat découvre la 5G",
 "Tier list des équipes CDM 2026","On a testé la trottinette autonome","Bug SQL à 3h du matin","Transition fit check",
 "Je réponds à vos commentaires","Day in my life (version étudiant fauché)","Le but de la finale, mais en LEGO","Unboxing du rien",
 "Mes 3 apps préférées (sponsorisé 🙃)","Tuto : paraître productif","Ski à Milan-Cortina, vlog 1","Micro-trottoir : c'est quoi NoSQL ?",
 "Storytime : mon prof a dit 'jointure'","Drop de sneakers, j'ai pas eu","GRWM avant le partiel","Ratio + pas de base de données"];
const hashtags = ["#pourtoi","#fyp","#cdm2026","#milancortina2026","#etudiant","#nosql","#recette","#chat","#humour","#fitcheck",
 "#storytime","#tuto","#grwm","#foot","#lego","#tech","#bug","#sneakers","#vlog","#son"];
const sons = [{titre:"Tuile", artiste:"Aya N."},{titre:"Night Shift", artiste:"DJ Mongo"},{titre:"Joint & Jointure", artiste:"MC SQL"},
 {titre:"Pas de panique", artiste:"Les Index"},{titre:"Scroll infini", artiste:"Zoé"},{titre:"Ciao Milano", artiste:"Olympix"},
 {titre:"Goal 2026", artiste:"Stadium Kids"},{titre:"son original", artiste:null}];
const produits = [{nom:"Gourde isotherme", prix:24.9},{nom:"Lampe LED gamer", prix:39},{nom:"Hoodie oversize", prix:59.99},{nom:"Carnet pointillé", prix:9.5}];
const villes = [["Paris",2.3522,48.8566],["Lyon",4.8357,45.764],["Marseille",5.3698,43.2965],["Montréal",-73.5673,45.5017],["Milan",9.19,45.4642],["Dakar",-17.4677,14.7167]];

const videos = [];
for (let i = 1; i <= 200; i++) {
  const auteur = pick(users);
  const v = { id: 1000 + i, auteur: auteur.id, titre: pick(titres), duree: int(6, 180), vues: int(120, 2500000), likes: 0,
              hashtags: some(hashtags, int(1, 5)), son: pick(sons), publieLe: date(2026, int(1, 10), int(1, 28), int(0, 23)) };
  v.likes = Math.floor(v.vues * (int(2, 18) / 100));
  const r = rnd();
  if (r < 0.2) v.duo = { avec: pick(users).id, type: pick(["reaction", "split", "stitch"]) };
  if (rnd() < 0.25) { const c = pick(villes); v.lieu = { nom: c[0] }; }
  if (rnd() < 0.15) v.sondage = { question: pick(["SQL ou NoSQL ?", "Bleu ou rouge ?", "Pizza ananas ?"]),
                                   options: [{ texte: "Oui", votes: int(10, 5000) }, { texte: "Non", votes: int(10, 5000) }] };
  if (rnd() < 0.2) v.produit = pick(produits);
  if (rnd() < 0.3) v.sousTitres = some(["fr", "en", "es", "ar", "it"], int(1, 3));
  if (rnd() < 0.1) v.filtre = pick(["vintage", "glow", "noir&blanc", "ia-anime"]);
  if (rnd() < 0.05) v.epingle = true;
  videos.push(v);
}

// ---------------- Spécifique au graphe : dates d'abonnement, goûts, likes ----------------
const suit = [];
for (const u of users) for (const cible of u.abonnements) suit.push([u.id, cible, jour(date(2026, int(1, 10), int(1, 28)))]);

const parTag = {}; for (const h of hashtags) parTag[h] = videos.filter(v => v.hashtags.includes(h));
const aime = [];
for (const u of users) {
  const gouts = some(hashtags, 3);                                  // 3 hashtags préférés
  const desAbonnements = videos.filter(v => u.abonnements.includes(v.auteur));
  const vus = new Set();
  const n = int(8, 22);
  for (let k = 0; k < n; k++) {
    const r = rnd();
    let v;
    if (r < 0.45 && desAbonnements.length) v = pick(desAbonnements);   // ce que publient ses abonnements
    else if (r < 0.85) v = pick(parTag[pick(gouts)]);                  // ses goûts
    else v = pick(videos);                                             // le hasard du feed
    const quand = jour(date(2026, int(1, 10), int(1, 28)));
    if (v.auteur === u.id || vus.has(v.id)) continue;
    vus.add(v.id);
    aime.push([u.id, v.id, quand]);
  }
}

// ---------------- Écriture du script Cypher ----------------
const q = s => "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
const lit = x => x === null || x === undefined ? "null"
  : Array.isArray(x) ? "[" + x.map(lit).join(", ") + "]"
  : typeof x === "object" ? "{" + Object.entries(x).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => k + ": " + lit(v)).join(", ") + "}"
  : typeof x === "string" ? q(x) : String(x);
const liste = rows => "[\n  " + rows.map(lit).join(",\n  ") + "\n]";
const out = [];
const w = s => out.push(s);

w(`// ============================================================
//  seed.cypher — jeu de données « Zwipe » en graphe (séance 2, Neo4j)
//  Chargé automatiquement au premier « docker compose up -d ».
//  Recharger à la main (mêmes commandes sous Windows, macOS et Linux) :
//      docker exec zwipe-neo4j cypher-shell -f /lab/seed.cypher
//  Déterministe : mêmes utilisateurs, abonnements et vidéos que la séance 1 (MongoDB).
//  Fichier généré par generer-seed.js : ne pas le modifier à la main.
// ============================================================

MATCH (n) DETACH DELETE n;

CREATE CONSTRAINT user_id      IF NOT EXISTS FOR (u:User)    REQUIRE u.id IS UNIQUE;
CREATE CONSTRAINT user_pseudo  IF NOT EXISTS FOR (u:User)    REQUIRE u.pseudo IS UNIQUE;
CREATE CONSTRAINT video_id     IF NOT EXISTS FOR (v:Video)   REQUIRE v.id IS UNIQUE;
CREATE CONSTRAINT hashtag_nom  IF NOT EXISTS FOR (h:Hashtag) REQUIRE h.nom IS UNIQUE;
CREATE CONSTRAINT son_titre    IF NOT EXISTS FOR (s:Son)     REQUIRE s.titre IS UNIQUE;
`);

w(`// ---------------- (:User) × ${users.length} ----------------`);
w(`UNWIND ${liste(users.map(u => ({ id: u.id, pseudo: u.pseudo, pays: u.pays, age: u.age, bio: u.bio, badges: u.badges,
     premium: u.premium ? u.premium.plan : undefined, inscritLe: jour(u.inscritLe) })))} AS r
CREATE (u:User) SET u = r, u.inscritLe = date(r.inscritLe);
`);

w(`// ---------------- (:Hashtag) × ${hashtags.length} ----------------`);
w(`UNWIND ${lit(hashtags)} AS nom CREATE (:Hashtag {nom: nom});
`);

w(`// ---------------- (:Son) × ${sons.length} : « son original » n'a pas d'artiste, donc pas de propriété ----------------`);
w(`UNWIND ${liste(sons)} AS r CREATE (s:Son) SET s = r;
`);

w(`// ---------------- (:Video) × ${videos.length} ----------------`);
w(`UNWIND ${liste(videos.map(v => ({ id: v.id, titre: v.titre, duree: v.duree, vues: v.vues, publieLe: jour(v.publieLe),
     ville: v.lieu ? v.lieu.nom : undefined, filtre: v.filtre, sousTitres: v.sousTitres })))} AS r
CREATE (v:Video) SET v = r, v.publieLe = date(r.publieLe);
`);

w(`// ---------------- (:User)-[:A_PUBLIE]->(:Video) × ${videos.length} ----------------`);
w(`UNWIND ${lit(videos.map(v => [v.auteur, v.id]))} AS r
MATCH (u:User {id: r[0]}), (v:Video {id: r[1]}) CREATE (u)-[:A_PUBLIE]->(v);
`);

const tags = videos.flatMap(v => v.hashtags.map(h => [v.id, h]));
w(`// ---------------- (:Video)-[:A_POUR_TAG]->(:Hashtag) × ${tags.length} ----------------`);
w(`UNWIND ${lit(tags)} AS r
MATCH (v:Video {id: r[0]}), (h:Hashtag {nom: r[1]}) CREATE (v)-[:A_POUR_TAG]->(h);
`);

w(`// ---------------- (:Video)-[:UTILISE]->(:Son) × ${videos.length} ----------------`);
w(`UNWIND ${lit(videos.map(v => [v.id, v.son.titre]))} AS r
MATCH (v:Video {id: r[0]}), (s:Son {titre: r[1]}) CREATE (v)-[:UTILISE]->(s);
`);

const duos = videos.filter(v => v.duo).map(v => [v.id, v.duo.avec, v.duo.type]);
w(`// ---------------- (:Video)-[:EN_DUO_AVEC {type}]->(:User) × ${duos.length} ----------------`);
w(`UNWIND ${lit(duos)} AS r
MATCH (v:Video {id: r[0]}), (u:User {id: r[1]}) CREATE (v)-[:EN_DUO_AVEC {type: r[2]}]->(u);
`);

w(`// ---------------- (:User)-[:SUIT {depuis}]->(:User) × ${suit.length} ----------------`);
w(`UNWIND ${lit(suit)} AS r
MATCH (a:User {id: r[0]}), (b:User {id: r[1]}) CREATE (a)-[:SUIT {depuis: date(r[2])}]->(b);
`);

w(`// ---------------- (:User)-[:A_AIME {le}]->(:Video) × ${aime.length} ----------------`);
w(`UNWIND ${lit(aime)} AS r
MATCH (u:User {id: r[0]}), (v:Video {id: r[1]}) CREATE (u)-[:A_AIME {le: date(r[2])}]->(v);
`);

w(`// ---------------- Bilan ----------------
MATCH (n) RETURN labels(n)[0] AS label, count(*) AS noeuds ORDER BY label;
MATCH ()-[r]->() RETURN type(r) AS relation, count(*) AS nombre ORDER BY relation;`);
process.stdout.write(out.join("\n") + "\n");
