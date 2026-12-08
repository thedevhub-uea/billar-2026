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

## Pendiente de confirmar con el promotor
1. Que se acepte D-03 (regla de racha) frente al ejemplo original.
2. Que se acepte D-01 (bola 9 como "clásico").
3. Los recursos del servidor del club: CPU, RAM, subdominio, Python y PostgreSQL disponibles.
