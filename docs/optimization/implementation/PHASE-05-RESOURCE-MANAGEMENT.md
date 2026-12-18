17-12-2026 · [Resistencia y familias / Endurance and effects](RTX-20261217.md#resistencia--endurance) · [Límites y criterios / Limits and gates](KNOWN-LIMITATIONS.md). Una hora, 240 ventanas y 30 niveles medidos. Los registros del día 16 se conservan como historial. / One hour, 240 windows and 30 stress points. Earlier entries remain historical.

# Recuperación y recursos

La recarga original perdía la partida del sandbox. Se reconstruye el entorno PMREM, se reinician consultas y el campo se resincroniza al restaurar WebGL. Se mantiene la misma simulación en pausa y se selecciona Performance visual. La vista libera geometrías, materiales, texturas, sombras, PMREM y composición por identidad. Esferas solo se reconstruyen si cambia su detalle. El polvo sube solo atributos activos.

Chrome entries sobre build aislada en results/restore conserva 0,565 s antes y después, sin recarga, GL 0. En 30 cambios de equipo/perfil termina con 101 geometrías, 27 texturas y 24 programas. Unrestricted solo se planificó, nunca se envió esa carga. El inventario no demuestra ausencia de fugas de heap. Faltan remontajes prolongados y otros drivers. Revertir este commit restaura recarga y disposición anterior.

EN · Restore regenerates environment lighting while keeping the paused sandbox. Local context loss and profile cycling passed, long remount testing remains open.
