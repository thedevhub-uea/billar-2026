# 🧮 Hacer el solucionario de la puntuación

**Para:** alguien de 1º · **Te acompaña:** quien lleve la puntuación · **Duración aproximada:** una semana · *Ficha T1-08*

Antes de que nadie programe cómo se cuentan los puntos, alguien tiene que decir **qué debería salir** en cada situación. Es como hacer el solucionario de un examen antes de corregirlo. Luego, cuando el código exista, tus casos dirán si está bien o mal. Así trabajan muchos equipos profesionales, y tiene nombre: TDD.

**Lo que vas a hacer:**
1. Lee con calma cómo se puntúa en las reglas (`docs/04`, apartado 3.3) y resuelve tres ejemplos a mano, en papel.
2. Escribe al menos 25 situaciones con su resultado esperado y una frase que explique la cuenta. Algunas ideas:
   - Una bola que entra sin tocar bandas: 100 puntos.
   - Una bola que toca dos bandas y entra: 150.
   - Una bola que toca dos bandas y **no** entra: 0.
   - Dos bolas a la vez que no van seguidas (la 3 y la 7): (100 + 100) × 2 = 400.
   - Dos bolas a la vez que sí van seguidas (la 1 y la 2): (100 + 120) × 2 = 440.
   - Las bolas 1, 2, 4, 5 y 6 en tiros distintos: factores 1,0 / 1,2 / 1,0 / 1,2 / 1,4.
   - Una racha que sobrevive a un tiro fallado, y otra que se rompe con una falta.
   - Meter las tres últimas bolas de golpe (Chaos Clear) y meter las dos últimas (que no lo es).
3. Pásalos al formato de pruebas del proyecto. Tu compañero de 2º te enseña cómo; de momento quedarán "en espera" hasta que el código exista.

**El mejor resultado posible:** encontrar un caso en el que las reglas no estén claras. Si te pasa, apúntalo y llévalo a la reunión. Eso nos ahorra un lío enorme más adelante.

**Sabrás que está bien cuando…** cualquiera del club pueda leer tus casos y entender cómo se puntúa sin haber leído las reglas.
