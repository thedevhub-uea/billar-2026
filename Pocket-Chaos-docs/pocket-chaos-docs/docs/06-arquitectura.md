# TDD · Arquitectura técnica

## Stack propuesto
Vite, React, TypeScript, Three.js (ambas vistas), CSS/GLSL, Web Audio API, Web Workers, IndexedDB/Dexie, localStorage, PWA/service worker; Django + Django REST Framework, PostgreSQL, Gunicorn, Nginx en servidor del club; Vitest, Pytest y Playwright, Git/GitHub. Todo gratuito y ejecutable localmente. SQLite puede ser perfil local simplificado, PostgreSQL es preferido para producción y pruebas de concurrencia; no es necesario contratarlo. Astro, Phaser, Firebase, Redis y Channels no son necesarios inicialmente. Docker/Compose opcional para reproducibilidad, no requisito.

## Arquitectura
```mermaid
flowchart TD
  UI[React: HUD, tienda, menús] --> E[Game engine: máquina de estados]
  E --> P[Physics core 2D]
  E --> R[Rules / scoring / progression]
  E --> W[CPU y predicción en Worker]
  W --> P
  W --> R
  E --> B[Event bus]
  B --> FX[Three.js, audio, partículas, cámaras]
  E --> DB[IndexedDB: guardado local]
  DB --> API[HTTPS API Django opcional]
  API --> PG[PostgreSQL propio]
```

La física, las reglas y la simulación de CPU corren en navegador. El servidor sirve archivos y persiste datos; solo en futuro puede reproducir registros para verificar resultados. No enviar posiciones cada frame.

## Módulos y contratos
```text
frontend/src/
  physics/       # estado puro, integrador, colisiones, geometría
  rules/         # modalidades y faltas, funciones puras
  engine/        # máquina de estados y orquestación
  scoring/       # combos y multiplicadores
  ai/            # worker, candidatos y evaluación
  renderer/      # Three.js, geometrías, materiales
  cameras/       # cenital, perspectiva, cinematográfica
  effects/       # slow-motion, partículas, confeti
  audio/         # WebAudio
  special-balls/ # atributos y efectos
  amulets/ cards/ progression/ replay/
  storage/ api/ ui/
backend/         # accounts, games, economy, inventory, achievements
packages/shared/ # esquemas de eventos y API, tipos/validación
assets/ docs/ tests/ deployment/
```

Contratos candidatos: `PhysicsState`, `ShotInput{angle,power,spin,position}`, `PhysicsEvent{tick,type,ballId,...}`, `ShotResult`, `RuleResult`, `RunState`, `SaveEnvelope{schemaVersion,engineVersion,revision,...}`. Eventos `shot_started`, `ball_collision`, `cushion_hit`, `ball_potted`, `shot_ended`, `combo_detected`, `round_ended`. Evitar dependencias gráficas en el núcleo y lógica de puntuación en el render. Versionar contratos antes de trabajo paralelo. Los atributos especiales que afectan a física deben participar también en predicción, CPU y replay.

## Física y cámaras
Patrón del [estudio aportado](research/01-billar-3d-web-tecnicas.md): plano XZ, unidades metros, mesa 2,54×1,27 m y bola 57,15 mm como referencia; geometría configurable; bandas polilíneas con fillets, troneras circulares. Paso fijo 1/120 s, subpasos adaptativos con desplazamiento máximo 0,1R (mínimo 4 como punto de partida), acumulador y render interpolado. Modelo v/r/sw (velocidad, rodadura, giro lateral); rozamiento de deslizamiento/rodadura, efecto lateral, impulsos y restitución. Restituciones de referencia 0,95 bola-bola / 0,78 banda; calibrar. Evitar túneles y contactos duplicados. Determinismo entre plataformas debe probarse, no se garantiza por usar paso fijo: orden estable, RNG con semilla, redondeo/canonicalización y versión de motor; estudiar divergencias. Sin saltos ni física vertical inicialmente.

