/* ==========================================================
   vues.js — Les pages de l'application
   Chaque fonction de l'objet Vues renvoie le HTML d'une page.
   ========================================================== */

// Etat = ce que l'utilisateur est en train de faire (filtres, onglets…)
const Etat = {
  user: null,
  route: 'dashboard',
  inv: { q: '', cat: '', salle: '', etat: '', onglet: 'registre' },
  inc: { q: '', statut: '' },
  salle: { id: 's1', date: '', q: '' },
  imp: { doc: 'inventaire', salleId: 's1', date: '', mvtId: '', incId: '', statutInc: '' }
};

/* ---------- Petits morceaux réutilisables ---------- */
function enTete(surtitre, titre, actionsHtml) {
  return '<header class="page-tete"><div><p class="surtitre">' + esc(surtitre) + '</p><h1>' + esc(titre) + '</h1></div>' +
    '<div class="page-actions">' + (actionsHtml || '') + '</div></header>';
}
function optionsSalles(selectionnee, avecTous, filtreType) {
  let h = avecTous ? '<option value="">Toutes les salles</option>' : '';
  DB.data.salles.filter(s => !filtreType || s.type === filtreType).forEach(s => {
    h += '<option value="' + s.id + '"' + (s.id === selectionnee ? ' selected' : '') + '>' + esc(s.nom) + '</option>';
  });
  return h;
}
function optionsListe(liste, selectionnee, vide) {
  let h = vide ? '<option value="">' + esc(vide) + '</option>' : '';
  liste.forEach(v => { h += '<option' + (v === selectionnee ? ' selected' : '') + '>' + esc(v) + '</option>'; });
  return h;
}

/* ---------- Statistiques calculées ---------- */
function statistiques() {
  const d = DB.data;
  const total = d.items.reduce((s, i) => s + Number(i.qte), 0);
  const parCat = {}, parEtat = {};
  CATS.forEach(c => parCat[c] = 0);
  ETATS.forEach(e => parEtat[e] = 0);
  d.items.forEach(i => { parCat[i.cat] += Number(i.qte); parEtat[i.etat] += Number(i.qte); });
  return {
    total: total, parCat: parCat, parEtat: parEtat,
    incOuverts: d.incidents.filter(i => i.statut !== 'Résolu').length,
    sousSeuil: d.fournitures.filter(f => f.stock < f.seuil),
    postesOccupes: d.sessions.filter(s => !s.sortie).length
  };
}

/* ==========================================================
   TABLEAU DE BORD
   ========================================================== */
function barresHtml(obj, couleurs) {
  const max = Math.max(1, ...Object.values(obj));
  return Object.keys(obj).map((k, n) =>
    '<div class="barre-ligne"><span class="barre-nom">' + esc(k) + '</span>' +
    '<span class="barre-piste"><span class="barre-rempl" style="width:' + (obj[k] / max * 100) + '%;background:' + couleurs[n % couleurs.length] + '"></span></span>' +
    '<span class="barre-val">' + obj[k] + '</span></div>').join('');
}

function graphiqueSessions() {
  // nombre de sessions par jour sur les 7 derniers jours (histogramme SVG fait main)
  const jours = [];
  for (let j = 6; j >= 0; j--) {
    const d = new Date(); d.setDate(d.getDate() - j);
    jours.push(dateLocaleISO(d).slice(0, 10));
  }
  const nb = jours.map(j => DB.data.sessions.filter(s => s.entree.slice(0, 10) === j).length);
  const max = Math.max(3, ...nb);
  let svg = '<svg class="histo" viewBox="0 0 300 110" role="img" aria-label="Sessions par jour sur 7 jours">';
  svg += '<line x1="0" y1="86" x2="300" y2="86" stroke="#6b6554" stroke-width="1"/>';
  nb.forEach((v, n) => {
    const h = v / max * 66, x = 14 + n * 41;
    svg += '<rect x="' + x + '" y="' + (86 - h) + '" width="26" height="' + h + '" fill="#1f4d3a"/>';
    svg += '<text x="' + (x + 13) + '" y="' + (80 - h) + '" text-anchor="middle" font-size="11" fill="#1d1d1a">' + v + '</text>';
    svg += '<text x="' + (x + 13) + '" y="102" text-anchor="middle" font-size="10" fill="#5b5a52">' + jours[n].slice(8) + '/' + jours[n].slice(5, 7) + '</text>';
  });
  return svg + '</svg>';
}

