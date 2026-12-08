## 🎱 Pocket Chaos — Proyecto Anual 2026
🌍 **Español** · [English](README.en.md) · 📚 [Documentación](docs/) · 🧩 [Tareas](tareas/README.md)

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
    │   ├── physics/        → Grupo 1
    │   ├── render/         → Grupo 2
    │   ├── cameras/        → Grupo 2
    │   ├── effects/        → Grupos 2 y 7
    │   ├── input/          → Grupo 2
    │   ├── rules/          → Grupo 3
    │   ├── scoring/        → Grupo 3
    │   ├── ai/             → Grupo 3
    │   ├── run/            → Grupo 4
    │   ├── abilities/      → Grupo 4
    │   ├── ui/             → Grupo 6
    │   ├── audio/          → Grupo 7
    │   ├── engine/         → Grupo 5
    │   └── storage/        → Grupo 5
    ├── shared/             → Tipos y eventos comunes (todos)
    ├── backend/            → Grupo 5
    ├── tests/
    ├── assets/             → Grupo 7
    ├── docs/
    └── README.md

## 🚀 Instalación y Ejecución

**Requisitos:** Node.js 20 o superior, pnpm y Git.

Instalar dependencias:

    pnpm install

Ejecutar el juego:

    pnpm dev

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
