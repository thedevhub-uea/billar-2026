# Requisitos

C = confirmado por el promotor; P = propuesta pendiente. La prioridad MVP no implica eliminar requisitos de la versión objetivo.

| ID | Requisito funcional | Estado | Aceptación |
|---|---|---|---|
| RF-01 | Partidas contra CPU local | C | Se completa una partida sin rival humano ni API externa |
| RF-02 | Vista 2D y 3D | C | Mismo estado físico y puntuación al cambiar cámara |
| RF-03 | Apuntar, seleccionar potencia y disparar | P | No se admite otro tiro mientras haya movimiento |
| RF-04 | Sonido satisfactorio al embocar | C | Feedback audible por bola, con control de volumen |
| RF-05 | Estética colorida y confeti al meter última bola | C | Efectos visibles sin ocultar el estado de mesa |
| RF-06 | Multiplicador por consecutividad numérica +0,2 | C | Caso 1,2,4,5,6 respeta la regla detallada en GDD |
| RF-07 | Multiplicador x2 por dos bolas en un tiro | C | Se detectan las bolas del mismo tiro, aunque entren en instantes distintos (interpretación propuesta) |
| RF-08 | WIN si se meten todas a la vez | C | Victoria al cumplir condición de limpieza definida en GDD |
| RF-09 | Puntos por rebotes de bola finalmente embocada | C | No se otorga bonus a una bola que no entra |
| RF-10 | Bolas especiales comprables cada ronda | C | Se aplican sus atributos y coste correctamente |
| RF-11 | Amuletos desbloqueables | C | Progreso y desbloqueos persistentes |
| RF-12 | Carta de habilidad sugerida cada ronda | C | Se presenta una carta en cada transición de ronda |
| RF-13 | Rondas de billar clásico y americano | C | Modalidades con reglas diferenciadas; significado de clásico pendiente |
| RF-14 | Fácil: guía de dirección y rebotes de blanca | C | Trayectoria visible según alcance de guía acordado |
| RF-15 | Normal: dirección sin rebotes | C | No se dibuja la trayectoria tras rebote |
| RF-16 | Difícil: sin guía | C | No hay trayectoria predictiva |
| RF-17 | Cámara lenta durante combos | C | Ralentización visible sin alterar resultado físico |
| RF-18 | Persistencia de monedas y progreso en servidor propio | C | Datos recuperables desde otro dispositivo tras autenticación propuesta |
| RF-19 | Ejecución local sin servidor externo | C | Juego y CPU funcionan sin Internet tras disponer del build |
| RF-20 | Clasificaciones globales futuras | C (futuro) | Resultados verificados y separados por modalidad/dificultad |
| RF-21 | Cuentas, invitado y sincronización | P | Invitado local y cuenta recuperable; conflictos gestionados |
| RF-22 | Exportar/importar guardados | P | Recuperación de progreso local con esquema versionado |
| RF-23 | Replays, skins, XP y logros | P | Historial reproducible y desbloqueos coherentes |

## No funcionales
| ID | Requisito | Criterio |
|---|---|---|
| RNF-01 | Sin pago obligatorio | No SaaS, API de pago, BBDD de pago ni hosting contratado para jugar/desarrollar |
| RNF-02 | Física independiente de FPS | Mismo tiro, resultado equivalente a 30/60/144 FPS |
| RNF-03 | Rendimiento | Objetivo 60 FPS en equipo de referencia; 30 FPS aceptable en calidad baja, a medir |
| RNF-04 | Arquitectura modular | Física y reglas sin DOM/Three.js; CPU en Worker |
| RNF-05 | Accesibilidad | Volumen, intensidad FX, reducción de movimiento, números no solo colores |
| RNF-06 | Seguridad | API autenticada, permisos, validación, no confiar en saldo/puntuación del cliente |
| RNF-07 | Licencias | Assets originales o autorizados; no copiar repositorio sin licencia |
| RNF-08 | Portabilidad | Navegadores modernos Windows/macOS/Linux; móvil como objetivo posterior de optimización |
| RNF-09 | Datos | Copias de seguridad, migraciones, mínimos datos personales y recuperación ante fallos |
| RNF-10 | Reproducibilidad | Semillas, versión de motor y registro de acciones para pruebas y verificación |

RF-18 no exige conexión para jugar: el progreso local y el sincronizado tendrán políticas distintas (TDD).
