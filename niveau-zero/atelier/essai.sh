#!/bin/bash
# Fabrique la version d'essai (niveau 200, sorts gratuits) dans le dossier donné : bash atelier/essai.sh /chemin
set -e; J="$(cd "$(dirname "$0")/.." && pwd)"; mkdir -p "$1"; cd "$J"
cp -r img js lib polices polices.css style.css index.html "$1"/ 2>/dev/null || cp -r img js lib *.css index.html "$1"/
printf "// La version d'essai : niveau 200 d'entrée, sorts gratuits, bac d'essai.\nexport const TEST = true;\n" > "$1/js/mode.js"
sed -i -e 's#<title>Niveau Zéro</title>#<title>Niveau Zéro, version d’essai</title>#' -e 's#<h1>Niveau Zéro</h1>#<h1>Banc d’essai</h1>#' -e 's#<p>Tu sais faire une étincelle.*</p>#<p>Niveau 200 d’entrée. Les 200 sorts, gratuits et sans attente. Note ceux qui ne vont pas.</p>#' -e 's#name="claude:search" content="[^"]*"#name="claude:search" content="Version d’essai du jeu Niveau Zéro : on commence au niveau 200 avec les 200 sorts gratuits et sans attente, un sélecteur de sorts, des cibles, les sept boss à appeler, et une liste des sorts à revoir."#' "$1/index.html"
