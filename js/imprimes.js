/* ==========================================================
   imprimes.js — Documents administratifs prêts à imprimer (A4)
   ========================================================== */

const DOCS = [
  ['inventaire', 'État d\'inventaire par salle'],
  ['registre', 'Registre d\'utilisation d\'une salle'],
  ['mouvement', 'Bon de sortie / entrée de matériel'],
  ['reparation', 'Bon de réparation'],
  ['achat', 'Demande d\'achat / besoins'],
  ['incidents', 'Liste des incidents']
];

function enteteDoc(titre, ref) {
  return '<header class="doc-ent"><div class="doc-ent-g"><b>ROYAUME DU MAROC</b><br>OFPPT — Office de la Formation Professionnelle<br>et de la Promotion du Travail<br>Établissement de formation · Filière Développement Digital</div>' +
    '<div class="doc-ent-d">Réf. : <b>' + esc(ref) + '</b><br>Date : ' + jourFR(aujourdhui()) + '<br>Établi par : ' + esc(Etat.user.nom) + '</div></header>' +
    '<h2 class="doc-titre">' + esc(titre) + '</h2>';
}
function signatures(noms) {
  return '<div class="signatures">' + noms.map(n => '<div><b>' + esc(n) + '</b><span>Nom, date et signature</span></div>').join('') + '</div>';
}
function refDoc(prefixe) { return prefixe + '/' + aujourdhui().replace(/-/g, '') ; }

