## ✨ Grupo 4 — Modo Roguelike: Rondas, Tienda y Poderes

## 📋 Descripción General

Este grupo, formado por **alumnos de 2º**, construye lo que convierte un billar en Pocket Chaos. El modo principal es una partida de varias rondas en la que cada ronda pide un objetivo de puntos con tiros limitados.

Entre ronda y ronda el jugador gana monedas, visita una tienda, elige cartas y equipa amuletos que cambian su forma de jugar. Cada cierto número de rondas aparece un jefe con reglas especiales.

## 🎯 Objetivo

Desarrollar un modo de juego en el que cada partida sea distinta, las decisiones entre rondas importen y el jugador quiera echar "una más".

## ⚙️ Funcionamiento

### Rondas

Cada ronda fija un objetivo de puntos y un número de tiros. Si el jugador llega al objetivo, pasa a la siguiente ronda; si se queda sin tiros, la partida termina. El objetivo va subiendo a medida que se avanza.

### Monedas y Tienda

Al superar una ronda, el jugador gana monedas según cómo la haya superado. Con ellas compra en la tienda bolas especiales, cartas y amuletos.

### Poderes

Las bolas especiales, las cartas y los amuletos cambian la partida: multiplican puntos, alteran la física de una bola o modifican las reglas. Algunos amuletos se desbloquean de forma permanente para partidas futuras.

### Jefes

Cada cierto número de rondas aparece un jefe que cambia las reglas de la ronda (por ejemplo, troneras bloqueadas o menos tiros) y obliga a adaptarse.

### Conexión con Otros Grupos

- Recibe del **Grupo 3** la puntuación de cada tiro.
- Acuerda con el **Grupo 1** los poderes que cambian la física.
- Recibe del **Grupo 6** el catálogo de poderes y le entrega los datos para la tienda y las pantallas de cartas.
- Entrega al **Grupo 5** el estado de la partida para guardarlo.

## 📌 Requisitos Técnicos

- Implementar el estado de la partida (ronda, monedas, poderes equipados) separado de la visualización
- Leer los poderes desde el catálogo de datos del Grupo 6, sin escribirlos a mano en el código
- Usar una semilla para los elementos aleatorios, de forma que una partida se pueda repetir
- Manejar los casos de poderes que se combinan entre sí sin romper la puntuación

## 💡 Sugerencias

- Representar cada poder como un objeto con un tipo y unos efectos, en lugar de programar cada uno por separado
- Usar métodos como `startRound()`, `buyItem()` y `applyPowers()`
- Crear un simulador que juegue muchas partidas automáticas para ajustar objetivos y precios
- Probar las partidas con compañeros y apuntar dónde se aburren o se frustran

## ✅ Criterios de Aceptación

- [ ] Se puede jugar una partida completa de principio a fin
- [ ] Todos los poderes del catálogo funcionan
- [ ] Los jefes cambian la partida de forma clara
- [ ] La dificultad no es ni imposible ni aburrida en las partidas de prueba
- [ ] En las pruebas con compañeros, la mayoría quiere repetir
