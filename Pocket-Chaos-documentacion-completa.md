# Pocket Chaos · Documentación del proyecto

Proyecto de The Dev Hub. Nombre provisional. Billar web arcade roguelike contra CPU, con perspectivas 2D/3D y combos cinematográficos. Sin servicios de pago obligatorios.

## Índice

| Documento | Finalidad |
|---|---|
| [Resumen](docs/01-resumen.md) | Visión y propuesta de valor |
| [Requisitos](docs/02-requisitos.md) | Requisitos funcionales y no funcionales |
| [Alcance](docs/03-alcance.md) | MVP, ampliaciones y exclusiones |
| [GDD](docs/04-diseno-juego.md) | Reglas, economía y equilibrio |
| [Manual](docs/05-manual-usuario.md) | Cómo se juega |
| [TDD](docs/06-arquitectura.md) | Diseño técnico y persistencia |
| [Dirección artística](docs/07-direccion-artistica.md) | Identidad, interfaz y feedback |
| [Producción gráfica](docs/08-produccion-grafica.md) | Flujo de assets y restricciones de acceso |
| [Reparto](docs/09-reparto-trabajo.md) | 14 integrantes, elección libre |
| [Roadmap](docs/10-roadmap.md) | Hitos y dependencias |
| [Pruebas](docs/11-pruebas.md) | Calidad y criterios de aceptación |
| [Despliegue](docs/12-despliegue.md) | Local y servidor del club |
| [Decisiones](docs/13-decisiones.md) | Acuerdos y cuestiones abiertas |
| [Estudio técnico original](docs/research/01-billar-3d-web-tecnicas.md) | Referencia de investigación aportada |

**Estado:** borrador de trabajo, no especificación aprobada íntegramente. Los requisitos expresados por el promotor se distinguen de las propuestas de diseño. Las cifras de equilibrio y dificultad son hipótesis, no resultados medidos. No se ha inspeccionado el servidor ni verificado la disponibilidad comercial del nombre.


---

# Resumen del juego

**Pocket Chaos** es un videojuego web de billar arcade con progresión roguelike, desarrollado por The Dev Hub. El jugador se enfrenta exclusivamente a la CPU en la primera versión. La propuesta combina precisión física con recompensas visuales, estrategia de combos y habilidades que permiten construir una partida distinta cada vez.

## Pilares
- Billar satisfactorio: rebotes, golpes, rodadura y apuntado coherentes.
- Espectáculo: color, audio satisfactorio, multiplicadores visibles, cámara lenta anticipada en combos y confeti en la última bola.
- Estrategia: orden numérico, embocar varias bolas en un tiro, rebotes, bolas especiales, cartas y amuletos.
- Accesibilidad: tres dificultades de asistencia; cambio de perspectiva 2D/3D sin reiniciar.
- Coste adicional de infraestructura objetivo: 0 €. Todo ejecutable localmente; hosting y persistencia central opcionales en el servidor existente del club.

## Bucle propuesto
Elegir modalidad y dificultad → enfrentarse a la CPU → conseguir puntos y combos → resolver ronda → obtener recompensa y escoger carta/comprar bolas especiales → siguiente ronda. Desbloquear amuletos y cosméticos a largo plazo. La relación exacta entre victoria contra CPU y objetivo de puntos está pendiente de aprobación.

Eslogan provisional: **Break. Combo. Chaos.** Inspiración conceptual: construcción de sinergias de Balatro, sin copiar su identidad ni assets.


---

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


---

# Alcance y exclusiones

## MVP técnico (propuesta)
Partida de pool libre contra CPU, motor físico, 2D/3D, apuntado y tres ayudas, reglas básicas, puntuación, orden, rebotes, combos múltiples, cámara lenta, sonido y confeti. Guardado local. Prueba vertical con pocas bolas especiales, cartas y amuletos.

## Primera versión objetivo
Todos los requisitos confirmados salvo scoreboard futuro: modalidades clásica y americana, rondas, economía virtual, tienda, bolas especiales, amuletos y cartas; hosting del club y persistencia de progreso. El MVP es un hito intermedio, no sustituye esta meta.

## Ampliaciones propuestas
Jefes CPU, modo tradicional sin poderes, bola 8/9, contrarreloj, puzzles, trickshots, desafíos diarios, skins, logros, XP, repeticiones, calidad gráfica adaptativa, PWA, exportación de guardado y ranking verificado. Experto es opcional, no dificultad confirmada.

## Fuera de alcance inicial
- Multijugador humano, salas, chat, matchmaking, torneos y WebSockets.
- Rankings públicos hasta disponer de validación suficiente; no prometer fechas.
- Dinero real, compras con dinero real, publicidad obligatoria, cajas de pago o apuestas.
- Servicios externos de IA, servidores o BBDD contratados.
- Física vertical real, saltos de bola y simulación completa 3D; altura solo visual inicialmente.
- Aplicaciones nativas, consolas, VR, exportar vídeos/GIF y soporte móvil exhaustivo (posibles ampliaciones).

No se da por aprobado ningún modo de competición, regla oficial, número de rondas o sistema de monetización. La economía es exclusivamente virtual y ganable jugando.


---

# GDD · Diseño de juego

## Reglas y modalidades
La expresión «billar clásico» es ambigua: se propuso billar francés/carambola (tres bolas, sin troneras, la blanca contacta con ambas otras bolas) y billar americano (seis troneras, blanca y bolas numeradas). Confirmar si clásico significa carambola o pool tradicional antes de implementarlo. Si se adopta carambola, los combos de embocar se sustituyen por carambolas y bandas; no se trasladan literalmente las reglas de troneras.

Pool libre propuesto: cada jugador alterna tras fallo o falta, conserva turno si emboca legalmente; blanca embocada implica falta y bola en mano del rival. Bola 8 y bola 9 son variantes propuestas: en 8 se asignan lisas/rayadas y negra al final; en 9 se contacta primero la menor numeración. No son reglamentos oficiales completos. Definir desempate, saque, penalizaciones, propiedad de bolas y victoria. Modo tradicional sin habilidades y modo roguelike contra CPU son propuestas distintas.

Carambola arcade propuesta: simple 100, una banda 150, dos 250, tres 400; rachas y objetivos especiales. Definir orden de contactos y condiciones por modalidad.

## Puntuación y combos
Base propuesta: 100 puntos por bola, 25 por rebote válido, falta de blanca -100 y pérdida de combo. El multiplicador simultáneo confirmado es x2 para dos bolas; generalización propuesta xN para N bolas. «Todas a la vez» se interpreta provisionalmente como todas las bolas objetivo restantes en un único tiro válido: WIN y bonus; confirmar si exige mesa completa inicial y cómo se resuelven faltas concurrentes.

### Orden numérico
El incremento solicitado es +0,2. Caso expreso: 1,2,4,5,6; cuentan 1,2,5,6, no 4. Para reproducirlo, proponemos contar la primera bola como inicio válido, la siguiente solo si es anterior +1, y usar una bola fuera de orden como nuevo ancla sin bonus. Se conserva el bonus ya ganado en puntuación histórica; la racha activa se reinicia. Ejemplo: tras 1 y 2 el factor activo es 1,4; tras 4 vuelve a 1; tras 5 y 6 llega a 1,4. Confirmar si se pretende además acumular el bonus de todos los tramos para un factor global 1,8. Definir desempate de entradas en el mismo paso físico (por tiempo y luego ID) y tratamiento de bolas especiales numeradas.

