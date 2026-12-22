# Pocket Chaos Multiplayer · IGNITE Stability

> **Histórico · SUPERSEDED**. Evidencia del programa de 110 fases. Para jugar o publicar consulta la [guía vigente](../pocket-chaos-production-readiness/README.md). La modalidad LAN y el alojamiento personal dejaron de formar parte del producto.

[Informe](FINAL_REPORT.md) · [Referencia](BASELINE.md) · [Límites](LIMITATIONS.md) · [Plan de 110 fases](PLAN.md) · [Avances](PROGRESS.md) · [Arquitectura](ARCHITECTURE.md) · [Decisiones](DECISIONS.md) · [Operación](HOSTING.md) · [Red](NETWORK.md) · [Seguridad](SECURITY.md) · [Riesgos](RISKS.md) · [Pruebas](TEST_MATRIX.md) · [Mediciones](BENCHMARKS.md) · [Continuidad](RESUME.md)

## Jugar

Para probar en un solo PC ejecutar `pnpm install --frozen-lockfile` y `pnpm multiplayer:local`. Abrir [Pocket Chaos](http://127.0.0.1:4286), elegir calidad y entrar. El servidor de loopback permite ensayar las dos modalidades de red entre perfiles independientes de navegador. En ese caso el menú indica **Prueba local**. También se puede abrir el juego con `pnpm dev` sin host de partidas. Una vez instalada y precargada la PWA de producción, CPU y local funcionan sin red. El perfil de calidad, las cámaras, la accesibilidad y el audio son propios de cada navegador.

1. **Duelo contra CPU**. Elegir Clásico o Chaos, bola 8 o 9 y dificultad. La semilla opcional permite repetir una mesa. La run y la mesa libre siguen disponibles.
2. **Multijugador local**. Usar nombres diferentes de 1 a 18 caracteres y una pareja de colores. Elegir reglas. El HUD y el anuncio indican quién tiene el teclado. Entregar el control tras cada cambio de turno. Durante el tiro y el aviso inicial de cambio de jugador los controles quedan bloqueados. En Chaos se juegan seis tiros por persona.
3. **LAN**. Preparar la interfaz y el certificado con el [manual del host](HOSTING.md). Ejecutar `pnpm multiplayer:lan`. Abrir la dirección HTTPS del anfitrión en ambos ordenadores. También se puede usar Cambiar servidor antes de introducir credenciales. En LAN escribir nombre, seleccionar Crear partida, reglas y clave del anfitrión. Copiar la invitación corta de una sola utilización y enviarla por un canal privado, separada de la dirección. El segundo jugador selecciona Unirse, escribe su nombre y pega el código completo con punto. Ambos pulsan Listo. Evitar redes públicas.
4. **Online**. Requiere autorización explícita de acceso privado, dos redes y el ordenador anfitrión encendido. Tras validar VPN, TLS, acceso y configuración según [HOSTING](HOSTING.md), el operador puede arrancar `pnpm multiplayer:online`. Abrir la URL de confianza y seguir el mismo procedimiento desde Online. La prueba externa sigue pendiente.

## Controles y resultados

Colocar la blanca en la zona marcada o usar Posición automática. Clic para apuntar, flechas para afinar, control de efecto y potencia, Espacio o Disparar. La V alterna vista. Usar el selector para las demás cámaras. Esc abre opciones. En red la pausa solo afecta a la presentación local. El rival puede observar el taco y el tiro sin controlar el turno. Los resultados incluyen marcador cuando corresponde, ganador, faltas, embocaduras, combos y duración de sesión. Para reiniciar en red ambos deben votar Revancha. Para cambiar reglas, volver al menú y crear otra sala.

## Recuperar y salir

Para CPU pulsar Continuar partida. Para hot-seat entrar en Multijugador local y pulsar Continuar duelo local. Ambos mantienen el último estado estable. Abandonar pide confirmación y borra la partida de ese modo. En red se intenta reconectar automáticamente. Al recargar, volver al mismo origen y modalidad en la pestaña original y elegir Recuperar sala dentro de la gracia. No compartir el ticket ni abrirlo desde un enlace. Una salida confirmada durante el duelo concede victoria al rival. Si no está disponible el host, se puede volver al menú y jugar los modos sin servidor.

## SDK

El ejemplo [turns.mjs](../../../../examples/ignite/turns.mjs) utiliza únicamente `@ignite/sdk/sessions` y primitivas de Node. Ejecutar `pnpm multiplayer:test` para probarlo con una copia instalada del paquete generado. El ejemplo usa dos participantes de confianza en memoria y una pila de tres fichas. Para admitir clientes externos utilizar una validación cerrada, autorización del host, transporte con límites y persistencia como describe [NETWORK](NETWORK.md).

## English quick start

Run `pnpm multiplayer:local` after a frozen installation. Choose CPU or local multiplayer for offline games. To test invitations, open the loopback origin in two independent browsers. Choose LAN or Online on both, create a game, share the single-use invitation privately, join, and ready both seats. Resume in the same tab and origin. External use requires explicit authorization, a private route and valid TLS. No external service has been activated.
