#!/bin/sh
# Installe Blender (module Python) et la base de personnages libre de droits (CC0, issue de MakeHuman). Rien n'est exécuté depuis le paquet.
set -e
cd "$(dirname "$0")"
[ -d env ] || { python3.13 -m venv env; env/bin/pip install -q bpy==5.3.1 numpy scipy pillow; }
[ -d ressources ] || { mkdir -p ressources; curl -fsSL https://registry.npmjs.org/ara3d-data/-/ara3d-data-1.4.0.tgz | tar -xz -C ressources --strip-components=2 package/assets; }
echo prêt
