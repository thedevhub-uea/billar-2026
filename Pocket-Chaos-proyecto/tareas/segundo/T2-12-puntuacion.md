# ✖️ La máquina de contar puntos

**Para:** alguien de 2º · **Duración aproximada:** un par de semanas · *Ficha T2-12* · **Serás mentor de** quien escriba los casos de prueba de la puntuación.

Aquí está el corazón "Chaos" del juego. Cada tiro se convierte en puntos según cuántas bolas entran, si van en orden, cuántas bandas han tocado y qué poderes lleva el jugador. Si esto falla, el jugador lo nota enseguida y deja de confiar en el juego. Tu reto es que la cuenta sea **exacta, siempre igual y fácil de enseñar** en pantalla.

**Lo que hay que conseguir** (las reglas completas están en `docs/04`, apartado 3.3):
- Puntos por bola, más un extra por cada banda que tocó antes de entrar. Si no entra, no cuenta nada.
- La racha: cada bola que sigue a la anterior en número suma un poquito al multiplicador, y la racha dura entre tiros hasta que se rompe.
- El multiplicador por meter varias bolas en el mismo tiro.
- El Chaos Clear: vaciar la mesa de golpe con al menos tres bolas.
- Un sitio ordenado donde las cartas, los amuletos y las bolas especiales puedan enganchar sus efectos, siempre en el mismo orden.
- Un desglose completo de cada tiro, para que el HUD pueda enseñar "puntos × multiplicador = total" paso a paso.

**Tienes ayuda:** un compañero de 1º va a escribir antes que tú el "solucionario": decenas de situaciones con su resultado esperado. Cuando tu código las pase todas, vas bien. Repasad juntos los casos raros.

**Sabrás que está bien cuando…** pasen todos los casos de tu compañero, y cuando el ejemplo de las bolas 1, 2, 4, 5 y 6 dé justo lo que dicen las reglas.

**Ojo con esto:** si encontráis algo que las reglas no dejan claro, no lo decidáis por vuestra cuenta: llevadlo a la reunión.
