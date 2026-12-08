## 🖼️ Grupo 2 — Gráficos, Cámaras y Control del Tiro

## 📋 Descripción General

Este grupo, formado por **alumnos de 2º**, se encarga de todo lo que el jugador ve en la mesa y de cómo interactúa con ella. Dibuja la mesa y las bolas con un estilo arcade moderno, prepara las dos vistas del juego y construye el sistema para apuntar y tirar.

También incluye la cámara lenta que se activa en los grandes combos.

## 🎯 Objetivo

Desarrollar una mesa bonita y clara que se vea fluida en los ordenadores del aula, con vista 2D y 3D, un apuntado cómodo y preciso y combos que se vivan a cámara lenta.

## ⚙️ Funcionamiento

### Escena de la Mesa

La escena muestra la mesa, las bandas, las troneras y las bolas, y actualiza cada bola con la posición que le da la física en cada momento.

### Vistas 2D y 3D

El jugador puede ver la mesa desde arriba (2D) o en perspectiva (3D) y cambiar de vista en cualquier momento con la tecla V, sin perder la partida.

### Apuntar y Tirar

El jugador apunta con el ratón, mantiene pulsado el click para cargar la fuerza y suelta para tirar. Con el click derecho elige en qué punto de la blanca golpea para darle efecto. Según la dificultad se muestran guías que indican hacia dónde irán las bolas.

### Cámara Lenta

Cuando un tiro va a acabar en un gran combo, el juego se adelanta al momento en que entran las bolas, ralentiza la acción y mueve la cámara como en una película.

### Conexión con Otros Grupos

- Recibe del **Grupo 1** dónde está cada bola.
- Recibe del **Grupo 7** la identidad visual, las texturas de las bolas y los efectos de celebración.
- Avisa al **Grupo 7** de cuándo empieza la cámara lenta para sincronizar sonido y confeti.

## 📌 Requisitos Técnicos

- Implementar el render con Three.js
- Separar el dibujado de la física: los gráficos solo leen posiciones, nunca las cambian
- Gestionar la entrada de ratón y teclado para apuntar, cargar fuerza, elegir efecto y tirar
- Adaptar la calidad gráfica al ordenador para mantener el juego fluido

## 💡 Sugerencias

- Usar una sola escena con dos cámaras (ortográfica para 2D y en perspectiva para 3D)
- Usar clases como `TableRenderer`, `CameraController` y `ShotInput`
- Empezar con bolas de colores lisos y añadir las texturas del Grupo 7 cuando estén listas
- Probar en los ordenadores más lentos del aula desde el principio, no al final

## ✅ Criterios de Aceptación

- [ ] La mesa se ve igual de clara en 2D y en 3D
- [ ] El cambio de vista es instantáneo y no afecta a la partida
- [ ] El juego va fluido en los ordenadores del aula
- [ ] Un jugador nuevo sabe apuntar y tirar sin explicación
- [ ] El número de cada bola se lee siempre
