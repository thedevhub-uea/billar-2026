## 🎱 Grupo 1 — Física de Bolas, Bandas y Troneras

## 📋 Descripción General

Este grupo, formado por **alumnos de 2º**, se encarga del corazón del juego: cómo se mueven y chocan las bolas. Si el tiro no se siente como un billar de verdad, nada de lo demás funcionará.

El trabajo incluye el movimiento de las bolas sobre la mesa, los efectos de la blanca, los choques entre bolas, los rebotes en las bandas y la entrada en las troneras.

## 🎯 Objetivo

Desarrollar un motor de física que haga que las bolas rueden, frenen, reboten y entren en las troneras de forma creíble, y que dé siempre el mismo resultado ante el mismo tiro.

## ⚙️ Funcionamiento

### Movimiento de las Bolas

Al recibir el golpe, la bola primero resbala, después rueda y se va frenando poco a poco hasta pararse. El cálculo se hace a ritmo fijo (por ejemplo, 120 veces por segundo), para que el resultado no dependa de si el ordenador es rápido o lento.

### Efectos de la Blanca

Según dónde se golpee la blanca, la bola vuelve hacia atrás (retroceso), sigue hacia delante tras el choque (seguir) o se abre al rebotar en la banda (lateral).

### Choques, Bandas y Troneras

Las bolas chocan entre sí y con las bandas sin atravesarse nunca. Las troneras detectan cuándo entra una bola y cuándo se queda en el borde, para poder celebrar el "¡casi!".

### Registro del Tiro

Cada tiro se calcula entero hasta que todas las bolas se paran, y se apunta lo que ha pasado por el camino: qué bolas han chocado, cuántas bandas ha tocado cada una y cuáles han entrado.

### Conexión con Otros Grupos

- Entrega al **Grupo 2** las posiciones de las bolas para dibujarlas.
- Entrega al **Grupo 3** el registro de cada tiro para puntuar y para la CPU.
- Acuerda con el **Grupo 4** cómo afectan las bolas especiales a la física.

## 📌 Requisitos Técnicos

- Implementar la física sin depender de los gráficos ni del navegador, porque la CPU la usará para simular miles de tiros sin dibujar nada
- Usar un paso de tiempo fijo para que la simulación sea determinista
- Ofrecer una forma de lanzar un tiro indicando dirección, potencia y punto de impacto
- Manejar los casos límite: bolas que se tocan al empezar, tiros muy fuertes o choques simultáneos

## 💡 Sugerencias

- Partir del modelo que explica el estudio técnico de la carpeta de documentación, y mejorarlo o proponer otro
- Usar métodos como `simulateShot()`, `step()` y `resolveCollision()`
- Montar un visor de depuración muy sencillo para ver las bolas moverse sin esperar a los gráficos 3D
- Crear una batería de tiros de prueba y lanzar miles de tiros al azar para cazar errores
- Pedir a la IA que derive las ecuaciones y comprobarlas con un ejemplo a mano

## ✅ Criterios de Aceptación

- [ ] Las bolas nunca se atraviesan ni atraviesan las bandas
- [ ] El mismo tiro da siempre el mismo resultado
- [ ] El retroceso, el seguir y el efecto lateral funcionan de forma reconocible
- [ ] Diez mil tiros al azar terminan sin que ninguna bola salga disparada
- [ ] Los tiros de prueba pasan en su totalidad