function ligneSessionCourte(s) {
  return '<tr><td>' + jourFR(s.entree) + '</td><td>' + esc(DB.nomSalle(s.salleId)) + ' · P' + esc(s.poste) + '</td><td>' + esc(s.nom) + '</td><td>' +
    heureFR(s.entree) + ' – ' + (s.sortie ? heureFR(s.sortie) : tampon('En cours', 'encours')) + '</td></tr>';
}

const Vues = {};

Vues.dashboard = function () {
  const st = statistiques(), d = DB.data;
  const abimes = st.parEtat['À réparer'] + st.parEtat['En réparation'] + st.parEtat['Hors service'];
  const ouverts = d.incidents.filter(i => i.statut !== 'Résolu').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const sessions = d.sessions.slice().sort((a, b) => b.entree.localeCompare(a.entree)).slice(0, 6);
  const couleurs = ['#1f4d3a', '#b07a1c', '#a2452b'];
  const couleursEtat = { 'Bon': '#1f4d3a', 'À réparer': '#b07a1c', 'En réparation': '#c9792b', 'Hors service': '#7a2e1c' };

  let segments = '', legende = '';
  ETATS.forEach(e => {
    const w = st.total ? st.parEtat[e] / st.total * 100 : 0;
    segments += '<span style="width:' + w + '%;background:' + couleursEtat[e] + '" title="' + e + '"></span>';
    legende += '<li><i style="background:' + couleursEtat[e] + '"></i>' + e + ' <b>' + st.parEtat[e] + '</b></li>';
  });

  return enTete('Vue d\'ensemble · ' + jourFR(aujourdhui()), 'Tableau de bord') +
    '<section class="chiffres">' +
    '<div><b>' + st.total + '</b><span>Équipements recensés</span></div>' +
    '<div><b>' + abimes + '</b><span>À réparer ou hors service</span></div>' +
    '<div><b>' + st.incOuverts + '</b><span>Incidents non résolus</span></div>' +
    '<div><b>' + st.sousSeuil.length + '</b><span>Fournitures sous le seuil</span></div>' +
    '<div><b>' + st.postesOccupes + '</b><span>Postes occupés en ce moment</span></div>' +
    '</section>' +
    '<div class="deux-col">' +
    '<section class="bloc"><h2>Répartition par catégorie</h2>' + barresHtml(st.parCat, couleurs) + '</section>' +
    '<section class="bloc"><h2>État du matériel</h2><div class="pile">' + segments + '</div><ul class="legende">' + legende + '</ul></section>' +
    '</div>' +
    '<div class="deux-col">' +
    '<section class="bloc"><h2>Incidents non résolus</h2>' +
    (ouverts.length ? '<div class="tableau-cadre"><table class="registre"><thead><tr><th>Réf.</th><th>Objet</th><th>Lieu</th><th>Statut</th></tr></thead><tbody>' +
      ouverts.map(i => '<tr class="cliquable" data-act="voirIncident" data-id="' + i.id + '"><td>' + i.ref + '</td><td>' + esc(i.titre) + '</td><td>' + esc(i.lieu) + '</td><td>' + tamponStatut(i.statut) + '</td></tr>').join('') +
      '</tbody></table></div>' : '<p class="vide">Aucun incident en cours.</p>') + '</section>' +
    '<section class="bloc"><h2>Fournitures sous le seuil d\'alerte</h2>' +
    (st.sousSeuil.length ? '<div class="tableau-cadre"><table class="registre"><thead><tr><th>Article</th><th class="num">Stock</th><th class="num">Seuil</th></tr></thead><tbody>' +
      st.sousSeuil.map(f => '<tr><td>' + esc(f.nom) + '</td><td class="num"><b>' + f.stock + '</b></td><td class="num">' + f.seuil + '</td></tr>').join('') +
      '</tbody></table></div>' : '<p class="vide">Tous les stocks sont suffisants.</p>') + '</section>' +
    '</div>' +
    '<div class="deux-col">' +
    '<section class="bloc"><h2>Sessions en salle — 7 derniers jours</h2>' + graphiqueSessions() + '</section>' +
    '<section class="bloc"><h2>Dernières sessions en salle</h2><div class="tableau-cadre"><table class="registre"><thead><tr><th>Date</th><th>Poste</th><th>Stagiaire</th><th>Horaire</th></tr></thead><tbody>' +
    sessions.map(ligneSessionCourte).join('') + '</tbody></table></div></section>' +
    '</div>';
};

