# Tareas · Cómo funcionan

Cada archivo `.md` es **una tarea que se asigna a una persona** (o a una pareja, cuando se indica). Hay dos carpetas:

| Carpeta | Para quién | Características |
|---|---|---|
| [`segundo/`](segundo/) | 10 alumnos de 2º | Núcleo técnico, mucha autonomía, uso intensivo de IA, responsables de contratos y de revisar el trabajo de otros |
| [`primero/`](primero/) | 6 alumnos de 1º | Tareas acotadas, con pasos guiados, **mentor de 2º asignado** y datos simulados para no depender de que otros terminen |

> Un alumno de 1º puede coger una tarea de 2º si su mentor está de acuerdo. Un alumno de 2º puede ayudar en una de 1º, pero no quitársela.

## Flujo de trabajo
1. **Elegir:** escribe tu nombre en el campo *Asignado a* de la tarea (por PR o en la reunión) y crea un issue en GitHub con el mismo ID.
2. **Rama:** `feature/T2-03-integrador` (ID y un nombre corto).
3. **Trabajar** en PR pequeños. Mejor varios PR por tarea que uno gigante.
4. **PR:** incluye la descripción, el enlace a la tarea, capturas o GIF si hay algo visual y tests. Necesita **1 revisión** (2 si toca `packages/shared`).
5. **Hecho** cuando se cumple el apartado "Sabrás que está bien cuando…" de la tarea, la CI está en verde y la documentación está actualizada.

**Tamaños:** S ≈ 1 semana · M ≈ 2 semanas · L ≈ 3–4 semanas (con dedicación de club, unas 4–6 h por semana).

## Reparto orientativo
Con 10 personas en 2º y 22 tareas, cada alumno de 2º hará unas 2–3 tareas a lo largo del proyecto. Con 6 personas en 1º y 12 tareas, unas 2 cada uno. **Al principio (H0–H2) hay que cubrir primero el camino crítico:** T2-01 → T2-02 → T2-03 → T2-04 → T2-09.

## Índice de tareas

### Segundo (2º)
| ID | Tarea | Hito | Tamaño | Depende de |
|---|---|---|---|---|
| [T2-01](segundo/T2-01-repositorio-ci.md) | 🏗️ Montar la casa donde vivirá el código | H0 | S | — |
| [T2-02](segundo/T2-02-contratos.md) | 🤝 El idioma común del equipo | H0 | S | T2-01 |
| [T2-03](segundo/T2-03-fisica-integrador.md) | ⚙️ Que las bolas se muevan como bolas de verdad | H1 | L | T2-02 |
| [T2-04](segundo/T2-04-fisica-colisiones.md) | 💥 Choques, bandas y troneras | H1 | L | T2-03 |
| [T2-05](segundo/T2-05-fisica-tests-determinismo.md) | 🔒 Proteger la física de nosotros mismos | H1 | M | T2-03 |
| [T2-06](segundo/T2-06-render-threejs.md) | 🖼️ Que la mesa se vea preciosa | H2 | L | T2-02 |
| [T2-07](segundo/T2-07-camaras.md) | 🎥 Mirar la mesa desde arriba o desde el taco | H2 | M | T2-06 |
| [T2-08](segundo/T2-08-input-guias.md) | 🎯 Apuntar, cargar y tirar | H2 | M | T2-04, T2-06 |
| [T2-09](segundo/T2-09-motor-partida.md) | 🔁 El director de orquesta | H2 | M | T2-03, T2-06 |
| [T2-10](segundo/T2-10-reglas-duelo.md) | 📜 Las reglas del billar de toda la vida | H3 | M | T2-04 |
| [T2-11](segundo/T2-11-cpu-worker.md) | 🤖 Un rival que piensa | H3 | L | T2-04, T2-10 |
| [T2-12](segundo/T2-12-puntuacion.md) | ✖️ La máquina de contar puntos | H4 | M | T2-02, T2-04 |
| [T2-13](segundo/T2-13-camara-lenta.md) | 🐢 La cámara lenta que se adelanta | H4 | M | T2-09, T2-12 |
| [T2-14](segundo/T2-14-run-economia.md) | 🗺️ El viaje de 20 rondas | H5 | L | T2-12 |
| [T2-15](segundo/T2-15-habilidades.md) | ✨ Bolas mágicas, amuletos y cartas | H5 | L | T2-14, T1-06 |
| [T2-16](segundo/T2-16-jefes.md) | 👹 Los jefes | H6 | M | T2-11, T2-15 |
| [T2-17](segundo/T2-17-guardado-local.md) | 💾 Que no se pierda nada | H7 | M | T2-14 |
| [T2-18](segundo/T2-18-backend-django.md) | 🗄️ El servidor del club | H7 | L | T2-02 |
| [T2-19](segundo/T2-19-sincronizacion.md) | 🔄 Tu partida en cualquier ordenador | H7 | M | T2-17, T2-18 |
| [T2-20](segundo/T2-20-rendimiento-pwa.md) | 🚀 Que vaya fluido en cualquier ordenador | H8 | M | T2-06 |
| [T2-21](segundo/T2-21-despliegue.md) | 🌍 Publicar el juego en el servidor del club | H8 | M | T2-18 |
| [T2-22](segundo/T2-22-simulador-equilibrio.md) | ⚖️ Poner números a la diversión | H5–H6 | M | T2-12, T2-14 |

