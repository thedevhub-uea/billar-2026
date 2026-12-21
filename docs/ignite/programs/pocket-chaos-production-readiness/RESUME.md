# Continuar el trabajo

Rama `codex/ignite-rendering-multiplayer-performance`, [PR 36](https://github.com/thedevhub-uea/billar-2026/pull/36). Mantenerlo en borrador, sin revisiones, sin fusión y sin force-push. Leer antes AGENTS.md y CONTRIBUTING.md.

## Situación

El código está cerrado como candidato, con la validación siguiente a medias. El resto depende de personas o sistemas externos y está en la [matriz](TEST_MATRIX.md) como BLOCKED o NOT RUN. Los [avances](PROGRESS.md) explican cómo se llegó aquí.

## Validación en curso de `3a5ef64`

Hecho: 17 suites en checkout limpio, dos builds idénticos en Windows y uno en Linux, ensayo de 20 pasos, regresiones con el código anterior y el nuevo, y dos campañas de 60 minutos, con los límites de la plataforma y con caídas forzadas. `platform` falló con el equipo saturado y pasó sin carga, con los mismos tiempos límite.

Pendiente, en este orden y sin solapar mediciones:

1. Leer la tercera campaña, sin reinicios ni límites: `.ignite/opus/soak-3600-2.log`. Debe terminar en `exit 0`. Guardar el registro en `data/campaigns/`.
2. Comprobar que las tres campañas usan `3a5ef64`. La del contenedor lo indica en la primera línea de `logs`.
3. Repetir sin carga `pnpm test:browser`, `pnpm test:browser:production`, `pnpm test:publication` y `pnpm coverage`. La cobertura solo se intentó con el equipo saturado y dos pruebas agotaron su tiempo.
4. Repetir el ensayo de los tres motores contra el servidor aislado y `node scripts/online/shots.mjs 60`.
5. Medir la red con `node scripts/multiplayer-campaign.mjs 0 1 mixed club`.
6. Generar BENCHMARKS, FINAL_REPORT y TEST_MATRIX. Los actuales describen candidatos anteriores. Las plantillas están en `D:/ignite-clean`: `render.py` espera dos campañas y hay que añadir la tercera.
7. Actualizar la descripción del PR 36, que sigue en borrador hasta la aprobación expresa del responsable, y revisar CI.
8. Limpiar solo lo creado aquí: `ignite-rehearsal`, sus volúmenes e imagen, `ignite-qa:local`, la rama local `qa-release` y `D:/ignite-clean`. No tocar los contenedores `devhub-*` ni los de otros proyectos.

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
