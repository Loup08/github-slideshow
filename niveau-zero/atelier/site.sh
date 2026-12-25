#!/bin/bash
# Met à jour le site GitHub (servi par la branche claude/intelligent-euler-lkysgj, partagée avec Bagarre et le carnet : ne toucher à rien d'autre) : seulement niveau-zero/, sans atelier/, à partir de ce qui est enregistré ici. bash atelier/site.sh "message"
set -e; BR=claude/intelligent-euler-lkysgj; cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; D=$(mktemp -d); git fetch -q origin $BR; git worktree add -q --detach "$D" FETCH_HEAD
rm -rf "$D/niveau-zero"; git archive HEAD niveau-zero | tar x -C "$D" --exclude='niveau-zero/atelier'; cd "$D"; git add -A niveau-zero
if git diff --cached --quiet; then echo "rien à changer"; else git diff --cached --stat | tail -3; [ -z "$(git diff --cached --name-only | grep -v '^niveau-zero/')" ]; git commit -q -m "$1"; git push -q origin HEAD:$BR; git log --oneline -1; fi
cd - >/dev/null; git worktree remove --force "$D"
