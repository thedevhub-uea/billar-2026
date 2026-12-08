# Dirección artística

## Visión
Arcade moderno, neón y caos controlado. La mesa y las bolas deben seguir siendo legibles aunque la puntuación crezca. Sensación de precisión en la acción y exageración en la recompensa. Nombre provisional Pocket Chaos; eslogan candidato Break. Combo. Chaos. Referencias de espíritu: feedback arcade y sinergias de roguelike, no copiar interfaces ni assets de terceros.

## Sistema visual propuesto
| Elemento | Dirección |
|---|---|
| Fondo | Azul carbón #10101B, poca saturación detrás de mesa |
| Paño | Verde esmeralda #11634E, variantes desbloqueables |
| Primarios | Cian #67E8F9, violeta #A78BFA, rosa #F472B6 |
| Recompensa | Oro #FDE047, blanco de alto contraste |
| Error | Rojo #EF4444, icono/texto además del color |
| Tipografía | Sans legible, números tabulares, títulos arcade en uso moderado |
| Materiales | Bolas brillantes PBR, paño mate, bordes y madera estilizados |
| UI | HUD limpio, paneles oscuros, multiplicador dominante, botones grandes |

Paleta y tipografías son propuestas; elegir fuentes libres con licencia. Número visible en cada bola y silueta/patrón para atributos, no solo color. HUD: turno, puntuación, combo, objetivo, tiros, monedas, habilidades; no tapar troneras. Tienda: cartas con icono, nombre, coste y descripción. Rareza identificable por etiqueta y forma, no únicamente color.

## Feedback por intensidad
Normal: sonido breve, onda de color, número flotante. Doble/triple: subida tonal, zoom moderado, slow-motion contextual, estelas. Gran combo: partículas, brillo, cámara cinematográfica que no pierda la acción. Última bola: confeti y fanfarria; faltas: señal clara y breve. Racha: borde del paño encendido y música por capas (opcional). Hit-stop 40–80 ms y vibración de cámara son propuestas; no alterar físicas. Evitar flashes agresivos, respetar prefers-reduced-motion y ofrecer ajustes. No usar 3D cinematográfico obligatorio en modo 2D; opción de mantener vista.

## Audio
Impactos distintos bola-bola/banda/taco, intensidad según velocidad, variación de tono ±6% como punto de partida, arpegios pentatónicos ascendentes, fanfarria final, señal de falta. Limitar voces simultáneas. Volumen música/SFX, silencio persistente. Audio libre u original, generado localmente si se sintetiza.

## Entregables visuales
Logo, icono PWA, guía de paleta/tipografía, wireframes, HUD y menús, tienda, cartas, amuletos, bolas especiales, paño y mesa, rival CPU, victoria/derrota, iconos, texturas, partículas y especificación de animación. Las mallas y texturas funcionales deben respetar geometría física; no usar imágenes generadas como colisionadores. Calidad baja/media/alta y estética coherente 2D/3D. Aprobación por revisión de dirección artística y accesibilidad.
