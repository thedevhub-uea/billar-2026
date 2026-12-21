## 🎱 Pocket Chaos — Proyecto Anual 2026
🌍 **Español** · [English](README.en.md) · 📚 [Documentación](docs/) · 🧩 [Tareas](tareas/README.md)

## Jugar y publicar

[Guía de Pocket Chaos](docs/ignite/programs/pocket-chaos-production-readiness/README.md) · [Publicación del producto](docs/ignite/programs/pocket-chaos-production-readiness/DEPLOYMENT.md)

Contra CPU y Multijugador local funcionan sin el servicio de partidas. Multijugador online ofrece invitados, cuentas mediante pasarela, salas y partida rápida. El jugador abre la página y elige modalidad. Para probar en desarrollo usa `pnpm multiplayer:local`. Para generar la web y el servicio independiente usa `pnpm build:release`. La conexión con el servicio del club queda INTEGRATION_PENDING.

---
## 📋 Descripción General

El proyecto consiste en desarrollar un videojuego completo desde cero para navegador. Se ha decidido que el juego sea un **billar arcade con progresión roguelike**, tomando como referencia _Balatro_: cada tiro puede encadenar combos y multiplicadores, y entre ronda y ronda el jugador consigue poderes que cambian la partida.

El juego tendrá vista 2D y 3D, un modo de rondas contra objetivos de puntos y un modo duelo contra la CPU.

El trabajo se organiza en **siete grupos** que avanzan en paralelo y se coordinan entre sí: cinco grupos de alumnos de 2º en las áreas técnicas y dos grupos de alumnos de 1º en interfaz, contenido, arte y sonido.

## 🎯 Objetivo

Desarrollar un videojuego funcional y jugable al final del año, con física de billar creíble, sistema de combos, progresión por rondas con tienda y poderes, rival controlado por la CPU y una interfaz atractiva con sonido y efectos.

## 👥 Grupos de Trabajo

| Grupo | Curso | Área | Tarea |
|-------|-------|------|-------|
| 1 | 2º | 🎱 Física y mesa | [Ver tarea](tareas/01-fisica.md) |
| 2 | 2º | 🖼️ Gráficos y cámaras | [Ver tarea](tareas/02-graficos.md) |
| 3 | 2º | 🤖 Reglas, puntuación y CPU | [Ver tarea](tareas/03-reglas-cpu.md) |
| 4 | 2º | ✨ Modo roguelike | [Ver tarea](tareas/04-roguelike.md) |
| 5 | 2º | 🛠️ Infraestructura y guardado | [Ver tarea](tareas/05-infraestructura.md) |
| 6 | 1º | 🧭 Interfaz y contenido | [Ver tarea](tareas/06-interfaz.md) |
| 7 | 1º | 🎨 Arte, sonido y efectos | [Ver tarea](tareas/07-arte-sonido.md) |

Cómo se forman los grupos: [tareas/README.md](tareas/README.md)

## 🗺️ Hoja de Ruta

| Fase | Descripción | Estado |
|------|-------------|--------|
| 1 | Repositorio, normas de trabajo e identidad visual | 📋 Todo |
| 2 | Física de bolas, bandas y troneras | 📋 Todo |
| 3 | Mesa en 2D y 3D, apuntado y tiro | 📋 Todo |
| 4 | Reglas de billar y partida contra la CPU | 📋 Todo |
| 5 | Puntuación, combos, cámara lenta, sonido y confeti | 📋 Todo |
| 6 | Rondas, tienda, bolas especiales, cartas y amuletos | 📋 Todo |
| 7 | Jefes y equilibrado | 📋 Todo |
| 8 | Guardado de partida y cuentas | 📋 Todo |
| 9 | Tutorial, accesibilidad, pulido y publicación | 📋 Todo |

## 🗂️ Estructura del Proyecto

    pocket-chaos/
    ├── src/
    │   ├── ignite/         → IGNITE: motor de física y gráficos 3D en uso, autocontenido y reutilizable
    │   ├── adapters/ignite/→ conecta IGNITE con los puertos del juego (única zona que conoce a ambos)
    │   ├── effects/        → Grupos 2 y 7 · pendiente
    │   ├── rules/          → Grupo 3 · pendiente (hoy son mocks en engine/mocks)
    │   ├── scoring/        → Grupo 3 · pendiente
    │   ├── ai/             → Grupo 3 · pendiente
    │   ├── run/            → Grupo 4 · pendiente
    │   ├── abilities/      → Grupo 4 · pendiente
    │   ├── ui/             → Grupo 6 · pendiente
    │   ├── audio/          → Grupo 7 · pendiente (el sonido de IGNITE vive en ignite/audio.ts)
    │   ├── engine/         → Grupo 5 · motor, máquina de estados, bus de eventos, mocks
    │   ├── storage/        → Grupo 5 · guardado local, migraciones, autoguardado
    │   ├── api/            → Grupo 5 · cliente de la API y sincronización
    │   ├── debug/          → panel provisional de desarrollo
    │   ├── app.ts          → une todas las piezas (aquí se cambian los mocks por lo real)
    │   └── main.ts         → punto de entrada del navegador
    ├── shared/             → Tipos y eventos comunes (todos)
    ├── backend/            → Grupo 5 · Django: cuentas y sincronización
    ├── deploy/             → Grupo 5 · nginx, systemd y scripts del servidor
    ├── tests/
    ├── public/             → iconos de la PWA y ficheros estáticos
    ├── docs/
    └── README.md

