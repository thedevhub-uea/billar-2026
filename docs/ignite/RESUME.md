# Continuar IGNITE / Resume IGNITE

## 2026-12-21 · [Pocket Chaos · Entrega web y servicio](programs/pocket-chaos-production-readiness/RESUME.md)

ES · Retomar desde el informe del programa de publicación antes de usar cualquier guía histórica.

EN · Start with the publication program before using any historical guide.

### Histórico / Historical

## 2026-12-20 · [Pocket Chaos · alpha.4](programs/pocket-chaos-multiplayer-stability/RESUME.md)

ES · Empezar por las campañas de Pocket Chaos y la revisión del SHA del PR 36. Los registros inferiores corresponden a programas anteriores.

EN · Start with the Pocket Chaos campaigns and the current PR 36 commit. Entries below describe earlier programmes.

## 2026-12-20 · [Nexus · alpha.3](programs/rendering-multiplayer-performance/RESUME.md)

ES · Empieza por los resultados, las comprobaciones del último SHA y los defectos abiertos de Nexus. Los pasos inferiores son históricos.

EN · Start with Nexus results, checks on the latest revision and open issues. Earlier instructions below are historical.

18-12-2026 · [Plan](ROADMAP.md) · [Fases / Phases](PROGRESS.md) · [Registro / Backlog](roadmap/MASTER_BACKLOG.md) · [Informe / Report](integration/FINAL_INTEGRATION_REPORT.md)

## 1–5 · Objetivo, estado y referencias / Goal, status and references

ES · Infraestructura compartida para juegos 3D originales de The Dev Hub. Pocket Chaos conserva el solver especializado y usa adaptadores. La rama generalista añade un SDK ESM privado, ocho demos y seis consumidores más un control visual. El PR unificado sustituye la secuencia de dos borradores. El SDK sigue sin publicar. Las 36 fases originales siguen PARTIAL. La base operativa es Windows RTX.
EN · Build reusable infrastructure for original 3D web games. Preserve the specialized simulation. This is a private SDK and a review candidate. The original 36 phases remain partial. Only the recorded Windows hardware has local evidence.

