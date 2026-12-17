# ✨ Modo Roguelike: Mesas, Rondas, Tienda y Comodines

> **Estado: propuesta de diseño (borrador).** Este documento recoge la idea de la tarea [04 · Modo Roguelike](../tareas/04-roguelike.md) tal como la plantea quien la lleva. **Cambia varias reglas** de [04-reglas-y-diseno.md §3](04-reglas-y-diseno.md) (estructura de la partida, objetivo de cada ronda y moneda). Hasta que el equipo lo apruebe, ese documento sigue siendo la referencia. Todas las cifras son **iniciales** y se ajustarán con el simulador y con las pruebas con compañeros.

## 1. Resumen

Una partida recorre **7 mesas de billar**. En cada mesa se juegan **4 rondas** y la última de ellas es un **jefe**. Cada ronda da **5 tiradas**. Para superarla hay que **meter todas las bolas de la mesa**: ya no se juega por puntos. Igual que en el billar de siempre, **si metes una bola, vuelves a tirar** sin gastar tirada.

Entre rondas el jugador cobra **fichas de casino**, pasa por la **tienda (la barra del bar)** y compra **comodines** que cambian su forma de jugar. Si supera las 7 mesas, gana la partida y puede elegir si **sigue jugando**.

| Concepto | Valor |
|---|---|
| Mesas por partida | 7 |
| Rondas por mesa | 4 (la 4.ª es el jefe) |
| Rondas en total | 28 |
| Tiradas por ronda | 5 |
| Objetivo de la ronda | Meter todas las bolas |
| Si metes una bola | Vuelves a tirar gratis |
| Moneda | Fichas de casino |

## 2. Estructura de la partida

```
Mesa 1/7: Ronda 1 → Tienda → Ronda 2 → Tienda → Ronda 3 → Tienda → Ronda 4 (JEFE) → Tienda
Mesa 2/7: ...
...
Mesa 7/7: Ronda 4 (JEFE) → 🏆 Victoria → ¿Seguir jugando?
```

- **Las mesas** cumplen el papel que tienen las "apuestas" 1 a 8 en otros roguelikes de cartas: marcan el tramo de dificultad. Cada mesa es distinta porque tiene **su propio jefe**.
- **Al superar la Ronda 4 de la Mesa 7** se muestra la pantalla de victoria con dos opciones:
  - **Terminar:** se guarda la partida como ganada.
  - **Seguir jugando (modo infinito):** se continúa con mesas extra (8, 9, …) y la dificultad sigue subiendo. La victoria ya queda registrada aunque luego se pierda.

## 3. La ronda

### 3.1 Regla básica
- El jugador tiene **5 tiradas**.
- **Tiro extra (como en el billar de siempre):** si en un tiro entra al menos una bola, el jugador **vuelve a tirar sin gastar tirada**. La tirada solo se gasta cuando un tiro no mete ninguna bola o cuando se hace falta. Por eso, en una sola tirada se pueden encadenar varios tiros.
- **Gana la ronda** en cuanto mete **todas las bolas** que hay en la mesa.
- **Pierde la partida** si gasta las 5 tiradas y queda alguna bola en la mesa, salvo que la *Bola Calavera* lo evite.

### 3.2 La bola negra (8)
- La bola negra está **siempre en la mesa**, en todas las rondas, y cuenta dentro del total de bolas.
- Como en el billar de siempre, **tiene que ser la última** en entrar.
- *Propuesta:* si entra antes de tiempo, es **falta**: vuelve a su punto, se pierde la tirada y se corta el tiro extra. El comodín **Ocho Libre** quita este requisito.

### 3.3 Escalado de dificultad
Como el objetivo ya no son puntos, lo que escala es **cuántas bolas hay que meter**. Crece en proporción a la mesa y a la ronda:

```
bolas(mesa, ronda) = min(15, 2 + mesa + ronda)
```

| Mesa | R1 | R2 | R3 | R4 (jefe) |
|---|---|---|---|---|
| 1 | 4 | 5 | 6 | 7 |
| 2 | 5 | 6 | 7 | 8 |
| 3 | 6 | 7 | 8 | 9 |
| 4 | 7 | 8 | 9 | 10 |
| 5 | 8 | 9 | 10 | 11 |
| 6 | 9 | 10 | 11 | 12 |
| 7 | 10 | 11 | 12 | 13 |

