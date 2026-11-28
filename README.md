# GestMat — Gestion du matériel OFPPT

Application web open source de gestion du matériel d'un établissement OFPPT :
inventaire (mobilier, informatique, fournitures), réparations, registre d'utilisation
des postes par les stagiaires et imprimés administratifs A4.

Projet réalisé pour le module **M202 — Approches agiles** (Développement Digital) avec la méthode Scrum.

## Équipe

| Membre | Rôle Scrum |
|---|---|
| Mohammed El Jaidi | Scrum Master |
| Walid Isaoui | Product Owner |
| Abdillah Kaidi | Développeur |

## Utilisation

Ouvrir `index.html` dans un navigateur. Aucun serveur ni installation.

| Identifiant | Mot de passe | Profil |
|---|---|---|
| admin | admin123 | Administrateur |
| resp | resp123 | Responsable / magasinier |
| formateur | form123 | Formateur |
| stagiaire | stag123 | Stagiaire |

Les données sont enregistrées dans le navigateur (localStorage). Export / import JSON et export CSV disponibles.

## Structure

```
index.html        page unique de l'application
css/style.css     styles
js/data.js        données et stockage
js/ui.js          fonctions d'affichage
js/vues.js        écrans
js/imprimes.js    documents A4
js/app.js         navigation, formulaires, actions
scripts/          scripts Git (configuration, publication, branches)
```

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md). Licence : [MIT](LICENSE).
