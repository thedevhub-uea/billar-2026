# Progreso / Progress

**01–08, 25.** Rama y permisos comprobados sobre f86590b. [Base](BASELINE.md). El duelo de Nexus usa un puerto de decisión para el segundo jugador y recorta la traza a tres segundos. El juego público reconstruye el tiro entero con el solver y reproduce los eventos por tick. Para conservarlo, el servidor enviará entrada aceptada, eventos y estado final.

**09–24, 26–30.** Sesión compartida, guardado hot-seat v1, HUD, dos controladores humanos, adaptador de resolución sin DOM. Dos partidas Chaos locales completas en Chromium y cinco pruebas de sesión. El reloj de eventos es de 120 Hz y el solver usa 480 Hz con subpasos. Corregida la prueba que confundía ambas velocidades. La integración de red sigue abierta.

**25–57, 64–69.** Adaptador de salas y políticas sobre ignite-host. El SSR de billar importa Vector3 y Quaternion, sin renderer. Suite privada de cuatro pruebas con WSS, credenciales, límites, reinicio y corrupción. Cuatro comprobaciones del SDK adicionales, incluida la limpieza de 100 salas. [Serie de red corregida](BENCHMARKS.md) de ocho partidas. Campaña de dos salas iniciada sin hardware remoto. La primera lectura de RTT se descartó por evaluación anticipada del reloj.

**12–15, 30, 37–50 y 58–68.** Dos procesos Chromium y dos Chrome completaron sendos duelos desde LAN y Online en loopback, incluida la recarga, revancha y salida. Se añadió apuntado remoto limitado a cuatro actualizaciones por segundo. En una segunda serie hubo timeouts esperando la reproducción en Chromium y Edge. Se sustituyó la separación mínima estricta de comandos por un presupuesto acotado que admite colocar y tirar seguidos. Pendiente repetir la batería. Fixtures clásicos de bola 8 y 9 desde el saque hasta victoria con igualdad en cada turno.