- En el **modo infinito**, cuando se llega al tope de 15 bolas, la dificultad sube por otras vías: menos tiradas, dos jefes a la vez, etc. (pendiente de diseñar).
- La colocación de las bolas en la mesa se genera con la **semilla** de la partida.
- ⚙️ La fórmula es un punto de partida. El tiro extra facilita bastante las cosas, así que es muy probable que haga falta subir la curva. El simulador dirá si es justa.

### 3.4 Puntuación (secundaria)
Los puntos **no deciden la ronda**, salvo con el jefe *El Transeúnte*. Aun así se siguen contando con la fórmula de [04-reglas-y-diseno.md §3.3](04-reglas-y-diseno.md) (bandas, varias bolas en el mismo tiro y racha de orden), porque los usan algunos jefes y comodines. Pendiente: si los puntos también dan fichas.

## 4. Jefes

- En cada mesa, la **Ronda 4** es un jefe con una **habilidad especial** que cambia las reglas de esa ronda.
- Hay **8 jefes** y **7 mesas**. Con la semilla se decide qué jefe toca en cada mesa, así que en cada partida queda uno fuera y el orden cambia.
- Antes de empezar la ronda se anuncia qué jefe es y qué hace.

| Jefe | Habilidad |
|---|---|
| **El Transeúnte** | Para ganar, además de meter todas las bolas, hay que **llegar a una puntuación mínima**. Propuesta inicial: `150 × número de bolas`. |
| **La Gota** | Solo hay **1 tirada**. Hay que meter todas las bolas encadenando tiros extra sin fallar ninguno. |
| **El Fantasma** | **La primera vez** que la bola blanca toca una bola, **la atraviesa** sin moverla. A partir del **segundo toque**, esa bola es normal. Cada bola lleva su propia cuenta. |
| **La Tapadera** | En las **2 primeras tiradas no se puede meter ninguna bola**: las troneras están tapadas. Solo quedan 3 tiradas útiles. |
| **Asimetría** | Las **bolas pares no dan ningún punto ni beneficio** en esta ronda: no puntúan ni activan comodines. Aun así hay que meterlas. |
| **El Cable** | Los **comodines con mecánicas parecidas no funcionan**. Por ejemplo, si el jugador lleva 3 comodines que trabajan con la bola 8, ninguno de ellos funciona esta ronda. |
| **El Humo** | En cada tirada hay **1 probabilidad entre 6** de que **no se vea nada**: solo la posición de la bola blanca. |
| **La Factura** | Después del primer tiro, **todas las bolas se vuelven misteriosas**: no se ve ni su color ni su número. |

### 4.1 Detalles de los jefes
- **El Cable** necesita que cada comodín tenga **etiquetas** en el catálogo (por ejemplo `bola-negra`, `rebote`, `fichas`, `pares-impares`). *Propuesta:* si 2 o más comodines equipados comparten una etiqueta, todos esos se desactivan durante la ronda.
- **El Humo** decide al **empezar cada tirada**, con la semilla, si esa tirada va a ciegas.
- **La Factura** y **El Humo** combinan mal con la regla de la bola negra: el jugador puede meterla antes de tiempo sin saberlo. Es un riesgo que hace interesante al jefe, pero hay que probar que no resulte injusto.
- **La Tapadera:** propuesta de que las troneras se cierren físicamente, de modo que las bolas reboten en ellas en vez de entrar y luego volver a la mesa.

Ideas de reserva para más adelante: troneras tapiadas de forma fija, mesa inclinada, paño mojado (más rozamiento) y anulador (desactiva un comodín al azar).

## 5. Economía: fichas de casino

- La moneda del juego son **fichas de apuesta de casino** (virtuales, nunca dinero real).
- Se cobran al superar una ronda, **según cómo se haya superado**:

| Concepto | Fichas (inicial) |
|---|---|
| Superar una ronda | 3 |
| Cada tirada que sobre | +1 |
| Superar a un jefe | +5 |

## 6. La tienda: la barra del bar