/* ==========================================================
   INVENTAIRE
   ========================================================== */
function lignesInventaire() {
  const f = Etat.inv, q = f.q.trim().toLowerCase();
  const liste = DB.data.items.filter(i =>
    (!f.cat || i.cat === f.cat) && (!f.salle || i.salleId === f.salle) && (!f.etat || i.etat === f.etat) &&
    (!q || (i.inv + ' ' + i.designation + ' ' + i.marque + ' ' + i.sousType).toLowerCase().includes(q)));
  if (!liste.length) return '<tr><td colspan="9" class="vide">Aucun équipement ne correspond à la recherche.</td></tr>';
  return liste.map(i => {
    let actions = '<button class="lien" data-act="signaler" data-id="' + i.id + '">Signaler</button>';
    if (estGestionnaire()) {
      actions = '<button class="lien" data-act="modifierItem" data-id="' + i.id + '">Modifier</button>' +
        '<button class="lien" data-act="deplacerItem" data-id="' + i.id + '">Déplacer</button>' + actions +
        '<button class="lien danger" data-act="supprimerItem" data-id="' + i.id + '">Supprimer</button>';
    }
    return '<tr><td class="mono">' + esc(i.inv) + '</td><td><b>' + esc(i.designation) + '</b><small>' + esc(i.sousType) + '</small></td><td>' + esc(i.cat) + '</td><td>' + esc(i.marque) +
      '</td><td class="num">' + i.qte + '</td><td>' + esc(DB.nomSalle(i.salleId)) + '</td><td>' + tamponEtat(i.etat) + '</td><td>' + jourFR(i.date) + '</td><td class="actions">' + actions + '</td></tr>';
  }).join('');
}

function lignesMouvements() {
  const l = DB.data.mouvements.slice().sort((a, b) => b.date.localeCompare(a.date));
  if (!l.length) return '<tr><td colspan="7" class="vide">Aucun mouvement enregistré.</td></tr>';
  return l.map(m => {
    const it = DB.item(m.itemId);
    return '<tr><td>' + dateHeureFR(m.date) + '</td><td class="mono">' + (it ? esc(it.inv) : '—') + '</td><td>' + (it ? esc(it.designation) : 'Équipement supprimé') + '</td><td class="num">' + m.qte +
      '</td><td>' + esc(DB.nomSalle(m.de)) + ' → <b>' + esc(DB.nomSalle(m.vers)) + '</b></td><td>' + esc(m.motif) + '<small>par ' + esc(DB.nomUser(m.userId)) + '</small></td>' +
      '<td class="actions"><button class="lien" data-act="bonMouvement" data-id="' + m.id + '">Bon</button></td></tr>';
  }).join('');
}

Vues.inventaire = function () {
  const f = Etat.inv;
  const onglets = '<nav class="onglets"><button data-act="ongletInv" data-v="registre" class="' + (f.onglet === 'registre' ? 'actif' : '') + '">Registre du matériel</button>' +
    '<button data-act="ongletInv" data-v="mouvements" class="' + (f.onglet === 'mouvements' ? 'actif' : '') + '">Mouvements entre salles</button></nav>';
  let corps;
  if (f.onglet === 'registre') {
    corps = '<div class="filtres">' +
      '<label>Recherche<input type="search" name="q" data-filtre="inv" value="' + esc(f.q) + '" placeholder="N°, désignation, marque…"></label>' +
      '<label>Catégorie<select name="cat" data-filtre="inv">' + optionsListe(CATS, f.cat, 'Toutes') + '</select></label>' +
      '<label>Emplacement<select name="salle" data-filtre="inv">' + optionsSalles(f.salle, true) + '</select></label>' +
      '<label>État<select name="etat" data-filtre="inv">' + optionsListe(ETATS, f.etat, 'Tous') + '</select></label></div>' +
      '<div class="tableau-cadre"><table class="registre"><thead><tr><th>N° inventaire</th><th>Désignation</th><th>Catégorie</th><th>Marque</th><th class="num">Qté</th><th>Emplacement</th><th>État</th><th>Acquis le</th><th></th></tr></thead>' +
      '<tbody id="liste">' + lignesInventaire() + '</tbody></table></div>';
  } else {
    corps = '<div class="tableau-cadre"><table class="registre"><thead><tr><th>Date</th><th>N° inventaire</th><th>Désignation</th><th class="num">Qté</th><th>Trajet</th><th>Motif</th><th></th></tr></thead><tbody>' + lignesMouvements() + '</tbody></table></div>';
  }
  return enTete('Cahier d\'inventaire', 'Inventaire du matériel',
    estGestionnaire() ? '<button class="btn" data-act="nouvelItem">Ajouter un équipement</button>' : '') + onglets + corps;
};

