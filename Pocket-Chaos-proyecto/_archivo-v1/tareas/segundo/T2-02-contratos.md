# 🤝 El idioma común del equipo

**Para:** alguien de 2º · **Duración aproximada:** una semana · *Ficha T2-02* · **Va justo después de montar el repositorio:** casi todo depende de esto.

Imagina que quien hace la física llama "bola embocada" a una cosa y quien hace los sonidos espera otra. El juego no suena nunca y nadie sabe por qué. Para evitarlo necesitamos un **idioma común**: cómo se describe una bola, una mesa, un tiro, lo que pasa durante el tiro y el estado de una partida. Tú escribes ese idioma, y el resto del equipo lo usará todos los días.

**Lo que hay que conseguir:**
- Las definiciones compartidas de todo lo importante: bolas, mesa, tiro, eventos (choque, banda, bola dentro, "casi"…), resultado de las reglas, desglose de puntos y estado de la run. Tienes un primer borrador en `docs/05`; mejóralo.
- Las medidas de la mesa y las troneras, y una forma de colocar las bolas al empezar (triángulo de 15 y rombo de 9).
- Un sistema de avisos para que cualquier parte del juego pueda anunciar "ha entrado una bola" y otras partes reaccionen (el sonido suena, el confeti salta, el marcador sube).
- Un generador de números aleatorios con semilla, para que dos partidas con la misma semilla sean idénticas.
- **Datos de ejemplo** (mesas y tiros ya resueltos) para que los de gráficos y menús puedan trabajar sin esperar a la física.

**Lo más importante no es el código:** cuando lo tengas, explícaselo al equipo en diez minutos. Si la gente no lo entiende, no sirve.

**Sabrás que está bien cuando…** quien hace el HUD y quien hace la física puedan trabajar cada uno por su lado y, al juntarlo, encaje a la primera.

**Una norma a partir de aquí:** cambiar este idioma común necesita el visto bueno de dos personas y avisar en el grupo del club.
