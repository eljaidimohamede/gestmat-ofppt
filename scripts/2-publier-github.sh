#!/usr/bin/env bash
# Publie le projet sur un dépôt GitHub vide (public = open source).
# 1) Créer le dépôt sur github.com (Public, sans README) 2) Lancer ce script avec son URL.
# Usage : ./2-publier-github.sh https://github.com/<compte>/gestmat-ofppt.git
set -e
url="$1"
[ -z "$url" ] && { echo "Usage : $0 <url-du-depot-github>"; exit 1; }
cd "$(dirname "$0")/.."
[ -d .git ] || git init -b main
git add -A
git commit -m "Initial commit : application GestMat (licence MIT)" || echo "Rien de nouveau à valider."
git remote remove origin 2>/dev/null || true
git remote add origin "$url"
git push -u origin main
echo "Dépôt publié : $url"