/* ==========================================================
   INCIDENTS
   ========================================================== */
function lignesIncidents() {
  const f = Etat.inc, q = f.q.trim().toLowerCase();
  const liste = DB.data.incidents
    .filter(i => aLeRole('admin', 'resp', 'form') || i.auteur === Etat.user.id)
    .filter(i => (!f.statut || i.statut === f.statut) && (!q || (i.ref + ' ' + i.titre + ' ' + i.lieu).toLowerCase().includes(q)))
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!liste.length) return '<tr><td colspan="7" class="vide">Aucun incident.</td></tr>';
  return liste.map(i => '<tr class="cliquable" data-act="voirIncident" data-id="' + i.id + '"><td class="mono">' + i.ref + '</td><td>' + jourFR(i.date) + '</td><td><b>' + esc(i.titre) + '</b>' +
    (i.auto ? '<small>Détecté automatiquement</small>' : '') + '</td><td>' + esc(i.lieu) + '</td><td>' + tamponUrgence(i.urgence) + '</td><td>' + tamponStatut(i.statut) + '</td><td>' + (i.assigne ? esc(DB.nomUser(i.assigne)) : '<span class="gris">Non assigné</span>') + '</td></tr>').join('');
}

Vues.incidents = function () {
  const f = Etat.inc;
  return enTete('Atelier de réparation', 'Réparations & incidents', '<button class="btn" data-act="nouvelIncident">Déclarer un problème</button>') +
    '<div class="filtres"><label>Recherche<input type="search" name="q" data-filtre="inc" value="' + esc(f.q) + '" placeholder="Référence, objet, lieu…"></label>' +
    '<label>Statut<select name="statut" data-filtre="inc">' + optionsListe(STATUTS_INC, f.statut, 'Tous') + '</select></label></div>' +
    '<div class="tableau-cadre"><table class="registre"><thead><tr><th>Réf.</th><th>Date</th><th>Objet</th><th>Lieu</th><th>Urgence</th><th>Statut</th><th>Technicien</th></tr></thead><tbody id="liste">' + lignesIncidents() + '</tbody></table></div>';
};

