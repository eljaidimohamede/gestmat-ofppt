/* ==========================================================
   app.js — Démarrage, navigation, formulaires et actions
   ========================================================== */

const Actes = {};      // actions déclenchées par un clic  (data-act)
const Formulaires = {}; // traitement des formulaires        (data-form)
const Changes = {};    // réactions à un changement de liste (data-change)

/* ---------- Navigation et affichage ---------- */
function aller(route) {
  Etat.route = route;
  render();
  window.scrollTo(0, 0);
}

function render() {
  if (!Etat.user) { afficherLogin(); return; }
  $('#login').hidden = true;
  $('#app').hidden = false;
  const menus = MENUS[Etat.user.role];
  if (!menus.includes(Etat.route)) Etat.route = menus[0];
  $('#nav').innerHTML = menus.map(m =>
    '<button data-route="' + m + '" class="' + (m === Etat.route ? 'actif' : '') + '">' + icone(LIBELLES_MENU[m][1]) + '<span>' + LIBELLES_MENU[m][0] + '</span></button>').join('');
  $('#menu-user').innerHTML = '<div class="qui"><b>' + esc(Etat.user.nom) + '</b><span>' + esc(ROLES[Etat.user.role]) + '</span></div>' +
    '<button class="lien-clair" data-act="deconnexion">' + icone('sortir') + 'Déconnexion</button>';
  $('#contenu').innerHTML = Vues[Etat.route]();
}

function afficherLogin() {
  $('#app').hidden = true;
  $('#login').hidden = false;
}

function seConnecter(login, mdp) {
  const u = DB.data.users.find(x => x.login === login.trim() && x.mdp === mdp);
  if (!u) return 'Identifiant ou mot de passe incorrect.';
  if (!u.actif) return 'Ce compte est désactivé. Contactez l\'administrateur.';
  Etat.user = u;
  try { sessionStorage.setItem('gestmat_user', u.id); } catch (e) { /* ignoré */ }
  Etat.route = MENUS[u.role][0];
  return null;
}

