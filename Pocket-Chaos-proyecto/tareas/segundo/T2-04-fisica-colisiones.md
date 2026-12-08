# T2-04 · Física: colisiones, bandas y troneras

| Campo | Valor |
|---|---|
| Nivel | 2º (alta dificultad) |
| Hito | H1 |
| Tamaño | L |
| Depende de | T2-03 (se puede empezar en paralelo con un integrador simple) |
| Bloquea | T2-08, T2-10, T2-11, T2-12 |
| Requisitos | HU-06, HU-07, RF-31 |
| Asignado a | |
| Revisor | Responsable de T2-03 |

## Objetivo
Colisiones bola–bola y bola–banda sin túneles, troneras creíbles, y generación de los `PhysicsEvent` correspondientes.

## Entregables
- Colisión bola–bola: impulso con restitución (0,95), transferencia de efecto aproximada y separación de solapes.
- Bandas como polilíneas con puntas redondeadas (fillets). Colisión por el punto más cercano del segmento, con restitución 0,78 y efecto lateral al rebotar.
- Troneras como círculos. La bola entra cuando su centro está dentro del radio de captura. Hay una red de seguridad si cruza la línea del raíl.
- Evento `pocket_rattle` cuando una bola toca la boca (el fillet de la tronera) y no entra.
- Eventos `ball_collision`, `cushion_hit` (incluye qué bola y velocidad) y `ball_potted`, sin duplicados por contacto sostenido.
- Geometría de mesa generada a partir de `TableGeometry` (configurable).

## Criterios de aceptación
- [ ] Un saque a potencia máxima, repetido 1 000 veces con semillas distintas, no deja ninguna bola atravesando nada.
- [ ] Choque frontal entre bolas iguales: la blanca casi se para y la objeto sale casi a la misma velocidad.
- [ ] Una bola que toca 2 bandas genera exactamente 2 `cushion_hit`.
- [ ] Hay un test por cada tronera: una bola dirigida al centro entra.

## Consejos
La detección continua (tiempo de impacto) es opcional si los subpasos son suficientes. Mide antes de complicar.