La tienda se presenta como la **barra de un bar**. Frente a la barra hay **taburetes**, y sobre la barra están los artículos a la venta. Se divide en **tres zonas de venta**, cada una delante de su taburete.

| Zona | Contenido (propuesta) |
|---|---|
| Zona 1 | Comodines |
| Zona 2 | Bolas especiales |
| Zona 3 | Cartas y consumibles de un solo uso |

- El reparto de cada zona y lo que aparece se generan con la **semilla**.
- Pendiente: precios, número de artículos por zona y si se puede pagar para renovar el surtido.

## 7. Comodines (poderes)

### 7.1 Rarezas
De momento hay dos: **Normal** y **Legendario**. Más adelante se diseñarán más rarezas.

### 7.2 Catálogo inicial

Los nombres son provisionales.

| # | Comodín | Rareza | Etiquetas | Habilidad |
|---|---|---|---|---|
| 1 | **Bola Calavera** | Normal | `supervivencia` | Es una calavera con forma de bola de billar. **Evita que el jugador muera** si pierde una ronda. **Se gasta al usarse.** |
| 2 | **Imitador** | Normal | `copia` | **Copia la habilidad de otro comodín** equipado, elegido al azar. |
| 3 | **Transmutador** | Normal | `transformar` | Las bolas golpeadas **se transforman en otra bola diferente**, con un **palo** distinto y con **modificadores**. |
| 4 | **Doble Blanca** | Normal | `bola-blanca` | En cada una de las 5 tiradas el jugador tiene **dos bolas blancas**. |
| 5 | **Duplicador** | ⭐ Legendario | `duplicar` | Al chocar con las bolas, **hace que se dupliquen**, como **máximo dos veces**. |
| 6 | *(sin nombre)* | — | — | "Cada vez que se mete una bola…": **pendiente de definir**. |
| 7 | **Ocho Libre** | Normal | `bola-negra` | Permite **meter la bola negra en cualquier momento**, sin tener que dejarla para el final. |
| 8 | **Ocho de la Suerte** | Normal | `bola-negra`, `fichas` | Cada vez que se mete la **bola negra**, se ganan **4 fichas**. |
| 9 | **Ocho Saltarín** | Normal | `bola-negra`, `rebote` | La **bola negra rebota más** en las bandas. |
| 10 | **Par e Impar** | Normal | `pares-impares`, `rebote` | Las **bolas pares se deslizan más** (menos rozamiento) y las **impares rebotan más**. |
| 11 | **Golpe de Suerte** | Normal | `azar` | Cuantas **más bolas metas**, más probabilidad hay de **ganar la ronda automáticamente**. Es difícil que se active y, cuando lo hace, **se resetea**. |

#### Categorías y precios (propuesta inicial)

La categoría mide la **utilidad** y fija el precio en fichas. Es independiente de la rareza. Una ronda superada da unas 3-8 fichas (§5), así que un comodín de apoyo cuesta más o menos una ronda y uno decisivo, dos o tres. El catálogo está en `src/abilities/jokers.ts`.

| Categoría | Comodín | Precio | Por qué |
|---|---|---|---|
| **Decisivos** | Duplicador | 14 | Cada copia es otra ocasión de conseguir tiro extra y además da fichas |
| | Bola Calavera | 12 | Evita perder la partida entera, pero solo una vez |
| | Ocho de la Suerte | 10 | La negra se mete en todas las rondas ganadas: se amortiza en tres |
| **Sólidos** | Doble Blanca | 8 | Más opciones de embocar, pero también más riesgo de falta |
| | Ocho Libre | 7 | Evita la falta de la negra y da libertad de orden |
| | Imitador | 6 | Vale tanto como lo que copie, y no se elige |
| **De apoyo** | Par e Impar | 4 | Cambia los recorridos sin asegurar ninguna bola |
| | Golpe de Suerte | 4 | Como mucho un 5 % por tiro |
| | Transmutador | 3 | Efecto al azar. Gana valor con Par e Impar |
| | Ocho Saltarín | 2 | Solo afecta a una bola |

#### Probarlos en el sandbox

En la página principal (`/`), botón **Comodines** (tecla **J**): se equipan sin pagar y se juega una ronda de 7 bolas. Para que funcionen se han tomado estas decisiones, confirmadas por el autor del diseño y **pendientes de aprobar por el equipo**:

