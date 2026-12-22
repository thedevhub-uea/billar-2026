# Una mesa, dos autoridades

El lobby carga la vista de juego bajo demanda. GameEngine mantiene fases, estado, reglas, marcador por lado y eventos. Las claves históricas player y cpu identifican posiciones en el marcador. Un controlador decide quién puede actuar. Solo el duelo individual solicita una decisión de IA. La run y la mesa libre siguen siendo accesos independientes.

La física del navegador utiliza un worker. La mesa 3D reconstruye cada tiro con loadTable y la línea temporal del solver de 480 Hz. El HUD, el director, las cestas, la música, los efectos y las opciones de calidad pertenecen al cliente. El modo de compatibilidad usa canvas. La sesión local tiene un espacio de guardado propio. El guardado v3 y la sincronización de perfiles del modo individual quedan aislados.

El servidor de Nexus usa WebSocket, un reloj a 30 Hz, Authority, adaptadores, límites y checkpoints. Mantener el laboratorio como consumidor separado. Reutilizar el transporte y el reloj con un adaptador de salas privadas que consume una autoridad de juego sin DOM. El cliente recibe el tiro aceptado y su resolución completa. La cámara no cambia el resultado.

## Puntos de integración

| Etapa | Responsable | Límite |
| --- | --- | --- |
| Elegir modalidad | Menú y [MatchSession](../../../../src/match-session.ts) | Nombres normalizados, color y origen del control. El guardado del modo local no contiene credenciales |
| Autoridad local | [GameEngine](../../../../src/engine/game-engine.ts) y puertos de reglas y simulación | La CPU decide solo en el duelo individual. El teclado pasa al segundo jugador en hot-seat |
| Autoridad remota | [SessionAuthority](../../../../src/ignite/sdk/sessions.ts) y [adaptador](../../../../src/adapters/ignite/duel-authority.ts) | IGNITE conoce los asientos, las revisiones y el ciclo de vida. El juego interpreta cada tiro y decide su resultado |
| Persistencia | [Adaptador de disco](../../../../scripts/ignite-room-store.mjs) | Se confirma el estado en el host antes de difundirlo. Se conserva el último documento completo al interrumpir una escritura temporal |
| Reproducción | [Cliente de sala](../../../../src/ui/private-duel.ts) y vista IGNITE | El cliente conserva una copia oficial independiente de la animación. Una reconexión repone el estado sin volver a disparar el audio del tiro |
| Resultados | HUD y vista de partida | Ambos jugadores ven el marcador del servidor. Se necesitan dos votos para otra partida en la misma sala |

## Adaptar otro juego

Importar la subruta pública opcional `@ignite/sdk/sessions` como en [turns.mjs](../../../../examples/ignite/turns.mjs). Proporcionar un estado inicial y una función asíncrona que reciba el estado previo, el asiento y la intención. Devolver una nueva instancia de estado, sin mutar el original. Implementar over y forfeit. canAct puede filtrar el turno antes de reservar recursos. resolve debe repetir las comprobaciones de dominio. El ejemplo se limita a participantes de confianza en memoria.

El host asocia cada transporte a una Connection con send, close y buffered. Una conexión nueva empieza con create, join o resume. Entregar los mensajes entrantes a receive, llamar a disconnect en el cierre, step según el reloj del host y dispose al parar. El adaptador de almacenamiento inyectado por commit recibe el ID y el estado, o solo el ID para eliminarlo. Validar formato, integridad, versión y caducidad antes de restore. El host aporta todas las credenciales, el reloj y los límites. El SDK no conoce a los jugadores de Pocket Chaos. Los [detalles de red](NETWORK.md) describen el protocolo específico y la negociación opcional de deltas.
