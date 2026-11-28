/* ==========================================================
   data.js — Données de l'application (stockage + jeu de démo)
   Tout est enregistré dans le navigateur (localStorage).
   ========================================================== */

const CLE_STOCKAGE = 'gestmat_ofppt_v1';

/* ---- Listes de référence ---- */
const COMPOSANTS = ['Unité centrale', 'Écran', 'Clavier', 'Souris', 'Câbles'];
const ETATS = ['Bon', 'À réparer', 'En réparation', 'Hors service'];
const CATS = ['Mobilier', 'Informatique', 'Fournitures administratives'];
const PREFIXES = { 'Mobilier': 'MOB', 'Informatique': 'INF', 'Fournitures administratives': 'ADM' };
const SOUS_TYPES = {
  'Mobilier': ['Chaise', 'Table', 'Armoire', 'Tableau', 'Bureau'],
  'Informatique': ['PC', 'Écran', 'Clavier', 'Souris', 'Imprimante', 'Vidéoprojecteur', 'Routeur / Wi-Fi'],
  'Fournitures administratives': ['Agrafeuse', 'Perforatrice', 'Classeur', 'Calculatrice', 'Autre']
};
const ROLES = {
  admin: 'Administrateur',
  resp: 'Responsable / Magasinier',
  form: 'Formateur',
  stag: 'Stagiaire'
};
const URGENCES = ['Faible', 'Normale', 'Urgente'];
const STATUTS_INC = ['Ouvert', 'En cours', 'Résolu'];

/* ---- Fonctions utilitaires de dates ---- */
function dateLocaleISO(d) {
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    'T' + p(d.getHours()) + ':' + p(d.getMinutes());
}
// date ISO "il y a j jours" à l'heure h:m
function iso(j, h, m) {
  const d = new Date();
  d.setDate(d.getDate() - j);
  d.setHours(h || 8, m || 0, 0, 0);
  return dateLocaleISO(d);
}
function maintenant() { return dateLocaleISO(new Date()); }
function aujourdhui() { return maintenant().slice(0, 10); }