Fórmula candidata por tiro: (100 × bolas + 25 × rebotes válidos) × factor de orden × factor simultáneo × factores de habilidades. Aplicación por bola o por tiro, redondeo, límites y orden de modificadores pendientes. Los rebotes cuentan por bola objeto embocada y por colisión válida con banda, sin duplicados de contacto. Confirmar si también cuentan rebotes de blanca. No sumar puntos a bolas que no entran. Un combo es del mismo tiro; una racha puede abarcar varios tiros.

## Cámara lenta y recompensas
Propuesta: normal 1x, doble 0,5x, triple 0,3x, cuádruple 0,2x, cinco o más 0,15x, última bola 0,2x, limpieza completa 0,1x, rebote espectacular 0,3x, récord 0,25x. Ralentizar una ventana breve antes de la entrada, no todo el tiro. Prioridad: victoria > combo mayor > récord > rebote. Recuperación suave, cooldown, límite de duración real y opción de desactivar. Confeti al final de las bolas objetivo; evitar que confeti o cámara cambien las reglas. Las cifras son hipótesis.

## Rondas y economía
Propuesta: objetivo de puntos y/o victoria sobre CPU, tiros limitados y derrota de run si no se supera condición; definir cómo se combinan ambos criterios antes del MVP completo. Tras ronda: monedas, oferta de compra de bolas especiales y una carta sugerida (alternativa de elegir entre tres, pendiente). Las monedas son virtuales, nunca dinero real. Definir ingresos, precios, inventario, recompensa CPU, duración, si la CPU usa habilidades y qué persiste tras derrota. Se propusieron 20 rondas y jefe cada cinco; curva orientativa: 500,750,1000,1500,2500,3500,5000,7000,9500,15000,20000,28000,38000,50000,75000,100000,140000,190000,250000,400000. No equilibrada.

## Catálogo candidato de bolas especiales
| Bola | Atributo propuesto |
|---|---|
| Rebote | Ejemplo original: +1 punto al rebotar dos veces; alternativa: duplicar puntuación si entra tras dos bandas |
| Dorada | Monedas extra al embocar |
| Congelada | Ralentiza otras bolas al colisionar |
| Explosiva | Impulso a bolas cercanas al embocar |
| Fantasma | Atraviesa primera colisión bola-bola |
| Arcoíris | Triplica puntuación del tiro |
| Misteriosa | Habilidad aleatoria por ronda |
| Temporal | Tiro adicional |

Propuesta: sustituyen bolas normales conservando identidad numérica, duran una ronda. Rarezas común/rara/épica/legendaria; precios y disponibilidad pendientes.

## Amuletos (pasivos, catálogo candidato)
Trébol (10% duplicar tiro), Racha ardiente (+0,5 por tiro exitoso), Imán (atracción a troneras), Moneda antigua (+25% recompensa), Corona (doble última bola), Reloj (+2 tiros), Diamante (doble bonus bandas), Escudo (anula primera falta), Diana (bonus directos), Infinito (+0,4 por orden en vez de +0,2). Propuesta: máximo tres equipados; desbloqueo persistente, equipamiento por run. Aleatoriedad con semilla.

## Cartas (activas, catálogo candidato)
Segundo intento (deshacer último tiro, incluyendo economía y eventos), Tronera gigante (amplía durante tres tiros), Fiebre del oro (triplica monedas del siguiente tiro exitoso). Definir momento de activación, consumo, duración, apilado y rareza. Separar cartas activas, amuletos pasivos y atributos de bola.

## Rivales y jefes propuestos
Apagón (sin guías), Laberinto (obstáculos), Banquero (sin recompensa económica), Espejo (controles invertidos), Guardián (dos troneras bloqueadas), Anulador (desactiva amuleto), Perfeccionista (solo orden), Caos (distribución/física modificada). CPU con estrategia propia; evitar que cambios de reglas sean injustos o impredecibles.

## Dificultad
Fácil: dirección y rebotes de blanca; normal: dirección sin rebotes; difícil: nada de guía. CPU separable de asistencia (propuesta): 50/250/1000/3000 candidatos y error angular 3°/1,5°/0,5°/0,1° para fácil/normal/difícil/experto; presupuestos orientativos, medir. Experto, multiplicadores por dificultad x1/x1,5/x2 y ayudas independientes requieren aprobación. No comparar récords de ayudas distintas sin separar categorías.


---

# Manual de usuario · Borrador previo a implementación

Pocket Chaos se juega contra la CPU. Este manual describe el diseño previsto; no afirma que exista ya una versión funcional. Los controles exactos se definirán en el prototipo.

## Empezar
Abre el juego localmente o desde la web del club. Elige modalidad, dificultad y perspectiva. Se propone jugar como invitado con progreso local o iniciar sesión para sincronizar monedas y desbloqueos.

## Realizar un tiro
Apunta con ratón o interacción táctil si está disponible, ajusta potencia y golpea. Espera a que se detengan las bolas antes de volver a tirar. La CPU juega su turno automáticamente. Controles de teclado, giro del taco y bola en mano se documentarán al aprobar el esquema de input. Cambia entre vista cenital 2D y perspectiva 3D sin reiniciar.

## Ayudas
Fácil muestra dirección y rebotes de la blanca; normal solo la dirección inicial; difícil no muestra guía. En la propuesta la dificultad de CPU puede ajustarse por separado.

## Cómo conseguir puntos
Emboca bolas, encadena números consecutivos, consigue varias en el mismo tiro y usa rebotes. Dos bolas en un tiro dan x2. Meter todas en una jugada concede WIN según condición de limpieza que se acuerde. La última bola dispara confeti. Un combo importante ralentiza la acción para disfrutar la jugada. Una bola fuera de orden corta la racha; ejemplo 1,2,4,5,6: cuentan 1,2,5,6. Los puntos exactos y penalizaciones están en el GDD como propuestas.

## Modalidades
Americano: mesa con troneras y bolas numeradas; emboca según reglas del modo. Clásico: pendiente de decidir si corresponde a carambola francesa (sin troneras, contactar ambas bolas) o pool tradicional. La carambola tendría recompensas por bandas, no por embocar.

## Entre rondas
Compra bolas especiales con monedas obtenidas jugando, equipa amuletos desbloqueados y recibe una carta de habilidad. Las bolas alteran propiedades o recompensas, los amuletos son pasivos y las cartas se activan según su descripción. Los jefes, tienda exacta y objetivos de ronda están pendientes de aprobación.

## Guardar y ajustes
El guardado local permite continuar sin servidor. Si existe cuenta, sincroniza al recuperar conexión conforme a la política de verificación. Ajusta audio, calidad gráfica, intensidad de efectos y cámara lenta. Se propone exportar guardados. Las monedas no se compran con dinero real. Las clasificaciones serán una ampliación, no una función inicial.


---

# TDD · Arquitectura técnica

## Stack propuesto
Vite, React, TypeScript, Three.js (ambas vistas), CSS/GLSL, Web Audio API, Web Workers, IndexedDB/Dexie, localStorage, PWA/service worker; Django + Django REST Framework, PostgreSQL, Gunicorn, Nginx en servidor del club; Vitest, Pytest y Playwright, Git/GitHub. Todo gratuito y ejecutable localmente. SQLite puede ser perfil local simplificado, PostgreSQL es preferido para producción y pruebas de concurrencia; no es necesario contratarlo. Astro, Phaser, Firebase, Redis y Channels no son necesarios inicialmente. Docker/Compose opcional para reproducibilidad, no requisito.

