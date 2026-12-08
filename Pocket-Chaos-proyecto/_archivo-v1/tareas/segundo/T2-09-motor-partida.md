# 🔁 El director de orquesta

**Para:** alguien de 2º · **Duración aproximada:** un par de semanas · *Ficha T2-09* · **Serás mentor de** quienes hagan el HUD, los menús y el tutorial.

Tenemos física, gráficos, menús, sonidos… pero alguien tiene que decidir **qué toca en cada momento**: ahora estás apuntando, ahora las bolas ruedan, ahora se cuentan los puntos, ahora le toca a la CPU, ahora se abre la tienda. Ese es el motor de partida, el director de orquesta. Tu reto es que todo fluya sin que nada se pise.

**Lo que hay que conseguir:**
- Las fases de una partida bien definidas y con transiciones claras: menú, presentación de ronda, colocar la blanca, apuntar, cargar, calcular el tiro, reproducirlo, evaluar, turno de la CPU, fin de ronda, cartas, tienda… Si algo intenta saltarse un paso, que se note.
- El bucle del juego: que la imagen se actualice suave, que se pueda acelerar o frenar (para la cámara lenta) y que se pause si cambias de pestaña.
- La idea clave: el tiro se **calcula entero** en cuanto el jugador suelta, y luego se **reproduce** en pantalla. Así sabemos de antemano cuándo entrarán las bolas, y la cámara lenta puede anticiparse.
- Un puente para que los menús y el HUD puedan leer lo que pasa en la partida sin tocarlo.
- Un primer modo de práctica libre: tirar sin reglas, solo por el gusto de hacerlo.

**Sabrás que está bien cuando…** se pueda jugar una práctica libre en 2D y 3D, con las bolas entrando, y cuando a cámara lenta el resultado sea exactamente el mismo que a velocidad normal.

**Tu otro papel:** vas a acompañar a tres compañeros de 1º. Reserva tiempo para ellos; es parte de la tarea.
