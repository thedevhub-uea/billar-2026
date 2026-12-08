# 📜 Las reglas del billar de toda la vida

**Para:** alguien de 2º · **Duración aproximada:** un par de semanas · *Ficha T2-10*

Además del modo roguelike, Pocket Chaos tiene el Duelo: billar tradicional contra la CPU. Ahí mandan las reglas de siempre, y tienen que estar bien. Nada enfada más que perder por una falta que no lo era. Tu trabajo es que el juego sepa, después de cada tiro, si ha habido falta, a quién le toca y si alguien ha ganado.

**Lo que hay que conseguir:**
- **Bola 8:** quien mete primero se queda con las lisas o las rayadas; la 8 se mete al final; meterla antes de tiempo, o junto con la blanca, hace perder.
- **Bola 9:** hay que tocar primero la bola más baja que quede; gana quien mete la 9 de forma legal, aunque sea de rebote.
- **Faltas comunes:** meter la blanca o no tocar ninguna bola. El rival coloca la blanca donde quiera.
- **Turnos:** si metes bien, sigues tirando.
- La versión para el modo roguelike, donde juegas solo y una falta te cuesta la racha.

**Cómo trabajar:** las reglas no necesitan gráficos ni física real. Puedes describir a mano un tiro ("la blanca tocó la 3, entraron la 3 y la 5") y comprobar que el veredicto es correcto. Las reglas están en `docs/04`.

**Sabrás que está bien cuando…** alguien del club que juegue al billar de verdad pruebe cien situaciones raras y no encuentre ninguna falta mal pitada.

**Pensando en el futuro:** la bola 8 se necesita antes (para el primer duelo contra la CPU); la bola 9 puede llegar más tarde.