## Arquitectura
```mermaid
flowchart TD
  UI[React: HUD, tienda, menús] --> E[Game engine: máquina de estados]
  E --> P[Physics core 2D]
  E --> R[Rules / scoring / progression]
  E --> W[CPU y predicción en Worker]
  W --> P
  W --> R
  E --> B[Event bus]
  B --> FX[Three.js, audio, partículas, cámaras]
  E --> DB[IndexedDB: guardado local]
  DB --> API[HTTPS API Django opcional]
  API --> PG[PostgreSQL propio]
```

La física, las reglas y la simulación de CPU corren en navegador. El servidor sirve archivos y persiste datos; solo en futuro puede reproducir registros para verificar resultados. No enviar posiciones cada frame.

## Módulos y contratos
```text
frontend/src/
  physics/       # estado puro, integrador, colisiones, geometría
  rules/         # modalidades y faltas, funciones puras
  engine/        # máquina de estados y orquestación
  scoring/       # combos y multiplicadores
  ai/            # worker, candidatos y evaluación
  renderer/      # Three.js, geometrías, materiales
  cameras/       # cenital, perspectiva, cinematográfica
  effects/       # slow-motion, partículas, confeti
  audio/         # WebAudio
  special-balls/ # atributos y efectos
  amulets/ cards/ progression/ replay/
  storage/ api/ ui/
backend/         # accounts, games, economy, inventory, achievements
packages/shared/ # esquemas de eventos y API, tipos/validación
assets/ docs/ tests/ deployment/
```

Contratos candidatos: `PhysicsState`, `ShotInput{angle,power,spin,position}`, `PhysicsEvent{tick,type,ballId,...}`, `ShotResult`, `RuleResult`, `RunState`, `SaveEnvelope{schemaVersion,engineVersion,revision,...}`. Eventos `shot_started`, `ball_collision`, `cushion_hit`, `ball_potted`, `shot_ended`, `combo_detected`, `round_ended`. Evitar dependencias gráficas en el núcleo y lógica de puntuación en el render. Versionar contratos antes de trabajo paralelo. Los atributos especiales que afectan a física deben participar también en predicción, CPU y replay.

## Física y cámaras
Patrón del [estudio aportado](research/01-billar-3d-web-tecnicas.md): plano XZ, unidades metros, mesa 2,54×1,27 m y bola 57,15 mm como referencia; geometría configurable; bandas polilíneas con fillets, troneras circulares. Paso fijo 1/120 s, subpasos adaptativos con desplazamiento máximo 0,1R (mínimo 4 como punto de partida), acumulador y render interpolado. Modelo v/r/sw (velocidad, rodadura, giro lateral); rozamiento de deslizamiento/rodadura, efecto lateral, impulsos y restitución. Restituciones de referencia 0,95 bola-bola / 0,78 banda; calibrar. Evitar túneles y contactos duplicados. Determinismo entre plataformas debe probarse, no se garantiza por usar paso fijo: orden estable, RNG con semilla, redondeo/canonicalización y versión de motor; estudiar divergencias. Sin saltos ni física vertical inicialmente.

Three.js: una escena, cámara ortográfica cenital y cámara perspectiva/orbital; cambio conserva estado. Cámara tras blanca y PiP son ampliaciones opcionales. Guía normal mediante raycast contra bandas/bolas; fácil predicción de rebotes según horizonte y potencia acordados, usando simulación cuando proceda. No prometer que una guía geométrica simplificada predice todos los efectos. Estimación previa: 2D+3D compartido ~40–50% más esfuerzo que solo 2D (hipótesis no medida); motor realista 9/10, render 3D 6/10, cambio de cámara 3/10, móvil 7/10, online 9/10.

## Máquina de estados y cámara lenta
`menu → placing → aiming → charging → rolling → evaluating → next_turn / round_end → shop → next_round`. Bloquear nuevos tiros hasta resolución. Pre-simular el tiro sobre copia de estado (Worker si necesario), obtener línea temporal de eventos; reproducir con acumulación de tiempo escalada sin variar dt físico. No aplicar recompensas dos veces al predecir y reproducir. Usar ventanas de ralentización y prioridades GDD; animaciones UI pueden usar reloj real. Presupuesto de simulación y fallback: si predicción no está disponible, aplicar efecto tras detectar evento, sin modificar resultado. Replays guardan estado inicial, semilla, versión, input y acciones; un vector solo no basta sin estado inicial.

## CPU
Generar candidatos bola×tronera y posiciones fantasma, descartar trayectorias obstruidas y cortes imposibles; probar potencia y efecto, simular en copia, puntuar con las mismas reglas, incluir faltas, combos y posición futura; refinar mejores tiros y añadir error sembrado por nivel. Worker cancelable con límite de tiempo y candidatos, fallback a tiro legal. IA de carambola necesita generación específica. No usar LLM. Registrar decisión CPU o reproducirla determinísticamente para verificar partidas.

## Persistencia y API
LocalStorage: preferencias no sensibles. IndexedDB: run activa, historial, caché de perfil, cola de sincronización, replays. PostgreSQL: usuarios (Django auth), perfiles, runs, rounds, shots/registros compactos, ledger de monedas, inventario/desbloqueos, logros, resultados y tablas futuras de rankings/desafíos. Catálogos de habilidades versionados en código/datos; no duplicarlos sin necesidad. Identificadores UUID, claves foráneas, restricciones de saldo y unicidad de operaciones. Migraciones Django. No guardar credenciales en localStorage.

API propuesta (no implementada): `GET /api/v1/profile`, `GET /api/v1/catalog`, `POST /api/v1/runs`, `POST /api/v1/runs/{id}/actions`, `POST /api/v1/runs/{id}/finish`, `GET /api/v1/leaderboards` (futuro). Autenticación por sesión/cookies seguras mismo origen + CSRF; permisos por propietario, rate limits, validación de tamaños, transacciones e idempotencia. No aceptar saldo o puntuación absolutos arbitrarios. Invitado local no requiere cuenta; sincronización de invitado y partidas offline con cuenta requiere una política explícita.

### Integridad y offline
Servidor autoritativo sobre economía sincronizada; separar progreso local no verificado del saldo competitivo. En MVP, si no hay verificador de física, no presentar puntuaciones como verificadas ni conceder recompensas competitivas a partir de claims del cliente. Propuesta: semilla y versión del servidor, registrar acciones/tiros, reproducir núcleo TS en Node en servidor con presupuesto de CPU cuando se incorporen rankings. Validar secuencia, reglas, compras y rewards; ledger idempotente para impedir doble cobro. Esto no impide bots ni garantiza antitrampas completo. Resolver conflictos por revisión y operaciones, no sobrescribir saldo por último escritor. Exportación JSON con validación de esquema; no importar monedas arbitrarias a economía competitiva.

## Rendimiento
Texturas horneadas WebP, geometría procedural, instancing, PBR/RoomEnvironment PMREM, iluminación suave; presupuesto de píxeles, resolución adaptativa, desactivar sombras/reflejos/postprocesado por escalones, fallback de calidad ante pérdida de contexto. PiP supone segundo render; no activar en baja calidad. Audio desbloqueado tras interacción. No depender de CDNs para ejecución offline.


---

# Dirección artística