Cómo se conecta cada grupo con el motor: [docs/motor-y-guardado.md](docs/motor-y-guardado.md) · Ramas, revisiones y CI: [docs/flujo-de-trabajo.md](docs/flujo-de-trabajo.md)

## 🚀 Instalación y Ejecución

**Requisitos:** [Node.js 20 o superior](https://nodejs.org/) (versión LTS), [Git](https://git-scm.com/) y pnpm.

1. Activa pnpm (viene con Node, solo hay que encenderlo una vez):

        corepack enable

   Si en Windows da error de permisos, abre la terminal como administrador, o usa `npm install -g pnpm`.

2. Clona el repositorio e instala las dependencias:

        git clone <url-del-repositorio>
        cd billar-2026
        pnpm install

3. Arranca el juego:

        node server.js

   Abre <http://localhost:5173> para entrar directamente en Pocket Chaos o <http://localhost:5173/debug.html> para ver el panel de desarrollo. Usa la URL que aparece en la terminal si el puerto cambia.

El servidor de cuentas (Django) es opcional y solo hace falta para probar el inicio de sesión: [backend/README.md](backend/README.md).

Para desplegar el frontend con Node, ejecuta `pnpm install --frozen-lockfile --prod=false` y `pnpm build` durante la compilación. Conserva `dist/` en el entorno de ejecución, instala las dependencias de producción y arranca con `NODE_ENV=production node server.js`. El servidor estático escucha en `PORT` (5173 si no se define). La demo gráfica se ejecuta en desarrollo. Para servir también la API de Django, consulta [la configuración de despliegue](deploy/README.md).

La [distribución portable](docs/compiled-dist.md) funciona en raíz y subdirectorios. Si server.js recibe el prefijo completo, define PUBLIC_BASE_PATH al arrancar. La API se configura por separado.

### Comandos

| Comando | Qué hace |
|---|---|
| `node server.js` o `pnpm dev` | Arranca el juego en modo desarrollo |
| `pnpm test` | Ejecuta los tests una vez (`pnpm test:watch` los repite al guardar) |
| `pnpm coverage` | Tests con informe de cobertura en `coverage/` |
| `pnpm lint` | Revisa el estilo (`pnpm lint:fix` arregla lo que puede) |
| `pnpm format` | Formatea el código con Prettier |
| `pnpm typecheck` | Comprueba los tipos de TypeScript |
| `pnpm check` | lint + tipos + tests: lo mismo que CI. Ejecútalo antes de hacer push |
| `pnpm build` | Genera la versión publicable en `dist/` |
| `pnpm preview` | Sirve `dist/` para probar el build y la PWA |

### Problemas frecuentes

- **`pnpm: command not found`**: falta el paso 1 (`corepack enable`).
- **El puerto 5173 está ocupado**: Vite usa el siguiente libre y lo indica en la terminal.
- **Tras cambiar de rama algo no compila**: vuelve a ejecutar `pnpm install`.
- **La página sigue mostrando una versión vieja**: es la PWA. Recarga con Ctrl+Shift+R.

## 🧪 Ejecutar los Tests

    pnpm test

## 🕹️ Controles

| Tecla | Acción |
|-------|--------|
| Ratón | Apuntar |
| Click izquierdo (mantener y soltar) | Cargar potencia y tirar |
| Click derecho | Elegir efecto de la bola |
| V | Cambiar vista 2D / 3D |
| ESC | Pausar el juego |

## 🤝 Reglas de Contribución

**Idioma del código:** todo el código, comentarios y mensajes de consola deben estar en inglés. Los textos visibles para el jugador estarán en español mediante el sistema de localización.

**Nomenclatura:** camelCase para variables y funciones, PascalCase para clases y tipos, kebab-case para nombres de archivo.

**Ramas:** cada grupo trabaja en sus propias ramas (`grupo-1/nombre-cambio`) y nada entra en `main` sin la revisión de alguien de otro grupo.

**Tests:** cualquier nueva función de lógica de juego debe ir acompañada de al menos un test en tests/.

**Linting:** ejecutar `pnpm lint` antes de hacer commit. No se acepta código con errores de linting.

**Coordinación:** los tipos y eventos comunes de `shared/` solo se cambian tras avisar a todos los grupos.

**IA:** el uso de herramientas de IA para generar código está permitido, pero el autor debe entender y ser capaz de explicar el código que sube.

## ✅ Criterios de Aceptación

- [ ] El juego arranca sin errores con `pnpm dev`
- [ ] Se puede jugar una partida completa en modo rondas y en modo duelo
- [ ] Todos los sistemas principales están implementados y conectados
- [ ] El README está completo y actualizado
- [ ] Los tests pasan en su totalidad

[Motor compartido y sandbox](HANDOFF.md) · Con `pnpm dev`, abre `/` o `/debug.html`.
