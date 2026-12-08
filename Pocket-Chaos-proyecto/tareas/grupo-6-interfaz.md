## 🧭 Grupo 6 — Interfaz, Menús y Contenido

## 📋 Descripción General

Este grupo, formado por **alumnos de 1º**, se encarga de todo lo que el jugador lee y toca fuera de la mesa: el menú principal, los ajustes, la información en pantalla mientras se juega, la tienda, la elección de cartas y las pantallas de victoria y derrota.

También escribe el contenido del juego: el catálogo de poderes, el tutorial y el manual.

## 🎯 Objetivo

Desarrollar una interfaz fácil de entender y agradable de usar, en la que cada pantalla invite a seguir jugando y cualquiera entienda el juego en dos minutos.

## ⚙️ Funcionamiento

### Menús y Ajustes

El menú principal permite empezar partida en modo rondas o en modo duelo, continuar una partida guardada y entrar en los ajustes de sonido, gráficos y dificultad.

### Información en Pantalla

Mientras se juega, se muestran la ronda, el objetivo, los tiros que quedan, la racha y los puntos. Tras cada tiro aparece el desglose de lo que ha sumado.

### Tienda y Cartas

Entre rondas, la tienda enseña los poderes disponibles con su precio y su descripción, y el jugador elige qué cartas quedarse.

### Catálogo de Poderes

El grupo inventa y describe las bolas especiales, las cartas y los amuletos: nombre, descripción, precio y efecto. El catálogo se escribe como datos que el Grupo 4 convierte en mecánicas.

### Tutorial y Manual

Un tutorial jugable enseña paso a paso a apuntar, tirar y usar los poderes, y un manual corto resume las reglas.

### Conexión con Otros Grupos

- Trabaja con **datos de prueba** desde el primer día, sin esperar a los demás.
- Entrega al **Grupo 4** el catálogo de poderes y recibe sus datos de rondas, tienda y cartas.
- Recibe del **Grupo 3** el desglose de puntos de cada tiro.
- Usa el estilo visual del **Grupo 7**.
- El **Grupo 5** le ayuda a conectar sus pantallas con el juego.

## 📌 Requisitos Técnicos

- Hacer bocetos de todas las pantallas antes de programarlas
- Separar los textos del código para que puedan traducirse (sistema de localización)
- Permitir usar todos los menús solo con teclado
- Escribir el catálogo de poderes en un formato de datos (por ejemplo, JSON) que pueda leer el juego

## 💡 Sugerencias

- Diseñar primero en papel o en una herramienta de bocetos y enseñarlo al resto de grupos
- Crear componentes reutilizables como `Button`, `Panel` y `PowerCard`
- Escribir las descripciones de los poderes en frases cortas, con números concretos
- Probar el tutorial con personas que no conozcan el juego y apuntar dónde se atascan

## ✅ Criterios de Aceptación

- [ ] Los menús se pueden usar solo con teclado
- [ ] Todas las pantallas funcionan conectadas al juego
- [ ] Cualquier persona entiende qué hace cada poder leyendo su descripción
- [ ] Ningún texto visible para el jugador está escrito directamente en el código
- [ ] Tres personas nuevas completan el tutorial sin ayuda
