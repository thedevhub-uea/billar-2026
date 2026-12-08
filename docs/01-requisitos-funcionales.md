# Requisitos funcionales (RF)

**Origen:** C = confirmado por el promotor · R = recomendación del equipo (ver [06-decisiones.md](06-decisiones.md)).
**Prioridad:** M = imprescindible (MVP, H1–H5) · S = versión objetivo (H6–H8) · F = futuro.

| ID | Requisito | Origen | Prior. | Hito | Criterio de aceptación | HU |
|---|---|---|---|---|---|---|
| RF-01 | Jugar partidas contra la CPU en local | C | M | H3 | Se completa un Duelo sin red ni rival humano | HU-20 |
| RF-02 | Vista 2D (cenital) y 3D (perspectiva) intercambiables | C | M | H2 | Al cambiar de vista en mitad del tiro se conservan el estado y la puntuación | HU-03 |
| RF-03 | Apuntar, elegir potencia y efecto, y disparar | C | M | H2 | No se puede tirar mientras haya bolas en movimiento | HU-01, HU-02 |
| RF-04 | Sonido satisfactorio al embocar | C | M | H4 | Cada bola embocada suena; hay control de volumen | HU-12 |
| RF-05 | Estética colorida y confeti con la última bola | C | M | H4 | Sale confeti al vaciar la mesa y la mesa sigue siendo legible | HU-13 |
| RF-06 | Racha de orden numérico +0,2 | C (regla R) | M | H4 | 1,2,4,5,6 → factores 1,0/1,2/1,0/1,2/1,4 | HU-08 |
| RF-07 | Multiplicador ×N por bolas en un mismo tiro (×2 con dos) | C | M | H4 | 2 bolas → ×2, 3 → ×3, sin contar ninguna dos veces | HU-09 |
| RF-08 | Chaos Clear: WIN al embocar todas las restantes (al menos 3) en un tiro | C (regla R) | M | H4 | Victoria de ronda o partida y ×3 | HU-10 |
| RF-09 | +25 por banda de una bola embocada | C | M | H4 | Una bola que no entra no suma bandas | HU-08 |
| RF-10 | Bolas especiales comprables cada ronda | C | M | H5 | Se cobra el precio y el efecto se aplica solo en esa ronda | HU-15 |
| RF-11 | Amuletos desbloqueables de forma permanente | C | M | H5 | Un desbloqueo persiste al recargar y en runs nuevas | HU-16 |
| RF-12 | Carta de habilidad tras cada ronda (elegir 1 de 3) | C (ampliado R) | M | H5 | Se ofrecen 3 cartas y se guarda la elegida | HU-17 |
| RF-13 | Mesas Americano (15 bolas) y Clásico (bola 9) | C (interpr. R) | S | H6 | Las dos colocaciones y reglas funcionan | HU-21 |
| RF-14 | Fácil: guía de dirección y rebote | C | M | H2 | Se dibuja el primer rebote de la blanca | HU-04 |
| RF-15 | Normal: solo dirección | C | M | H2 | No se dibuja el rebote | HU-04 |
| RF-16 | Difícil: sin guía | C | M | H2 | No se dibuja ninguna guía | HU-04 |
| RF-17 | Cámara lenta en combos | C | M | H4 | Se ralentiza según la tabla de reglas sin cambiar el resultado | HU-11 |
| RF-18 | Persistir Fichas (moneda permanente) y progreso en el servidor del club | C | S | H7 | Con cuenta, el progreso se recupera en otro dispositivo | HU-24 |
| RF-19 | Funcionar en local sin servidor externo | C | M | H2 | El juego y la CPU funcionan sin Internet una vez construido | HU-23 |
| RF-20 | Clasificaciones globales | C | F | H9 | — | — |
| RF-21 | Modo invitado y cuenta | R | S | H7 | Se puede jugar sin cuenta; con cuenta se sincroniza | HU-24 |
| RF-22 | Exportar e importar el guardado | R | S | H7 | Un JSON versionado se importa en otro navegador | HU-25 |
| RF-23 | Run de 20 rondas con objetivo y tiros limitados | R | M | H5 | Ganar al alcanzar el objetivo; perder al quedarse sin tiros | HU-14 |
| RF-24 | Recarga de mesa si se vacía con tiros restantes | R | M | H5 | Se recolocan las bolas y se sigue jugando | HU-14 |
| RF-25 | Tienda con monedas, interés y sorteo de nuevo | R | M | H5 | Precio y saldo correctos; nunca hay saldo negativo | HU-15 |
| RF-26 | Jefes: modificadores (R5, R15) y duelos (R10, R20) | R | S | H6 | Cada jefe aplica su efecto | HU-18 |
| RF-27 | Duelo bola 8 y bola 9 contra la CPU con 3 niveles | R | M/S | H3/H6 | Reglas de victoria, derrota y falta aplicadas | HU-20 |
| RF-28 | Desglose visible de la puntuación (puntos × multi) | R | M | H4 | El HUD muestra la base, los multiplicadores y el total | HU-09 |
| RF-29 | Tutorial jugable de la primera ronda | R | S | H8 | Un jugador nuevo completa la R1 guiado | HU-26 |
| RF-30 | Ajustes de audio, efectos, cámara lenta y calidad | R | M | H4 | Los cambios se aplican y se guardan | HU-27 |
| RF-31 | Feedback de "¡Casi!" cuando una bola toca la boca y sale | R | S | H4 | Se detecta y se muestra | HU-12 |
| RF-32 | Resumen de run y récords locales | R | S | H5 | Al terminar se muestran estadísticas y récord por dificultad | HU-19 |