- **Bola Calavera:** si vas a perder la ronda, la ganas directamente y el comodín se gasta.
- **Imitador:** se sortea al empezar cada ronda. Si copia la Bola Calavera, cada derrota gasta solo uno, primero el que se equipó antes.
- **Transmutador:** el *palo* es lisa o rayada. La bola cambia al otro palo con un número libre y gana un modificador: elástica (rebota más), deslizante (menos rozamiento) o dorada (+1 ficha). La negra no cambia.
- **Doble Blanca:** las dos blancas salen a la vez con el mismo tiro. Si entra cualquiera, es falta.
- **Duplicador:** las copias son opcionales y dan 1 ficha. La negra y las copias no se duplican. Como el motor admite 16 bolas, no salen más copias cuando la mesa está llena.
- **Transmutador y Duplicador** actúan cuando se paran las bolas, para que el resultado no dependa de los fotogramas.
- **Negra antes de tiempo:** falta, como propone §3.2.

El n.º 6 no está implementado porque su habilidad sigue sin definir.

### 7.3 Detalles y dudas por comodín

Las decisiones de «Probarlos en el sandbox» (§7.2) responden a varias de estas dudas y prevalecen sobre ellas.

**1. Bola Calavera**
- ✅ Decidido: **se gasta** tras salvar al jugador una vez.
- ✅ Decidido: la ronda se da por **superada** directamente.
- Por decidir: si se cobran las fichas de la ronda.

**2. Imitador**
- El sorteo usa la **semilla**, así que la misma partida copia siempre lo mismo.
- No puede copiarse a sí mismo. Si no hay otro comodín equipado, no hace nada.
- Por decidir: si se vuelve a sortear en cada ronda o una sola vez al comprarlo.

**3. Transmutador**
- Introduce el concepto de **palo** en las bolas, que hay que definir: qué palos hay y qué hace cada uno.
- Por decidir: la lista de **modificadores** que puede recibir la bola transformada.
- Por decidir: si la bola transformada puede convertirse en la negra, o la negra en otra bola.

**4. Doble Blanca**
- Por decidir: si las dos blancas se lanzan a la vez o una detrás de otra dentro de la misma tirada, y qué pasa si una de ellas entra (falta).

**5. Duplicador (legendario)**
- Una misma bola puede duplicarse como máximo dos veces.
- Por decidir: como el objetivo es meter todas las bolas, las copias **añaden bolas a la mesa**. Hay que decidir si hace falta meter las copias para ganar o si son opcionales y dan fichas extra. Si no, el comodín legendario pondría las cosas más difíciles en lugar de ayudar.
- Por decidir: si la bola negra se puede duplicar.

**7. Ocho Libre**
- Si la negra entra antes de tiempo, no es falta y el tiro extra se mantiene.

**8. Ocho de la Suerte**
- Por decidir: si con las copias del Duplicador o con el Ocho Libre se puede meter la negra más de una vez por ronda y cobrar varias veces.

**9. Ocho Saltarín y 10. Par e Impar**
- Cambian la física de la bola: más restitución contra las bandas (rebotan más) o menos rozamiento con el paño (se deslizan más). Los valores exactos los ajusta el grupo de física.
- Si se llevan los dos, la negra (que es par) se desliza más y además rebota más.

**11. Golpe de Suerte**
- *Propuesta:* lleva un **contador de bolas metidas** que se mantiene entre rondas. Al terminar cada tirada en la que haya entrado alguna bola, se sortea con la semilla una probabilidad de `0,25 % × contador`, con un máximo del **5 %**.
- Si sale, la ronda se gana en ese momento y el contador **vuelve a 0**.
- Las cifras son orientativas para que se active pocas veces. Se ajustarán con el simulador.

### 7.4 Desbloqueos permanentes
Algunos comodines se **desbloquean de forma permanente** para partidas futuras (por ejemplo, al ganar con una mesa concreta o al vencer a un jefe). Pendiente: qué comodines y con qué condición.

## 8. Requisitos técnicos

