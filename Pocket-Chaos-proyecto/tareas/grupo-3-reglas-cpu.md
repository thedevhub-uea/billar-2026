## 🤖 Grupo 3 — Reglas, Puntuación y CPU
---
## 📋 Descripción General

Grupo formado por **alumnos de 2º**. Decide qué significa cada tiro. Aplica las reglas del billar (faltas, turnos, quién gana), calcula la puntuación del modo arcade (combos, rachas por orden numérico, bonus por bandas, vaciar la mesa de golpe) y construye el rival controlado por la CPU.

La CPU debe jugar con las mismas reglas y la misma física que el jugador, sin trampas, y con varios niveles de dificultad.

## 🎯 Objetivo

Que las reglas sean justas, que la puntuación sea emocionante y fácil de entender, y que la CPU sea un rival creíble que a veces la clava y a veces falla.

## 🗺️ Hoja de Ruta

| Fase | Descripción | Estado |
|------|-------------|--------|
| 1 | Casos de prueba de la puntuación (qué debe salir en cada situación) | 📋 Todo |
| 2 | Reglas de bola 8: faltas, turnos y victoria | 📋 Todo |
| 3 | Sistema de puntuación: bandas, rachas, combos y Chaos Clear | 📋 Todo |
| 4 | CPU básica que elige y ejecuta tiros | 📋 Todo |
| 5 | Niveles de dificultad de la CPU | 📋 Todo |
| 6 | Reglas de bola 9 | 📋 Todo |

## 🤝 Trabajo con Otros Grupos

- Recibe del **Grupo 1** lo que ocurre en cada tiro.
- Entrega al **Grupo 4** la puntuación para que avancen las rondas.
- Entrega al **Grupo 6** el desglose de puntos para mostrarlo en pantalla.

## ✅ Criterios de Aceptación

- [ ] Se puede jugar una partida completa contra la CPU
- [ ] Ninguna falta se pita mal en los casos de prueba
- [ ] La puntuación coincide con todos los casos de prueba
- [ ] La CPU decide sin congelar la pantalla
