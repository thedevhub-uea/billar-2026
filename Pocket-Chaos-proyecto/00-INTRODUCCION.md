# Pocket Chaos · Introducción al proyecto

> **Break. Combo. Chaos.** Un billar web arcade con progresión roguelike, hecho por el Club de Programación (The Dev Hub).

## 1. Contexto

Pocket Chaos es un videojuego de billar para navegador. Toma la física de un billar realista y le añade lo que hace adictivo a un roguelike como Balatro: cada tiro puede encadenar combos, multiplicadores y habilidades, y cada partida (una *run*) es diferente.

La idea central de diseño es esta: **el tiro tiene que sentirse bien y la recompensa tiene que sentirse exagerada**. El billar aporta precisión y el "caos" aporta espectáculo (sonido, cámara lenta, confeti y números que crecen).

El juego tiene dos modos:

| Modo | Qué es | Rival |
|---|---|---|
| **Run Chaos** (principal) | Roguelike de 20 rondas. Cada ronda tiene un objetivo de puntos y tiros limitados. Entre rondas hay tienda, cartas y amuletos. | Solitario contra el objetivo. Las rondas 10 y 20 son un duelo contra un jefe CPU. |
| **Duelo** | Billar por turnos contra la CPU, con reglas tradicionales simplificadas. | CPU con 3 niveles. |

Las reglas completas están en [docs/04-reglas-y-diseno.md](docs/04-reglas-y-diseno.md).

## 2. Objetivos del proyecto

1. Un juego **divertido y terminado**, antes que uno enorme y a medias.
2. Que todo se pueda ejecutar **en local y gratis**, sin servicios de pago.
3. Aprender a trabajar como un equipo real: issues, ramas, PR, revisiones, tests y CI.
4. Que los alumnos de 1º aprendan de los de 2º mediante tareas con mentor.

## 3. Equipo y organización

- **16 integrantes**: 10 de 2º de carrera y 6 de 1º.
- Las tareas están en [`tareas/`](tareas/README.md), separadas en `segundo/` (complejas, núcleo técnico) y `primero/` (acotadas, con mentor de 2º asignado).
- Cada persona **elige** sus tareas. Nadie tiene un puesto fijo. Al terminar una tarea se coge otra.
- Toda tarea de 1º tiene un **mentor de 2º** que resuelve dudas y revisa el PR.

## 4. Herramientas

### Obligatorias (todas gratuitas)
| Herramienta | Versión orientativa | Uso |
|---|---|---|
| Git + GitHub | — | Control de versiones, issues, PR, CI |
| Node.js | 20 LTS o superior | Frontend y herramientas |
| pnpm (o npm) | 9+ | Gestor de paquetes con lockfile |
| VS Code (recomendado) | — | Editor; extensiones ESLint y Prettier |
| Navegador moderno | Chrome / Firefox / Edge | Pruebas y devtools |

### Stack del proyecto
| Capa | Tecnología |
|---|---|
| Lenguaje | TypeScript (modo estricto) |
| Build | Vite |
| UI (menús, HUD, tienda) | React |
| Render 2D/3D | Three.js (una sola escena con cámara cenital y cámara en perspectiva) |
| Audio | Web Audio API |
| CPU / predicción | Web Workers |
| Guardado local | IndexedDB (Dexie) + localStorage para preferencias |
| Tests | Vitest (unitarios), Playwright (E2E) |
| Backend (desde H7) | Python 3.12, Django + Django REST Framework, PostgreSQL (SQLite en desarrollo) |
| Despliegue | Nginx + Gunicorn en el servidor del club |

### Uso de IA
- **Está permitido y se recomienda** para aprender, generar borradores, tests y documentación.
- **Regla de oro:** no se sube código que no sepas explicar en la revisión. El revisor puede pedirlo.
- Nunca se pegan claves, contraseñas ni datos personales en una IA.
- La generación de imágenes con IA queda reservada a quienes ya tengan ChatGPT o Gemini de pago. Nadie está obligado a pagar.

## 5. Requisitos para empezar

1. Tener cuenta de GitHub y acceso al repositorio del club.
2. Instalar Node 20+, pnpm y Git. Comprobarlo con `node -v`, `pnpm -v` y `git --version`.
3. Clonar el repositorio, ejecutar `pnpm install` y luego `pnpm dev`. Los comandos definitivos los fijará la tarea T2-01.
4. Leer, por este orden:
   1. Esta introducción.
   2. [docs/04-reglas-y-diseno.md](docs/04-reglas-y-diseno.md): cómo se juega.
   3. [tareas/README.md](tareas/README.md): cómo se cogen y entregan las tareas.
   4. Tu tarea y los documentos que enlaza.

## 6. Mapa de la documentación

| Documento | Contenido |
|---|---|
| [docs/01-requisitos-funcionales.md](docs/01-requisitos-funcionales.md) | RF con prioridad y criterio de aceptación |
| [docs/02-requisitos-no-funcionales.md](docs/02-requisitos-no-funcionales.md) | RNF: rendimiento, seguridad, accesibilidad… |
| [docs/03-historias-de-usuario.md](docs/03-historias-de-usuario.md) | HU agrupadas por épica |
| [docs/04-reglas-y-diseno.md](docs/04-reglas-y-diseno.md) | Reglas, puntuación, economía y catálogo (versión recomendada) |
| [docs/05-arquitectura-y-contratos.md](docs/05-arquitectura-y-contratos.md) | Módulos, contratos TypeScript y eventos |
| [docs/06-decisiones.md](docs/06-decisiones.md) | Decisiones tomadas y pendientes de validar |
| [docs/07-glosario.md](docs/07-glosario.md) | Vocabulario común |

## 7. Hitos

| Hito | Resultado jugable |
|---|---|
| H0 | Repo, CI, contratos e identidad visual |
| H1 | Física con tests: las bolas chocan y entran |
| H2 | Se puede tirar en 2D y en 3D con guías |
| H3 | Duelo completo contra la CPU |
| H4 | Puntuación, combos, cámara lenta, sonido y confeti |
| H5 | Run vertical: rondas, tienda, bolas especiales, cartas y amuletos |
| H6 | Jefes, modalidad clásica y equilibrado |
| H7 | Guardado local, cuentas y sincronización |
| H8 | Pulido, accesibilidad, rendimiento y despliegue en el club |

**Regla de equipo:** no se empieza un hito nuevo sin haber jugado el anterior.