### Primero (1º)
| ID | Tarea | Hito | Tamaño | Mentor sugerido (tarea de 2º relacionada) |
|---|---|---|---|---|
| [T1-01](primero/T1-01-wireframes-hud.md) | 📊 Lo que ve el jugador mientras juega | H0–H2 | M | T2-09 |
| [T1-02](primero/T1-02-menus-ajustes.md) | 🏠 La puerta de entrada al juego | H2 | M | T2-09 |
| [T1-03](primero/T1-03-audio.md) | 🔊 Que el juego suene bien | H4 | M | T2-13 |
| [T1-04](primero/T1-04-confeti-particulas.md) | 🎉 Celebrar cada bola como se merece | H4 | M | T2-06 |
| [T1-05](primero/T1-05-texturas-bolas.md) | 🎱 Pintar las bolas con código | H2 | S | T2-06 |
| [T1-06](primero/T1-06-catalogo-datos.md) | 📖 El libro de poderes del juego | H5 | S | T2-15 |
| [T1-07](primero/T1-07-ui-tienda-cartas.md) | 🛒 La tienda y la elección de cartas | H5 | M | T2-14 |
| [T1-08](primero/T1-08-tests-puntuacion.md) | 🧮 Hacer el solucionario de la puntuación | H4 | S | T2-12 |
| [T1-09](primero/T1-09-pantallas-resultado.md) | 🏆 El momento de ganar (o de perder con dignidad) | H5 | S | T2-14 |
| [T1-10](primero/T1-10-tutorial-manual.md) | 🧭 Enseñar a jugar sin aburrir | H8 | M | T2-09 |
| [T1-11](primero/T1-11-accesibilidad.md) | ♿ Que pueda jugar todo el mundo | H8 | S | T2-20 |
| [T1-12](primero/T1-12-identidad-visual.md) | 🎨 La cara del juego: logo, colores e iconos | H0 | M | T2-06 |

## Dependencias críticas
```mermaid
flowchart LR
  T201[T2-01 Repo] --> T202[T2-02 Contratos]
  T202 --> T203[T2-03 Integrador] --> T204[T2-04 Colisiones]
  T202 --> T206[T2-06 Render] --> T207[T2-07 Cámaras]
  T204 & T206 --> T208[T2-08 Input]
  T203 & T206 --> T209[T2-09 Motor]
  T204 --> T210[T2-10 Reglas] --> T211[T2-11 CPU]
  T204 --> T212[T2-12 Puntuación] --> T213[T2-13 Cámara lenta]
  T212 --> T214[T2-14 Run] --> T215[T2-15 Habilidades] --> T216[T2-16 Jefes]
  T214 --> T217[T2-17 Guardado] --> T219[T2-19 Sync]
  T202 --> T218[T2-18 Backend] --> T219
  T218 --> T221[T2-21 Despliegue]
```

## Trabajar sin bloquearse
Cuando una dependencia no está terminada, se trabaja con **mocks**: estados de física de ejemplo en JSON, `ScoreBreakdown` inventados o un `RunState` simulado. Por eso las tareas de UI de 1º pueden empezar desde el primer día.