/* Contenu de la fenêtre de détail d'un incident */
function detailIncident(inc) {
  const it = inc.itemId ? DB.item(inc.itemId) : null;
  const gest = estGestionnaire();
  let h = '<div class="fiche"><dl>' +
    '<dt>Référence</dt><dd class="mono">' + inc.ref + '</dd>' +
    '<dt>Déclaré le</dt><dd>' + dateHeureFR(inc.date) + ' par ' + esc(DB.nomUser(inc.auteur)) + '</dd>' +
    '<dt>Lieu</dt><dd>' + esc(inc.lieu) + '</dd>' +
    '<dt>Équipement</dt><dd>' + (it ? esc(it.inv + ' — ' + it.designation) + ' ' + tamponEtat(it.etat) : '<span class="gris">Non inventorié</span>') + '</dd>' +
    '<dt>Urgence</dt><dd>' + tamponUrgence(inc.urgence) + '</dd>' +
    '<dt>Statut</dt><dd>' + tamponStatut(inc.statut) + '</dd>' +
    '<dt>Technicien</dt><dd>' + (inc.assigne ? esc(DB.nomUser(inc.assigne)) : 'Non assigné') + '</dd>' +
    '</dl><p class="desc">' + esc(inc.desc) + '</p></div>';

  if (inc.suspects && inc.suspects.length) {
    h += '<div class="alerte"><h3>Qui avait ce poste ? (3 dernières sessions)</h3><table class="registre compact"><thead><tr><th>Stagiaire</th><th>Groupe</th><th>CEF</th><th>Entrée</th><th>Sortie</th></tr></thead><tbody>' +
      inc.suspects.map(s => '<tr><td>' + esc(s.nom) + '</td><td>' + esc(s.groupe) + '</td><td class="mono">' + esc(s.cef) + '</td><td>' + dateHeureFR(s.entree) + '</td><td>' + dateHeureFR(s.sortie) + '</td></tr>').join('') +
      '</tbody></table></div>';
  }

  h += '<h3 class="sous-titre">Historique</h3><ul class="histo-liste">' +
    inc.hist.map(x => '<li><time>' + dateHeureFR(x.date) + '</time> <b>' + esc(DB.nomUser(x.user)) + '</b> — ' + esc(x.txt) + '</li>').join('') + '</ul>';

  h += '<form data-form="commentaire" data-id="' + inc.id + '" class="ligne-form"><input name="txt" placeholder="Ajouter un commentaire…" required><button class="btn secondaire">Ajouter</button></form>';

  if (gest) {
    const techs = DB.data.users.filter(u => (u.role === 'resp' || u.role === 'admin') && u.actif);
    h += '<div class="barre-actions">' +
      '<form data-form="assigner" data-id="' + inc.id + '" class="ligne-form"><select name="tech"><option value="">Choisir un technicien</option>' +
      techs.map(u => '<option value="' + u.id + '"' + (inc.assigne === u.id ? ' selected' : '') + '>' + esc(u.nom) + '</option>').join('') + '</select><button class="btn secondaire">Assigner</button></form>' +
      '<div class="boutons">' +
      (inc.statut === 'Ouvert' ? '<button class="btn" data-act="statutInc" data-id="' + inc.id + '" data-v="En cours">Prendre en charge</button>' : '') +
      (inc.statut !== 'Résolu' ? '<button class="btn vert" data-act="statutInc" data-id="' + inc.id + '" data-v="Résolu">Marquer comme résolu</button>' : '<button class="btn secondaire" data-act="statutInc" data-id="' + inc.id + '" data-v="Ouvert">Rouvrir</button>') +
      '</div></div>';
  }
  h += '<div class="boutons fin"><button class="btn secondaire" data-act="bonReparation" data-id="' + inc.id + '">Bon de réparation (imprimer)</button></div>';
  return h;
}

/* ==========================================================
   SALLES & REGISTRE D'UTILISATION
   ========================================================== */
function sessionOuvertePoste(salleId, poste) {
  return DB.data.sessions.find(s => s.salleId === salleId && s.poste === poste && !s.sortie);
}
function incidentOuvertPoste(salleId, poste) {
  return DB.data.incidents.find(i => i.salleId === salleId && i.poste === poste && i.statut !== 'Résolu');
}
function resumeComposants(c, ref) {
  if (!c) return '<span class="gris">—</span>';
  const manq = COMPOSANTS.filter(n => !c[n]);
  return manq.length ? '<span class="tampon ouvert" title="Manquant : ' + esc(manq.join(', ')) + '">' + (COMPOSANTS.length - manq.length) + '/' + COMPOSANTS.length + '</span>' :
    '<span class="tampon bon">' + COMPOSANTS.length + '/' + COMPOSANTS.length + '</span>';
}

function lignesRegistre() {
  const f = Etat.salle, q = f.q.trim().toLowerCase();
  const liste = DB.data.sessions
    .filter(s => s.salleId === f.id && (!f.date || s.entree.slice(0, 10) === f.date) &&
      (!q || (s.nom + ' ' + s.cef + ' ' + s.groupe + ' P' + s.poste).toLowerCase().includes(q)))
    .sort((a, b) => b.entree.localeCompare(a.entree));
  if (!liste.length) return '<tr><td colspan="9" class="vide">Aucune session pour ces critères.</td></tr>';
  return liste.map(s => {
    const anomalie = (s.compEntree && COMPOSANTS.some(n => !s.compEntree[n])) || (s.compSortie && COMPOSANTS.some(n => !s.compSortie[n]));
    return '<tr' + (anomalie ? ' class="anomalie"' : '') + '><td>' + jourFR(s.entree) + '</td><td class="mono">P' + esc(s.poste) + '</td><td><b>' + esc(s.nom) + '</b></td><td>' + esc(s.groupe) + '</td><td class="mono">' + esc(s.cef) + '</td><td>' + heureFR(s.entree) +
      '</td><td>' + (s.sortie ? heureFR(s.sortie) : tampon('En cours', 'encours')) + '</td><td>' + resumeComposants(s.compEntree) + '</td><td>' + (s.sortie ? resumeComposants(s.compSortie) : '<span class="gris">—</span>') + '</td></tr>';
  }).join('');
}

