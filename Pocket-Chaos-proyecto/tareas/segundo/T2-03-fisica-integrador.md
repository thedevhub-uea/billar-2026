# ⚙️ Que las bolas se muevan como bolas de verdad

**Para:** alguien de 2º con ganas de un reto serio · **Duración aproximada:** tres o cuatro semanas · *Ficha T2-03*

Esta es probablemente la tarea más importante del proyecto. Si el tiro no se siente bien, da igual cuántos multiplicadores, cartas y confetis pongamos: el juego no enganchará. Tu reto es que una bola golpeada se comporte como en una mesa de verdad: que primero resbale, luego ruede, que se frene poco a poco, que con efecto abajo vuelva hacia atrás y que con efecto lateral se abra al rebotar.

**Lo que hay que conseguir:**
- El movimiento de las bolas sobre la mesa, calculado a ritmo fijo (por ejemplo, 120 veces por segundo) para que el resultado sea el mismo vaya el ordenador rápido o lento.
- El paso de deslizar a rodar, el frenado y los tres tipos de efecto: retroceso, seguir y lateral.
- Una forma de "lanzar" un tiro con dirección, potencia y punto de impacto, y de calcularlo entero hasta que todo se pare, apuntando lo que ha pasado por el camino.
- Una ventanita de depuración, aunque sea muy fea, para ver las bolas moverse sin esperar a los gráficos 3D.

**Lo que no se negocia:** esta parte no puede depender de los gráficos ni del navegador. Tiene que poder ejecutarse sola, para que la CPU pueda simular miles de tiros sin dibujar nada.

**Tú decides cómo:** el estudio técnico de la carpeta de documentación explica un modelo que funciona bien. Úsalo como punto de partida, mejóralo o propón otro.

**Sabrás que está bien cuando…** alguien del club tire y diga "esto se siente como un billar". Y cuando puedas lanzar diez mil tiros al azar sin que ninguna bola salga disparada al infinito.

**Sobre la IA:** pídele que te derive las ecuaciones y compruébalas con un ejemplo a mano. Escribe tú las pruebas antes de pedirle el código.