- **Estado separado de la vista:** el estado de la partida (mesa, ronda, tiradas, fichas, comodines equipados, contadores como el de *Golpe de Suerte*) vive en un objeto propio, sin depender de la visualización.
- **Catálogo de datos:** los comodines, jefes y artículos de la tienda se leen de un catálogo (JSON o similar). No se escriben a mano en el código.
- **Cada poder es un objeto con un tipo, unas etiquetas y unos efectos**, en lugar de programar cada uno por separado. Las etiquetas las usa el jefe *El Cable*. Ejemplo:

```json
{
  "id": "ocho-de-la-suerte",
  "nombre": "Ocho de la Suerte",
  "rareza": "normal",
  "tipo": "comodin",
  "etiquetas": ["bola-negra", "fichas"],
  "efectos": [{ "evento": "alMeterBola", "condicion": { "numero": 8 }, "accion": "ganarFichas", "valor": 4 }]
}
```

```json
{
  "id": "bola-calavera",
  "nombre": "Bola Calavera",
  "rareza": "normal",
  "tipo": "comodin",
  "etiquetas": ["supervivencia"],
  "efectos": [{ "evento": "alPerderRonda", "accion": "evitarDerrota", "consumible": true }]
}
```

- **Los jefes también son datos:** cada jefe es un objeto con reglas que modifican la ronda (`tiradas`, `troneras`, `visibilidad`, `puntuacionMinima`, `desactivarPorEtiqueta`…).
- **Semilla:** todo lo aleatorio usa la semilla de la partida, para poder repetir una partida exacta. Eso incluye la colocación de las bolas, la tienda, el reparto de jefes, el Imitador, el Transmutador, El Humo y Golpe de Suerte.
- **Combinaciones de poderes:** hay que definir el orden en que se aplican los efectos y probar las combinaciones delicadas:
  - Imitador + Duplicador, e Imitador + Bola Calavera.
  - Doble Blanca + Duplicador, y Transmutador + Duplicador.
  - Ocho Libre + Ocho de la Suerte + Duplicador (cobrar varias veces por la negra).
  - Cualquier comodín de la bola negra con El Cable, Asimetría o La Factura.
- **API sugerida:** `startTable()`, `startRound()`, `endShot()`, `endRound()`, `buyItem()`, `applyPowers()`, `applyBoss()` y `continueAfterVictory()`.
- **Simulador:** juega muchas partidas automáticas para ajustar la fórmula de bolas, las fichas, los precios y las probabilidades.

## 9. Criterios de aceptación

- [ ] Se puede jugar una partida completa: 7 mesas × 4 rondas, con la pantalla final de *¿Seguir jugando?*
- [ ] Cada ronda se gana metiendo todas las bolas en 5 tiradas o menos, y meter una bola da un tiro extra.
- [ ] La bola negra tiene que ser la última, salvo con el Ocho Libre.
- [ ] El número de bolas escala con la mesa y con la ronda.
- [ ] Cada mesa tiene su jefe en la Ronda 4 y su habilidad se nota claramente.
- [ ] Las fichas se cobran y se gastan en la tienda de tres zonas.
- [ ] Todos los comodines del catálogo funcionan, también combinados entre sí.
- [ ] La misma semilla reproduce la misma partida.
- [ ] La dificultad no resulta ni imposible ni aburrida en las partidas de prueba, y la mayoría de compañeros quiere repetir.

## 10. Pendiente de decidir

1. Habilidad del comodín n.º 6 ("cada vez que se mete una bola…").
2. Qué son los **palos** de las bolas y la lista de **modificadores**.
3. Si las copias del Duplicador cuentan para el objetivo.
4. Qué pasa si la bola negra entra antes de tiempo sin el Ocho Libre: ¿falta (la propuesta) o se pierde la ronda?
5. Si los puntos dan fichas además de servir para El Transeúnte, y qué puntuación pide ese jefe.
6. En El Cable, cuántos comodines con la misma etiqueta hacen falta para que se desactiven (la propuesta es 2).
7. Precios de la tienda y contenido exacto de cada zona.
8. Nuevas rarezas, además de Normal y Legendario.
9. Cómo escala el modo infinito a partir del tope de 15 bolas.
10. Qué partes de [04-reglas-y-diseno.md](04-reglas-y-diseno.md) se sustituyen, para actualizar ese documento y [06-decisiones.md](06-decisiones.md) cuando se apruebe.