function planSalle(salle) {
  let h = '<div class="plan">';
  for (let n = 1; n <= salle.nbPostes; n++) {
    const p = String(n).padStart(2, '0');
    const sess = sessionOuvertePoste(salle.id, p), inc = incidentOuvertPoste(salle.id, p);
    h += '<button class="poste ' + (sess ? 'occupe' : 'libre') + (inc ? ' signale' : '') + '" data-act="clicPoste" data-salle="' + salle.id + '" data-poste="' + p + '">' +
      '<b>P' + p + '</b><span>' + (sess ? esc(sess.nom.split(' ')[0]) : 'libre') + '</span>' + (inc ? '<em>signalé</em>' : '') + '</button>';
  }
  return h + '</div>';
}

Vues.salles = function () {
  const infos = DB.data.salles.filter(s => s.type === 'info');
  if (!infos.find(s => s.id === Etat.salle.id)) Etat.salle.id = infos[0].id;
  const salle = DB.salle(Etat.salle.id);
  const libres = salle.nbPostes - DB.data.sessions.filter(s => s.salleId === salle.id && !s.sortie).length;
  return enTete('Contrôle d\'accès au matériel', 'Salles informatiques & registre',
    '<button class="btn secondaire" data-act="imprimerRegistre">Imprimer le registre</button>') +
    '<nav class="onglets">' + infos.map(s => '<button data-act="choisirSalle" data-id="' + s.id + '" class="' + (s.id === salle.id ? 'actif' : '') + '">' + esc(s.nom) + '</button>').join('') + '</nav>' +
    '<section class="bloc"><h2>Plan de la salle <small>' + salle.nbPostes + ' postes · ' + libres + ' libres · cliquer sur un poste pour ouvrir ou clôturer une session</small></h2>' + planSalle(salle) + '</section>' +
    '<section class="bloc"><h2>Registre d\'utilisation</h2>' +
    '<div class="filtres"><label>Date<input type="date" name="date" data-filtre="reg" value="' + esc(Etat.salle.date) + '"></label>' +
    '<label>Stagiaire / CEF / poste<input type="search" name="q" data-filtre="reg" value="' + esc(Etat.salle.q) + '" placeholder="Nom, CEF, groupe…"></label></div>' +
    '<div class="tableau-cadre"><table class="registre"><thead><tr><th>Date</th><th>Poste</th><th>Nom et prénom</th><th>Groupe</th><th>CEF</th><th>Entrée</th><th>Sortie</th><th>Contrôle entrée</th><th>Contrôle sortie</th></tr></thead><tbody id="liste">' + lignesRegistre() + '</tbody></table></div></section>';
};

/* ==========================================================
   FOURNITURES & ACHATS
   ========================================================== */