/* ---- Jeu de données de démonstration ---- */
function creerDemo() {
  const d = {
    seq: { inc: 0, inv: { MOB: 0, INF: 0, ADM: 0 } },
    users: [
      { id: 'u1', login: 'admin', mdp: 'admin123', nom: 'Administrateur OFPPT', role: 'admin', actif: true },
      { id: 'u2', login: 'resp', mdp: 'resp123', nom: 'Karim Benali', role: 'resp', actif: true },
      { id: 'u3', login: 'formateur', mdp: 'form123', nom: 'Samira Alaoui', role: 'form', actif: true },
      { id: 'u4', login: 'stagiaire', mdp: 'stag123', nom: 'Youssef El Amrani', role: 'stag', actif: true, groupe: 'DEV101', cef: 'D1234567' }
    ],
    salles: [
      { id: 's1', nom: 'Salle Info 1', type: 'info', dept: 'Développement Digital', nbPostes: 12 },
      { id: 's2', nom: 'Salle Info 2', type: 'info', dept: 'Développement Digital', nbPostes: 12 },
      { id: 's3', nom: 'Salle Info 3 (Réseaux)', type: 'info', dept: 'Infrastructure Digitale', nbPostes: 10 },
      { id: 's4', nom: 'Salle de cours A1', type: 'cours', dept: 'Développement Digital', nbPostes: 0 },
      { id: 's5', nom: 'Salle de cours B2', type: 'cours', dept: 'Gestion', nbPostes: 0 },
      { id: 's6', nom: 'Magasin / Atelier', type: 'autre', dept: 'Administration', nbPostes: 0 },
      { id: 's7', nom: 'Bureau administration', type: 'autre', dept: 'Administration', nbPostes: 0 }
    ],
    items: [], incidents: [], mouvements: [], sessions: [],
    fournitures: [], mvtStock: [], besoins: []
  };

  // --- Équipements (désignation, catégorie, type, marque, quantité, salle, état, jours) ---
  const liste = [
    ['Chaise stagiaire', 'Mobilier', 'Chaise', 'Plastique Atlas', 24, 's4', 'Bon', 300],
    ['Chaise stagiaire', 'Mobilier', 'Chaise', 'Plastique Atlas', 20, 's5', 'Bon', 300],
    ['Chaise cassée (à remplacer)', 'Mobilier', 'Chaise', 'Plastique Atlas', 2, 's4', 'À réparer', 300],
    ['Table de cours double', 'Mobilier', 'Table', 'Menuiserie Fès', 12, 's4', 'Bon', 280],
    ['Table de cours double', 'Mobilier', 'Table', 'Menuiserie Fès', 10, 's5', 'Bon', 280],
    ['Table informatique', 'Mobilier', 'Table', 'Menuiserie Fès', 12, 's1', 'Bon', 250],
    ['Table informatique', 'Mobilier', 'Table', 'Menuiserie Fès', 12, 's2', 'Bon', 250],
    ['Armoire métallique', 'Mobilier', 'Armoire', 'Metalor', 3, 's6', 'Bon', 400],
    ['Armoire de rangement', 'Mobilier', 'Armoire', 'Metalor', 1, 's7', 'Bon', 400],
    ['Tableau blanc', 'Mobilier', 'Tableau', 'Quartet', 1, 's4', 'Bon', 200],
    ['Tableau blanc', 'Mobilier', 'Tableau', 'Quartet', 1, 's5', 'À réparer', 200],
    ['Bureau formateur', 'Mobilier', 'Bureau', 'Menuiserie Fès', 1, 's1', 'Bon', 250],
    ['Bureau directeur', 'Mobilier', 'Bureau', 'Menuiserie Fès', 1, 's7', 'Bon', 500],
    ['PC de bureau (poste stagiaire)', 'Informatique', 'PC', 'HP ProDesk', 12, 's1', 'Bon', 220],
    ['PC de bureau (poste stagiaire)', 'Informatique', 'PC', 'Dell OptiPlex', 11, 's2', 'Bon', 220],
    ['PC de bureau (poste stagiaire)', 'Informatique', 'PC', 'Dell OptiPlex', 1, 's2', 'En réparation', 220],
    ['PC de bureau (poste stagiaire)', 'Informatique', 'PC', 'Lenovo ThinkCentre', 10, 's3', 'Bon', 150],
    ['Écran 22 pouces', 'Informatique', 'Écran', 'HP', 12, 's1', 'Bon', 220],
    ['Écran 22 pouces', 'Informatique', 'Écran', 'Dell', 12, 's2', 'Bon', 220],
    ['Clavier USB', 'Informatique', 'Clavier', 'Logitech', 11, 's1', 'Bon', 220],
    ['Souris USB', 'Informatique', 'Souris', 'Logitech', 11, 's1', 'Bon', 220],
    ['Imprimante laser', 'Informatique', 'Imprimante', 'HP LaserJet', 1, 's7', 'Bon', 330],
    ['Imprimante laser', 'Informatique', 'Imprimante', 'Canon', 1, 's6', 'Hors service', 600],
    ['Vidéoprojecteur', 'Informatique', 'Vidéoprojecteur', 'Epson', 1, 's4', 'En réparation', 340],
    ['Vidéoprojecteur', 'Informatique', 'Vidéoprojecteur', 'Epson', 1, 's1', 'Bon', 340],
    ['Routeur Wi-Fi', 'Informatique', 'Routeur / Wi-Fi', 'TP-Link', 1, 's5', 'À réparer', 120],
    ['Switch 24 ports', 'Informatique', 'Routeur / Wi-Fi', 'Cisco', 1, 's3', 'Bon', 150],
    ['Agrafeuse de bureau', 'Fournitures administratives', 'Agrafeuse', 'Rapid', 3, 's7', 'Bon', 200],
    ['Perforatrice', 'Fournitures administratives', 'Perforatrice', 'Rapid', 2, 's7', 'Bon', 200],
    ['Calculatrice de bureau', 'Fournitures administratives', 'Calculatrice', 'Casio', 2, 's7', 'Bon', 180],
    ['Classeurs d\'archives', 'Fournitures administratives', 'Classeur', '—', 30, 's6', 'Bon', 90]
  ];
  liste.forEach((l, n) => {
    const pre = PREFIXES[l[1]];
    const num = ++d.seq.inv[pre];
    d.items.push({
      id: 'i' + (n + 1), inv: 'OFPPT-' + pre + '-' + String(num).padStart(3, '0'),
      designation: l[0], cat: l[1], sousType: l[2], marque: l[3], qte: l[4],
      salleId: l[5], etat: l[6], date: iso(l[7], 9, 0).slice(0, 10)
    });
  });

  // --- Mouvements ---
  d.mouvements.push(
    { id: 'm1', itemId: 'i26', de: 's6', vers: 's5', qte: 1, date: iso(20, 10, 15), userId: 'u2', motif: 'Installation du Wi-Fi en salle B2' },
    { id: 'm2', itemId: 'i4', de: 's6', vers: 's4', qte: 4, date: iso(12, 11, 0), userId: 'u2', motif: 'Renfort de tables pour le groupe DEV101' }
  );

  // --- Fournitures (stock consommable) ---
  d.fournitures = [
    { id: 'f1', nom: 'Papier A4 (ramette 500 feuilles)', unite: 'ramette', stock: 18, seuil: 10 },
    { id: 'f2', nom: 'Toner HP 26A', unite: 'unité', stock: 2, seuil: 3 },
    { id: 'f3', nom: 'Stylos bleus (boîte de 50)', unite: 'boîte', stock: 6, seuil: 4 },
    { id: 'f4', nom: 'Marqueurs tableau blanc', unite: 'unité', stock: 4, seuil: 12 },
    { id: 'f5', nom: 'Agrafes (boîte)', unite: 'boîte', stock: 14, seuil: 6 },
    { id: 'f6', nom: 'Chemises cartonnées', unite: 'paquet', stock: 9, seuil: 5 },
    { id: 'f7', nom: 'Cartouche d\'encre noire', unite: 'unité', stock: 1, seuil: 2 }
  ];
  d.mvtStock = [
    { id: 'ms1', fournId: 'f1', type: 'Entrée', qte: 20, date: iso(15, 10, 0), userId: 'u2', note: 'Livraison fournisseur' },
    { id: 'ms2', fournId: 'f1', type: 'Sortie', qte: 2, date: iso(7, 9, 30), userId: 'u2', note: 'Secrétariat' },
    { id: 'ms3', fournId: 'f2', type: 'Sortie', qte: 1, date: iso(5, 14, 0), userId: 'u2', note: 'Imprimante administration' },
    { id: 'ms4', fournId: 'f4', type: 'Sortie', qte: 8, date: iso(3, 8, 45), userId: 'u2', note: 'Distribution aux formateurs' }
  ];

  // --- Besoins (équipements manquants) ---
  d.besoins = [
    { id: 'b1', designation: 'Point d\'accès Wi-Fi', qte: 3, salleId: 's4', motif: 'Pas de couverture réseau en salle A1 et couloir', date: iso(10, 9, 0).slice(0, 10), statut: 'Demandé' },
    { id: 'b2', designation: 'Postes PC supplémentaires', qte: 5, salleId: 's3', motif: 'Groupe de 15 stagiaires pour 10 postes', date: iso(8, 9, 0).slice(0, 10), statut: 'Demandé' },
    { id: 'b3', designation: 'Claviers USB', qte: 4, salleId: 's1', motif: 'Remplacement des claviers manquants', date: iso(6, 9, 0).slice(0, 10), statut: 'Validé' }
  ];

  // --- Incidents ---
  const inc = (itemId, lieu, salleId, poste, titre, desc, urg, statut, auteur, assigne, j, hist, extra) => {
    d.seq.inc++;
    d.incidents.push(Object.assign({
      id: 'n' + d.seq.inc, ref: 'INC-' + String(d.seq.inc).padStart(4, '0'),
      itemId: itemId, lieu: lieu, salleId: salleId, poste: poste, titre: titre, desc: desc,
      urgence: urg, statut: statut, auteur: auteur, assigne: assigne, date: iso(j, 10, 0), hist: hist, suspects: null, auto: false
    }, extra || {}));
  };
  inc('i3', 'Salle de cours A1', 's4', null, 'Chaises cassées', 'Deux chaises ont un pied cassé, danger pour les stagiaires.', 'Normale', 'Ouvert', 'u4', null, 2,
    [{ date: iso(2, 10, 0), user: 'u4', txt: 'Incident déclaré.' }]);
  inc('i26', 'Salle de cours B2', 's5', null, 'Wi-Fi absent', 'Le routeur ne diffuse plus de réseau depuis lundi.', 'Urgente', 'En cours', 'u3', 'u2', 4,
    [{ date: iso(4, 10, 0), user: 'u3', txt: 'Incident déclaré.' }, { date: iso(3, 9, 0), user: 'u2', txt: 'Pris en charge, test du câble réseau en cours.' }]);
  inc('i16', 'Salle Info 2 — Poste 07', 's2', '07', 'Poste en panne', 'Le PC ne démarre plus (écran noir).', 'Normale', 'En cours', 'u4', 'u2', 3,
    [{ date: iso(3, 10, 0), user: 'u4', txt: 'Incident déclaré.' }, { date: iso(2, 8, 30), user: 'u2', txt: 'Alimentation à remplacer, pièce commandée.' }]);
  inc('i24', 'Salle de cours A1', 's4', null, 'Vidéoprojecteur sans image', 'Lampe grillée.', 'Normale', 'En cours', 'u3', 'u2', 6,
    [{ date: iso(6, 10, 0), user: 'u3', txt: 'Incident déclaré.' }, { date: iso(5, 15, 0), user: 'u2', txt: 'Lampe en commande.' }]);
  inc(null, 'Salle Info 1 — Poste 05', 's1', '05', 'Composant manquant : Souris',
    'Anomalie détectée à la sortie du poste 05 : Souris manquant.', 'Urgente', 'Ouvert', 'u2', null, 1,
    [{ date: iso(1, 12, 5), user: 'u2', txt: 'Incident créé automatiquement à la clôture de la session.' }],
    {
      auto: true,
      suspects: [
        { nom: 'Hamza Idrissi', groupe: 'DEV102', cef: 'D2345678', entree: iso(1, 10, 0), sortie: iso(1, 12, 5) },
        { nom: 'Salma Berrada', groupe: 'DEV101', cef: 'D3456789', entree: iso(2, 14, 0), sortie: iso(2, 16, 0) },
        { nom: 'Reda Tazi', groupe: 'DEV102', cef: 'D4567890', entree: iso(2, 10, 0), sortie: iso(2, 12, 0) }
      ]
    });
  inc('i1', 'Salle de cours A1', 's4', null, 'Table instable', 'Pied de table desserré.', 'Faible', 'Résolu', 'u3', 'u2', 18,
    [{ date: iso(18, 10, 0), user: 'u3', txt: 'Incident déclaré.' }, { date: iso(17, 11, 0), user: 'u2', txt: 'Vis resserrées. Résolu.' }]);

  // --- Sessions en salle informatique (registre) ---
  const noms = [
    ['Hamza Idrissi', 'DEV102', 'D2345678'], ['Salma Berrada', 'DEV101', 'D3456789'],
    ['Reda Tazi', 'DEV102', 'D4567890'], ['Imane Chraibi', 'DEV101', 'D5678901'],
    ['Anas Fassi', 'DEV102', 'D6789012'], ['Khadija Lahlou', 'DEV101', 'D7890123'],
    ['Omar Benjelloun', 'DEV102', 'D8901234'], ['Nada Sebti', 'DEV101', 'D9012345']
  ];
  const tout = {}; COMPOSANTS.forEach(c => tout[c] = true);
  let k = 0;
  for (let j = 4; j >= 1; j--) {
    for (let s = 0; s < 4; s++) {
      const p = noms[k % noms.length]; k++;
      const salle = (s % 3 === 2) ? 's2' : 's1';
      const poste = String(((k * 3) % 11) + 1).padStart(2, '0');
      const h = s < 2 ? 8 : 14;
      d.sessions.push({
        id: 'se' + k, salleId: salle, poste: poste, nom: p[0], groupe: p[1], cef: p[2], userId: null,
        entree: iso(j, h + (s % 2) * 2, 0), sortie: iso(j, h + (s % 2) * 2 + 2, 0),
        compEntree: Object.assign({}, tout), compSortie: Object.assign({}, tout), note: ''
      });
    }
  }
  // Session ouverte aujourd'hui (poste 03 de la salle Info 1)
  d.sessions.push({
    id: 'se_ouverte', salleId: 's1', poste: '03', nom: 'Imane Chraibi', groupe: 'DEV101', cef: 'D5678901', userId: null,
    entree: iso(0, 8, 30), sortie: null, compEntree: Object.assign({}, tout), compSortie: null, note: ''
  });
  return d;
}