/* --- Les 6 modèles de documents --- */
const GenerateursDoc = {

  inventaire(p) {
    const salle = DB.salle(p.salleId);
    const items = DB.data.items.filter(i => i.salleId === p.salleId);
    const total = items.reduce((s, i) => s + Number(i.qte), 0);
    return enteteDoc('État d\'inventaire — ' + salle.nom, refDoc('INV')) +
      '<p>Département : <b>' + esc(salle.dept) + '</b> — Total d\'articles : <b>' + total + '</b></p>' +
      '<table class="doc-table"><thead><tr><th>N°</th><th>N° inventaire</th><th>Désignation</th><th>Marque</th><th>Qté</th><th>État</th><th>Observations</th></tr></thead><tbody>' +
      (items.map((i, n) => '<tr><td>' + (n + 1) + '</td><td>' + esc(i.inv) + '</td><td>' + esc(i.designation) + '</td><td>' + esc(i.marque) + '</td><td class="c">' + i.qte + '</td><td>' + esc(i.etat) + '</td><td></td></tr>').join('') ||
        '<tr><td colspan="7" class="c">Aucun équipement enregistré dans cette salle.</td></tr>') + '</tbody></table>' +
      signatures(['Le responsable de la salle', 'Le magasinier', 'Le directeur de l\'établissement']);
  },

  registre(p) {
    const salle = DB.salle(p.salleId);
    const date = p.date || aujourdhui();
    const l = DB.data.sessions.filter(s => s.salleId === p.salleId && s.entree.slice(0, 10) === date).sort((a, b) => a.entree.localeCompare(b.entree));
    const coche = c => c ? (COMPOSANTS.every(n => c[n]) ? 'Complet' : 'Manque : ' + COMPOSANTS.filter(n => !c[n]).join(', ')) : '';
    return enteteDoc('Registre d\'utilisation — ' + salle.nom, refDoc('REG')) +
      '<p>Journée du : <b>' + jourFR(date) + '</b></p>' +
      '<table class="doc-table"><thead><tr><th>Poste</th><th>Nom et prénom</th><th>Groupe</th><th>CEF</th><th>Entrée</th><th>Sortie</th><th>Contrôle à l\'entrée</th><th>Contrôle à la sortie</th></tr></thead><tbody>' +
      (l.map(s => '<tr><td class="c">P' + esc(s.poste) + '</td><td>' + esc(s.nom) + '</td><td>' + esc(s.groupe) + '</td><td>' + esc(s.cef) + '</td><td class="c">' + heureFR(s.entree) + '</td><td class="c">' + heureFR(s.sortie) + '</td><td>' + coche(s.compEntree) + '</td><td>' + coche(s.compSortie) + '</td></tr>').join('') ||
        '<tr><td colspan="8" class="c">Aucune session enregistrée ce jour.</td></tr>') + '</tbody></table>' +
      '<p class="petit">Chaque stagiaire est responsable du poste utilisé pendant sa session. Tout composant manquant à la sortie est signalé au responsable.</p>' +
      signatures(['Le formateur', 'Le responsable de la salle']);
  },

  mouvement(p) {
    const m = DB.data.mouvements.find(x => x.id === p.mvtId);
    if (!m) return enteteDoc('Bon de sortie / entrée de matériel', refDoc('BSE')) + '<p>Choisissez un mouvement dans la liste de gauche (les mouvements sont créés depuis l\'Inventaire, bouton « Déplacer »).</p>';
    const it = DB.item(m.itemId) || { inv: '—', designation: 'Équipement supprimé', marque: '' };
    return enteteDoc('Bon de sortie / entrée de matériel', 'BSE/' + m.date.slice(0, 10).replace(/-/g, '') + '-' + m.id.slice(-3).toUpperCase()) +
      '<table class="doc-table cle"><tbody><tr><th>Date du mouvement</th><td>' + dateHeureFR(m.date) + '</td></tr>' +
      '<tr><th>Sortie de (origine)</th><td>' + esc(DB.nomSalle(m.de)) + '</td></tr><tr><th>Entrée à (destination)</th><td>' + esc(DB.nomSalle(m.vers)) + '</td></tr>' +
      '<tr><th>Motif</th><td>' + esc(m.motif) + '</td></tr></tbody></table>' +
      '<table class="doc-table"><thead><tr><th>N° inventaire</th><th>Désignation</th><th>Marque</th><th>Quantité</th></tr></thead><tbody><tr><td>' + esc(it.inv) + '</td><td>' + esc(it.designation) + '</td><td>' + esc(it.marque) + '</td><td class="c">' + m.qte + '</td></tr></tbody></table>' +
      signatures(['Le magasinier (sortie)', 'Le réceptionnaire (entrée)', 'Visa de l\'administration']);
  },

  reparation(p) {
    const inc = DB.data.incidents.find(x => x.id === p.incId);
    if (!inc) return enteteDoc('Bon de réparation', refDoc('BRP')) + '<p>Choisissez un incident dans la liste de gauche.</p>';
    const it = inc.itemId ? DB.item(inc.itemId) : null;
    return enteteDoc('Bon de réparation', 'BRP/' + inc.ref) +
      '<table class="doc-table cle"><tbody>' +
      '<tr><th>Incident</th><td>' + inc.ref + ' — ' + esc(inc.titre) + '</td></tr>' +
      '<tr><th>Déclaré le</th><td>' + dateHeureFR(inc.date) + ' par ' + esc(DB.nomUser(inc.auteur)) + '</td></tr>' +
      '<tr><th>Lieu</th><td>' + esc(inc.lieu) + '</td></tr>' +
      '<tr><th>Équipement</th><td>' + (it ? esc(it.inv + ' — ' + it.designation + ' (' + it.marque + ')') : 'Non inventorié') + '</td></tr>' +
      '<tr><th>Urgence</th><td>' + esc(inc.urgence) + '</td></tr>' +
      '<tr><th>Description de la panne</th><td>' + esc(inc.desc) + '</td></tr>' +
      '<tr><th>Technicien</th><td>' + (inc.assigne ? esc(DB.nomUser(inc.assigne)) : '&nbsp;') + '</td></tr></tbody></table>' +
      '<h3 class="doc-sous">Travaux effectués</h3><div class="cadre-vide"></div>' +
      '<h3 class="doc-sous">Pièces remplacées / coût estimé</h3><div class="cadre-vide petit-cadre"></div>' +
      '<p>Date de fin de réparation : ......... / ......... / ...............  &nbsp; Matériel remis en service : &#9744; Oui &nbsp; &#9744; Non</p>' +
      signatures(['Le technicien', 'Le demandeur', 'Le responsable']);
  },

  achat() {
    const d = DB.data;
    const sous = d.fournitures.filter(f => f.stock < f.seuil);
    const bes = d.besoins.filter(b => b.statut !== 'Reçu');
    let n = 0;
    const lignesF = sous.map(f => '<tr><td>' + (++n) + '</td><td>' + esc(f.nom) + '</td><td class="c">' + Math.max(f.seuil * 2 - f.stock, 1) + '</td><td>Stock : ' + f.stock + ' / seuil : ' + f.seuil + '</td></tr>').join('');
    const lignesB = bes.map(b => '<tr><td>' + (++n) + '</td><td>' + esc(b.designation) + ' <small>(' + esc(DB.nomSalle(b.salleId)) + ')</small></td><td class="c">' + b.qte + '</td><td>' + esc(b.motif) + '</td></tr>').join('');
    return enteteDoc('Demande d\'achat — fournitures et équipements manquants', refDoc('DA')) +
      '<p>Objet : réapprovisionnement des fournitures sous le seuil d\'alerte et acquisition des équipements manquants.</p>' +
      '<table class="doc-table"><thead><tr><th>N°</th><th>Désignation</th><th>Qté demandée</th><th>Justification</th></tr></thead><tbody>' +
      ((lignesF + lignesB) || '<tr><td colspan="4" class="c">Aucun besoin à signaler.</td></tr>') + '</tbody></table>' +
      signatures(['Le magasinier', 'Le chef de département', 'Le directeur de l\'établissement']);
  },

  incidents(p) {
    const l = DB.data.incidents.filter(i => !p.statutInc || i.statut === p.statutInc).sort((a, b) => b.date.localeCompare(a.date));
    return enteteDoc('Liste des incidents' + (p.statutInc ? ' — ' + p.statutInc : ''), refDoc('LST')) +
      '<table class="doc-table"><thead><tr><th>Réf.</th><th>Date</th><th>Objet</th><th>Lieu</th><th>Urgence</th><th>Statut</th><th>Technicien</th></tr></thead><tbody>' +
      (l.map(i => '<tr><td>' + i.ref + '</td><td>' + jourFR(i.date) + '</td><td>' + esc(i.titre) + '</td><td>' + esc(i.lieu) + '</td><td>' + esc(i.urgence) + '</td><td>' + esc(i.statut) + '</td><td>' + (i.assigne ? esc(DB.nomUser(i.assigne)) : '') + '</td></tr>').join('') ||
        '<tr><td colspan="7" class="c">Aucun incident.</td></tr>') + '</tbody></table>' +
      signatures(['Le responsable du matériel', 'Le directeur de l\'établissement']);
  }
};