Vues.fournitures = function () {
  const d = DB.data;
  const lignes = d.fournitures.map(f => '<tr><td><b>' + esc(f.nom) + '</b></td><td>' + esc(f.unite) + '</td><td class="num"><b>' + f.stock + '</b></td><td class="num">' + f.seuil + '</td><td>' +
    (f.stock < f.seuil ? tampon('Sous le seuil', 'ouvert') : tampon('Suffisant', 'bon')) + '</td><td class="actions">' +
    '<button class="lien" data-act="mvtStock" data-id="' + f.id + '" data-v="Entrée">Entrée</button><button class="lien" data-act="mvtStock" data-id="' + f.id + '" data-v="Sortie">Sortie</button>' +
    '<button class="lien" data-act="modifierFourn" data-id="' + f.id + '">Modifier</button></td></tr>').join('');
  const mv = d.mvtStock.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map(m => {
    const f = d.fournitures.find(x => x.id === m.fournId);
    return '<tr><td>' + dateHeureFR(m.date) + '</td><td>' + (f ? esc(f.nom) : '—') + '</td><td>' + tampon(m.type, m.type === 'Entrée' ? 'bon' : 'reparer') + '</td><td class="num">' + m.qte + '</td><td>' + esc(m.note) + '</td></tr>';
  }).join('');
  const bes = d.besoins.map(b => '<tr><td><b>' + esc(b.designation) + '</b></td><td class="num">' + b.qte + '</td><td>' + esc(DB.nomSalle(b.salleId)) + '</td><td>' + esc(b.motif) + '</td><td>' + jourFR(b.date) + '</td><td>' + tampon(b.statut, b.statut === 'Reçu' ? 'bon' : (b.statut === 'Validé' ? 'encours' : 'reparer')) +
    '</td><td class="actions"><button class="lien" data-act="statutBesoin" data-id="' + b.id + '">Changer statut</button><button class="lien danger" data-act="supprBesoin" data-id="' + b.id + '">Supprimer</button></td></tr>').join('');
  return enTete('Magasin', 'Fournitures & achats',
    '<button class="btn" data-act="nouvelleFourn">Nouvel article</button><button class="btn secondaire" data-act="demandeAchat">Générer la demande d\'achat</button>') +
    '<section class="bloc"><h2>Stock de fournitures</h2><div class="tableau-cadre"><table class="registre"><thead><tr><th>Article</th><th>Unité</th><th class="num">Stock</th><th class="num">Seuil d\'alerte</th><th>Situation</th><th></th></tr></thead><tbody>' + lignes + '</tbody></table></div></section>' +
    '<section class="bloc"><h2>Équipements manquants (besoins exprimés) <button class="btn petit" data-act="nouveauBesoin">Exprimer un besoin</button></h2><div class="tableau-cadre"><table class="registre"><thead><tr><th>Équipement</th><th class="num">Qté</th><th>Lieu</th><th>Motif</th><th>Date</th><th>Statut</th><th></th></tr></thead><tbody>' +
    (bes || '<tr><td colspan="7" class="vide">Aucun besoin enregistré.</td></tr>') + '</tbody></table></div></section>' +
    '<section class="bloc"><h2>Derniers mouvements de stock</h2><div class="tableau-cadre"><table class="registre"><thead><tr><th>Date</th><th>Article</th><th>Type</th><th class="num">Qté</th><th>Note</th></tr></thead><tbody>' + mv + '</tbody></table></div></section>';
};

/* ==========================================================
   UTILISATEURS
   ========================================================== */
Vues.utilisateurs = function () {
  const l = DB.data.users.map(u => '<tr><td class="mono">' + esc(u.login) + '</td><td><b>' + esc(u.nom) + '</b></td><td>' + esc(ROLES[u.role]) + '</td><td>' + (u.groupe ? esc(u.groupe) + ' · ' + esc(u.cef || '') : '<span class="gris">—</span>') + '</td><td>' +
    (u.actif ? tampon('Actif', 'bon') : tampon('Désactivé', 'hs')) + '</td><td class="actions"><button class="lien" data-act="modifierUser" data-id="' + u.id + '">Modifier</button>' +
    (u.id !== Etat.user.id ? '<button class="lien" data-act="basculerUser" data-id="' + u.id + '">' + (u.actif ? 'Désactiver' : 'Activer') + '</button>' : '') + '</td></tr>').join('');
  return enTete('Administration', 'Utilisateurs & données', '<button class="btn" data-act="nouvelUser">Créer un compte</button>') +
    '<section class="bloc"><h2>Comptes</h2><div class="tableau-cadre"><table class="registre"><thead><tr><th>Identifiant</th><th>Nom</th><th>Rôle</th><th>Groupe · CEF</th><th>État</th><th></th></tr></thead><tbody>' + l + '</tbody></table></div></section>' +
    '<div class="deux-col"><section class="bloc"><h2>Exporter en CSV (Excel)</h2><p>Fichiers lisibles dans Excel (séparateur « ; »).</p><div class="boutons">' +
    '<button class="btn secondaire" data-act="exportCSV" data-v="inventaire">Inventaire</button><button class="btn secondaire" data-act="exportCSV" data-v="incidents">Incidents</button><button class="btn secondaire" data-act="exportCSV" data-v="sessions">Sessions en salle</button></div></section>' +
    '<section class="bloc"><h2>Sauvegarde des données</h2><p>Les données sont stockées dans ce navigateur. Exportez-les pour les conserver ou les copier sur un autre poste.</p><div class="boutons">' +
    '<button class="btn secondaire" data-act="exportJSON">Exporter (JSON)</button><label class="btn secondaire fichier">Importer (JSON)<input type="file" accept=".json,application/json" data-act-change="importJSON" hidden></label>' +
    '<button class="btn danger" data-act="reinitDemo">Réinitialiser la démo</button></div></section></div>';
};

