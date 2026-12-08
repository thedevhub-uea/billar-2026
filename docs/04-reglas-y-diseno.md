# Reglas y diseño de juego (versión recomendada)

> Este documento fija las reglas con las que se programa. Donde el borrador original dejaba algo abierto, aquí se toma la opción que hace el juego **más divertido y más fácil de entender**. Lo que se ha cambiado respecto a los requisitos del promotor está marcado con ⚠️ y recogido en [06-decisiones.md](06-decisiones.md). Todas las cifras son **iniciales** y se ajustarán con el simulador de equilibrio (tarea de [modo roguelike](../tareas/04-roguelike.md)) y con los playtests.

## 1. Principios de diversión

1. **Rondas cortas, de 2 a 3 minutos.** Una run completa dura entre 30 y 45 minutos.
2. **Siempre hay algo que perseguir:** el objetivo de la ronda, la racha activa y la siguiente compra.
3. **Riesgo frente a recompensa:** el tiro seguro da pocos puntos; el tiro con bandas, el doblete y el orden dan muchos.
4. **El fallo no castiga con puntos negativos.** Se pierde el tiro y la racha, y nada más. La frustración se mantiene baja.
5. **La puntuación se ve construirse.** Se muestran por separado *puntos × multiplicador*, y luego el total sube con su sonido.
6. **La física nunca miente.** Los efectos visuales no cambian el resultado del tiro.

## 2. Mesas (modalidades)

| Modalidad | Bolas | Colocación | Uso |
|---|---|---|---|
| **Americano** | 15 numeradas + blanca | Triángulo | Rondas normales y Duelo bola 8 |
| **Clásico** ⚠️ | 9 numeradas + blanca | Rombo, la 1 delante y la 9 en el centro | Rondas normales y Duelo bola 9 |

⚠️ "Clásico" se implementa como **bola 9** (con troneras), no como carambola. La carambola necesitaría otra mesa, otras reglas y otra IA, y queda como ampliación futura. La bola 9 encaja de forma natural con el multiplicador por orden numérico.

Las dos mesas comparten física y geometría: mesa de 2,54 × 1,27 m, bola de 57,15 mm y 6 troneras.

## 3. Modo Run Chaos (roguelike)

### 3.1 Estructura
- **20 rondas en 4 actos** de 5 rondas.
- Al empezar cada ronda se anuncia su mesa: los actos 1 y 3 usan Americano, y los actos 2 y 4 usan Clásico.
- Las rondas 5 y 15 tienen un **jefe modificador**. Las rondas 10 y 20 son un **duelo jefe contra la CPU** (ver 3.6).

### 3.2 Una ronda
- Tienes **tiros limitados**: 8 en Americano y 6 en Clásico.
- Debes alcanzar el **objetivo de puntos**. En cuanto lo alcanzas, la ronda termina ganada.
- Si gastas todos los tiros sin llegar al objetivo, **la run termina**.
- **Recarga:** si vacías la mesa y aún te quedan tiros, se vuelven a colocar las bolas y sigues jugando.
- La blanca se coloca al inicio en la zona de saque. Tras una falta, tienes *bola en mano* en cualquier punto de la mesa.

### 3.3 Puntuación de un tiro

**Puntos por bola embocada**
```
puntosBola = (100 + 25 × bandasDeEsaBola) × factorOrden(en el momento en que entra)
```
- `bandasDeEsaBola`: número de bandas que ha tocado esa bola objeto durante el tiro antes de entrar. Se cuentan como máximo 4 y una vez por contacto. **Si la bola no entra, no suma nada.** Los rebotes de la blanca no cuentan.

**Total del tiro**
```
totalTiro = round( Σ puntosBola × multiSimultáneo × multiHabilidades )
```
- `multiSimultáneo` = **×N**, donde N es el número de bolas embocadas en el mismo tiro (2 bolas → ×2, 3 → ×3…). No importa que entren en instantes distintos: cuenta que sea el mismo tiro.
- `multiHabilidades` es el producto de los multiplicadores de cartas, amuletos y bolas especiales. Se aplican **en orden**: primero las bolas especiales, luego los amuletos (de izquierda a derecha según su ranura) y por último las cartas.

