# Apple M1 · Continuación independiente / Independent follow-up

**ES** · Reservado al colaborador del MacBook Air M1 de 8 GB. Sus diez commits locales hasta 946fda541b03080e7b8eb8df7aef649944d0cf48 están excluidos de la consolidación. No se ha revisado su contenido. Conservar la rama original. Ejecutar en el Mac, con el árbol limpio, después de comprobar que el PR unificado figura MERGED.

**EN** · The ten local M1 commits are outside this PR. Keep the original branch. Run the following on the collaborator's Mac after the unified PR has merged. Check the actual merge SHA and the original range before applying changes.

## 1. Verificar la base / Verify the base

~~~sh
git status --short --branch
git fetch origin main
gh pr list --state merged --head codex/ignite-consolidation --json number,mergeCommit,url
tip=946fda541b03080e7b8eb8df7aef649944d0cf48
git show --no-patch --format=fuller "$tip"
git log --first-parent --max-count=10 --reverse --format='%H %an %s' "$tip"
base=$(git rev-parse "$tip~10")
git rev-list --count "$base..$tip"
git log --merges --oneline "$base..$tip"
~~~

ES · Confirmar que el SHA de fusión devuelto es ancestro de origin/main con git merge-base --is-ancestor SHA origin/main. Verificar que la lista corresponde a los diez cambios propios. Si hay merges o el número difiere, determinar el límite real desde el historial y el reflog antes de seguir. Dar a la rama nueva el prefijo del grupo correspondiente en lugar de grupo-N.

EN · Confirm the reported merge commit is in origin/main. Stop if the range includes merges or unrelated work. Identify the correct parent from local history before proceeding. Replace grupo-N with your group.

## 2. Seleccionar cambios / Select changes

~~~sh
git cherry -v origin/main "$tip" "$base"
git diff --stat "$base" "$tip"
git switch -c grupo-N/ignite-m1 origin/main
~~~

ES · El signo menos indica un parche equivalente. El signo más exige inspección. Revisar git show SHA y el código vigente incluso si cambió el SHA. Consultar el [mapa](commit-map.csv) para reconocer intervenciones reconstruidas. Aplicar solo cambios propios pertinentes, en orden, con git cherry-pick -x SHA. En conflictos, comparar las dos implementaciones, conservar contratos y autorías, usar git add con rutas concretas y git cherry-pick --continue. Si hay dudas, volver al estado previo con git cherry-pick --abort. Registrar adaptaciones y origen en el nuevo PR.

EN · A plus sign still needs semantic review. Apply only relevant patches in chronological order with -x. Resolve conflicts in the new branch, preserve the original author and explain adaptations. Keep the specialized solver and established tolerances.

## 3. Medir y proponer / Test and propose

~~~sh
node -p "process.arch"
sw_vers
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm check
pnpm format:check
pnpm prepare:labs
pnpm test:consumers
pnpm test:labs
pnpm test:browser
pnpm test:browser:production
export AUDIT_OUT=.ignite/m1/after
export AUDIT_RAW=1
node docs/optimization/lab/run.mjs chrome core 1280 3 60 20
node docs/optimization/lab/latency.mjs chrome 12
~~~

ES · Repetir con la base consolidada en otro checkout y AUDIT_OUT=.ignite/m1/before. Medir primero a 720p, vigilar RAM, intercambio y temperatura. Registrar Safari real por separado, comparando macro, seguimiento, latencia, P95/P99 y física con iguales vistas y perfiles. No usar la opción D3D11. Seguir el [protocolo](PROTOCOL.md), registrar resultados y límites, añadir ficha bilingüe y notas. Tras el commit ejecutar también gobernanza y Django según [CONTRIBUTING](../../../CONTRIBUTING.md). Subir solo la rama del grupo y abrir un PR a main con la plantilla, solicitando revisión externa y de propietarios.

~~~sh
git push -u origin HEAD
gh pr create --base main --web
~~~

EN · Compare before and after under matching settings. Track swap and thermal pressure on 8 GB. Keep Safari measurements separate. Include attribution, AI assistance, tests, limitations and the original patch IDs. After all checks, push only the new group branch and open a separate PR using the repository template.
