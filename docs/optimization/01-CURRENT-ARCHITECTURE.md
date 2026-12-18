# 01 · Arquitectura comprobada

**Corte del 15 de diciembre de 2026.** El árbol de partida era `main`, igual a la referencia local `origin/main`, en `9412be008959870ce24d5ed6cbade7ae259dc59f`. Sin diferencias rastreadas ni preparadas, solo `?? desktop.ini`. Auditoría en `codex/graphics-audit`, mismo SHA, sin sincronizar con el remoto. El historial local integra Reality en #15, añade dist en #16 y corrige la base de producción en #17. La procedencia se conserva en [MANIFEST](../origin/MANIFEST.md). Los originales describen etapas anteriores. [HANDOFF](../../HANDOFF.md) y el grafo de importaciones resuelven discrepancias con los documentos de diseño.

## Qué se ejecuta

```mermaid
flowchart TD
  I[index.html y src/main] --> A[createApp y panel temporal]
  A --> G[GameEngine, FSM, bus, autosave]
  G -->|simulate síncrono| P[gamePhysics y World efímero]
  P -->|eventos relativos y estado final| G
  G -->|before, shot, tick| R[mountReality y World de reproducción]
  R --> V[View]
  S[sandbox.html y reality/main] --> D[App, UI, Director y World de laboratorio]
  D --> V
  R --> U[Impactos locales, sonido y Dust]
  D --> U
  V --> F[Uniforms, Rig, modelos y Coverage]
  F --> H[Sombras, escena y cintas en HDR más profundidad]
  H --> B{Quedan tandas}
  B -->|sí| H
  B -->|fin| Q[Acumulación fotográfica opcional, composición y canvas]
```

El diagrama representa código común. Cada documento crea sus propias instancias. Los mundos tienen su propio `Cloth`. El almacenamiento de preferencias de equipo es compartido. El sandbox no participa en el bus, las rondas o el guardado del juego.

| Área y rutas bajo `src/` | Contrato y consecuencias |
|---|---|
| `main.ts:1–18`, `app.ts:30–76`, `debug/debug-panel.ts:13–46,259–265` | Registro PWA, restauración local, sincronización opcional, panel, bucle rAF. `engine.update(dt)` precede al dibujo. Sin WebGL 2 queda el esquema 2D. El DOM registra eventos y acota la lista a 40. |
| `engine/game-engine.ts:203–246,267–321`, `engine/ports.ts` | Clona entradas, calcula el tiro completo en el hilo de UI, reproduce eventos hasta el tick actual y evalúa tras finalizar. Skip vacía eventos. Reglas, puntuación, IA y progresión siguen con mocks. Los combos futuros no tienen una simulación de VFX real. |
| `reality/game-physics.ts:15–104`, `physics/rack.ts:11–65` | Semilla y modo generan 10 bolas en duelo o 16 en run. Conversión XZ, giro, IDs de troneras y filtros de retiradas. Reloj contractual de 120 Hz, base de 480 Hz y tres iteraciones. Guarda reposo y posiciones al terminar. No persiste orientación, paño ni redes entre tiros. |
| `reality/game-view.ts:14–83` | Otro World reconstruye la reproducción por diferencias de ticks enteros. Parte de Low + Performance. Casilla de zonas a 0,12 y F8 solo cambian la política visual. Audio y polvo reciben impactos de esta reproducción. No llama a `Post.ready`, ruta que requiere atención antes de permitir varias tandas. |
| `reality/main.ts:7–53`, `reality/app.ts:33–96,165–217` | Sandbox WebGL 2 obligatorio. Medium + Realistic, Low + Performance si reconoce software o recuperación. `?test=1` expone diagnósticos. Director gestiona diez escenarios. Al configurar fibras valida y remuestrea el campo. En captura retiene estado entre tandas, limita el avance a 120 ms al iniciar la siguiente imagen y actualiza la UI a intervalos. |
| `reality/view/render.ts:47–175`, `camera.ts:64–158` | Una escena, rig de cinco modos, cachés por mesa y taco, sincronización de bolas, guías, redes y partículas. Cambiar equipo cancela post. `View.apply` también escribe frecuencia e iteraciones del mundo. En continuación solo ejecuta Post. |
| `reality/view/post.ts:159–238,252–374`, `metrics.ts:21–73` | Objetivo reutilizado con profundidad y MSAA compatible, sombra PCF, composición, fotografía Halton opcional. Entre tandas usa fence, sondeo sin espera en sandbox y flush. El medidor suma GPU válida por imagen, limita consultas pendientes y cuenta imágenes terminadas. Los datos se actualizan con retraso. |
| `reality/equipment.ts`, `view/model.ts:132–155`, `table.ts:192–248` | Inventario Studio/Vintage, mallas combinadas por material salvo shaders y acabados compartidos. Se ocultan mesas y se retira el taco inactivo. Preferencia local `billiards.equipment.v1`. |

