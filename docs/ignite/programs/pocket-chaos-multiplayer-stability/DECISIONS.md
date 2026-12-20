# Decisiones

1. Separar GameEngine de MatchSession en la capa de aplicación para mantener el dominio libre de almacenamiento. Reusar las claves player y cpu de los contratos existentes. Ejecutar el mismo adaptador de reglas y score en ambos tipos de autoridad.
2. Mantener el host y los adaptadores anteriores de Nexus. La subruta opcional sessions del SDK privado alpha.4 permite inyectar protocolos de juego por turnos. Las dependencias siguen siendo las del lockfile. El worker de billar solo importa Quaternion y Vector3 de Three para matemáticas. No crea escena o renderer.
3. Reservar la sesión privada con credenciales aleatorias fuera de las URL. Sin cuentas de terceros. La página del host sirve los assets y el socket del mismo origen. El cliente abre explícitamente el origen introducido. Evita mezclar WSS con páginas inseguras.
4. La aplicación conserva 0.1.0 hasta un PR de publicación. Cambio compatible minor propuesto. Contratos y guardado v3 intactos. Guardado hot-seat, checkpoint y protocolo de sala privada comienzan en v1. El protocolo de movimiento y la API de red del laboratorio siguen vigentes.