/* ==========================================================
   ESPACE STAGIAIRE
   ========================================================== */
function postesLibresHtml(salleId) {
  const salle = DB.salle(salleId); let h = '';
  for (let n = 1; n <= salle.nbPostes; n++) { const c = String(n).padStart(2, '0'); if (!sessionOuvertePoste(salleId, c)) h += '<option>' + c + '</option>'; }
  return h || '<option value="">Aucun poste libre</option>';
}
Vues.espace = function () {
  const u = Etat.user, d = DB.data;
  const ma = d.sessions.find(s => !s.sortie && s.userId === u.id);
  const mes = d.incidents.filter(i => i.auteur === u.id).sort((a, b) => b.date.localeCompare(a.date));
  const hist = d.sessions.filter(s => s.userId === u.id || (s.cef && s.cef === u.cef)).sort((a, b) => b.entree.localeCompare(a.entree)).slice(0, 6);
  let bloc;
  if (ma) {
    bloc = '<div class="session-active"><p class="surtitre">Session en cours</p><p class="gros">' + esc(DB.nomSalle(ma.salleId)) + ' · Poste ' + esc(ma.poste) + '</p><p>Entrée à ' + heureFR(ma.entree) + '. Avant de partir, vérifiez que tous les composants sont présents.</p>' +
      '<button class="btn" data-act="fermerSession" data-id="' + ma.id + '">Clôturer ma session</button></div>';
  } else {
    bloc = '<p>Vous n\'avez pas de session ouverte. Choisissez une salle et un poste libre.</p><form data-form="sessionStagiaire" class="form-grille"><label>Salle<select name="salleId" data-change="majPostes">' + optionsSalles('', false, 'info') + '</select></label><label>Poste libre<select name="poste">' + postesLibresHtml(DB.data.salles.find(x => x.type === 'info').id) + '</select></label><div class="large">' + casesComposants('comp') + '</div><div class="boutons fin"><button class="btn">Ouvrir une session</button></div></form>';
  }
  return enTete('Bonjour ' + u.nom.split(' ')[0], 'Mon espace stagiaire', '<button class="btn" data-act="nouvelIncident">Déclarer un problème</button>') +
    '<div class="deux-col"><section class="bloc"><h2>Mon poste en salle informatique</h2>' + bloc + '</section>' +
    '<section class="bloc"><h2>Mes demandes</h2>' + (mes.length ? '<div class="tableau-cadre"><table class="registre"><thead><tr><th>Réf.</th><th>Objet</th><th>Statut</th></tr></thead><tbody>' +
      mes.map(i => '<tr class="cliquable" data-act="voirIncident" data-id="' + i.id + '"><td class="mono">' + i.ref + '</td><td>' + esc(i.titre) + '<small>' + esc(i.lieu) + '</small></td><td>' + tamponStatut(i.statut) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="vide">Vous n\'avez encore déclaré aucun problème.</p>') + '</section></div>' +
    '<section class="bloc"><h2>Mes dernières sessions</h2>' + (hist.length ? '<div class="tableau-cadre"><table class="registre"><thead><tr><th>Date</th><th>Poste</th><th>Horaire</th></tr></thead><tbody>' +
      hist.map(s => '<tr><td>' + jourFR(s.entree) + '</td><td>' + esc(DB.nomSalle(s.salleId)) + ' · P' + esc(s.poste) + '</td><td>' + heureFR(s.entree) + ' – ' + (s.sortie ? heureFR(s.sortie) : 'en cours') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="vide">Pas encore de session.</p>') + '</section>';
};
