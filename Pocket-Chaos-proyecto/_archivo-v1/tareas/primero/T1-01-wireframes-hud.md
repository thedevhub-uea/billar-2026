# 📊 Lo que ve el jugador mientras juega

**Para:** alguien de 1º · **Te acompaña:** quien lleve el motor de partida · **Duración aproximada:** un par de semanas · *Ficha T1-01*

Cuando juegas, tus ojos están en la mesa, pero de vez en cuando miras a la esquina para saber cómo vas: cuántos tiros te quedan, cuánto te falta para el objetivo, si vas de racha… Esa información que flota encima del juego se llama **HUD**, y es tu territorio. Si está bien hecha, el jugador ni se da cuenta de que existe; si está mal, le tapa la mesa o le confunde.

**Lo que tiene que contar:** en qué ronda estás y cuántos puntos pide, una barra que se va llenando hacia el objetivo, los tiros que quedan (mejor como iconos que como número), la racha que llevas ("Racha ×1,4"), las monedas, los amuletos que llevas puestos y las cartas en la mano.

**El momento estrella:** cuando el jugador mete bolas, queremos que vea cómo se construye la puntuación. Primero aparecen los puntos, luego el multiplicador y luego el total sube contando, con su sonido. Es lo que hace que un tiro bueno se sienta *enorme*.

**Por dónde empezar:**
1. Lee la parte de puntuación de las reglas (`docs/04`) para entender qué significa cada número.
2. Dibuja en papel cómo quedaría todo, una versión para pantalla ancha y otra para una más cuadrada. Enséñasela a tu compañero de 2º antes de programar nada.
3. Hazlo en React con piezas pequeñas: una para la barra de objetivo, otra para los tiros, otra para la racha…
4. No esperes a que el juego exista: inventa unos datos de partida y monta una página de pruebas con botones como "simular doblete" o "romper racha" para ver cómo reacciona tu HUD.

**Sabrás que está bien cuando…** alguien que no conoce el juego mire la pantalla tres segundos y te sepa decir cómo va la partida. Y cuando ninguna tronera quede tapada.

**Un consejo:** que los números se lean bien siempre, con buen contraste y sin que bailen al cambiar. Te enseñaremos a comprobarlo.

**Sobre la IA:** te puede ayudar mucho con el CSS y las animaciones, pero los componentes escríbelos tú y entiende cada línea.
