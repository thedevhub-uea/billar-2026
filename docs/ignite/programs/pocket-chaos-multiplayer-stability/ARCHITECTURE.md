# Una mesa, dos autoridades

El lobby carga la vista de juego bajo demanda. GameEngine mantiene fases, estado, reglas, marcador por lado y eventos. Las claves históricas player y cpu identifican posiciones en el marcador. Un controlador decide quién puede actuar. Solo el duelo individual solicita una decisión de IA. La run y la mesa libre siguen siendo accesos independientes.

La física del navegador utiliza un worker. La mesa 3D reconstruye cada tiro con loadTable y la línea temporal del solver de 480 Hz. El HUD, el director, las cestas, la música, los efectos y las opciones de calidad pertenecen al cliente. El modo de compatibilidad usa canvas. La sesión local tiene un espacio de guardado propio. El guardado v3 y la sincronización de perfiles del modo individual quedan aislados.

El servidor de Nexus usa WebSocket, un reloj a 30 Hz, Authority, adaptadores, límites y checkpoints. Mantener el laboratorio como consumidor separado. Reutilizar el transporte y el reloj con un adaptador de salas privadas que consume una autoridad de juego sin DOM. El cliente recibe el tiro aceptado y su resolución completa. La cámara no cambia el resultado.
