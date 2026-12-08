# Reparto del trabajo · 14 integrantes

No se asigna a nadie por nombre ni se fija una plaza por área. Cada integrante elige tareas que le interesen, puede colaborar en varias y cambiar cuando termine una. Las áreas son un catálogo, no 14 puestos obligatorios. Acordar responsables voluntarios para dependencias críticas y evitar que todos elijan exclusivamente tareas finales.

## Áreas abiertas
| Área | Tareas posibles | Dependencia principal |
|---|---|---|
| Física | Integrador, fricción, bandas, troneras, giro, tests golden | Contratos |
| Render | Three.js, mesa, materiales, bolas, optimización | Estado físico |
| Cámaras/input | 2D/3D, apuntado, potencia, guías, táctil | Física + escena |
| CPU | Candidatos, Worker, evaluación, niveles | Física/reglas |
| Reglas | Pool y modalidad clásica, faltas, turnos | Contratos |
| Puntuación | Orden, rebotes, combos, WIN | Eventos |
| Cinemática | Predicción, cámara lenta, replay, transición | Física/eventos |
| Audio/FX | Sonidos, partículas, confeti, accesibilidad | Event bus |
| Habilidades | Bolas, cartas, amuletos y sinergias | Reglas/puntuación |
| Economía | Tienda, rondas, progresión, balance | Habilidades |
| Frontend UI | Menús, HUD, ajustes, inventario | Contratos y dirección artística |
| Backend/datos | Django, PostgreSQL, cuentas, sincronización | API acordada |
| Arte y assets | Generación gráfica (solo acceso de pago ChatGPT/Gemini), revisión | Dirección artística |
| QA/DevOps/docs | Tests, CI, despliegue local/club, documentación | Transversal |

## Tablero de elección voluntaria
Cada fila representa a una persona, no un puesto. Rellenar en reunión o PR; mantener coautores y revisores.

| Integrante | Nombre | Preferencias | Primera tarea | Revisor voluntario |
|---|---|---|---|---|
| 1 |  |  |  |  |
| 2 |  |  |  |  |
| 3 |  |  |  |  |
| 4 |  |  |  |  |
| 5 |  |  |  |  |
| 6 |  |  |  |  |
| 7 |  |  |  |  |
| 8 |  |  |  |  |
| 9 |  |  |  |  |
| 10 |  |  |  |  |
| 11 |  |  |  |  |
| 12 |  |  |  |  |
| 13 |  |  |  |  |
| 14 |  |  |  |  |

## Funcionamiento propuesto
Crear issues con ID, requisito asociado, alcance, dependencias, aceptación y tamaño. Estado: backlog → disponible → en curso → revisión → hecho. Elegir issue libre, anunciarlo y crear rama `feature/<id>-<slug>`; PR pequeño con tests, capturas si UI, descripción y revisión por otra persona. No mergear si CI falla. Acordar contratos físicos/eventos/API antes de dividir implementación; usar mocks para avanzar en paralelo. Evitar cambios cruzados de contratos sin avisar. Mantener reuniones breves de coordinación y demos de hitos; roles de coordinación y revisión voluntarios, rotatorios. No imponer herramientas de IA de pago fuera de la restricción gráfica.

## Primer lote de issues sugeridos
- CORE-01: tipos y estado de física; CORE-02: colisiones y fixtures.
- RENDER-01: escena cenital/perspectiva con estado simulado; INPUT-01: apuntado.
- RULES-01: reglas pool libre y faltas; SCORE-01: secuencias y combos con fixtures.
- CPU-01: Worker y candidatos; FX-01: bus y feedback mock.
- UI-01: wireframes/HUD con datos simulados; ART-01: identidad visual.
- DATA-01: esquema guardado; API-01: contrato y entorno local; QA-01: CI y pruebas.

Definición de terminado: aceptación comprobada, pruebas, documentación actualizada, revisión, sin secretos ni licencias pendientes.
