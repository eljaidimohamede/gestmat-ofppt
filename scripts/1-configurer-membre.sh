#!/usr/bin/env bash
# Configure Git avec l'identité du membre qui utilise cet ordinateur.
# Usage : ./1-configurer-membre.sh   (puis choisir 1, 2 ou 3)
set -e
echo "Qui êtes-vous ?"
echo "  1) Mohammed El Jaidi  (Scrum Master)"
echo "  2) Walid Isaoui       (Product Owner)"
echo "  3) Abdillah Kaidi     (Développeur)"
read -r -p "Choix : " c
case "$c" in
  1) nom="Mohammed El Jaidi" ;;
  2) nom="Walid Isaoui" ;;
  3) nom="Abdillah Kaidi" ;;
  *) echo "Choix invalide."; exit 1 ;;
esac
read -r -p "Votre e-mail GitHub : " mail
git config user.name "$nom"
git config user.email "$mail"
echo "Git configuré pour : $nom <$mail>"