**Racha de orden (+0,2)** ⚠️
- Una bola *continúa la racha* si su número es **el de la anterior + 1**. Cada continuación suma +0,2: `factorOrden = 1 + 0,2 × k`, donde k es el número de continuaciones seguidas.
- La bola que **inicia** una racha no suma (factor 1,0).
- Una bola fuera de orden **rompe** la racha y pasa a ser el inicio de una nueva.
- La racha **se mantiene entre tiros** dentro de la ronda. Un tiro sin embocar no la rompe; una falta sí.
- Si en un mismo tiro entran varias bolas, se ordenan por el instante físico de entrada y, en caso de empate, por número.
- Ejemplo 1,2,4,5,6 → factores 1,0 · 1,2 · 1,0 · 1,2 · 1,4. Cuentan como racha 2, 5 y 6.
  ⚠️ El ejemplo del promotor decía que contaban 1,2,5,6. Esa regla no es coherente (el 1 cuenta como inicio, pero el 4 no), así que se adopta la versión de arriba. Está pendiente de confirmación.

**Chaos Clear (WIN)** ⚠️
- Ocurre al embocar **en un solo tiro todas las bolas que quedan en la mesa, siempre que sean al menos 3**.
- Da **×3 adicional** al tiro, con cámara lenta máxima, fanfarria y confeti.
- En una Run, la ronda se gana de inmediato aunque no se haya llegado al objetivo.
- En un Duelo, la partida se gana de inmediato.
- El mínimo de 3 evita que meter la última bola sea un WIN gratuito.

**Faltas**
| Falta | Consecuencia |
|---|---|
| Embocar la blanca | Se pierde la racha, el tiro no puntúa y hay bola en mano |
| No tocar ninguna bola | Se pierde la racha y hay bola en mano |
| Bola fuera de la mesa | No aplica (no hay física vertical) |

No hay puntos negativos (decisión de diversión). La falta ya cuesta un tiro.

### 3.4 Objetivos por ronda (iniciales)

| Acto | R1 | R2 | R3 | R4 | R5 (jefe) |
|---|---|---|---|---|---|
| 1 | 300 | 450 | 600 | 800 | 1 000 |
| 2 | 1 400 | 1 900 | 2 500 | 3 200 | duelo jefe (R10) |
| 3 | 5 500 | 7 000 | 9 000 | 11 500 | 14 000 |
| 4 | 18 000 | 23 000 | 29 000 | 36 000 | duelo jefe (R20) |

### 3.5 Economía (monedas virtuales, nunca dinero real)
- Al ganar una ronda: **3 monedas** (5 si es de jefe), **+1 por cada tiro que sobre** e **interés de +1 por cada 5 monedas guardadas** (máximo +5).
- La bola especial **Dorada** y algunos amuletos dan monedas extra.
- **Tienda** entre rondas: 2 bolas especiales y 1 amuleto (de los que ya tengas desbloqueados). Volver a sortear la tienda cuesta 2 monedas, y +1 cada vez que se repite.
- **Precios** según rareza: común 3, rara 5, épica 8 y legendaria 12.
- **Cartas:** tras cada ronda se **elige 1 de 3** de forma gratuita. ⚠️ Esto amplía la "carta sugerida" del promotor: elegir es más divertido. Puedes tener como máximo 2 cartas en la mano, y se activan antes de un tiro.
- **Amuletos:** como máximo 3 equipados. Cada uno se desbloquea de forma permanente al cumplir un logro (por ejemplo, "Consigue un triple"). Una vez desbloqueado, puede aparecer en la tienda en futuras runs.
- Al terminar una run (ganada o perdida) se pierden las monedas de esa run, pero se ganan **Fichas** permanentes: 1 por ronda superada, +5 por jefe vencido y +10 si se gana la run.
- Las **Fichas** se guardan para siempre (y en el servidor, si hay cuenta: RF-18). Se gastan en cosméticos (paños, bolas, tacos) o en desbloquear directamente un amuleto. Así se cumple el requisito de "conservar monedas" sin romper el equilibrio de cada run.

### 3.6 Jefes
| Ronda | Jefe | Efecto |
|---|---|---|
| 5 | **Guardián** | Dos troneras bloqueadas (se sortean, con semilla) |
| 10 | **El Banquero** (duelo) | Alternáis turnos en la misma mesa; cada uno tiene 6 tiros. Ganas si superas su puntuación. La CPU no usa habilidades. |
| 15 | **Apagón** | Sin guía de tiro, sea cual sea la dificultad |
| 20 | **Chaos** (duelo) | Como el Banquero, pero la CPU es de nivel difícil y tiene 1 amuleto |

Jefes alternativos para rotar en ampliaciones: Laberinto, Espejo, Anulador y Perfeccionista.