/* --- Page « Imprimés » : choix du document à gauche, aperçu à droite --- */
Vues.imprimes = function () {
  const p = Etat.imp;
  if (!p.date) p.date = aujourdhui();
  let params = '';
  if (p.doc === 'inventaire') params = '<label>Salle<select name="salleId" data-filtre="imp">' + optionsSalles(p.salleId) + '</select></label>';
  if (p.doc === 'registre') params = '<label>Salle informatique<select name="salleId" data-filtre="imp">' + optionsSalles(p.salleId, false, 'info') + '</select></label><label>Date<input type="date" name="date" data-filtre="imp" value="' + p.date + '"></label>';
  if (p.doc === 'mouvement') {
    params = '<label>Mouvement<select name="mvtId" data-filtre="imp"><option value="">— Choisir —</option>' +
      DB.data.mouvements.map(m => { const it = DB.item(m.itemId); return '<option value="' + m.id + '"' + (p.mvtId === m.id ? ' selected' : '') + '>' + jourFR(m.date) + ' — ' + esc(it ? it.designation : '?') + '</option>'; }).join('') + '</select></label>';
  }
  if (p.doc === 'reparation') {
    params = '<label>Incident<select name="incId" data-filtre="imp"><option value="">— Choisir —</option>' +
      DB.data.incidents.map(i => '<option value="' + i.id + '"' + (p.incId === i.id ? ' selected' : '') + '>' + i.ref + ' — ' + esc(i.titre) + '</option>').join('') + '</select></label>';
  }
  if (p.doc === 'incidents') params = '<label>Statut<select name="statutInc" data-filtre="imp">' + optionsListe(STATUTS_INC, p.statutInc, 'Tous') + '</select></label>';

  return enTete('Documents administratifs', 'Imprimés', '<button class="btn" data-act="imprimer">Imprimer</button>') +
    '<div class="imprime-layout"><aside class="imprime-form no-print"><h2>Document</h2><ul class="choix-doc">' +
    DOCS.map(d => '<li><button data-act="choixDoc" data-v="' + d[0] + '" class="' + (p.doc === d[0] ? 'actif' : '') + '">' + d[1] + '</button></li>').join('') + '</ul>' +
    (params ? '<h2>Paramètres</h2><div class="filtres colonne">' + params + '</div>' : '') +
    '<p class="aide">Astuce : dans la fenêtre d\'impression, choisissez « Enregistrer en PDF » pour obtenir un fichier.</p></aside>' +
    '<div class="feuille-zone"><article class="feuille">' + GenerateursDoc[p.doc](p) + '</article></div></div>';
};
