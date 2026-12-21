# Pocket Chaos · Preparación de publicación

El juego ofrece **Contra CPU**, **Multijugador local** y **Multijugador online**. Las partidas de práctica y de progresión siguen disponibles. CPU y local funcionan sin el servicio de partidas. Una vez precargada la PWA, pueden abrirse también sin red.

**INTEGRATION_PENDING.** La web y el proceso de partidas se empaquetan por separado. La publicación estática por sí sola deja online sin servicio. El anfitrión de producción debe ser un proceso persistente administrado por el club.

- Para publicar, empezar por [DEPLOYMENT](DEPLOYMENT.md), [contrato](INTEGRATION_CONTRACT.md), [operación](OPERATIONS.md) y [recuperación](ROLLBACK.md).
- Para revisar, ver [informe](FINAL_REPORT.md), [aceptación](TEST_MATRIX.md), [mediciones](BENCHMARKS.md), [línea base](BASELINE.md) y [límites](LIMITATIONS.md).
- Para continuar, consultar [plan de 108 fases](PLAN.md), [avance](PROGRESS.md), [siguiente ejecución](RESUME.md), [requisitos](REQUIREMENTS.md), [arquitectura](ARCHITECTURE.md) y [decisiones](DECISIONS.md).
- Para evaluar riesgos, consultar [seguridad](SECURITY.md), [privacidad](PRIVACY.md) y [riesgos](RISKS.md).

## Cómo jugar

Abre el enlace del proyecto, elige calidad y entra. Contra CPU permite elegir dificultad. En local, elige nombres y paleta y comparte teclado y ratón por turnos. Elige Clásico o Chaos y bola 8 o 9. Pausa para guardar y usa Continuar partida o Continuar duelo local. Al acabar puedes pedir revancha.

En online, usa tu cuenta si la pasarela la reconoce o escribe un alias de invitado. Puedes crear una privada y compartir el código o enlace una sola vez, encontrar una sala pública o elegir Partida rápida. Selecciona reglas compatibles, confirma Listo y espera al rival. La casilla competitiva solo aparece con cuenta. En una caída momentánea deja abierta la pestaña. Tras recargar, vuelve a Online y pulsa Recuperar sala. Cerrar sesión revoca el acceso temporal. El perfil, historial y clasificación se consultan desde el menú online.

## Alcance anterior

Se conservan los programas de [76 fases](../rendering-multiplayer-performance/PLAN.md) y [110 fases](../pocket-chaos-multiplayer-stability/PLAN.md). Las instrucciones anteriores de alojamiento, el cuarto acceso LAN y las credenciales de creador están sustituidos para el producto. Las herramientas históricas siguen aisladas del flujo de entrega.