## 4. Modo Duelo (contra la CPU)
- **Bola 8 (Americano):** el primero que emboca de forma legal se queda con lisas o rayadas. La 8 se mete al final. Meter la 8 antes de tiempo, o junto con la blanca, hace perder la partida.
- **Bola 9 (Clásico):** hay que tocar primero la bola de número más bajo. Gana quien emboca la 9 de forma legal.
- Se conserva el turno al embocar de forma legal. Tras una falta, el rival tiene bola en mano.
- Opción "**Duelo Chaos**": se muestran la puntuación y los combos, y gana el que más puntos tenga al terminar la partida.
- Opción "**Duelo clásico**": sin puntuación, con las reglas tradicionales de arriba.

## 5. Dificultad (ayudas)
| Nivel | Guía |
|---|---|
| Fácil | Dirección de la blanca y su primer rebote, y dirección de salida de la bola objeto |
| Normal | Solo la dirección de la blanca hasta el primer contacto |
| Difícil | Ninguna |

El nivel de la CPU (fácil, normal o difícil) se elige **por separado** en el Duelo. Los récords se guardan separados por dificultad.

## 6. Cámara lenta y feedback
| Evento | Velocidad | Feedback |
|---|---|---|
| 1 bola | 1× | Sonido corto y número flotante |
| Doblete | 0,5× | Subida de tono, zoom suave |
| Triple | 0,3× | Estelas y partículas |
| 4 o más | 0,2× | Cámara cinematográfica |
| Última bola de la mesa | 0,2× | Confeti |
| Chaos Clear | 0,1× | Confeti, fanfarria y pantalla de WIN |
| "Casi" (la bola toca la boca y sale) | — | Texto "¡Casi!" y sonido de rebote metálico |

- La ralentización solo dura la ventana cercana a la entrada, como máximo 1,5 s en tiempo real.
- Cada bola de racha suena **un semitono más aguda** (arpegio pentatónico).
- Se puede desactivar todo en Ajustes, y el juego respeta `prefers-reduced-motion`.

## 7. Catálogo inicial

### Bolas especiales (sustituyen a una bola numerada durante la ronda y conservan su número)
| Bola | Rareza | Efecto |
|---|---|---|
| Rebote | Común | Si entra tras 2 bandas o más, sus puntos se multiplican ×2 |
| Dorada | Común | +3 monedas al embocarla |
| Temporal | Rara | +1 tiro al embocarla |
| Explosiva | Rara | Al entrar empuja a las bolas que estén a menos de 30 cm |
| Congelada | Rara | Las bolas que golpea pierden el 50 % de su velocidad |
| Fantasma | Épica | Atraviesa su primera colisión con otra bola |
| Arcoíris | Épica | ×3 al tiro en que entra |
| Misteriosa | Legendaria | Copia un efecto al azar (con semilla) al comenzar la ronda |

### Amuletos (pasivos)
| Amuleto | Efecto | Se desbloquea con… |
|---|---|---|
| Trébol | 10 % de probabilidad de ×2 en el tiro | Ganar 1 run (o llegar a la R5) |
| Racha ardiente | +0,1 al factor de orden por cada tiro con acierto seguido | Una racha de 5 |
| Moneda antigua | +25 % de monedas por ronda | Acumular 30 monedas |
| Corona | La última bola de la mesa puntúa ×2 | 10 Recargas |
| Reloj | +2 tiros en las rondas de jefe | Ganar al Banquero |
| Diamante | Rebotes a 50 en vez de 25 | Embocar tras 3 bandas |
| Escudo | Anula la primera falta de cada ronda | 20 faltas (para consolar) |
| Diana | +100 si la bola entra sin tocar ninguna banda | 25 directas |
| Imán | Troneras un 10 % más grandes | Un triple |
| Infinito | Racha de +0,4 en vez de +0,2 | Ganar en Difícil |

### Cartas (activas, de un solo uso)
| Carta | Efecto |
|---|---|
| Segundo intento | Deshace el último tiro (mesa, puntos, racha y monedas) |
| Tronera gigante | Troneras un 50 % más grandes durante 3 tiros |
| Fiebre del oro | El siguiente tiro con acierto da ×3 monedas |
| Turbo racha | La siguiente continuación de racha vale +0,6 |
| Tiro extra | +1 tiro en esta ronda |
| Bola en mano | Colocas la blanca donde quieras |

## 8. Semillas y reproducibilidad
Toda la aleatoriedad (tienda, cartas, jefes, Trébol, Misteriosa) usa un **RNG con semilla por run**. Con la misma semilla, la misma versión del motor y las mismas entradas, se obtiene el mismo resultado en el mismo navegador.