## Simulación y autoridad

En `reality/sim/world.ts:193–264,391–395` el acumulador consume pasos fijos de 1/hz. Cada uno admite subdivisiones por velocidad respecto a 0,17 radios o saturación de redes. Tras el impulso del taco se integran gravedad, mesa, interacción entre bolas, redes y fricción. Aumentan las iteraciones con la carga. Los vectores temporales de colisión son reutilizados. `onContact` precede al filtro de impulsos para `onImpact` y al historial acotado de 80 eventos. La reproducción audiovisual no tiene autoridad sobre los resultados.

`sim/cloth.ts:55–117,161–254` conserva huellas y lee inclinación para el arrastre. `view/uniforms.ts:83–127` consume las filas sucias y copia contactos a uniformes. `baize.ts:17–89` y `fiber-material.ts:32–105` comparten la lectura óptica. Por ello, copiar perfiles de calidad completos en cada cambio automático alteraría la integración. [Prueba de sensibilidad](evidence/chrome-cpu-1920.json).

## Qué queda fuera

- `vite.config.ts` construye index y sandbox. `graficos.html`, `debug/graficos-demo`, `render/GameViewport` (clase en `render/game-view.ts`), `render/table-renderer.ts`, `render/quality-manager.ts`, `render/slow-motion-director.ts`, controladores antiguos y `physics/physics-engine.ts` son referencia y pruebas. `physics/rack.ts` sí sigue activo. El algoritmo adaptativo anterior en `render/quality.ts:140–210` trabaja sobre otros perfiles.
- `shared/version.ts` mantiene contratos y motor legado 0.1.0. El adaptador Reality y los guardados activos usan 0.2.0. `storage`, `api`, Django y `deploy` están en la ruta de estado y distribución, fuera del trabajo gráfico regular. El servicio opcional no se conectó. `public`, `dist` y licencias se conservaron. No se regeneró dist.
- [RNF](../02-requisitos-no-funcionales.md) fija determinismo, 60 FPS en alta y 30 en baja en aula, portabilidad, accesibilidad y recuperación. El objetivo adicional de 120 depende del equipo. Las pruebas unitarias gráficas heredadas no certifican el pipeline de Reality.

## Versiones

[Lockfile](../../pnpm-lock.yaml) restaurado con pnpm 10.0.0, Node 24.14.0, paquete 0.1.0. Dependencias directas resueltas de producción `three 0.187.0`, `sirv 3.0.2` y `zod 4.6.7`. Desarrollo con `@eslint/js 10.0.1`, `eslint 10.16.0`, `eslint-config-prettier 10.2.0`, `globals 17.15.0`, `prettier 3.10.2`, `typescript 6.0.3`, `typescript-eslint 8.75.0`, `@types/node 22.20.7`, `@types/three 0.187.0`, `vite 8.4.2`, `vite-plugin-pwa 2.0.0`, `vitest 5.1.2`, `@vitest/coverage-v8 5.1.2` y `workbox-window 7.4.1`. Transitivas e integridades en el lockfile. Playwright Core 1.66.0 es externo al proyecto. Django 5.2.x, gunicorn ≥23 y psycopg opcional ≥3.2 son rangos declarados, sin instalación verificada para esta auditoría.