## Visión
Arcade moderno, neón y caos controlado. La mesa y las bolas deben seguir siendo legibles aunque la puntuación crezca. Sensación de precisión en la acción y exageración en la recompensa. Nombre provisional Pocket Chaos; eslogan candidato Break. Combo. Chaos. Referencias de espíritu: feedback arcade y sinergias de roguelike, no copiar interfaces ni assets de terceros.

## Sistema visual propuesto
| Elemento | Dirección |
|---|---|
| Fondo | Azul carbón #10101B, poca saturación detrás de mesa |
| Paño | Verde esmeralda #11634E, variantes desbloqueables |
| Primarios | Cian #67E8F9, violeta #A78BFA, rosa #F472B6 |
| Recompensa | Oro #FDE047, blanco de alto contraste |
| Error | Rojo #EF4444, icono/texto además del color |
| Tipografía | Sans legible, números tabulares, títulos arcade en uso moderado |
| Materiales | Bolas brillantes PBR, paño mate, bordes y madera estilizados |
| UI | HUD limpio, paneles oscuros, multiplicador dominante, botones grandes |

Paleta y tipografías son propuestas; elegir fuentes libres con licencia. Número visible en cada bola y silueta/patrón para atributos, no solo color. HUD: turno, puntuación, combo, objetivo, tiros, monedas, habilidades; no tapar troneras. Tienda: cartas con icono, nombre, coste y descripción. Rareza identificable por etiqueta y forma, no únicamente color.

## Feedback por intensidad
Normal: sonido breve, onda de color, número flotante. Doble/triple: subida tonal, zoom moderado, slow-motion contextual, estelas. Gran combo: partículas, brillo, cámara cinematográfica que no pierda la acción. Última bola: confeti y fanfarria; faltas: señal clara y breve. Racha: borde del paño encendido y música por capas (opcional). Hit-stop 40–80 ms y vibración de cámara son propuestas; no alterar físicas. Evitar flashes agresivos, respetar prefers-reduced-motion y ofrecer ajustes. No usar 3D cinematográfico obligatorio en modo 2D; opción de mantener vista.

## Audio
Impactos distintos bola-bola/banda/taco, intensidad según velocidad, variación de tono ±6% como punto de partida, arpegios pentatónicos ascendentes, fanfarria final, señal de falta. Limitar voces simultáneas. Volumen música/SFX, silencio persistente. Audio libre u original, generado localmente si se sintetiza.

## Entregables visuales
Logo, icono PWA, guía de paleta/tipografía, wireframes, HUD y menús, tienda, cartas, amuletos, bolas especiales, paño y mesa, rival CPU, victoria/derrota, iconos, texturas, partículas y especificación de animación. Las mallas y texturas funcionales deben respetar geometría física; no usar imágenes generadas como colisionadores. Calidad baja/media/alta y estética coherente 2D/3D. Aprobación por revisión de dirección artística y accesibilidad.


---

# Área gráfica · Producción de recursos

## Restricción de participación
El equipo de generación gráfica con IA está reservado a integrantes que ya tengan acceso a ChatGPT o Gemini de pago, tal como se ha indicado. No se obliga a comprar suscripciones, compartir cuentas ni abonar API. El proyecto no financiará herramientas de pago. Si no hay suficientes voluntarios con acceso, se priorizarán assets procedurales/originales y se revisará el alcance gráfico; la programación de shaders, UI y render sigue abierta a todos. Esta interpretación separa generación gráfica de ingeniería gráfica.

## Flujo
1. Leer dirección artística y especificación del asset.
2. Crear bocetos/conceptos con la herramienta elegida; seleccionar en revisión.
3. Refinar, recortar, limpiar y comprobar consistencia con paleta y legibilidad.
4. Exportar a formatos aptos para el juego (SVG para vectores reales, WebP/PNG para imágenes, glTF/GLB para modelos cuando proceda). Una imagen IA no equivale a SVG editable ni modelo 3D.
5. Registrar autor, herramienta, fecha, prompt si procede, origen, licencia/condiciones de uso y versión; no usar material ajeno sin permiso.
6. PR con preview, dimensiones, peso, licencia y prueba dentro del juego.

## Backlog de assets (sin responsables asignados)
| ID | Entrega | Formato orientativo | Prioridad |
|---|---|---|---|
| ART-01 | Logo e icono | SVG original, PNG | Alta |
| ART-02 | Mockups HUD, menú y tienda | PNG/WebP + especificación | Alta |
| ART-03 | Concepto mesa, taco, paño y sala | WebP de referencia | Alta |
| ART-04 | Bolas especiales y numeración | atlas/texturas WebP/PNG | Alta |
| ART-05 | Cartas y amuletos | iconos/atlas | Alta |
| ART-06 | Partículas, confeti, estelas | referencia + especificación | Alta |
| ART-07 | Avatares CPU/jefes | WebP/PNG | Media |
| ART-08 | Skins y pantallas de victoria | WebP/PNG | Media |
| ART-09 | Material promocional | PNG/WebP | Baja |

Texturas deben funcionar con UV y rotación; preferir generación procedural para numeración y franjas. No copiar código, texturas o assets del repositorio estudiado sin licencia. El estudio menciona un pack CC0 de audio: comprobar licencia en fuente original antes de incorporar. Mantener un manifiesto de licencias; comprobar condiciones de las herramientas IA antes de distribución pública. Evitar logotipos ajenos, marcas y personas reales sin autorización. No almacenar claves API en repo.


---

# Reparto del trabajo · 14 integrantes

No se asigna a nadie por nombre ni se fija una plaza por área. Cada integrante elige tareas que le interesen, puede colaborar en varias y cambiar cuando termine una. Las áreas son un catálogo, no 14 puestos obligatorios. Acordar responsables voluntarios para dependencias críticas y evitar que todos elijan exclusivamente tareas finales.

## Áreas abiertas
| Área | Tareas posibles | Dependencia principal |
|---|---|---|
| Física | Integrador, fricción, bandas, troneras, giro, tests golden | Contratos |
| Render | Three.js, mesa, materiales, bolas, optimización | Estado físico |
| Cámaras/input | 2D/3D, apuntado, potencia, guías, táctil | Física + escena |
| CPU | Candidatos, Worker, evaluación, niveles | Física/reglas |
| Reglas | Pool y modalidad clásica, faltas, turnos | Contratos |
| Puntuación | Orden, rebotes, combos, WIN | Eventos |
| Cinemática | Predicción, cámara lenta, replay, transición | Física/eventos |
| Audio/FX | Sonidos, partículas, confeti, accesibilidad | Event bus |
| Habilidades | Bolas, cartas, amuletos y sinergias | Reglas/puntuación |
| Economía | Tienda, rondas, progresión, balance | Habilidades |
| Frontend UI | Menús, HUD, ajustes, inventario | Contratos y dirección artística |
| Backend/datos | Django, PostgreSQL, cuentas, sincronización | API acordada |
| Arte y assets | Generación gráfica (solo acceso de pago ChatGPT/Gemini), revisión | Dirección artística |
| QA/DevOps/docs | Tests, CI, despliegue local/club, documentación | Transversal |

## Tablero de elección voluntaria
Cada fila representa a una persona, no un puesto. Rellenar en reunión o PR; mantener coautores y revisores.

| Integrante | Nombre | Preferencias | Primera tarea | Revisor voluntario |
|---|---|---|---|---|
| 1 |  |  |  |  |
| 2 |  |  |  |  |
| 3 |  |  |  |  |
| 4 |  |  |  |  |
| 5 |  |  |  |  |
| 6 |  |  |  |  |
| 7 |  |  |  |  |
| 8 |  |  |  |  |
| 9 |  |  |  |  |
| 10 |  |  |  |  |
| 11 |  |  |  |  |
| 12 |  |  |  |  |
| 13 |  |  |  |  |
| 14 |  |  |  |  |