/* ---------- Petits assistants de formulaire ---------- */
function champ(label, html, large) { return '<label class="' + (large ? 'large' : '') + '">' + label + html + '</label>'; }
function selectSimple(name, liste, sel, extra) {
  return '<select name="' + name + '" ' + (extra || '') + '>' + liste.map(v => '<option' + (v === sel ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select>';
}
function selectSalle(name, sel, type, extra) {
  return '<select name="' + name + '" ' + (extra || '') + '>' + optionsSalles(sel, false, type) + '</select>';
}
function casesComposants(nom, coches) {
  return '<fieldset class="composants"><legend>Composants présents</legend>' + COMPOSANTS.map(c =>
    '<label class="case"><input type="checkbox" name="' + nom + '" value="' + esc(c) + '"' + (!coches || coches[c] ? ' checked' : '') + '> ' + esc(c) + '</label>').join('') + '</fieldset>';
}
function lireComposants(fd, nom) {
  const presents = fd.getAll(nom);
  const o = {}; COMPOSANTS.forEach(c => { o[c] = presents.includes(c); });
  return o;
}
function boutonsForm(texte) {
  return '<div class="boutons fin"><button type="button" class="btn secondaire" data-act="fermer">Annuler</button><button class="btn">' + (texte || 'Enregistrer') + '</button></div>';
}
function posteTexte(v) { v = String(v || '').trim().replace(/^p/i, ''); return v ? v.padStart(2, '0') : ''; }

/* ---------- Incidents ---------- */
function ajouterIncident(o) {
  const salle = o.salleId ? DB.salle(o.salleId) : null;
  const lieu = o.lieu || ((salle ? salle.nom : 'Lieu non précisé') + (o.poste ? ' — Poste ' + o.poste : ''));
  const inc = {
    id: DB.id('n'), ref: DB.nouvelleRefIncident(), itemId: o.itemId || null, lieu: lieu, salleId: o.salleId || null, poste: o.poste || null,
    titre: o.titre, desc: o.desc, urgence: o.urgence || 'Normale', statut: 'Ouvert', auteur: o.auteur, assigne: null,
    date: maintenant(), hist: [{ date: maintenant(), user: o.auteur, txt: o.auto ? 'Incident créé automatiquement à la ' + (o.phase === 'entree' ? 'prise du poste.' : 'clôture de la session.') : 'Incident déclaré.' }],
    suspects: o.suspects || null, auto: !!o.auto
  };
  DB.data.incidents.push(inc);
  if (inc.itemId) { const it = DB.item(inc.itemId); if (it && it.etat === 'Bon') it.etat = 'À réparer'; }
  DB.sauver();
  return inc;
}

function creerIncidentAuto(s, manquants, phase) {
  const suspects = DB.data.sessions
    .filter(x => x.salleId === s.salleId && x.poste === s.poste && (phase === 'sortie' || (x.id !== s.id && x.sortie)))
    .sort((a, b) => b.entree.localeCompare(a.entree)).slice(0, 3)
    .map(x => ({ nom: x.nom, groupe: x.groupe, cef: x.cef, entree: x.entree, sortie: x.sortie }));
  return ajouterIncident({
    salleId: s.salleId, poste: s.poste, titre: 'Composant manquant : ' + manquants.join(', '),
    desc: (phase === 'entree' ? 'Anomalie constatée à la prise du poste ' : 'Anomalie détectée à la sortie du poste ') + s.poste + ' : ' + manquants.join(', ') + ' manquant.',
    urgence: 'Urgente', auteur: Etat.user.id, auto: true, suspects: suspects, phase: phase
  });
}

function formIncident(itemId, salleId) {
  const it = itemId ? DB.item(itemId) : null;
  const items = DB.data.items.slice().sort((a, b) => a.designation.localeCompare(b.designation));
  return '<form data-form="incident" class="form-grille">' +
    champ('Équipement concerné (si connu)', '<select name="itemId"><option value="">— Je ne sais pas / autre —</option>' +
      items.map(i => '<option value="' + i.id + '"' + (it && it.id === i.id ? ' selected' : '') + '>' + esc(i.inv + ' · ' + i.designation + ' (' + DB.nomSalle(i.salleId) + ')') + '</option>').join('') + '</select>', true) +
    champ('Salle', selectSalle('salleId', it ? it.salleId : (salleId || 's1'))) +
    champ('N° du poste (salle info)', '<input name="poste" inputmode="numeric" placeholder="ex. 07">') +
    champ('Objet du problème', '<input name="titre" required maxlength="80" placeholder="ex. Écran qui clignote">', true) +
    champ('Urgence', selectSimple('urgence', URGENCES, 'Normale')) +
    champ('Description', '<textarea name="desc" rows="3" required placeholder="Que s\'est-il passé ?"></textarea>', true) +
    boutonsForm('Déclarer') + '</form>';
}

/* ---------- Items (inventaire) ---------- */
function formItem(it) {
  const v = it || { designation: '', cat: CATS[0], sousType: SOUS_TYPES[CATS[0]][0], marque: '', qte: 1, salleId: DB.data.salles[0].id, etat: 'Bon', date: aujourdhui() };
  return '<form data-form="item" data-id="' + (it ? it.id : '') + '" class="form-grille">' +
    champ('Désignation', '<input name="designation" required value="' + esc(v.designation) + '" placeholder="ex. Chaise stagiaire">', true) +
    champ('Catégorie', selectSimple('cat', CATS, v.cat, 'data-change="majSousTypes"')) +
    champ('Type', selectSimple('sousType', SOUS_TYPES[v.cat], v.sousType)) +
    champ('Marque', '<input name="marque" value="' + esc(v.marque) + '">') +
    champ('Quantité', '<input name="qte" type="number" min="1" required value="' + v.qte + '">') +
    champ('Emplacement', selectSalle('salleId', v.salleId)) +
    champ('État', selectSimple('etat', ETATS, v.etat)) +
    champ('Date d\'acquisition', '<input name="date" type="date" value="' + esc(v.date) + '">') +
    boutonsForm() + '</form>';
}
Changes.majSousTypes = sel => {
  const f = sel.closest('form'), st = f.elements.sousType;
  st.innerHTML = SOUS_TYPES[sel.value].map(v => '<option>' + esc(v) + '</option>').join('');
};
Changes.majPostes = sel => {
  const f = sel.closest('form'), salle = DB.salle(sel.value), p = f.elements.poste;
  if (!p) return;
  let h = '';
  for (let n = 1; n <= salle.nbPostes; n++) {
    const code = String(n).padStart(2, '0');
    if (!sessionOuvertePoste(salle.id, code)) h += '<option>' + code + '</option>';
  }
  p.innerHTML = h || '<option value="">Aucun poste libre</option>';
};

/* ---------- Sessions en salle ---------- */
function modalOuverture(salleId, poste) {
  const connus = {};
  DB.data.sessions.forEach(s => { connus[s.cef] = s; });
  const salle = DB.salle(salleId);
  ouvrirModal('Ouvrir une session — ' + salle.nom + ', poste ' + poste,
    '<form data-form="ouvrir" data-salle="' + salleId + '" data-poste="' + poste + '" class="form-grille">' +
    '<p class="large aide">Le stagiaire est enregistré sous son nom : il est responsable du poste jusqu\'à la clôture de sa session.</p>' +
    champ('Nom et prénom', '<input name="nom" required list="liste-stag" autocomplete="off">', true) +
    champ('Groupe', '<input name="groupe" required placeholder="ex. DEV101">') +
    champ('CEF', '<input name="cef" required placeholder="ex. D1234567" list="liste-cef" autocomplete="off">') +
    '<datalist id="liste-stag">' + Object.values(connus).map(s => '<option value="' + esc(s.nom) + '">').join('') + '</datalist>' +
    '<datalist id="liste-cef">' + Object.values(connus).map(s => '<option value="' + esc(s.cef) + '">' + esc(s.nom) + '</option>').join('') + '</datalist>' +
    '<div class="large">' + casesComposants('comp') + '<p class="aide">Décochez ce qui manque déjà sur le poste : une anomalie sera enregistrée à la charge du stagiaire précédent.</p></div>' +
    boutonsForm('Ouvrir la session') + '</form>');
}
function modalCloture(s) {
  ouvrirModal('Clôturer la session — ' + DB.nomSalle(s.salleId) + ', poste ' + s.poste,
    '<form data-form="cloturer" data-id="' + s.id + '" class="form-grille">' +
    '<p class="large"><b>' + esc(s.nom) + '</b> (' + esc(s.groupe) + ' · ' + esc(s.cef) + ') — entrée à ' + heureFR(s.entree) + '</p>' +
    '<div class="large">' + casesComposants('comp') + '<p class="aide">Vérifiez chaque composant avant de laisser partir le stagiaire. Un composant décoché crée automatiquement un incident.</p></div>' +
    champ('Remarque', '<input name="note" placeholder="facultatif">', true) +
    boutonsForm('Clôturer') + '</form>');
}

/* ---------- Clics ---------- */
Actes.fermer = () => fermerModal();
Actes.basculerMenu = () => $('.menu').classList.toggle('ouvert');
Actes.deconnexion = () => {
  Etat.user = null;
  try { sessionStorage.removeItem('gestmat_user'); } catch (e) { /* ignoré */ }
  afficherLogin();
};
Actes.ongletInv = el => { Etat.inv.onglet = el.dataset.v; render(); };
Actes.choisirSalle = el => { Etat.salle.id = el.dataset.id; render(); };
Actes.choixDoc = el => { Etat.imp.doc = el.dataset.v; render(); };
Actes.imprimer = () => window.print();
Actes.imprimerRegistre = () => { Etat.imp.doc = 'registre'; Etat.imp.salleId = Etat.salle.id; Etat.imp.date = Etat.salle.date || aujourdhui(); aller('imprimes'); };
Actes.demandeAchat = () => { Etat.imp.doc = 'achat'; aller('imprimes'); };
Actes.bonMouvement = el => { Etat.imp.doc = 'mouvement'; Etat.imp.mvtId = el.dataset.id; aller('imprimes'); };
Actes.bonReparation = el => { fermerModal(); Etat.imp.doc = 'reparation'; Etat.imp.incId = el.dataset.id; aller('imprimes'); };

Actes.nouvelItem = () => ouvrirModal('Ajouter un équipement', formItem(null));
Actes.modifierItem = el => ouvrirModal('Modifier l\'équipement', formItem(DB.item(el.dataset.id)));
Actes.supprimerItem = el => {
  const it = DB.item(el.dataset.id);
  if (!confirm('Supprimer « ' + it.designation + ' » (' + it.inv + ') de l\'inventaire ?')) return;
  DB.data.items = DB.data.items.filter(i => i.id !== it.id);
  DB.sauver(); render(); toast('Équipement supprimé.');
};
Actes.deplacerItem = el => {
  const it = DB.item(el.dataset.id);
  ouvrirModal('Déplacer : ' + it.designation,
    '<form data-form="deplacer" data-id="' + it.id + '" class="form-grille">' +
    '<p class="large">Actuellement dans <b>' + esc(DB.nomSalle(it.salleId)) + '</b> (quantité : ' + it.qte + ').</p>' +
    champ('Destination', '<select name="vers">' + DB.data.salles.filter(s => s.id !== it.salleId).map(s => '<option value="' + s.id + '">' + esc(s.nom) + '</option>').join('') + '</select>') +
    champ('Quantité à déplacer', '<input name="qte" type="number" min="1" max="' + it.qte + '" value="' + it.qte + '" required>') +
    champ('Motif', '<input name="motif" required placeholder="ex. Renfort pour le groupe DEV101">', true) +
    boutonsForm('Valider le mouvement') + '</form>');
};
Actes.signaler = el => ouvrirModal('Déclarer un problème', formIncident(el.dataset.id));
Actes.nouvelIncident = () => ouvrirModal('Déclarer un problème', formIncident(null));
Actes.voirIncident = el => {
  const inc = DB.data.incidents.find(i => i.id === el.dataset.id);
  ouvrirModal(inc.ref + ' — ' + inc.titre, detailIncident(inc), true);
};
Actes.statutInc = el => {
  const inc = DB.data.incidents.find(i => i.id === el.dataset.id), v = el.dataset.v;
  inc.statut = v;
  inc.hist.push({ date: maintenant(), user: Etat.user.id, txt: 'Statut modifié : ' + v + '.' });
  if (!inc.assigne && v === 'En cours') inc.assigne = Etat.user.id;
  const it = inc.itemId ? DB.item(inc.itemId) : null;
  if (it) it.etat = { 'Ouvert': 'À réparer', 'En cours': 'En réparation', 'Résolu': 'Bon' }[v];
  DB.sauver(); render();
  ouvrirModal(inc.ref + ' — ' + inc.titre, detailIncident(inc), true);
  toast('Statut mis à jour : ' + v);
};

Actes.clicPoste = el => {
  const s = sessionOuvertePoste(el.dataset.salle, el.dataset.poste);
  if (s) modalCloture(s); else modalOuverture(el.dataset.salle, el.dataset.poste);
};
Actes.fermerSession = el => modalCloture(DB.data.sessions.find(s => s.id === el.dataset.id));

Actes.mvtStock = el => {
  const f = DB.data.fournitures.find(x => x.id === el.dataset.id);
  ouvrirModal(el.dataset.v + ' de stock : ' + f.nom,
    '<form data-form="mvtStock" data-id="' + f.id + '" data-type="' + el.dataset.v + '" class="form-grille">' +
    '<p class="large">Stock actuel : <b>' + f.stock + '</b> ' + esc(f.unite) + '</p>' +
    champ('Quantité', '<input name="qte" type="number" min="1" required>') +
    champ('Note', '<input name="note" placeholder="ex. Livraison, secrétariat…">') + boutonsForm() + '</form>');
};
Actes.nouvelleFourn = () => ouvrirModal('Nouvel article', formFourn(null));
Actes.modifierFourn = el => ouvrirModal('Modifier l\'article', formFourn(DB.data.fournitures.find(f => f.id === el.dataset.id)));
function formFourn(f) {
  const v = f || { nom: '', unite: 'unité', stock: 0, seuil: 5 };
  return '<form data-form="fourn" data-id="' + (f ? f.id : '') + '" class="form-grille">' +
    champ('Nom de l\'article', '<input name="nom" required value="' + esc(v.nom) + '">', true) +
    champ('Unité', '<input name="unite" required value="' + esc(v.unite) + '">') +
    champ('Stock', '<input name="stock" type="number" min="0" required value="' + v.stock + '">') +
    champ('Seuil d\'alerte', '<input name="seuil" type="number" min="0" required value="' + v.seuil + '">') + boutonsForm() + '</form>';
}
Actes.nouveauBesoin = () => ouvrirModal('Exprimer un besoin',
  '<form data-form="besoin" class="form-grille">' +
  champ('Équipement manquant', '<input name="designation" required placeholder="ex. Point d\'accès Wi-Fi">', true) +
  champ('Quantité', '<input name="qte" type="number" min="1" value="1" required>') +
  champ('Salle concernée', selectSalle('salleId', 's1')) +
  champ('Motif', '<input name="motif" required placeholder="Pourquoi ce besoin ?">', true) + boutonsForm('Envoyer') + '</form>');
Actes.statutBesoin = el => {
  const b = DB.data.besoins.find(x => x.id === el.dataset.id), ordre = ['Demandé', 'Validé', 'Reçu'];
  b.statut = ordre[(ordre.indexOf(b.statut) + 1) % ordre.length];
  DB.sauver(); render(); toast('Statut : ' + b.statut);
};
Actes.supprBesoin = el => {
  if (!confirm('Supprimer ce besoin ?')) return;
  DB.data.besoins = DB.data.besoins.filter(x => x.id !== el.dataset.id);
  DB.sauver(); render();
};

function formUser(u) {
  const v = u || { login: '', mdp: '', nom: '', role: 'stag', groupe: '', cef: '' };
  return '<form data-form="user" data-id="' + (u ? u.id : '') + '" class="form-grille">' +
    champ('Nom complet', '<input name="nom" required value="' + esc(v.nom) + '">', true) +
    champ('Identifiant', '<input name="login" required value="' + esc(v.login) + '">') +
    champ('Mot de passe', '<input name="mdp" required value="' + esc(v.mdp) + '">') +
    champ('Rôle', '<select name="role">' + Object.keys(ROLES).map(r => '<option value="' + r + '"' + (r === v.role ? ' selected' : '') + '>' + ROLES[r] + '</option>').join('') + '</select>') +
    champ('Groupe (stagiaire)', '<input name="groupe" value="' + esc(v.groupe || '') + '">') +
    champ('CEF (stagiaire)', '<input name="cef" value="' + esc(v.cef || '') + '">') + boutonsForm() + '</form>';
}
Actes.nouvelUser = () => ouvrirModal('Créer un compte', formUser(null));
Actes.modifierUser = el => ouvrirModal('Modifier le compte', formUser(DB.user(el.dataset.id)));
Actes.basculerUser = el => { const u = DB.user(el.dataset.id); u.actif = !u.actif; DB.sauver(); render(); };

Actes.exportCSV = el => {
  const d = DB.data, v = el.dataset.v;
  let lignes;
  if (v === 'inventaire') {
    lignes = [['N° inventaire', 'Désignation', 'Catégorie', 'Type', 'Marque', 'Quantité', 'Emplacement', 'État', 'Acquis le']]
      .concat(d.items.map(i => [i.inv, i.designation, i.cat, i.sousType, i.marque, i.qte, DB.nomSalle(i.salleId), i.etat, jourFR(i.date)]));
  } else if (v === 'incidents') {
    lignes = [['Réf.', 'Date', 'Objet', 'Lieu', 'Urgence', 'Statut', 'Technicien', 'Description']]
      .concat(d.incidents.map(i => [i.ref, dateHeureFR(i.date), i.titre, i.lieu, i.urgence, i.statut, i.assigne ? DB.nomUser(i.assigne) : '', i.desc]));
  } else {
    lignes = [['Date', 'Salle', 'Poste', 'Nom et prénom', 'Groupe', 'CEF', 'Entrée', 'Sortie']]
      .concat(d.sessions.map(s => [jourFR(s.entree), DB.nomSalle(s.salleId), s.poste, s.nom, s.groupe, s.cef, heureFR(s.entree), heureFR(s.sortie)]));
  }
  telecharger('gestmat_' + v + '_' + aujourdhui() + '.csv', versCSV(lignes), 'text/csv;charset=utf-8');
};
Actes.exportJSON = () => telecharger('gestmat_sauvegarde_' + aujourdhui() + '.json', JSON.stringify(DB.data, null, 1), 'application/json');
Actes.reinitDemo = () => {
  if (!confirm('Remplacer toutes les données par le jeu de démonstration ? Cette action est définitive.')) return;
  DB.reinitialiser();
  Etat.user = DB.user(Etat.user.id) || DB.data.users[0];
  render(); toast('Données de démonstration rechargées.');
};

/* ---------- Formulaires ---------- */
Formulaires.item = (f, fd) => {
  const id = f.dataset.id, d = DB.data;
  const base = {
    designation: fd.get('designation').trim(), cat: fd.get('cat'), sousType: fd.get('sousType'), marque: fd.get('marque').trim() || '—',
    qte: Math.max(1, parseInt(fd.get('qte'), 10) || 1), salleId: fd.get('salleId'), etat: fd.get('etat'), date: fd.get('date') || aujourdhui()
  };
  if (id) {
    const it = DB.item(id);
    if (it.cat !== base.cat) it.inv = DB.nouvelInv(base.cat);
    Object.assign(it, base);
    toast('Équipement modifié.');
  } else {
    d.items.push(Object.assign({ id: DB.id('i'), inv: DB.nouvelInv(base.cat) }, base));
    toast('Équipement ajouté à l\'inventaire.');
  }
  return true;
};

Formulaires.deplacer = (f, fd) => {
  const it = DB.item(f.dataset.id), qte = parseInt(fd.get('qte'), 10), vers = fd.get('vers');
  if (!(qte >= 1 && qte <= it.qte)) { toast('Quantité invalide.', true); return false; }
  const de = it.salleId;
  let cible = it;
  if (qte === Number(it.qte)) { it.salleId = vers; }
  else {
    it.qte = Number(it.qte) - qte;
    cible = Object.assign({}, it, { id: DB.id('i'), inv: DB.nouvelInv(it.cat), qte: qte, salleId: vers });
    DB.data.items.push(cible);
  }
  DB.data.mouvements.push({ id: DB.id('m'), itemId: cible.id, de: de, vers: vers, qte: qte, date: maintenant(), userId: Etat.user.id, motif: fd.get('motif').trim() });
  toast('Mouvement enregistré. Le bon est disponible dans l\'onglet « Mouvements entre salles ».');
  return true;
};

Formulaires.incident = (f, fd) => {
  const itemId = fd.get('itemId') || null, it = itemId ? DB.item(itemId) : null;
  const inc = ajouterIncident({
    itemId: itemId, salleId: it ? it.salleId : fd.get('salleId'), poste: posteTexte(fd.get('poste')),
    titre: fd.get('titre').trim(), desc: fd.get('desc').trim(), urgence: fd.get('urgence'), auteur: Etat.user.id
  });
  toast('Problème déclaré : ' + inc.ref);
  return true;
};

Formulaires.commentaire = (f, fd) => {
  const inc = DB.data.incidents.find(i => i.id === f.dataset.id);
  inc.hist.push({ date: maintenant(), user: Etat.user.id, txt: fd.get('txt').trim() });
  DB.sauver(); render();
  ouvrirModal(inc.ref + ' — ' + inc.titre, detailIncident(inc), true);
  return 'garder';
};
Formulaires.assigner = (f, fd) => {
  const inc = DB.data.incidents.find(i => i.id === f.dataset.id), t = fd.get('tech');
  if (!t) { toast('Choisissez un technicien.', true); return 'garder'; }
  inc.assigne = t;
  inc.hist.push({ date: maintenant(), user: Etat.user.id, txt: 'Assigné à ' + DB.nomUser(t) + '.' });
  DB.sauver(); render();
  ouvrirModal(inc.ref + ' — ' + inc.titre, detailIncident(inc), true);
  toast('Incident assigné.');
  return 'garder';
};

Formulaires.ouvrir = (f, fd) => {
  const salleId = f.dataset.salle, poste = f.dataset.poste;
  if (sessionOuvertePoste(salleId, poste)) { toast('Ce poste est déjà occupé.', true); return false; }
  const comp = lireComposants(fd, 'comp');
  const s = {
    id: DB.id('se'), salleId: salleId, poste: poste, nom: fd.get('nom').trim(), groupe: fd.get('groupe').trim().toUpperCase(), cef: fd.get('cef').trim().toUpperCase(),
    userId: null, entree: maintenant(), sortie: null, compEntree: comp, compSortie: null, note: ''
  };
  DB.data.sessions.push(s);
  const manq = COMPOSANTS.filter(c => !comp[c]);
  if (manq.length) { creerIncidentAuto(s, manq, 'entree'); toast('Session ouverte. Anomalie enregistrée : ' + manq.join(', '), true); }
  else toast('Session ouverte pour ' + s.nom + ' au poste ' + poste + '.');
  return true;
};

Formulaires.cloturer = (f, fd) => {
  const s = DB.data.sessions.find(x => x.id === f.dataset.id);
  s.sortie = maintenant();
  s.compSortie = lireComposants(fd, 'comp');
  s.note = (fd.get('note') || '').trim();
  const manq = COMPOSANTS.filter(c => !s.compSortie[c]);
  if (manq.length) { creerIncidentAuto(s, manq, 'sortie'); toast('Session clôturée. Incident créé : ' + manq.join(', ') + ' manquant.', true); }
  else toast('Session clôturée. Poste complet.');
  return true;
};

Formulaires.sessionStagiaire = (f, fd) => {
  const u = Etat.user, poste = fd.get('poste');
  if (!poste) { toast('Aucun poste libre dans cette salle.', true); return false; }
  const comp = lireComposants(fd, 'comp');
  const s = {
    id: DB.id('se'), salleId: fd.get('salleId'), poste: poste, nom: u.nom, groupe: u.groupe || '', cef: u.cef || '', userId: u.id,
    entree: maintenant(), sortie: null, compEntree: comp, compSortie: null, note: ''
  };
  DB.data.sessions.push(s);
  const manq = COMPOSANTS.filter(c => !comp[c]);
  if (manq.length) creerIncidentAuto(s, manq, 'entree');
  toast('Session ouverte au poste ' + poste + '.');
  return true;
};

Formulaires.mvtStock = (f, fd) => {
  const fo = DB.data.fournitures.find(x => x.id === f.dataset.id), type = f.dataset.type, qte = parseInt(fd.get('qte'), 10);
  if (type === 'Sortie' && qte > fo.stock) { toast('Stock insuffisant (' + fo.stock + ' disponible).', true); return false; }
  fo.stock += type === 'Entrée' ? qte : -qte;
  DB.data.mvtStock.push({ id: DB.id('ms'), fournId: fo.id, type: type, qte: qte, date: maintenant(), userId: Etat.user.id, note: fd.get('note').trim() });
  toast(type + ' enregistrée.');
  return true;
};
Formulaires.fourn = (f, fd) => {
  const v = { nom: fd.get('nom').trim(), unite: fd.get('unite').trim(), stock: parseInt(fd.get('stock'), 10) || 0, seuil: parseInt(fd.get('seuil'), 10) || 0 };
  if (f.dataset.id) Object.assign(DB.data.fournitures.find(x => x.id === f.dataset.id), v);
  else DB.data.fournitures.push(Object.assign({ id: DB.id('f') }, v));
  toast('Article enregistré.');
  return true;
};
Formulaires.besoin = (f, fd) => {
  DB.data.besoins.push({ id: DB.id('b'), designation: fd.get('designation').trim(), qte: parseInt(fd.get('qte'), 10) || 1, salleId: fd.get('salleId'), motif: fd.get('motif').trim(), date: aujourdhui(), statut: 'Demandé' });
  toast('Besoin enregistré.');
  return true;
};
Formulaires.user = (f, fd) => {
  const login = fd.get('login').trim(), id = f.dataset.id;
  if (DB.data.users.some(u => u.login === login && u.id !== id)) { toast('Cet identifiant existe déjà.', true); return false; }
  const v = { login: login, mdp: fd.get('mdp'), nom: fd.get('nom').trim(), role: fd.get('role'), groupe: fd.get('groupe').trim().toUpperCase(), cef: fd.get('cef').trim().toUpperCase() };
  if (id) Object.assign(DB.user(id), v); else DB.data.users.push(Object.assign({ id: DB.id('u'), actif: true }, v));
  toast('Compte enregistré.');
  return true;
};

/* ---------- Écouteurs d'événements (délégation) ---------- */
document.addEventListener('click', e => {
  const nav = e.target.closest('[data-route]');
  if (nav) { $('.menu').classList.remove('ouvert'); aller(nav.dataset.route); return; }
  const demo = e.target.closest('[data-demo]');
  if (demo) { const [l, m] = demo.dataset.demo.split('|'); const f = $('#form-login'); f.login.value = l; f.mdp.value = m; f.mdp.focus(); return; }
  const el = e.target.closest('[data-act]');
  if (el && Actes[el.dataset.act]) { e.preventDefault(); Actes[el.dataset.act](el); }
});

document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id === 'form-login') {
    e.preventDefault();
    const err = seConnecter(f.login.value, f.mdp.value);
    const p = $('#login-erreur');
    if (err) { p.textContent = err; p.hidden = false; return; }
    p.hidden = true; f.reset(); render();
    return;
  }
  const nom = f.dataset.form;
  if (!nom || !Formulaires[nom]) return;
  e.preventDefault();
  const r = Formulaires[nom](f, new FormData(f));
  if (r === false || r === 'garder') return;
  DB.sauver(); fermerModal(); render();
});

