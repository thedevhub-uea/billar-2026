# Continuar el trabajo

Rama `codex/ignite-rendering-multiplayer-performance`, [PR 36](https://github.com/thedevhub-uea/billar-2026/pull/36). Mantenerlo en borrador, sin revisiones, sin fusión y sin force-push. Leer antes AGENTS.md y CONTRIBUTING.md.

## Situación

El candidato es `3a5ef64` y su validación está completa. Los commits posteriores solo cambian documentación y herramientas de prueba. No queda ninguna tarea técnica abierta. El resto depende de personas o sistemas externos y está en la [matriz](TEST_MATRIX.md) como BLOCKED o NOT RUN. Los [avances](PROGRESS.md) explican cómo se llegó aquí.

## Comprobar el candidato

```sh
git status -sb
pnpm install --frozen-lockfile
pnpm check && pnpm format:check
pnpm release:check
```

`release:check` necesita los navegadores de Playwright, Python 3 y OpenSSL 3. Tarda unos cinco minutos.

| Para… | Orden |
| --- | --- |
| Probar en los tres motores con la política de la plataforma | `pnpm test:platform` |
| Jugar de forma continua sin Docker | `node scripts/online/soak.mjs 60 .ignite/release` |
| Lo mismo con los límites de la plataforma | `node scripts/online/soak.mjs 60 <imagen>` |
| Medir bytes y latencias | `node scripts/multiplayer-campaign.mjs 0 1 mixed club` |
| Repetir la prueba contra un servidor externo autorizado | `PLATFORM_TARGET=<módulo> pnpm test:platform` |
| Jugar a mano en el propio equipo | `pnpm multiplayer:local` |

La imagen se construye con el Dockerfile que genera la plataforma: `node:22-slim`, el contenido de `.ignite/release` en `/app` y `npm install --omit=dev`.

## Reglas que conviene recordar

- El cliente debe funcionar dentro de un `sandbox` sin `allow-same-origin`. Todo worker, diálogo o almacenamiento nuevo hay que probarlo con `pnpm test:platform`.
- La plataforma mata el contenedor sin avisar. No se puede confiar en un cierre ordenado.
- Un cambio de esquema necesita su archivo SQL, su prueba de migración y una nota en [ROLLBACK](ROLLBACK.md).
- Los límites de inactividad del SDK son opcionales. No activarlos por defecto.
- Las mediciones se hacen sin otras pruebas en marcha. Con el equipo saturado, la CPU del juego agota su tiempo y las latencias no valen.