- Aplicación / App 0.1.0 · shared/version.ts CONTRACTS_VERSION 0.1.0, ENGINE_VERSION 0.2.0 · SDK privado / private SDK [0.1.0-alpha.2](API_REFERENCE.md). Sin publicación / Unpublished.
- **Vigente / Current** · codex/ignite-consolidation → main. c5d5a0cf96e1f2ea2a0026bfa2e665b0063cfe76 reproduce el árbol de #32 en 88055036826e9c4b977ce3d8a461ea7404da487b. [Mapa / Commit map](integration/commit-map.csv) · [M1](integration/M1-FOLLOW-UP.md).
- [#19](https://github.com/thedevhub-uea/billar-2026/pull/19) codex/full-optimization · 7c7b821 → 3846b0b31aafd4dc016087a90335ba27d3d6e427. main observado / observed e20f4550ee3829c632512976b6495809e30d5ec5.
- [#32](https://github.com/thedevhub-uea/billar-2026/pull/32) codex/ignite-general-purpose-engine · 6d818d048c22aa6ec9e6d1422adb4fd6fd980588 → ada45b8 + 488575a → f0f55b0fffad40aec07a4216ad5a7674d6395031. Este SHA identifica el código de laboratorio y SDK. La referencia histórica final es 8805503. / This SHA identifies the SDK and lab code. The final source tip is 8805503.

- 18-12-2026 · [6ddcc91 en serie / sequential checks](integration/rtx-20261217/confirm/) y [hora de City / one-hour drive](integration/rtx-20261217/city-hour.json) en cc95293. Al investigar picos o cambiar el código medido, repetir una hora sin cargas paralelas, revisar las ventanas lentas y comparar con los [contadores tras el cierre](integration/rtx-20261217/confirm/recovery.json). / Repeat the full hour in isolation when investigating spikes or changing the measured code. Inspect slow windows and cooled memory.

~~~sh
git status -sb
git fetch origin main
gh pr list --state all --head codex/ignite-consolidation --json number,state,headRefOid,mergeCommit
git log --graph --oneline -20
git diff --stat origin/main...HEAD
~~~

## 6–8 · Arquitectura y lectura / Architecture and reading

ES · Leer [arquitectura](ARCHITECTURE.md), [API](API_REFERENCE.md), [decisión de límites](adr/001-boundaries.md), [guía](GETTING_STARTED.md), [migración](MIGRATION_GUIDE.md), [límites](LIMITATIONS.md), [seguridad](SECURITY.md) y [procedencia](PROVENANCE.md). Mantener src/ignite/sdk libre de dependencias del juego. En src/adapters/ignite están las conexiones al juego. src/ignite/sim y view mantienen la simulación especializada y la representación. Las demos están en src/labs. Las pruebas están en tests/ignite y tests/browser.
EN · Start with the architecture, API, decision, getting-started, migration, limitations, security and provenance guides above. Keep game integration in adapters. The specialized sim/view pair remains separate from the SDK and labs. Follow the tests before changing a contract.

| Entrada pública / Entry | Responsabilidad / Responsibility |
|---|---|
| @ignite/sdk | Runtime, Lifetime, Events, Resources, Entities, Actions, AudioMixer, Terrain, Water, Particles, Sectors, route, Replica |
| /graphics | Stage, Three, Animator, materiales, pases y resolución / materials, passes and resolution |
| /physics | PhysicsWorld, Character, Vehicle, Rapier opcional / optional |
| /game | PhysicsScene, enlace e interpolación / binding and interpolation |
| /assets | models, GLB local revisado / trusted local GLB |
| /webgpu | creación de renderer y prueba de cómputo / optional draw and compute probes |

## 9–12 · Instalación, ejecución, pruebas y medidas / Install, run, test and measure

~~~sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm dev
~~~

ES · Abrir index.html o debug.html. En otra sesión usar pnpm labs y abrir labs.html en el puerto indicado. Detener servidores que usen puertos de pruebas. Instalar dependencias de backend según [guía raíz](../../README.md).
EN · Use the reported Vite URL for the game or sandbox. Start the lab server separately and open labs.html. Follow the root backend setup. Avoid collisions with test ports.

~~~sh
pnpm check
pnpm format:check
pnpm coverage
pnpm prepare:labs
pnpm test:labs
pnpm test:consumers
pnpm test:browser
pnpm test:browser:production
pnpm build --outDir coverage/pwa
node docs/optimization/lab/offline.mjs coverage/pwa
pnpm audit
pnpm audit --prod
node docs/optimization/implementation/verify-rtx.mjs
node scripts/ignite-evidence.mjs
~~~

ES · Seguir el [protocolo](integration/PROTOCOL.md) para el directorio de resultados, la preparación de caché y las variables de canal antes de medir. Usar copias aisladas y conservar datos históricos.
EN · Set output variables and prepare the package store as documented in the protocol. Use isolated builds and keep prior evidence intact.

~~~sh
pnpm bench:ignite
node scripts/ignite-travel.mjs chrome 60 1920 medium .ignite/travel-check
node docs/optimization/lab/run.mjs chrome core 1920 3 60 20
node docs/optimization/lab/latency.mjs chrome 12
~~~

## 13–19 · Superficie de revisión / Review scope

- **Demos** · labs.html?demo=city&test&quality=medium. Sustituir city por physics, obby, drive, water, materials, adventure o vfx. / Switch demo IDs. Verify keyboard, reset where supported, sound, quality reload and disposal.
- **Consumidores / Consumers** · pnpm templates produce .ignite/templates/{physics,obby,adventure,drive,city,first}. visual es control sin física. Copiar un proyecto fuera del árbol antes de editar. / Copy one project to a new directory before editing and run pnpm install and pnpm dev there.
- **Restricciones / Restrictions** · Solo ramas autorizadas. No modificar main, dist, CI, permisos, contratos o autorías como parte de una medición. No desplegar ni publicar. / Use only authorized branches. Preserve protected files, rights and attribution. Do not deploy or publish.
- **Límites / Limits** · Sectores síncronos con cola parcial, modelos de conducción arcade, agua de cuenca cerrada, WebGPU experimental, red sin autoridad. / Synchronous bounded prefetch, arcade vehicles, closed-basin flow, experimental WebGPU and no authoritative server.
- **Prioridad / Priority** · IG-02, IG-29, IG-36 para el PR único. Después IG-15, IG-27 e IG-33. / Review integration first, then decoded allocations, platform validation and retention.
- **Equipo / Hardware** · Windows 11, i7-10700K, RTX 3060 Ti 8 GB, 32 GB RAM, driver 610.88. [M2 16 GB](roadmap/M2.md), [M5 Pro 48 GB](roadmap/M5-PRO.md) y Safari real / real Safari **NOT_TESTED**. Sin extrapolación / no extrapolation.

## 20–24 · Siguiente paso, Git y publicación / Next task, Git and release

ES · Empezar por PC-01 e IG-36. Revisar tiro cenital, giro, Worker, reglas, carga y fibras en ambas mesas. Exigir cuatro controles verdes, revisión de otro grupo y aprobación independiente de CODEOWNERS en el SHA vigente. No fusionar #19 ni #32 por separado. Tras la integración consultar el SHA de fusión y validar main antes de aplicar la guía M1.
EN · Review the consolidated branch against main. Verify frame and shot parity, controls and saved state. Check for unresolved threads, require independent approval, use a merge commit and verify the resulting main. Start M1 work in its own branch afterwards.

ES · Leer [AGENTS](../../AGENTS.md) y [CONTRIBUTING](../../CONTRIBUTING.md) al empezar. Usar registros bilingües con responsable verificado, roles, IA y procedencia. Conservar commits de colaboradores. Tras cada commit y antes del push ejecutar los controles de la política. Comandos POSIX a continuación. En Windows usar python con Django instalado y asignar DJANGO_DEBUG=true en el entorno de PowerShell.
EN · Follow the root policy. Record exact bilingual release entries with verified roles and provenance. Make English imperative commits. Fetch before pushing and repeat these checks after each final commit. Never force push.

~~~sh
git fetch origin main
python3 -B -m unittest discover -s scripts
python3 -B scripts/contributions.py origin/main
pnpm check
pnpm format:check
(cd backend && DJANGO_DEBUG=true python3 manage.py test)
~~~

ES · Publicación futura en PR independiente y autorizada. Revisar SemVer por alcance, separar contratos, motor y paquete, validar migraciones, licencias y compatibilidad, fechar notas y conservar Unreleased con sus ocho categorías. Solo tras revisión y merge, una persona autorizada etiqueta el SHA aprobado y decide publicación. El SDK sigue private.
EN · A separate authorized release PR must assess SemVer, contracts, engine and package versions, migrations, notices and support. Date the release notes and preserve the eight Unreleased categories. Only an authorized maintainer may tag the reviewed merge and publish. Keep the SDK private until then.
