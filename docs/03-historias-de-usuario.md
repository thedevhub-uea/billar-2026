# Historias de usuario (HU)

Formato: *Como [rol] quiero [acción] para [beneficio].* Cada historia tiene criterios de aceptación escritos en formato Dado / Cuando / Entonces.

## Épica E1 · Tirar (H2)

**HU-01 Apuntar y disparar.** Como jugador quiero apuntar con el ratón y soltar para disparar, para controlar el tiro con precisión.
- Dado que las bolas están paradas, cuando muevo el ratón, entonces el taco gira alrededor de la blanca.
- Cuando mantengo pulsado, entonces la potencia se carga y se ve en una barra. Cuando suelto, entonces la blanca sale con esa potencia.
- Dado que hay bolas en movimiento, entonces no puedo volver a tirar.

**HU-02 Efecto.** Como jugador avanzado quiero elegir dónde golpeo la blanca (retroceso, seguir y lateral), para colocarla para el siguiente tiro.
- Hay un selector circular de punto de impacto. Con retroceso, la blanca vuelve hacia atrás tras un choque frontal.

**HU-03 Cambiar de vista.** Como jugador quiero alternar entre la vista 2D y la 3D con una tecla, para elegir cómo veo la mesa.
- Al cambiar de vista, el estado de la mesa, la puntuación y el turno no cambian.

**HU-04 Guías por dificultad.** Como jugador novato quiero ver hacia dónde va la blanca, para aprender a apuntar.
- En Fácil se ven la dirección y el primer rebote; en Normal, solo la dirección; en Difícil, nada.

**HU-05 Bola en mano.** Como jugador quiero colocar la blanca tras una falta del rival o mía, para tener ventaja.
- No se puede colocar encima de otra bola ni fuera del paño.

## Épica E2 · Física creíble (H1)

**HU-06 Choques realistas.** Como jugador quiero que las bolas choquen, rueden y reboten de forma natural, para que mi habilidad importe.
- Las bolas no se atraviesan entre sí ni atraviesan las bandas, ni siquiera a máxima potencia.

**HU-07 Troneras.** Como jugador quiero que las bolas entren o reboten en las bocas de forma creíble, para que los tiros al límite sean emocionantes.

## Épica E3 · Puntuación y combos (H4)

**HU-08 Puntos por bola, bandas y orden.** Como jugador quiero ganar más puntos con las bandas y siguiendo el orden numérico, para tener un motivo para arriesgar.
- Dada la secuencia 1,2,4,5,6, entonces los factores son 1,0 / 1,2 / 1,0 / 1,2 / 1,4.
- Una bola que toca 2 bandas y entra suma 150 × factor. Una que toca 2 bandas y no entra suma 0.

**HU-09 Multiplicador por varias bolas.** Como jugador quiero que meter varias bolas en un tiro multiplique los puntos, para perseguir dobletes y triples.
- Con 2 bolas, ×2; con 3, ×3. El HUD muestra "puntos × multi = total".

**HU-10 Chaos Clear.** Como jugador quiero ganar de golpe si meto todas las bolas que quedan (al menos 3) en un tiro, para vivir un momento épico.

**HU-11 Cámara lenta.** Como jugador quiero que los combos se vean a cámara lenta, para disfrutar la jugada.
- La ralentización empieza antes de la entrada y vuelve a velocidad normal de forma suave. El resultado del tiro es idéntico con o sin cámara lenta.

**HU-12 Sonido.** Como jugador quiero un sonido satisfactorio al embocar, que sube de tono con la racha, para sentir el progreso.

**HU-13 Confeti.** Como jugador quiero confeti al vaciar la mesa, para celebrar.

## Épica E4 · Run roguelike (H5–H6)

**HU-14 Ronda con objetivo.** Como jugador quiero una ronda con objetivo de puntos y tiros limitados, para tener un reto claro.
- Al alcanzar el objetivo, la ronda se gana. Sin tiros y sin objetivo, la run termina. Si la mesa queda vacía y quedan tiros, hay Recarga.

**HU-15 Tienda.** Como jugador quiero gastar monedas en bolas especiales y amuletos, para construir mi estrategia.
- No puedo comprar sin saldo suficiente. Volver a sortear sube de precio cada vez.

**HU-16 Amuletos desbloqueables.** Como jugador habitual quiero desbloquear amuletos al cumplir retos, para tener objetivos a largo plazo.

**HU-17 Elegir carta.** Como jugador quiero elegir 1 de 3 cartas al terminar cada ronda, para adaptar mi run.

**HU-18 Jefes.** Como jugador quiero rondas de jefe con reglas especiales, para que la run tenga picos de tensión.

**HU-19 Resumen de run.** Como jugador quiero ver mis estadísticas al terminar (mejor tiro, racha máxima, monedas), para presumir y mejorar.

## Épica E5 · Duelo contra la CPU (H3, H6)

**HU-20 Duelo.** Como jugador quiero jugar a bola 8 o bola 9 contra una CPU de 3 niveles, para practicar billar tradicional.
- La CPU tira sola sin congelar la pantalla y se equivoca más en el nivel Fácil.

**HU-21 Elegir mesa.** Como jugador quiero elegir entre Americano y Clásico.

## Épica E6 · Guardado y cuentas (H7)

**HU-22 Continuar.** Como jugador quiero cerrar el navegador y continuar mi run, para jugar en varias sesiones.

**HU-23 Jugar sin conexión.** Como jugador quiero jugar sin Internet.

**HU-24 Cuenta.** Como jugador quiero iniciar sesión para recuperar mis monedas y desbloqueos en otro ordenador.

**HU-25 Exportar.** Como jugador quiero exportar mi guardado a un archivo.

## Épica E7 · Experiencia (H8)

**HU-26 Tutorial.** Como jugador nuevo quiero una primera ronda guiada.

**HU-27 Ajustes.** Como jugador quiero ajustar volumen, efectos, cámara lenta y calidad gráfica.

**HU-28 Accesibilidad.** Como jugador sensible al movimiento quiero desactivar los efectos intensos sin perder información.

## Rol administrador

**HU-29 Administración.** Como administrador del club quiero ver usuarios y poder borrar cuentas desde el panel de Django, para cumplir con la privacidad.
