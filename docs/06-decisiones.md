# Registro de decisiones

| ID | Decisión | Estado | Motivo |
|---|---|---|---|
| D-01 | "Clásico" = **bola 9** con troneras; la carambola queda como ampliación futura | Recomendado, pendiente de validar por el promotor | La carambola es casi un segundo juego (mesa, reglas e IA distintas). La bola 9 premia el orden numérico de forma natural |
| D-02 | El roguelike es **solitario** con objetivo de puntos y tiros limitados. La CPU aparece en el Duelo y como jefe en R10 y R20 | Recomendado | Si la CPU emboca tus bolas, destruye los combos. El modelo de Balatro funciona porque es solitario |
| D-03 | Racha: la bola que inicia la racha no suma; cada +1 suma +0,2; la racha persiste entre tiros; una falta la rompe | Recomendado; **conflicto con el ejemplo original** | El ejemplo "cuentan 1,2,5,6" no es coherente: el 1 cuenta como inicio y el 4 no |
| D-04 | Chaos Clear exige al menos 3 bolas en el tiro | Recomendado | Si no, meter la última bola sería siempre un WIN |
| D-05 | Solo cuentan las bandas de la bola objeto embocada | Recomendado | Es más fácil de leer y premia el tiro por banda |
| D-06 | Elegir 1 de 3 cartas | Recomendado (amplía el requisito C) | Elegir genera estrategia |
| D-07 | Economía: 3 monedas base, +1 por tiro sobrante, interés máximo de +5, precios 3/5/8/12 | Inicial; ajustar con el simulador de equilibrio | Inspirada en roguelikes de construcción de mazo |
| D-08 | Ayudas y nivel de CPU independientes; récords separados por dificultad | Recomendado | Flexibilidad y comparaciones justas |
| D-09 | Sin puntos negativos por falta | Recomendado | Reduce la frustración; la falta ya cuesta un tiro |
| D-10 | El backend se pospone a H7; antes de eso, todo se guarda en local | Recomendado | Reduce el riesgo; el juego tiene que ser divertido antes de sincronizarlo |
| D-12 | Dos monedas: Monedas (de la run, se pierden) y Fichas (permanentes, se sincronizan) | Recomendado | Cumple RF-18 (conservar monedas) sin que el progreso permanente rompa el equilibrio de las runs |
| D-11 | El equipo es de 16 (10 de 2º y 6 de 1º); las tareas de 1º llevan mentor | Confirmado | Información del coordinador |
| D-13 | El primer contacto simultáneo se resuelve por el tick mínimo: se consideran todas las bolas contactadas en ese tick y una ilegal hace falta | Confirmado para A2 | El resultado no depende del orden de eventos o arrays |
| D-14 | Run: un tiro con falta puntúa cero y reinicia racha; conserva los hechos físicos en el desglose | Confirmado para B1 | Mantiene el historial del tiro sin conceder puntos |
| D-15 | La bola 8 embocada en el saque queda pendiente de decisión; no se declara ganador automáticamente | Confirmado como comportamiento provisional | Evita inventar una regla de saque; el engine pausa con decisión pendiente |
| D-16 | El fallback CPU indica `executable`, `simulated` o `rules-legal`; solo simulación evaluada por Rules puede afirmar legalidad | Confirmado para A4 | Ejecutabilidad física no equivale a tiro sin falta |
| D-17 | Chaos Clear y multiplicadores definidos se multiplican con los puntos base; racha se expresa por factor de orden de cada bola y no añade un multiplicador global | Confirmado para B1 | Evita contar dos veces el efecto de la secuencia |

## Pendiente de confirmar con el promotor
1. Que se acepte D-03 (regla de racha) frente al ejemplo original.
2. Que se acepte D-01 (bola 9 como "clásico").
3. Los recursos del servidor del club: CPU, RAM, subdominio, Python y PostgreSQL disponibles.

## Políticas de juego en revisión · 19-12-2026

- D-18 (provisional). D-15 se conserva en la evaluación sin política. El juego y la CPU resuelven la 8 en saque como derrota para evitar una pausa sin salida. La 9 con falta también pierde. Sin tronera cantada. Se aplica D-13 y se exige banda de cualquier bola después del contacto si no hay embocadura en clásico.
- D-19 (provisional). Chaos alterna seis tiros por persona. Gana la puntuación mayor y se admite empate. En triángulo hay tiro libre a cualquier objeto. En rombo rige el contacto con la menor viva. D-14 se aplica a ambos marcadores y D-17 a cada tiro. Chaos Clear gana la ronda del Run. En el duelo de puntos aporta ×3 sin acortar el cupo.
- D-20 (provisional). Sigue vigente §3.4 de 04. Un jefe pendiente detiene la progresión. El salto opcional al acto siguiente es práctica sin pago por el jefe. La propuesta 08 no se aprueba con este cambio. [Pruebas, límites y diferencias con WPA](duel/README.md).
