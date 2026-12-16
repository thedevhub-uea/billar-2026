# 🎨 Guía de estilo · Pocket Chaos

[English](guia-de-estilo.en.md)

Esta guía la mantiene el grupo 7 (arte, sonido y efectos). Recoge las decisiones visuales y sonoras comunes a todo el juego. Lo marcado como **provisional** se cerrará en los PR siguientes.

## 1. Principios

1. **Legible antes que vistoso.** Ningún efecto tapa la mesa, la blanca ni la guía de tiro cuando empieza el siguiente apuntado.
2. **Nada solo por color ni solo por sonido.** Toda información importante tiene además forma, número, icono o texto (RNF-08).
3. **La intensidad sube con la recompensa.** Una bola, doblete, triple, cuatro o más y Chaos Clear tienen respuestas cada vez mayores ([reglas, sección 6](04-reglas-y-diseno.md)).
4. **Fallar no castiga.** Las faltas suenan cortas y graves, nunca estridentes.
5. **Ligero.** Lo que se pueda generar con código (sonidos de interfaz, partículas) no se descarga.

## 2. Logo (provisional)

Hoy conviven dos marcas: el triángulo con tres bolas de la interfaz (`src/reality/ui/icons.ts`) y la bola 8 del favicon (`public/icons/favicon.svg`). Se unificarán en una sola.

Requisitos de la versión final:

- Se reconoce a 16 × 16 y 32 × 32 px (criterio de aceptación).
- Funciona en un solo color, sin degradados ni texto (el texto SVG cambia de fuente según el sistema).
- Margen de seguridad alrededor igual al 10 % del lado.
- Fuente SVG en `assets/icons/`, exportaciones PWA en `public/icons/`.

## 3. Paleta

### 3.1 Interfaz (valores actuales)

Contraste medido con la fórmula WCAG 2.x sobre el fondo del panel de vidrio (`#131515`, opaco) y el color de fondo de la PWA (`#0b1a12`). AA exige 4,5:1 para texto normal y 3:1 para elementos gráficos.

| Token | Valor | Uso | Panel | Fondo | Resultado |
|---|---|---|---:|---:|---|
| `--ink` | `#f8f6f1` | Texto principal | 16,97 | 16,61 | AA ✓ |
| `--mute` | `#c5c6c3` | Texto secundario | 10,68 | 10,45 | AA ✓ |
| `--gold` | `#edc580` | Acento, controles activos | 11,26 | 11,02 | AA ✓ |
| — | `#8c8a83` | Texto atenuado | 5,30 | 5,19 | AA ✓ (justo) |
| — | `#c13a21` | Punto del selector de efecto | 3,40 | 3,33 | Solo gráfico (3:1 ✓). **No usar para texto** |

### 3.2 Propuesta de tokens de juego (provisional)

| Token | Valor | Uso | Contraste sobre el panel |
|---|---|---|---:|
| `--danger` | `#ff8a70` | Faltas y avisos (con icono) | 7,96 |
| `--info` | `#7fe3ff` | Guía de la blanca, información | 12,51 |
| `--reward` | `#ffc94d` | Puntos, monedas | 11,97 |
| `--success` | `#6fdc8c` | Ronda superada | 10,73 |

Se convertirán en variables CSS y constantes TS en un PR posterior.

### 3.3 Bolas

Colores estándar de billar en `src/render/table-theme.ts`. Del 9 al 15 se usa el color de (n − 8) sobre una bola blanca con banda. El número va pintado dos veces en el ecuador.

Se simularon los ocho colores base con las matrices de Machado (2009), severidad 1,0, y se midió la distancia ΔE (CIE76) entre cada par. Los tres pares más cercanos fueron:

| Simulación | Pares más cercanos (ΔE) |
|---|---|
| Protanopía | 3–6 (13,8), 2–4 (16,8), 7–8 (20,3) |
| Deuteranopía | 6–7 (18,2), 1–5 (19,6), 3–5 (22,4) |
| Tritanopía | 3–5 (21,6), 2–6 (23,7), 4–8 (29,5) |

Todos se distinguen, pero 3 y 6 quedan cerca en protanopía. Por eso **el número visible es obligatorio** y las bolas especiales llevan forma o dibujo propio, no solo color. Las capturas del simulador se añadirán en la revisión de accesibilidad.

## 4. Tipografía (provisional)

Hoy la interfaz usa fuentes del sistema (`'Helvetica Neue', Arial, sans-serif`) con cifras tabulares (`font-variant-numeric: tabular-nums`). Si se adopta una fuente propia:

- Solo licencias libres de uso comercial y redistribución, como OFL 1.1.
- Alojada en el propio juego (`woff2`), nunca desde un CDN (RNF-11).
- Registrada en `assets/licenses.json` y con cifras tabulares para los marcadores.

## 5. Iconos

- SVG de 24 × 24, trazo de 1,75 px, extremos redondeados (como `src/reality/ui/icons.ts`).
- Comprensibles en un solo color.
- Las rarezas se distinguen por forma además de por color: común ●, rara ◆, épica ★, legendaria ✦ (provisional).

## 6. Sonido

- Interfaz y combos: síntesis con Web Audio siempre que sea posible.
- Muestras grabadas solo cuando hace falta textura real (taco, tronera): CC0 o CC-BY, como máximo 50 KB, `.ogg` con alternativa `.m4a`.
- Cada bola de una racha sube un grado de la **escala pentatónica** (Do Re Mi Sol La). Las reglas mencionan también un semitono. Se sigue la pentatónica y la contradicción se indicará en el PR de audio.
- Canales separados: efectos, interfaz, música y ambiente, cada uno con su volumen.

## 7. Movimiento y destellos

- Se respeta `prefers-reduced-motion`: sin movimientos de cámara ni vibración, y menos confeti.
- Nunca más de tres destellos por segundo, y cuidado con los destellos rojos grandes.
- Los efectos se pueden poner en desactivado, bajo o completo desde los ajustes.

## 8. Archivos

- Nombres en inglés y kebab-case: `ball-08.webp`, `pocket-hit.ogg`, `boss-banker.svg`.
- Fuentes en `assets/{balls,icons,sounds,music,effects}/`, archivos del juego en `public/`.
- Cada archivo se registra en [`assets/licenses.json`](../assets/licenses.json) al añadirlo ([instrucciones](../assets/README.md)).
