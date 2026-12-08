# GDD · Diseño de juego

## Reglas y modalidades
La expresión «billar clásico» es ambigua: se propuso billar francés/carambola (tres bolas, sin troneras, la blanca contacta con ambas otras bolas) y billar americano (seis troneras, blanca y bolas numeradas). Confirmar si clásico significa carambola o pool tradicional antes de implementarlo. Si se adopta carambola, los combos de embocar se sustituyen por carambolas y bandas; no se trasladan literalmente las reglas de troneras.

Pool libre propuesto: cada jugador alterna tras fallo o falta, conserva turno si emboca legalmente; blanca embocada implica falta y bola en mano del rival. Bola 8 y bola 9 son variantes propuestas: en 8 se asignan lisas/rayadas y negra al final; en 9 se contacta primero la menor numeración. No son reglamentos oficiales completos. Definir desempate, saque, penalizaciones, propiedad de bolas y victoria. Modo tradicional sin habilidades y modo roguelike contra CPU son propuestas distintas.

Carambola arcade propuesta: simple 100, una banda 150, dos 250, tres 400; rachas y objetivos especiales. Definir orden de contactos y condiciones por modalidad.

## Puntuación y combos
Base propuesta: 100 puntos por bola, 25 por rebote válido, falta de blanca -100 y pérdida de combo. El multiplicador simultáneo confirmado es x2 para dos bolas; generalización propuesta xN para N bolas. «Todas a la vez» se interpreta provisionalmente como todas las bolas objetivo restantes en un único tiro válido: WIN y bonus; confirmar si exige mesa completa inicial y cómo se resuelven faltas concurrentes.

### Orden numérico
El incremento solicitado es +0,2. Caso expreso: 1,2,4,5,6; cuentan 1,2,5,6, no 4. Para reproducirlo, proponemos contar la primera bola como inicio válido, la siguiente solo si es anterior +1, y usar una bola fuera de orden como nuevo ancla sin bonus. Se conserva el bonus ya ganado en puntuación histórica; la racha activa se reinicia. Ejemplo: tras 1 y 2 el factor activo es 1,4; tras 4 vuelve a 1; tras 5 y 6 llega a 1,4. Confirmar si se pretende además acumular el bonus de todos los tramos para un factor global 1,8. Definir desempate de entradas en el mismo paso físico (por tiempo y luego ID) y tratamiento de bolas especiales numeradas.

Fórmula candidata por tiro: (100 × bolas + 25 × rebotes válidos) × factor de orden × factor simultáneo × factores de habilidades. Aplicación por bola o por tiro, redondeo, límites y orden de modificadores pendientes. Los rebotes cuentan por bola objeto embocada y por colisión válida con banda, sin duplicados de contacto. Confirmar si también cuentan rebotes de blanca. No sumar puntos a bolas que no entran. Un combo es del mismo tiro; una racha puede abarcar varios tiros.

## Cámara lenta y recompensas
Propuesta: normal 1x, doble 0,5x, triple 0,3x, cuádruple 0,2x, cinco o más 0,15x, última bola 0,2x, limpieza completa 0,1x, rebote espectacular 0,3x, récord 0,25x. Ralentizar una ventana breve antes de la entrada, no todo el tiro. Prioridad: victoria > combo mayor > récord > rebote. Recuperación suave, cooldown, límite de duración real y opción de desactivar. Confeti al final de las bolas objetivo; evitar que confeti o cámara cambien las reglas. Las cifras son hipótesis.

## Rondas y economía
Propuesta: objetivo de puntos y/o victoria sobre CPU, tiros limitados y derrota de run si no se supera condición; definir cómo se combinan ambos criterios antes del MVP completo. Tras ronda: monedas, oferta de compra de bolas especiales y una carta sugerida (alternativa de elegir entre tres, pendiente). Las monedas son virtuales, nunca dinero real. Definir ingresos, precios, inventario, recompensa CPU, duración, si la CPU usa habilidades y qué persiste tras derrota. Se propusieron 20 rondas y jefe cada cinco; curva orientativa: 500,750,1000,1500,2500,3500,5000,7000,9500,15000,20000,28000,38000,50000,75000,100000,140000,190000,250000,400000. No equilibrada.

## Catálogo candidato de bolas especiales
| Bola | Atributo propuesto |
|---|---|
| Rebote | Ejemplo original: +1 punto al rebotar dos veces; alternativa: duplicar puntuación si entra tras dos bandas |
| Dorada | Monedas extra al embocar |
| Congelada | Ralentiza otras bolas al colisionar |
| Explosiva | Impulso a bolas cercanas al embocar |
| Fantasma | Atraviesa primera colisión bola-bola |
| Arcoíris | Triplica puntuación del tiro |
| Misteriosa | Habilidad aleatoria por ronda |
| Temporal | Tiro adicional |

Propuesta: sustituyen bolas normales conservando identidad numérica, duran una ronda. Rarezas común/rara/épica/legendaria; precios y disponibilidad pendientes.

## Amuletos (pasivos, catálogo candidato)
Trébol (10% duplicar tiro), Racha ardiente (+0,5 por tiro exitoso), Imán (atracción a troneras), Moneda antigua (+25% recompensa), Corona (doble última bola), Reloj (+2 tiros), Diamante (doble bonus bandas), Escudo (anula primera falta), Diana (bonus directos), Infinito (+0,4 por orden en vez de +0,2). Propuesta: máximo tres equipados; desbloqueo persistente, equipamiento por run. Aleatoriedad con semilla.

## Cartas (activas, catálogo candidato)
Segundo intento (deshacer último tiro, incluyendo economía y eventos), Tronera gigante (amplía durante tres tiros), Fiebre del oro (triplica monedas del siguiente tiro exitoso). Definir momento de activación, consumo, duración, apilado y rareza. Separar cartas activas, amuletos pasivos y atributos de bola.

## Rivales y jefes propuestos
Apagón (sin guías), Laberinto (obstáculos), Banquero (sin recompensa económica), Espejo (controles invertidos), Guardián (dos troneras bloqueadas), Anulador (desactiva amuleto), Perfeccionista (solo orden), Caos (distribución/física modificada). CPU con estrategia propia; evitar que cambios de reglas sean injustos o impredecibles.

## Dificultad
Fácil: dirección y rebotes de blanca; normal: dirección sin rebotes; difícil: nada de guía. CPU separable de asistencia (propuesta): 50/250/1000/3000 candidatos y error angular 3°/1,5°/0,5°/0,1° para fácil/normal/difícil/experto; presupuestos orientativos, medir. Experto, multiplicadores por dificultad x1/x1,5/x2 y ayudas independientes requieren aprobación. No comparar récords de ayudas distintas sin separar categorías.