## Funcionamiento propuesto
Crear issues con ID, requisito asociado, alcance, dependencias, aceptación y tamaño. Estado: backlog → disponible → en curso → revisión → hecho. Elegir issue libre, anunciarlo y crear rama `feature/<id>-<slug>`; PR pequeño con tests, capturas si UI, descripción y revisión por otra persona. No mergear si CI falla. Acordar contratos físicos/eventos/API antes de dividir implementación; usar mocks para avanzar en paralelo. Evitar cambios cruzados de contratos sin avisar. Mantener reuniones breves de coordinación y demos de hitos; roles de coordinación y revisión voluntarios, rotatorios. No imponer herramientas de IA de pago fuera de la restricción gráfica.

## Primer lote de issues sugeridos
- CORE-01: tipos y estado de física; CORE-02: colisiones y fixtures.
- RENDER-01: escena cenital/perspectiva con estado simulado; INPUT-01: apuntado.
- RULES-01: reglas pool libre y faltas; SCORE-01: secuencias y combos con fixtures.
- CPU-01: Worker y candidatos; FX-01: bus y feedback mock.
- UI-01: wireframes/HUD con datos simulados; ART-01: identidad visual.
- DATA-01: esquema guardado; API-01: contrato y entorno local; QA-01: CI y pruebas.

Definición de terminado: aceptación comprobada, pruebas, documentación actualizada, revisión, sin secretos ni licencias pendientes.


---

# Roadmap · Hitos sin fechas impuestas

| Hito | Entregables | Puerta de salida |
|---|---|---|
| H0 | GDD/TDD, reglas pendientes, contratos y reparto | Acuerdos registrados |
| H1 | Física y geometría, tests golden | Tiros reproducibles y sin túneles conocidos |
| H2 | Render 2D/3D, cámara, input, guías | Partida manual en ambas vistas |
| H3 | Reglas de pool, CPU, turnos | Partida completa contra CPU |
| H4 | Puntuación, combos, cámara lenta, audio, confeti | Caso de orden y doblete verificados |
| H5 | Rondas, tienda, bolas especiales, cartas, amuletos | Run vertical completa |
| H6 | Modalidad clásica acordada, equilibrio, dificultad | Ambas modalidades jugables |
| H7 | Persistencia local, cuentas/API, PostgreSQL, sincronización | Guardado offline y recuperación online |
| H8 | Arte final, accesibilidad, optimización, despliegue club | Release inicial reproducible |
| H9 (futuro) | Rankings verificados, desafíos diarios, replays avanzados, jefes opcionales | Validación de integridad y capacidad |
| H10 (futuro) | Multijugador humano si se aprueba | Nuevo alcance y diseño de red |

H1–H4 forman prototipo técnico; H5 MVP vertical; H6–H8 primera versión objetivo. Arte, UI, backend y QA pueden trabajar en paralelo con contratos y mocks desde H0. Jefes, skins, XP y replays no son compromisos iniciales; priorizar según playtests. Sin estimaciones de calendario porque no se conoce disponibilidad del equipo.


---

# Plan de pruebas y calidad

Vitest para TS puro, Pytest para API/BD, Playwright para E2E; CI en cada PR. Testear PostgreSQL real en integraciones de concurrencia. No se han ejecutado pruebas: aún es especificación.

| Caso | Resultado esperado |
|---|---|
| PHY-01: choque frontal, rasante, banda, esquinas y saque rápido | Sin túneles, NaN, energía espuria excesiva ni penetración persistente |
| PHY-02: 30/60/144 FPS y slow-motion | Mismo resultado físico dentro de tolerancia definida |
| PHY-03: rodadura, retroceso, seguir, efecto lateral | Comportamiento coherente con fixtures |
| PHY-04: repetición misma semilla/estado/inputs | Estado y eventos reproducibles; medir divergencia entre navegadores |
| RULE-01: blanca dentro, no contacto, turno y fin | Regla acordada aplicada una vez |
| SCORE-01: 1,2,4,5,6 | 1,2,5,6 válidos; reinicio tras 4 |
| SCORE-02: dos bolas mismo tiro | x2, no doble contabilización |
| SCORE-03: rebotes y bola no embocada | Bonus solo para bola que entra |
| SCORE-04: limpieza completa | WIN conforme a regla aprobada |
| FX-01: doblete/triple/última bola | Ralentización, vuelta a velocidad normal, confeti; sin alterar resultados |
| FX-02: efectos desactivados/reduced motion | Juego usable y mismas reglas |
| AI-01: Worker cancelado, sin candidato, dificultad | Fallback legal, UI no bloqueada |
| UI-01: cambio 2D/3D durante partida | Estado intacto, guía correcta |
| ECO-01: compra, falta de saldo, reintento | Sin saldo negativo ni doble cargo |
| DATA-01: recarga, offline, exportación/importación | Restaurar estado válido, rechazar formato inválido |
| API-01: acceso ajeno, CSRF, score manipulado | Rechazo, sin cambios en economía |
| API-02: concurrencia, idempotencia, conflicto | Ledger consistente |
| DEP-01: instalación local sin red posterior | Juego y CPU disponibles tras instalar recursos |
| PERF-01: calidad baja/alta, WebGL context loss | Degradación/reinicio recuperable, registrar FPS y tiempos Worker |

## Playtests
Medir duración de rondas, frecuencia de combos, tasa de victorias por nivel, distribución de puntuaciones y monedas, frecuencia de cámara lenta, claridad de UI y frustración. Ajustar valores sin alterar requisitos confirmados. Pruebas con usuarios no desarrolladores; registrar versión, dispositivo, escenarios y observaciones. Criterios de rendimiento y tolerancias se fijarán con equipos reales. No publicar clasificaciones competitivas hasta probar validador y carga del servidor.


---

# Despliegue y operación

## Objetivo
Todo ejecutable en local, sin pago obligatorio. El servidor existente del club puede alojar build estático y API/BD para persistencia central. No se ha comprobado su configuración, permisos ni capacidad. Coste adicional objetivo 0 €, condicionado a infraestructura y dominio existentes; hardware, electricidad y tiempo no son gratis.

## Entorno local previsto
Node.js y gestor de paquetes con lockfile; Python y entorno virtual; PostgreSQL local (o SQLite como perfil de desarrollo simplificado); build frontend y API local. Proponer `.env.example`, scripts de arranque y migraciones, fixtures de desarrollo. Comandos definitivos se escribirán cuando exista código; no afirmar que scripts funcionen hoy. Modo invitado solo necesita frontend servido por localhost; no usar `file://` por módulos/Workers. PWA offline tras precarga de todos los assets requeridos; sin CDN en runtime. Instalación inicial de dependencias requiere disponer de paquetes, normalmente conexión.