function appliquerFiltre(t) {
  const k = t.dataset.filtre;
  const cible = { inv: Etat.inv, inc: Etat.inc, reg: Etat.salle, imp: Etat.imp }[k];
  cible[t.name] = t.value;
  if (k === 'imp') { render(); return; }
  $('#liste').innerHTML = { inv: lignesInventaire, inc: lignesIncidents, reg: lignesRegistre }[k]();
}
document.addEventListener('input', e => { if (e.target.dataset.filtre && e.target.type === 'search') appliquerFiltre(e.target); });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.filtre && t.type !== 'search') appliquerFiltre(t);
  if (t.dataset.change && Changes[t.dataset.change]) Changes[t.dataset.change](t);
  if (t.dataset.actChange === 'importJSON' && t.files[0]) {
    const lecteur = new FileReader();
    lecteur.onload = () => {
      try {
        const obj = JSON.parse(lecteur.result);
        if (!obj.users || !obj.items || !obj.incidents) throw new Error('format');
        if (!confirm('Remplacer les données actuelles par celles du fichier ?')) return;
        DB.remplacer(obj); Etat.user = DB.user(Etat.user.id) || DB.data.users[0]; render(); toast('Données importées.');
      } catch (err) { toast('Fichier invalide : ce n\'est pas une sauvegarde GestMat.', true); }
    };
    lecteur.readAsText(t.files[0]);
    t.value = '';
  }
});
$('#modal').addEventListener('click', e => { if (e.target === $('#modal')) fermerModal(); });

/* ---------- Démarrage ---------- */
DB.charger();
try {
  const id = sessionStorage.getItem('gestmat_user');
  if (id) { const u = DB.user(id); if (u && u.actif) { Etat.user = u; Etat.route = MENUS[u.role][0]; } }
} catch (e) { /* ignoré */ }
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => { });
}
