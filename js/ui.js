/* ==========================================================
   ui.js — Petites fonctions d'affichage réutilisables
   ========================================================== */

const $ = (sel, racine) => (racine || document).querySelector(sel);
const $$ = (sel, racine) => Array.from((racine || document).querySelectorAll(sel));

// Protège le texte saisi avant de l'afficher dans le HTML
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function jourFR(isoTxt) {
  if (!isoTxt) return '';
  const p = isoTxt.slice(0, 10).split('-');
  return p[2] + '/' + p[1] + '/' + p[0];
}
function heureFR(isoTxt) { return isoTxt && isoTxt.length > 10 ? isoTxt.slice(11, 16) : ''; }
function dateHeureFR(isoTxt) { return isoTxt ? jourFR(isoTxt) + ' ' + heureFR(isoTxt) : ''; }

/* ---- Icônes (SVG simples, tracé fin) ---- */
const ICONES = {
  tableau: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  inventaire: '<path d="M4 4h16v16H4zM4 9h16M9 9v11"/>',
  incidents: '<path d="M12 3l10 18H2zM12 10v5M12 18v.5"/>',
  salles: '<path d="M3 5h18v11H3zM8 20h8M12 16v4"/>',
  imprimes: '<path d="M7 9V3h10v6M6 17H4v-6h16v6h-2M7 14h10v7H7z"/>',
  fournitures: '<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>',
  utilisateurs: '<path d="M8 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5a3 3 0 010 6M18 14c2.2.6 4 2.5 4 6"/>',
  espace: '<path d="M12 3l9 5-9 5-9-5zM6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/>',
  sortir: '<path d="M10 4H4v16h6M15 8l5 4-5 4M20 12H9"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>'
};
function icone(nom) {
  return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONES[nom] || '') + '</svg>';
}

/* ---- Tampons (pastilles d'état) ---- */
function tampon(texte, classe) {
  return '<span class="tampon ' + classe + '">' + esc(texte) + '</span>';
}
function tamponEtat(etat) {
  const c = { 'Bon': 'bon', 'À réparer': 'reparer', 'En réparation': 'encours', 'Hors service': 'hs' }[etat] || 'bon';
  return tampon(etat, c);
}
function tamponStatut(st) {
  const c = { 'Ouvert': 'ouvert', 'En cours': 'encours', 'Résolu': 'bon' }[st] || '';
  return tampon(st, c);
}
function tamponUrgence(u) {
  const c = { 'Faible': 'faible', 'Normale': 'normale', 'Urgente': 'ouvert' }[u] || '';
  return tampon(u, c);
}

/* ---- Fenêtre modale et message (toast) ---- */
function ouvrirModal(titre, corps, large) {
  const d = $('#modal');
  $('.m-titre', d).textContent = titre;
  $('.m-corps', d).innerHTML = corps;
  d.classList.toggle('large', !!large);
  if (!d.open) d.showModal();
}
function fermerModal() {
  const d = $('#modal');
  if (d.open) d.close();
}
let minuteurToast = null;
function toast(message, erreur) {
  const t = $('#toast');
  t.textContent = message;
  t.className = 'toast visible' + (erreur ? ' erreur' : '');
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => { t.className = 'toast'; }, 3200);
}

/* ---- Export de fichiers ---- */
function telecharger(nom, contenu, mime) {
  const blob = new Blob([contenu], { type: mime || 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function versCSV(lignes) {
  // séparateur ; (Excel en français) + BOM pour les accents
  const cell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  return '﻿' + lignes.map(l => l.map(cell).join(';')).join('\r\n');
}

/* ---- Droits selon le rôle ---- */
const MENUS = {
  admin: ['dashboard', 'inventaire', 'incidents', 'salles', 'imprimes', 'fournitures', 'utilisateurs'],
  resp: ['dashboard', 'inventaire', 'incidents', 'salles', 'imprimes', 'fournitures'],
  form: ['dashboard', 'inventaire', 'incidents', 'salles', 'imprimes'],
  stag: ['espace']
};
const LIBELLES_MENU = {
  dashboard: ['Tableau de bord', 'tableau'],
  inventaire: ['Inventaire', 'inventaire'],
  incidents: ['Réparations & incidents', 'incidents'],
  salles: ['Salles & registre', 'salles'],
  imprimes: ['Imprimés', 'imprimes'],
  fournitures: ['Fournitures & achats', 'fournitures'],
  utilisateurs: ['Utilisateurs', 'utilisateurs'],
  espace: ['Mon espace', 'espace']
};
// gestionnaire = administrateur ou responsable (peut modifier le matériel)
function estGestionnaire() { return Etat.user && (Etat.user.role === 'admin' || Etat.user.role === 'resp'); }
function aLeRole(...roles) { return Etat.user && roles.includes(Etat.user.role); }
