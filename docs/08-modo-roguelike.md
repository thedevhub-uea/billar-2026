# ✨ Modo Roguelike: Mesas, Rondas, Tienda y Comodines

> **Estado: propuesta de diseño (borrador).** Este documento recoge la idea de la tarea [04 · Modo Roguelike](../tareas/04-roguelike.md) tal como la plantea quien la lleva. **Cambia varias reglas** de [04-reglas-y-diseno.md §3](04-reglas-y-diseno.md) (estructura de la partida, objetivo de cada ronda y moneda). Hasta que el equipo lo apruebe, ese documento sigue siendo la referencia. Todas las cifras son **iniciales** y se ajustarán con el simulador y con las pruebas con compañeros.

## 1. Resumen

Una partida recorre **7 mesas de billar**. En cada mesa se juegan **4 rondas** y la última de ellas es un **jefe**. Cada ronda da **5 tiradas**. Para superarla hay que **meter todas las bolas de la mesa**: ya no se juega por puntos.

Entre rondas el jugador cobra **fichas de casino**, pasa por la **tienda (la barra del bar)** y compra **comodines** que cambian su forma de jugar. Si supera las 7 mesas, gana la partida y puede elegir si **sigue jugando**.

| Concepto | Valor |
|---|---|
| Mesas por partida | 7 |
| Rondas por mesa | 4 (la 4.ª es el jefe) |
| Rondas en total | 28 |
| Tiradas por ronda | 5 |
| Objetivo de la ronda | Meter todas las bolas |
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
- **Gana la ronda** en cuanto mete **todas las bolas** que hay en la mesa.
- **Pierde la partida** si gasta las 5 tiradas y queda alguna bola en la mesa (salvo que un comodín lo evite, ver la *Bola Calavera*).
- Un tiro sin meter bola o una falta solo hacen perder esa tirada.

### 3.2 Escalado de dificultad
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

- En el **modo infinito**, cuando se llega al tope de 15 bolas, la dificultad sube por otras vías: menos tiradas, jefes combinados, etc. (pendiente de diseñar).
- La colocación de las bolas en la mesa se genera con la **semilla** de la partida.
- ⚙️ La fórmula es un punto de partida. Con 5 tiradas, las mesas altas solo deberían superarse con buenos comodines, y el simulador dirá si la curva es justa.

## 4. Jefes

- Hay **un jefe por mesa** (7 en total), siempre en la **Ronda 4**.
- El jefe tiene una **habilidad especial** que cambia las reglas de esa ronda y obliga a adaptarse.
- Antes de empezar la ronda se anuncia qué jefe es y qué hace.

Ideas iniciales (por decidir cuáles entran y en qué mesa):

| Idea de jefe | Habilidad |
|---|---|
| Troneras tapiadas | Una o dos troneras están bloqueadas |
| Tacaño | Una tirada menos (4 en vez de 5) |
| Mesa inclinada | La mesa tiene pendiente hacia un lado |
| Paño mojado | Más rozamiento: las bolas se frenan antes |
| Anulador | Desactiva un comodín al azar durante la ronda |
| Bola maldita | Si una bola concreta entra antes de tiempo, vuelve a la mesa |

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

| # | Comodín | Rareza | Habilidad |
|---|---|---|---|
| 1 | **Bola Calavera** | Normal | Es una calavera con forma de bola de billar. **Evita que el jugador muera** si pierde una ronda. |
| 2 | **Imitador** | Normal | **Copia la habilidad de otro comodín** equipado, elegido al azar. |
| 3 | **Transmutador** | Normal | Las bolas golpeadas **se transforman en otra bola diferente**, con un **palo** distinto y con **modificadores**. |
| 4 | **Doble Blanca** | Normal | En cada una de las 5 tiradas el jugador tiene **dos bolas blancas**. |
| 5 | **Duplicador** | ⭐ Legendario | Al chocar con las bolas, **hace que se dupliquen**, como **máximo dos veces**. |
| 6 | *(sin nombre)* | — | "Cada vez que se mete una bola…": **pendiente de definir**. |

