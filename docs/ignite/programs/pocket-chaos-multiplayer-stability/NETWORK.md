# Transporte y autoridad

El host compartido con Nexus acepta HTTP y WS de desarrollo solo en 127.0.0.1. LAN y online exigen HTTPS y WSS del mismo origen. La URL introducida abre el sitio del anfitrión en el navegador. Comprobar el dominio con el anfitrión por otro canal antes de introducir credenciales. No hay proxy del cliente, escaneo de red, acceso a archivos del equipo ni reenvío de claves entre sitios.

## Contrato de la sala privada v1

Una conexión a /sync presenta create con clave de anfitrión, nombre y configuración, join con nombre e invitación o resume con ticket de asiento. La bienvenida privada contiene el ticket. Cada nueva conexión reinicia la secuencia y sustituye el ticket. Cada partida tiene una semilla nueva. La revisión de sala aumenta con el inicio, las colocaciones, los tiros y las revanchas. Las dos confirmaciones de inicio o revancha comparten revisión. El ID de sesión no depende del nombre. La autoridad de movimiento de Nexus conserva su protocolo.

El servidor acepta place solo en placing y shot solo en aiming. El adaptador valida turno y estado dentro de un worker. No existe cola de solicitudes de simulación. Dos workers de hasta 128 MiB de old space, un comando pendiente por sala y diez segundos de plazo. Una avería descarta el worker, conserva la revisión y permite otro intento.

El solver usa 480 Hz y subpasos adaptativos. El contrato de eventos mide ticks de 1/120 s. El host gestiona expiraciones a 30 Hz. No envía pasos físicos periódicos. Una colocación replica la posición oficial y un tiro replica entrada, eventos semánticos completos y estado final. Cada cliente avanza su propia cámara y reconstruye la trayectoria con el mismo solver hasta shot_ended. Asienta el estado oficial sin volver a puntuar. Las dos confirmaciones settled liberan la siguiente acción. Un límite de duración del tiro más 15 s, con tope de 90 s, evita esperar indefinidamente una reproducción bloqueada. Un espectador muy lento puede tener que saltar al estado oficial. Durante el apuntado el cliente envía como máximo cuatro previsualizaciones por segundo si cambian los parámetros. Solo el asiento activo puede hacerlo. El rival dibuja ese taco sin alterar el estado de juego.

Ping de aplicación cada 2,5 s. Cliente sin respuesta durante 8,5 s reintenta con espera exponencial hasta 8 s, máximo diez reintentos. Servidor cierra tras 3 s sin identificación o 10 s sin tráfico autenticado. Una desconexión bloquea nuevos tiros y reserva la plaza durante la gracia. Un cálculo aceptado puede acabar. Reconectar recupera la última revisión confirmada, sin repetir audio o eventos. El abandono explícito o una ausencia que excede la gracia con el otro jugador conectado concede la victoria durante una partida. Se cancela la espera anterior al comienzo.

## Entorno

Ethernet es preferible para la campaña. Wi-Fi con aislamiento de clientes, redes universitarias sin tráfico entre dispositivos o VLAN separadas pueden impedirla. Elegir la interfaz física privada aprobada, comprobar ruta y políticas del centro. No seleccionar un adaptador virtual por ser el primero. El listener LAN solo acepta IPv4 RFC1918 en interfaz local y pares privados. IPv6 nativo queda pendiente. Una VPN necesita su propio control de acceso y una entrada privada hacia el perfil online. La IPv4 observada no demuestra disponibilidad pública ni ausencia de CGNAT. Verificar con el operador o el administrador antes de considerar entrada directa. No se han consultado direcciones públicas.

## Entrega incremental compatible

El host anuncia delta en /status si el adaptador lo permite. Solo las conexiones que piden delta=true en create, join o resume reciben cambios incrementales. Las demás conservan la instantánea completa v1. Un inicio, revancha, recuperación o cierre con resultado siempre contiene la mesa completa. Cada comando resuelto lleva la revisión anterior como base, el estado de reglas, ambos marcadores y la lista de bolas. Un elemento nulo conserva la bola de la revisión anterior. Si cambia la geometría, la versión, el número de bolas o la semilla, el servidor envía la instantánea completa. No se cuantizan coordenadas ni eventos. No se calcula la diferencia a partir de lo que diga el cliente.

La réplica del cliente se conserva separada de la mesa animada. Si la base no coincide, se cierra esa conexión y se reanuda sin solicitar deltas. Un fallo temporal prolongado o mantenimiento conserva el ticket en esa pestaña para otro intento. Olvidar sala lo borra tras confirmación, sin ceder la plaza. Perder el ticket no se puede solucionar con el nombre.

La autoridad de movimiento comparte una serialización únicamente para una sala y un tick, con lista ordenada de entidades, bajas, tipo, base y confirmación de entrada iguales. El reloj compensa los pasos descartados a partir de la fecha planificada. Conserva el máximo de tres pasos de recuperación y los límites de conexión.