Three.js: una escena, cámara ortográfica cenital y cámara perspectiva/orbital; cambio conserva estado. Cámara tras blanca y PiP son ampliaciones opcionales. Guía normal mediante raycast contra bandas/bolas; fácil predicción de rebotes según horizonte y potencia acordados, usando simulación cuando proceda. No prometer que una guía geométrica simplificada predice todos los efectos. Estimación previa: 2D+3D compartido ~40–50% más esfuerzo que solo 2D (hipótesis no medida); motor realista 9/10, render 3D 6/10, cambio de cámara 3/10, móvil 7/10, online 9/10.

## Máquina de estados y cámara lenta
`menu → placing → aiming → charging → rolling → evaluating → next_turn / round_end → shop → next_round`. Bloquear nuevos tiros hasta resolución. Pre-simular el tiro sobre copia de estado (Worker si necesario), obtener línea temporal de eventos; reproducir con acumulación de tiempo escalada sin variar dt físico. No aplicar recompensas dos veces al predecir y reproducir. Usar ventanas de ralentización y prioridades GDD; animaciones UI pueden usar reloj real. Presupuesto de simulación y fallback: si predicción no está disponible, aplicar efecto tras detectar evento, sin modificar resultado. Replays guardan estado inicial, semilla, versión, input y acciones; un vector solo no basta sin estado inicial.

## CPU
Generar candidatos bola×tronera y posiciones fantasma, descartar trayectorias obstruidas y cortes imposibles; probar potencia y efecto, simular en copia, puntuar con las mismas reglas, incluir faltas, combos y posición futura; refinar mejores tiros y añadir error sembrado por nivel. Worker cancelable con límite de tiempo y candidatos, fallback a tiro legal. IA de carambola necesita generación específica. No usar LLM. Registrar decisión CPU o reproducirla determinísticamente para verificar partidas.

## Persistencia y API
LocalStorage: preferencias no sensibles. IndexedDB: run activa, historial, caché de perfil, cola de sincronización, replays. PostgreSQL: usuarios (Django auth), perfiles, runs, rounds, shots/registros compactos, ledger de monedas, inventario/desbloqueos, logros, resultados y tablas futuras de rankings/desafíos. Catálogos de habilidades versionados en código/datos; no duplicarlos sin necesidad. Identificadores UUID, claves foráneas, restricciones de saldo y unicidad de operaciones. Migraciones Django. No guardar credenciales en localStorage.

API propuesta (no implementada): `GET /api/v1/profile`, `GET /api/v1/catalog`, `POST /api/v1/runs`, `POST /api/v1/runs/{id}/actions`, `POST /api/v1/runs/{id}/finish`, `GET /api/v1/leaderboards` (futuro). Autenticación por sesión/cookies seguras mismo origen + CSRF; permisos por propietario, rate limits, validación de tamaños, transacciones e idempotencia. No aceptar saldo o puntuación absolutos arbitrarios. Invitado local no requiere cuenta; sincronización de invitado y partidas offline con cuenta requiere una política explícita.

### Integridad y offline
Servidor autoritativo sobre economía sincronizada; separar progreso local no verificado del saldo competitivo. En MVP, si no hay verificador de física, no presentar puntuaciones como verificadas ni conceder recompensas competitivas a partir de claims del cliente. Propuesta: semilla y versión del servidor, registrar acciones/tiros, reproducir núcleo TS en Node en servidor con presupuesto de CPU cuando se incorporen rankings. Validar secuencia, reglas, compras y rewards; ledger idempotente para impedir doble cobro. Esto no impide bots ni garantiza antitrampas completo. Resolver conflictos por revisión y operaciones, no sobrescribir saldo por último escritor. Exportación JSON con validación de esquema; no importar monedas arbitrarias a economía competitiva.

## Rendimiento
Texturas horneadas WebP, geometría procedural, instancing, PBR/RoomEnvironment PMREM, iluminación suave; presupuesto de píxeles, resolución adaptativa, desactivar sombras/reflejos/postprocesado por escalones, fallback de calidad ante pérdida de contexto. PiP supone segundo render; no activar en baja calidad. Audio desbloqueado tras interacción. No depender de CDNs para ejecución offline.