## Servidor del club
Nginx sirve `dist/` y enruta `/api/` a Gunicorn/Django; PostgreSQL en localhost o socket privado. HTTPS con certificado gratuito (Let's Encrypt) y DNS/subdominio del club si existe autorización. Subdominio candidato `pocketchaos.thedevhub.santiagof.dev`, no verificado. Usuario de sistema y BD exclusivos, firewall, DEBUG=False, secretos fuera de Git, cookies seguras y CSRF. Configurar tamaño de peticiones, logs rotados y límites de recursos para no perjudicar otros proyectos del club. No exponer PostgreSQL a Internet. CI de GitHub con pruebas, despliegue autorizado y rollback de build/migraciones según procedimiento.

## Operación
Backups de PostgreSQL con pg_dump y copia fuera del disco del servicio si infraestructura existente lo permite; probar restauración. Retención y frecuencia por acordar. Controlar espacio, CPU/RAM, latencia, errores y expiración TLS; mantener dependencias actualizadas. No asumir escalabilidad ilimitada. Si servidor cae, invitado y guardado local siguen funcionando con recursos cacheados; sincronización vuelve al recuperar conexión. Evitar pérdida de progreso por eliminación de datos del navegador ofreciendo exportación.

## Privacidad y seguridad
Recoger mínimo de datos, no registrar credenciales ni datos innecesarios, establecer política de privacidad, eliminación de cuenta y responsables antes de lanzamiento público. Revisar requisitos aplicables con el club; este documento no sustituye revisión legal. Evitar gastos de terceros, pagos in-game y servicios obligatorios. Si se incorporan rankings, medir carga de verificación y separar resultados no verificados.


---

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


---

# Estudio 01 — Técnicas de un billar 3D web (bola 8)

> Objetivo: entender, a nivel de arquitectura y técnica, cómo se construye un billar 3D jugable en navegador con física propia, IA, multijugador y una capa de "feedback" visual/sonoro, y extraer de ello patrones reutilizables y oportunidades para nuestro juego.
>
> Este documento describe técnicas con palabras propias; **no contiene código copiado**. Ver la sección *Fuentes y licencia* al final.

---

## 1. Resumen ejecutivo

| Área | Decisión técnica | Por qué importa para nosotros |
|---|---|---|
| Stack | Vite + TypeScript + Three.js, sin motor de físicas externo | Bundle pequeño, control total del "feel" del tiro |
| Física | 2D sobre el plano de la mesa, paso fijo de 1/120 s con subpasos adaptativos | Determinismo → IA y online sin servidor de física |
| Modelo de bola | Velocidad lineal + "velocidad de rodadura" + giro vertical | Permite deslizar→rodar, retroceso, seguir y efecto lateral de forma barata |
| Mesa | Bandas como polilíneas con puntas redondeadas (fillets); troneras como círculos | Rebotes realistas en las bocas sin malla de colisión 3D |
| Reglas | Función pura `(estado, registro del tiro) → resultado` | Reutilizable por la partida, la IA y la red |
| IA | Generar candidatos geométricos → simularlos con la física real → puntuar → ruido gaussiano según nivel; en Web Worker | IA "honesta" y ajustable, sin bajar FPS |
| Online | Firebase RTDB; se envía solo el tiro (vector inicial), cada cliente simula, el tirador publica el estado oficial | Lockstep barato, sin servidor propio |
| Render | PBR con RoomEnvironment (PMREM), SpotLights con sombras suaves, tone mapping Neutral | Colores de bola fieles, aspecto "sala de billar" |
| Rendimiento | Calidad alta/baja por dispositivo, resolución dinámica según FPS, degradación por escalones | Funciona en móvil sin perder el contexto WebGL |
| Juice | Pop-ups con chips de bolas, ondas en la tronera, confeti en canvas 2D, fanfarria sintetizada, cámara PiP de la bola golpeada | Base de la capa dopaminérgica que queremos ampliar |
| Progresión | Skins (mesa, paño, bolas, taco) desbloqueadas por victorias, con prueba en vivo | Bucle de recompensa a largo plazo |

---

## 2. Arquitectura

Separación en módulos con dependencias de un solo sentido:

```
constants  ←  physics  ←  rules
                 ↑          ↑
                 └── ai ────┘   (sin DOM ni Three → ejecutable en Worker)
table / balls / textures / skins   (solo presentación Three.js)
audio   (WebAudio)          net  (Firebase)
main    (escena, input, máquina de estados, HUD, bucle)
```

Claves:
- **Núcleo sin dependencias gráficas** (física, reglas, IA). Es lo que permite correr la IA en un Worker y simular "en seco" miles de tiros.
- **Máquina de estados del turno**: `menu → placing (bola en mano) → aiming → charging → rolling → (evaluar) → …`. Todo el input y la UI se decide consultando el estado.
- **Debilidad observada**: el orquestador principal concentra ~2 500 líneas (cámara, HUD, red, IA, efectos). Para nuestro proyecto conviene partirlo desde el principio: `camera/`, `hud/`, `fx/`, `game-state/`, `input/`.

---

## 3. Física

### 3.1 Unidades y geometría
- Medidas reales de una mesa de 9 pies (2,54 × 1,27 m, bola de 57,15 mm). Trabajar en metros hace que los coeficientes de rozamiento tengan sentido físico.
- Física en **2D (x, z)**; la altura solo existe en el render. Simplificación enorme y suficiente para pool (no hay saltos).
- **Bandas**: cada una es un cuadrilátero que se convierte en una polilínea abierta con las dos puntas redondeadas por arcos tangentes (fillet). La bola colisiona contra cada segmento por "punto más cercano del segmento al centro". Las puntas redondeadas son lo que da los rebotes creíbles en las bocas.
- **Troneras**: círculos; la bola cae en cuanto su centro entra en el radio, o si ha atravesado la línea del raíl (red de seguridad contra túneles).

### 3.2 Modelo de la bola (lo más interesante)
Cada bola guarda:
- `v` — velocidad del centro.
- `r` — giro expresado como "la velocidad que tendría si rodase sin deslizar". Si `v == r` la bola rueda; si no, desliza.
- `sw` — efecto lateral (giro sobre el eje vertical).

Integración por subpaso:
1. **Deslizando** (`u = v − r ≠ 0`): el rozamiento µ·g actúa sobre el punto de contacto, frena `v` y cambia `r` 2,5 veces más rápido (relación de una esfera maciza, I = 2/5 m R²). Cuando la diferencia es menor que lo que se corregiría en el subpaso, se iguala analíticamente a `(5v + 2r)/7` (conservación del momento angular respecto al punto de contacto).
2. **Rodando**: deceleración constante + término proporcional a la velocidad (el paño "se hunde" con bolas rápidas).
3. El efecto lateral decae linealmente con el paño.

Esto da gratis: **retroceso** (r opuesto a v), **seguir** (r mayor que v) y la típica trayectoria curva tras el choque.

### 3.3 Colisiones
- **Bola-bola**: masas iguales, impulso en la normal con restitución ~0,95, separación de solape a partes iguales. No transfiere giro entre bolas (simplificación aceptable).
- **Bola-banda**: restitución ~0,78 en la normal; en la tangente un impulso de rozamiento **acotado por Coulomb** que depende de la velocidad lateral y del efecto lateral → el efecto "abre" o "cierra" el ángulo de salida. Además la banda invierte parte del giro de rodadura (golpea por encima del ecuador).

### 3.4 Estabilidad y determinismo
- **Paso fijo 1/120 s** con acumulador en el bucle de render: el mismo tiro da el mismo resultado a 30 o a 144 FPS.
- **Subpasos adaptativos**: ninguna bola avanza más de 0,1·R por subpaso (mínimo 4) → sin tunneling en el saque.
- **Evitar `Math.hypot`**: puede diferir en el último bit entre navegadores; `sqrt(x²+z²)` es exacto IEEE-754. Detalle crítico para el online.
- Posiciones del estado oficial redondeadas (≈1e-6) y aplicadas también en local para que ambos clientes partan de números idénticos.
- La física devuelve **eventos** por paso (choques con velocidad, rebotes, bolas metidas) en vez de llamar a audio/UI → desacopla sonido, reglas y efectos.

### 3.5 Raycast de la guía
Guía de tiro analítica (no simulada): intersección rayo–círculo de radio 2R contra cada bola, o contra la banda si no toca ninguna. De ahí salen: bola fantasma, línea de la bola objeto (dirección de la normal) y línea tangente de la blanca (regla de los 90°). En modo difícil se oculta todo.

---

## 4. Reglas (bola 8)

- Función pura que recibe jugadores, turno, `{primera bola tocada, bolas metidas}`, bolas en mesa antes y si es saque, y devuelve `{falta, recolocar 8, sigue turno, ganador, mensaje}`.
- Faltas: no tocar bola, tocar primero bola ajena (o la 8 con mesa abierta), blanca dentro.
- Regla de la casa parametrizable con una constante (asignar grupo en el saque si entran solo de un tipo).
- La 8 en el saque se recoloca en el punto de pie (o lo más cerca detrás si está ocupado).
- Bola en mano: tras falta, en cualquier sitio; en el saque, solo detrás de la línea de cabecera ("cocina").

**Aprendizaje**: tener las reglas como función pura permite que la IA puntúe tiros con exactamente las mismas reglas y que añadir modos (9 bolas, carambola, modos arcade) sea cambiar una función.

---

## 5. IA por simulación

Pipeline:
1. **Objetivos legales** según grupo.
2. **Candidatos geométricos**: para cada bola objetivo × tronera, se calcula el "punto fantasma" (donde tiene que estar la blanca al impactar), apuntando ligeramente hacia dentro de la boca. Se descartan cortes demasiado finos (coseno < 0,3) y líneas bloqueadas (distancia punto–segmento). Se ordenan por dificultad = distancia total + penalización por ángulo de corte.
3. **Bola en mano**: rejilla de posiciones válidas + posiciones alineadas detrás de cada bola con cada tronera.
4. **Tiros de seguridad**: tocar suave la bola legal más cercana.
5. **Simulación real** de cada candidato en una copia de la mesa y puntuación con las reglas: ganar ±10 000, falta −400, bola propia +100, ajena −80, seguir tirando +60.
6. **Robustez**: los tiros buenos se re-simulan con el ángulo desviado a ambos lados y se promedia con el peor → prefiere tiros que entran por el centro de la boca.
7. **Posición (leave)**: en niveles altos, valora lo fácil que queda el siguiente tiro propio o lo difícil que queda el del rival.
8. **Refinado**: los N mejores se prueban con otras potencias y con seguir/retroceso.
9. **Ejecución humana**: ruido gaussiano (Box-Muller) en ángulo y potencia según nivel; el nivel fácil además elige al azar entre los 3 mejores.
10. Corre en un **Web Worker**; antes cedía el hilo con `setTimeout(0)` entre simulaciones.

Perfiles de dificultad = nº de candidatos, nº de refinados, si valora posición, ruido de ángulo (3° / 0,8° / 0,15°) y de potencia.

---

## 6. Multijugador online

- **Firebase Realtime Database** + auth anónima. Salas con código de 5 caracteres sin ambigüedades (sin 0/O, 1/I) y enlace `?sala=CÓDIGO`.
- **Lockstep de tiro**: quien tira envía solo `{velocidad inicial, giro, efecto, posición de blanca}`; ambos simulan; al terminar, el tirador publica el **estado oficial** (posiciones, turno, grupos, estadísticas) y el otro se ajusta (corrige deriva).
- **Apuntado en vivo**: se emite el ángulo/potencia solo cuando cambia, con limitación de frecuencia; el receptor lo suaviza exponencialmente (`1 − e^(−dt·k)`).
- **Seguridad en reglas de la BD**: solo el jugador cuyo asiento coincide con `state.turn` puede escribir tiro/apuntado/estado; validación de tipos y longitudes; chat con `t === now`; nada fuera del esquema (`$other: false`).
- Presencia con `onDisconnect`, revancha por flags por asiento, chat con burbujas.
- Test de integración con dos clientes contra la BD real.

---

## 7. Render y "look"

- **Mesa procedural**: `ExtrudeGeometry` a partir de `Shape` con agujeros para las troneras; raíles con bisel.
- **Texturas horneadas**: paño (fibra + relieve) y madera generados con ruido fBm en un canvas, pero **pre-generados offline** con un script de Playwright y servidos como WebP → no se calculan en cada visita.
- **Bolas**: textura equirectangular dibujada en canvas (número en el ecuador, franja para rayadas, punto rojo en la blanca para ver el giro). La rotación visual usa el vector de giro real (no la velocidad), así se ve el deslizamiento.
- **Iluminación**: tres SpotLights cálidos sobre la mesa con sombras PCF suaves (la central con mapa mayor), Hemisphere tenue, `RoomEnvironment` vía PMREM para reflejos, niebla que empieza siempre detrás de la mesa (oscurece la sala, no el juego).
- **Tone mapping Neutral** en lugar de ACES: ACES quemaba el amarillo de la bola 1.
- **Guías** con `Line2` (grosor en píxeles) dibujadas por encima de todo.
- **Lámparas** que se desvanecen si la cámara queda encima o demasiado cerca.

### Cámara
- OrbitControls con damping; botones remapeados (izquierdo = jugar, derecho = rotar, central = desplazar), zoom suave hacia el cursor.
- Vistas 3D, cenital 2D y "tras la bola", recordadas en `localStorage`. Encuadre calculado para que la mesa quepa en el hueco libre entre HUD superior e inferior.
- Durante el tiro la cámara sigue suavemente a la blanca.
- **Cámara PiP**: al primer impacto, un recuadro sigue de cerca a la bola golpeada hasta que para o entra (renderiza la escena una segunda vez; se desactiva en calidad baja y se "precalienta" al cargar para evitar tirón).
- Ctrl = puntería fija mientras se mueve la cámara.

### Rendimiento adaptativo
1. Detección de GPU por software (`failIfMajorPerformanceCaveat` + `WEBGL_debug_renderer_info`) y de puntero táctil → calidad baja.
2. Tope de píxeles totales (pixel ratio limitado por presupuesto de memoria).
3. Resolución dinámica: si los FPS < 40 durante dos ventanas, ×0,8; si ≥ 57 sostenidos, ×1,15 (con histéresis de 15 s).
4. En el mínimo, se quitan por escalones: reflejos de entorno → sombras.
5. `webglcontextlost` → guardar calidad baja en `sessionStorage` y recargar.

---

## 8. Audio

- Muestras reales (varias variantes por tipo) elegidas al azar con **±6 % de variación de tono** → no suena repetitivo.
- Volumen por velocidad de impacto con curva perceptual (`v^0,6`).
- En el saque solo suenan los 5 choques más fuertes del paso.
- Sonidos sintetizados con WebAudio: "boing" ascendente que sube un escalón por cada bola metida, trombón triste al meter la blanca, dos notas graves en falta, **fanfarria** de victoria (arpegio de mazo con parciales inarmónicos + acorde final + reverb por convolución con ruido decreciente generado).
- `AudioContext` se desbloquea con la primera interacción; silencio persistente.

---

## 9. Capa de feedback actual ("juice")

| Momento | Feedback |
|---|---|
| Cambio de turno | Banner grande con color del jugador; la guía toma ese color |
| Bola metida | Onda que se expande desde la tronera proyectada a pantalla con el color de la bola (doble si es objeto) + caída animada hacia el centro de la tronera |
| Fin de tiro | Pop-up de cristal con "chips" de las bolas metidas y texto variable: *Dentro / Buena jugada / Limpia*, *Doblete*, *Gran racha* |
| Blanca dentro | Icono + "falta" + trombón |
| Victoria | Confeti en canvas 2D (160 papeles con rotación y "volteo" escalando por `cos`), fanfarria, aviso de skin desbloqueada |
| Reloj de turno | Latido CSS cuando queda poco |
| Accesibilidad | Respeta `prefers-reduced-motion`; vidrio opaco en calidad baja |

Es correcto pero **comedido**: no hay combos persistentes, ni slow-motion, ni partículas 3D, ni shake, ni economía. Ahí está nuestro margen.

---

## 10. Progresión y retención

- Contador de victorias en `localStorage` (solo cuentan vs IA u online).
- Skins de mesa, paño, bolas (clásica, toon, píxel, neón) y taco con umbrales de victorias.
- **Probar antes de desbloquear**: cualquier skin se aplica en vivo sobre la mesa real con la cámara libre → genera deseo.
- Skins "dibujadas" proceduralmente (píxel, puntos, rayas, carbono, galaxia) reutilizando el mismo pipeline de canvas.

---

## 11. Calidad de ingeniería

- TypeScript estricto, CI en GitHub Actions con despliegue a Firebase Hosting y URL de preview por PR.
- Comentarios que explican el *porqué* (p. ej. ACES vs Neutral, `Math.hypot`).
- Sin tests unitarios de física/reglas: **lo añadiremos** (tiros "golden" deterministas son triviales de testear con este diseño).

---

## 12. Qué adoptamos tal cual (como patrón, reimplementado)

1. Física 2D determinista con paso fijo, subpasos adaptativos y modelo `v / r / sw`.
2. Física que emite eventos; reglas como función pura.
3. IA por simulación en Worker con ruido gaussiano por nivel.
4. Lockstep de tiro + estado oficial para online.
5. Calidad adaptativa por escalones y manejo de pérdida de contexto.
6. Texturas procedurales horneadas offline.

## 13. Qué mejoramos

- Partir el orquestador en módulos desde el día 1.
- Tests golden de física y tabla de casos de reglas.
- Transferencia de giro bola-bola (throw) y masse ligero opcional.
- Post-procesado (bloom selectivo, SSAO suave) solo en calidad alta.
- Sistema de eventos de juego (`EventBus`) para que la capa de juice se suscriba sin tocar la lógica.

---

## 14. Propuestas de mecánicas dopaminérgicas para nuestro billar

Principio: **recompensa variable + feedback inmediato + progreso visible + anticipación**. Todo dirigido por eventos de la física/reglas y escalado por intensidad (no todo merece fuegos artificiales).

### 14.1 Momento del tiro (anticipación)
- **Carga con tensión**: el taco vibra y la barra cambia de color al acercarse a la potencia máxima; zona "perfecta" estrecha que, si se acierta, da bonus (*Perfect Shot*).
- **Hit-stop** de 40–80 ms en el impacto taco-bola proporcional a la potencia + leve **camera shake** (amortiguado, desactivable).
- **Estela** (trail) en la blanca con color según efecto: azul retroceso, naranja seguir, morado lateral.

### 14.2 Impacto y bola metida
- **Slow-motion contextual**: si la simulación anticipa (ya la tenemos, es determinista) que una bola va a entrar rozando la boca, ralentizar a 0,3× los últimos 300 ms + zoom de cámara → "¿entra o no entra?".
- **Explosión de partículas 3D** en la tronera con el color de la bola (`InstancedMesh` o `Points`), + destello de luz puntual breve.
- **Números flotantes** de puntuación sobre la tronera (+100, ×2…).
- **Sonido escalonado**: cada bola consecutiva en la racha sube un semitono (escala pentatónica para que siempre suene bien).

### 14.3 Combos y rachas
- **Multiplicador de combo** por bolas seguidas sin fallar, visible y con "termómetro" que se calienta (paño que brilla en los bordes, música que añade capas).
- **Logros de tiro con nombre**: banda + bola, doblete, carambola a dos bandas, tiro largo, corte fino, retroceso a la tronera opuesta, "limpia la mesa". Cada uno con su sello animado.
- **On fire**: tras 3 bolas seguidas, las bolas del jugador dejan estela de fuego y el taco brilla.

### 14.4 Recompensa variable
- **Bola dorada** aleatoria por partida: meterla da monedas extra.
- **Cofres/sobres** al final de partida con rarezas (común → legendaria) y animación de apertura con anticipación (agitado, brillo, reveal).
- **Ruleta diaria** y misiones diarias/semanales ("mete 3 bolas con retroceso").

### 14.5 Progresión
- XP por partida + nivel de jugador con barra que se llena animada al final (con conteo numérico tipo "tick-tick").
- Moneda blanda para skins (además de las de logro), skins de **efectos** (estela, explosión de tronera, confeti de victoria, sonido de bola metida).
- Rango competitivo online con animación de subida/bajada de liga.

### 14.6 Final de partida
- **Replay automático** del mejor tiro de la partida (gratis gracias al determinismo: basta guardar el vector inicial), con cámara cinematográfica y opción de compartir como GIF/vídeo corto.
- Pantalla de resumen con estadísticas que se cuentan una a una, estrellas y récords personales ("¡Nuevo récord de racha!").

### 14.7 Modos arcade (aprovechando reglas como función pura)
- **Contrarreloj**: mete todas en 90 s.
- **Puzzle**: posiciones fijas, "mete la 5 en 1 tiro tocando 2 bandas" con 1–3 estrellas.
- **Power-ups** (modo fiesta): bola imán, tronera gigante, guía extendida, bola explosiva.
- **Desafío diario** con semilla común y ranking.

### 14.8 Guardarraíles
- Ajuste de intensidad de efectos (bajo/medio/alto) y respeto a `prefers-reduced-motion`.
- Presupuesto de partículas según calidad gráfica.
- Nada de mecánicas con dinero real ni cajas de pago (implicaciones legales y éticas; mantener la economía 100 % ganable jugando).

---

## 15. Próximos pasos

1. Prototipo del núcleo (física + reglas + tests golden).
2. Escena Three.js mínima + bucle con paso fijo.
3. `EventBus` y primera capa de juice (hit-stop, partículas, combo).
4. IA en Worker.
5. Repetir este estudio con 3–5 billares web más y completar una matriz comparativa.

---

## Fuentes y licencia

- Repositorio analizado: `F3LIP3X/billar-game-3D` (GitHub), revisado en diciembre de 2026.
- **El repositorio no declara licencia**, lo que por defecto significa "todos los derechos reservados": podemos estudiar las ideas y técnicas (no son propiedad de nadie), pero **no copiar su código, texturas ni assets**. Toda implementación nuestra debe escribirse desde cero.
- Los sonidos que usa provienen de un pack CC0 de terceros (*Pool And Billiards SFX*), que sí podríamos usar directamente desde su fuente original.
- Referencia física general: modelo de rodadura/deslizamiento de esfera maciza (I = 2/5 mR²), rozamiento de Coulomb, colisiones con coeficiente de restitución.