/* ---- Accès aux données ---- */
const DB = {
  data: null,

  charger() {
    let texte = null;
    try { texte = localStorage.getItem(CLE_STOCKAGE); } catch (e) { /* stockage indisponible */ }
    if (texte) {
      try { this.data = JSON.parse(texte); } catch (e) { this.data = null; }
    }
    if (!this.data) { this.data = creerDemo(); this.sauver(); }
  },

  sauver() {
    try { localStorage.setItem(CLE_STOCKAGE, JSON.stringify(this.data)); } catch (e) { /* ignoré */ }
  },

  reinitialiser() { this.data = creerDemo(); this.sauver(); },

  remplacer(nouvelles) { this.data = nouvelles; this.sauver(); },

  // identifiant unique simple
  id(prefixe) { return prefixe + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },

  // numéro d'inventaire suivant pour une catégorie
  nouvelInv(cat) {
    const pre = PREFIXES[cat];
    this.data.seq.inv[pre] = (this.data.seq.inv[pre] || 0) + 1;
    return 'OFPPT-' + pre + '-' + String(this.data.seq.inv[pre]).padStart(3, '0');
  },

  nouvelleRefIncident() {
    this.data.seq.inc++;
    return 'INC-' + String(this.data.seq.inc).padStart(4, '0');
  },

  // petites fonctions de recherche
  salle(id) { return this.data.salles.find(s => s.id === id); },
  item(id) { return this.data.items.find(i => i.id === id); },
  user(id) { return this.data.users.find(u => u.id === id); },
  nomSalle(id) { const s = this.salle(id); return s ? s.nom : '—'; },
  nomUser(id) { const u = this.user(id); return u ? u.nom : '—'; }
};
