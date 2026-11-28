#!/usr/bin/env bash
# Crée une branche de fonctionnalité, valide les modifications et les envoie sur GitHub.
# Usage : ./3-nouvelle-fonctionnalite.sh <nom-branche> "<message du commit>"
# Exemple : ./3-nouvelle-fonctionnalite.sh US4-declarer-probleme "US4 : formulaire de déclaration d'incident"
set -e
[ $# -lt 2 ] && { echo "Usage : $0 <nom-branche> \"<message>\""; exit 1; }
cd "$(dirname "$0")/.."
branche="feature/$1"
git checkout -b "$branche" 2>/dev/null || git checkout "$branche"
git add -A
git commit -m "$2"
git push -u origin "$branche"
echo
echo "Branche envoyée. Ouvrez maintenant une Pull Request sur GitHub : $branche -> main"