### 7.3 Detalles y dudas por comodín

**1. Bola Calavera**
- Propuesta: se **destruye** al usarse, para que salve una sola vez.
- Por decidir: si la ronda perdida se repite o se da por superada, y si se cobran fichas.

**2. Imitador**
- El sorteo usa la **semilla**, así que la misma partida copia siempre lo mismo.
- No puede copiarse a sí mismo. Si no hay otro comodín equipado, no hace nada.
- Por decidir: si se vuelve a sortear en cada ronda o una sola vez al comprarlo.

**3. Transmutador**
- Introduce el concepto de **palo** en las bolas, que hay que definir: qué palos hay y qué hace cada uno.
- Por decidir: la lista de **modificadores** que puede recibir la bola transformada.

**4. Doble Blanca**
- Por decidir: si las dos blancas se lanzan a la vez o una detrás de otra dentro de la misma tirada, y qué pasa si una de ellas entra (falta).

**5. Duplicador (legendario)**
- Una misma bola puede duplicarse como máximo dos veces.
- Por decidir: como el objetivo es meter todas las bolas, las copias **añaden bolas a la mesa**. Hay que decidir si hace falta meter las copias para ganar o si son opcionales y dan fichas extra. Si no, el comodín legendario pondría las cosas más difíciles en lugar de ayudar.

### 7.4 Desbloqueos permanentes
Algunos comodines se **desbloquean de forma permanente** para partidas futuras (por ejemplo, al ganar con una mesa concreta o al vencer a un jefe). Pendiente: qué comodines y con qué condición.

## 8. Requisitos técnicos

- **Estado separado de la vista:** el estado de la partida (mesa, ronda, tiradas, fichas, comodines equipados) vive en un objeto propio, sin depender de la visualización.
- **Catálogo de datos:** los comodines, jefes y artículos de la tienda se leen de un catálogo (JSON o similar). No se escriben a mano en el código.
- **Cada poder es un objeto con un tipo y unos efectos**, en lugar de programar cada uno por separado. Ejemplo:

```json
{
  "id": "bola-calavera",
  "nombre": "Bola Calavera",
  "rareza": "normal",
  "tipo": "comodin",
  "efectos": [{ "evento": "alPerderRonda", "accion": "evitarDerrota", "consumible": true }]
}
```

- **Semilla:** todo lo aleatorio (colocación de bolas, tienda, Imitador, Transmutador, jefes) usa la semilla de la partida, para poder repetir una partida exacta.
- **Combinaciones de poderes:** hay que definir el orden en que se aplican los efectos y probar las combinaciones delicadas: Imitador + Duplicador, Imitador + Bola Calavera, Doble Blanca + Duplicador, Transmutador + Duplicador.
- **API sugerida:** `startTable()`, `startRound()`, `endRound()`, `buyItem()`, `applyPowers()` y `continueAfterVictory()`.
- **Simulador:** juega muchas partidas automáticas para ajustar la fórmula de bolas, las fichas y los precios.

## 9. Criterios de aceptación

- [ ] Se puede jugar una partida completa: 7 mesas × 4 rondas, con la pantalla final de *¿Seguir jugando?*
- [ ] Cada ronda se gana metiendo todas las bolas en 5 tiradas o menos.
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
4. Las 7 habilidades de jefe definitivas y en qué mesa va cada una.
5. Precios de la tienda y contenido exacto de cada zona.
6. Nuevas rarezas, además de Normal y Legendario.
7. Cómo escala el modo infinito a partir del tope de 15 bolas.
8. Qué partes de [04-reglas-y-diseno.md](04-reglas-y-diseno.md) se sustituyen, para actualizar ese documento y [06-decisiones.md](06-decisiones.md) cuando se apruebe.
