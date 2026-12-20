# Progreso / Progress

**01–08, 25.** Rama y permisos comprobados sobre f86590b. [Base](BASELINE.md). El duelo de Nexus usa un puerto de decisión para el segundo jugador y recorta la traza a tres segundos. El juego público reconstruye el tiro entero con el solver y reproduce los eventos por tick. Para conservarlo, el servidor enviará entrada aceptada, eventos y estado final.

**09–24, 26–30.** Sesión compartida, guardado hot-seat v1, HUD, dos controladores humanos, adaptador de resolución sin DOM. Dos partidas Chaos locales completas en Chromium y cinco pruebas de sesión. El reloj de eventos es de 120 Hz y el solver usa 480 Hz con subpasos. Corregida la prueba que confundía ambas velocidades. La integración de red sigue abierta.
