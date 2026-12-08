# Registro de decisiones y preguntas abiertas

## Confirmado por el promotor
- Nombre provisional Pocket Chaos; videojuego web; 2D y 3D.
- Inicialmente solo contra CPU; sin servicios de pago requeridos, todo ejecutable localmente.
- Puede utilizar servidor del club para hosting y BBDD, conservar monedas/datos y facilitar scoreboards futuros.
- Sonido satisfactorio al embocar, mucho color, confeti última bola, cámara lenta para destacar combos.
- +0,2 por orden con reinicio y ejemplo 1,2,4,5,6; doblete x2; todas a la vez WIN; puntos por rebotes si entra; bolas especiales comprables por ronda, amuletos desbloqueables, carta sugerida por ronda.
- Rondas clásicas y americanas; ayudas fácil/normal/difícil.
- Equipo de 14, elección libre; apartado de generación gráfica reservado a quienes tengan ChatGPT o Gemini de pago, sin exigir comprar acceso.

## Propuestas recomendadas (no aprobadas expresamente)
- Núcleo 2D determinista, Three.js único, Vite/React/TS, Web Workers, Django/DRF + PostgreSQL, IndexedDB, PWA, Nginx/Gunicorn.
- Pool libre como MVP; carambola como interpretación de clásico; modo tradicional sin poderes y roguelike separados.
- Puntuación base 100, rebote 25, penalización -100, xN multiembocada, cartas activas/amuletos pasivos/bolas por ronda.
- Cámara lenta anticipada con velocidades orientativas, posibilidad de 2D→3D, efectos configurables.
- Cuentas e invitado, sincronización verificada, exportación de datos; ranking futuro por dificultad/modalidad.
- Jefes, 20 rondas, curva de puntos, rarezas, skins, XP, logros, desafíos y replays; roadmap por hitos.

## Preguntas bloqueantes (resolver H0)
| ID | Decisión | Opciones / razón |
|---|---|---|
| D-01 | Significado de billar clásico | Carambola francesa vs pool tradicional; afecta geometría/reglas |
| D-02 | Victoria de ronda roguelike | Vencer CPU, objetivo de puntos, ambos; definir turnos y tiros |
| D-03 | Orden numérico | Racha activa vs multiplicador global acumulado; ejemplo del usuario se conserva |
| D-04 | WIN | Todas las restantes vs toda la mesa inicial; faltas en mismo tiro |
| D-05 | Rebotes | Solo bola objeto o también blanca; tipo de contacto |
| D-06 | Cartas | Una sugerida vs elección entre tres; duración/activación |
| D-07 | Economía | Precios, ingresos, persistencia, ventajas CPU, slots, pérdida por derrota |
| D-08 | Dificultad | Ayudas vinculadas a CPU o independientes; experto opcional |
| D-09 | Offline / cuenta | Qué progreso se sincroniza y bajo qué verificación; evitar saldo fraudulento |
| D-10 | Infraestructura | Recursos disponibles, permisos, subdominio, backups y auth existente |
| D-11 | Interfaz | Controles, cámara 3D, asistencia de efecto, móvil, intensidad visual |
| D-12 | Arte | Paleta, identidad, voluntarios con acceso, licencias y alcance |

## Documentos adicionales recomendados a medida que avance
Contrato API OpenAPI y esquema ER de BD tras acordar datos; catálogo versionado de habilidades y hoja de balance tras pruebas; CONTRIBUTING y convenciones de commits/PR, guía de instalación real, manifiesto de licencias de assets y dependencias, changelog, política de privacidad y plan de respuesta a fallos antes de publicación. El plan de pruebas, TDD, GDD, roadmap y despliegue ya están incluidos en este paquete. No inventar especificaciones de endpoints definitivos, disponibilidad del nombre ni licencias que no se hayan revisado.
