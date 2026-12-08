# 📖 El libro de poderes del juego

**Para:** alguien de 1º · **Te acompaña:** quien lleve las habilidades · **Duración aproximada:** una semana · *Ficha T1-06*

Pocket Chaos tiene bolas especiales, amuletos y cartas, cada una con su nombre, su efecto, su precio y lo rara que es. Todo eso está descrito en las reglas (`docs/04`, apartado 7), pero el juego no sabe leer un documento: necesita que alguien lo pase a **datos** que pueda entender. Y de paso, que lo escriba de forma que cualquier jugador lo entienda a la primera.

**Lo que vas a hacer:**
1. Con tu compañero de 2º, decidid qué información guarda cada poder: nombre, descripción, tipo, rareza, precio, icono y cómo se desbloquea.
2. Pasa todo el catálogo a un archivo del proyecto.
3. Escribe las descripciones como si se las explicaras a un amigo en el patio: cortas, con números concretos y sin rodeos. "×3 a los puntos del tiro en que entra" funciona. "Aumenta considerablemente la puntuación" no.
4. Escribe una pequeña prueba que avise si hay dos poderes con el mismo nombre interno, si alguno que se compra no tiene precio o si algún amuleto no dice cómo se consigue.
5. **Inventa tres cartas nuevas** tuyas y preséntalas al club. Las mejores entrarán en el juego.

**Sabrás que está bien cuando…** le enseñes las descripciones a dos personas que no conocen el juego y sepan qué hace cada poder sin preguntarte.

**Por qué importa:** cuanto mejor esté este catálogo, más fácil será añadir poderes nuevos sin tocar el código del juego. Estás construyendo la base de toda la parte roguelike.
