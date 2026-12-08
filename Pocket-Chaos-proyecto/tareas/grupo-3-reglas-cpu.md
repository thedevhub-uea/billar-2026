## 🤖 Grupo 3 — Reglas, Puntuación y CPU

## 📋 Descripción General

Este grupo, formado por **alumnos de 2º**, decide qué significa cada tiro. Aplica las reglas del billar, calcula la puntuación del modo arcade y construye el rival controlado por la CPU.

La CPU juega con las mismas reglas y la misma física que el jugador, sin trampas, y con varios niveles de dificultad.

## 🎯 Objetivo

Desarrollar unas reglas justas, una puntuación emocionante y fácil de entender, y una CPU que sea un rival creíble: que a veces la clave y a veces falle.

## ⚙️ Funcionamiento

### Reglas del Billar

A partir del registro de cada tiro, el sistema decide si ha habido falta, a quién le toca y si alguien ha ganado. Primero se implementan las reglas de bola 8 y después las de bola 9.

### Puntuación

Cada tiro suma puntos según lo ocurrido: bolas metidas, bandas tocadas, rachas por orden numérico, combos de varias bolas a la vez y el Chaos Clear al vaciar la mesa de golpe. El resultado se entrega desglosado para poder enseñarlo en pantalla.

### Rival de la CPU

La CPU busca qué bolas se pueden meter y en qué troneras, descarta los tiros imposibles, simula con la física varias fuerzas y efectos para cada tiro posible, puntúa cada resultado y se queda con el mejor. Después le añade un pequeño error a propósito, mayor cuanto más fácil sea el nivel.

### Conexión con Otros Grupos

- Recibe del **Grupo 1** lo que ocurre en cada tiro.
- Entrega al **Grupo 4** la puntuación para que avancen las rondas.
- Entrega al **Grupo 6** el desglose de puntos para mostrarlo en pantalla.

## 📌 Requisitos Técnicos

- Implementar las reglas y la puntuación como lógica pura, sin depender de los gráficos
- Escribir los casos de prueba de la puntuación antes que el código
- Ejecutar la CPU en segundo plano (Web Worker) con un límite de tiempo, para no congelar la pantalla
- Garantizar que, si algo falla, la CPU haga al menos un tiro legal
- Hacer que la CPU sepa colocar la blanca cuando le toca

## 💡 Sugerencias

- Representar las faltas y los tipos de bonus mediante enums
- Usar funciones como `evaluateShot()`, `calculateScore()` y `chooseShot()`
- Crear una herramienta que enfrente CPU contra CPU muchas veces para comprobar que los niveles están bien separados
- Empezar con una CPU muy simple que tire a la bola más cercana y mejorarla poco a poco

## ✅ Criterios de Aceptación

- [ ] Se puede jugar una partida completa contra la CPU
- [ ] Ninguna falta se pita mal en los casos de prueba
- [ ] La puntuación coincide con todos los casos de prueba
- [ ] La CPU decide en un par de segundos como mucho y sin congelar la pantalla
- [ ] La CPU difícil le gana a la fácil casi siempre
