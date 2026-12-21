# Pocket Chaos Multiplayer e IGNITE Stability · informe del 21 de diciembre de 2026

> **Histórico · SUPERSEDED**. Evidencia del programa de 110 fases. Para jugar o publicar consulta la [guía vigente](../pocket-chaos-production-readiness/README.md). La modalidad LAN y el alojamiento personal dejaron de formar parte del producto.

## A. Estado general

**La versión de prueba ofrece cuatro modalidades en una mesa común.** El programa B superó su puerta funcional en el PC Windows. Se ejecutó A después de ese corte. En el [plan de 110 fases](PLAN.md) hay **63 VERIFIED, 24 IMPLEMENTED y 23 PARTIAL**. La validación entre equipos por LAN y la validación WAN están en **NOT_TESTED**. El [PR 36](https://github.com/thedevhub-uea/billar-2026/pull/36) sigue en borrador para revisión. No se ha fusionado, desplegado ni publicado un paquete.

El registro anterior conserva sus [76 fases](../rendering-multiplayer-performance/PLAN.md). Esta entrega distingue los [cortes de referencia](BASELINE.md) de los resultados nuevos. Los ensayos locales se hicieron en un i7-10700K con RTX 3060 Ti, 32 GB y Windows 11 Pro Insider 26340. Las pruebas externas requieren un segundo ordenador y autorización de red.

## B. El juego

| Modalidad | Qué funciona | Qué se comprobó |
| --- | --- | --- |
| CPU | Dificultad, tiro automático, guardado individual, continuación y revancha | En la PWA sin conexión, 263 partidas Chaos completas y 1578 decisiones CPU |
| Multijugador local | Dos nombres, colores, turnos, avisos, guardado y resultados independientes | 82 partidas Chaos offline sin decisiones CPU, recarga en segundo turno y pruebas clásicas deterministas |
| LAN | Selección manual del host, crear o unirse, invitación, Listo, reconexión y revancha | Dos procesos Chromium en el mismo PC, distintas calidades, bola 9. Perfil LAN validado con interfaz sintética |
| Online | Mismo flujo de sala, HTTPS/WSS, acceso privado y recuperación | Dos navegadores por partida en cinco canales por loopback. WSS entre dos clientes Node y el host local con certificado temporal |

Clásico y Chaos conservan bola 8 y bola 9. La run y la práctica siguen disponibles. En Chaos cada jugador dispone de seis tiros. El HUD, la cámara, la música, los sonidos, los combos, los efectos y la pantalla de resultados siguen la [ruta común](ARCHITECTURE.md). El servidor decide faltas, colocación, puntuación, cambio de turno y victoria. Solo se reproduce una vez la resolución del tiro. La restauración aplica el estado confirmado y omite la cinemática ya resuelta. La [matriz de paridad](TEST_MATRIX.md) identifica la evidencia por modalidad y las verificaciones audiovisuales pendientes.

[Menú](data/menu.jpg) · [Local](data/local.jpg) · [Sala](data/online.jpg) · [Mesa](data/shot.jpg) · [Cambio de turno al recuperar](data/restored.jpg) · [Resultados](data/results.jpg) · [Revancha](data/rematch.jpg)

## C. Infraestructura

El host reutiliza el transporte de Nexus y carga el adaptador de sala de IGNITE. El juego aporta reglas y solver especializado. Los workers del host usan matemáticas de Three sin renderer, GPU, DOM ni audio. El solver mantiene 480 Hz, los eventos usan una base de 120 Hz y el reloj de mantenimiento es de 30 Hz. Los clientes reciben el tiro, sus eventos y la resolución oficial. La presentación local no tiene un límite artificial de tres segundos.

El perfil predeterminado solo escucha en 127.0.0.1. Las salas tienen dos plazas. El límite inicial es de cuatro salas y dieciséis conexiones, con dos workers de cálculo. La persistencia es opcional. Se recomienda una red privada ya autorizada por el centro, con proxy HTTPS privado y el host online en loopback. El [manual](HOSTING.md) compara alternativas y detalla la configuración. No se han activado VPN, túneles, DNS, reglas de entrada ni servicios permanentes. La conectividad pública, CGNAT, el caudal de subida y los certificados de operación siguen sin verificar.

## D. Seguridad e integridad

- El host valida versión, campos, límites, identidad de asiento, secuencia, revisión, fase y turno. Los clientes no pueden escribir puntuaciones ni la física final. Una segunda comprobación en el worker precede al cálculo.
- La invitación incluye un secreto de un uso. La reanudación rota el ticket e invalida la conexión anterior. La gracia predeterminada dura 90 segundos. Expirar la sala, por defecto a las dos horas, no implica derrota. Desconectarse más allá de la gracia con el oponente presente sí puede hacerlo.
- Hay límites de entrada, salida, tiempo, conexiones y simulaciones. El disco recibe checkpoints con integridad verificada y reemplazo atómico. Un error de persistencia bloquea nuevas operaciones. La clave se custodia fuera del repositorio.
- La identidad es temporal. Perder la pestaña puede impedir volver a entrar. Proteger el portapapeles, el origen web y las copias del host. No hay certificación de producción. Consultar [amenazas](SECURITY.md), [riesgos](RISKS.md) y [recuperación](HOSTING.md).

## E. IGNITE

Se acotó la preparación visual, se revisaron las colas de workers, la reutilización del grafo y el control adaptativo. Se aislaron el profiler de ciudad y los archivos privados del servidor de desarrollo. Se corrigieron advertencias de FXAA en Chrome D3D11. Se probaron cien ciclos de grafo, cien de sala, pérdida de contexto, reemplazo de worker y caída del almacenamiento. El SDK expone sesiones en una subruta opcional. El ejemplo visual continúa sin Rapier.

Quedan abiertos el origen del pico urbano histórico, el tiempo de arranque, la variabilidad GPU y los intervalos de red. La oclusión permanece apagada. No se ha validado una capacidad sostenida de 256 clientes. Cinco consumidores crecieron en tamaño gzip. [Límites y regresiones](LIMITATIONS.md) · [Siguiente trabajo](RESUME.md).

## F. Resultados medidos

| Comparación | Referencia | Candidato | Interpretación |
| --- | --- | --- | --- |
| Pocket Chaos High, P95 en ms | 7,1 y 7,1 antes de B | 7,0 y 7,1 | Chromium 1280 × 720, dos pasadas por corte |
| Ciudad, máximo rAF en ms | 7,2 y 13,9 | 7,2 y 7,2 | Cuatro tramos fijos en orden control, candidato, candidato, control. El pico anterior de 55,5 ms no reapareció |
| 1000 cajas, P50 en ms | 3,463 | 0,327 | Individual frente a instancias. Control de vuelta de 3,239 |
| 500 000 partículas, P50 en ms | 9,336 | 8,348 | Microprueba CPU |
| Resoluciones de un receptor en 96 tiros | 681 661 bytes | 369 709 bytes | 45,76 % menos con deltas en los mismos mensajes, sin cabeceras ni login |
| Interior, CPU P95 en ms | 0,2 sin consultas | 0,8 con consultas | 256 → 64 dibujos de geometría, sigue costando más CPU |
| Host de movimiento, 256 clientes | P99 de 39,52 ms por grupos | 44,46 ms en ráfaga | Dos cargas distintas, ambas superan el presupuesto de 33,33 ms |

La campaña de 900 s de ciudad y Nexus registró 129 580 intervalos, dos superiores a 16,67 ms y ninguno por encima de 33,33 ms. La hora de dos salas de B terminó con 494 partidas y 494 reconexiones, 108 167 ticks ejecutados y diez descartados. La repetición de A de 15 minutos completó 126 partidas con 1512 tiros, 126 reconexiones y un tick descartado. El P99 del intervalo final fue 48,246 ms. Terminó sin salas ni jugadores. No usar estos ensayos como comparativa A/B. Los [datos y metodología](BENCHMARKS.md) distinguen cliente, host, carga concurrente, muestras históricas y cargas equivalentes. No existe una misma serie completa de todas las escenas en los cuatro cortes.

## G. Verificación

Se pasó de 266 pruebas unitarias históricas a 277 en la puerta B y 290 en 51 archivos tras las pruebas de fallo y caducidad. Se superaron 16 pruebas Django, 7 de gobernanza, 18 de navegador en desarrollo y 18 en producción, 63 de laboratorio, 21 D3D11 y 16 consumidores independientes. La prueba adicional de sesiones instala el SDK privado y usa su API pública. Los duelos de dos navegadores abarcaron Chrome, Chromium, Edge, Firefox y Playwright WebKit. En los ensayos de red se simularon de 0 a 300 ms, jitter, coste por tamaño y cortes. El [protocolo de pruebas](TEST_MATRIX.md) recoge los fallos iniciales, repeticiones y fixtures.

No se realizaron ensayos en un Mac, Safari físico ni móvil. Queda la revisión humana de imagen, audio, controles e infraestructura. Los resultados agregados del último SHA y los controles remotos se vinculan desde el PR.

## H. GitHub y compatibilidad

- Rama `codex/ignite-rendering-multiplayer-performance`. Base 085f079165efadb04258466877e0cd2e369b4ae4. Referencia anterior f86590b920bfad6181b3ac2703b538140e44849e. Puerta B e22bc01b2a8b793de1e997bf3acc7f46459da90d. Estabilización gráfica hasta b1e5fee, corrección de sala 096db43 y pruebas 7a62d81 y 381cfd7.
- El [historial](https://github.com/thedevhub-uea/billar-2026/pull/36/commits) identifica el SHA del informe y las revisiones posteriores. `gh pr view 36 --json headRefOid,statusCheckRollup,reviewRequests,reviewDecision` distingue los [controles del candidato](https://github.com/thedevhub-uea/billar-2026/pull/36/checks) de los del corte anterior. Los workflows existentes se conservan. La batería adicional de WSS se ejecuta localmente.
- Santiago Fernández Sánchez, @S-Santiago, autorizó la identidad de autor y committer. Asistencia de Codex, OpenAI, GPT-6. Esfuerzo no verificable. Los [registros](../../../../RELEASE_NOTES.md) documentan la contribución. Revisores solicitados HectorLopGar-Dev y Jmolina24. Sin aprobación humana al preparar el informe. Sin incorporar ramas ajenas.
- Aplicación 0.1.0, incremento menor propuesto para publicación posterior. SDK privado 0.1.0-alpha.4, contratos 0.1.0, simulación 0.2.0, guardado individual v3, hot-seat y sala privada v1. [Decisiones](DECISIONS.md). No se añadieron dependencias tras f86590b.

## I. Uso inmediato

Desde la raíz, instalar con `pnpm install --frozen-lockfile`. Ver [guía del juego](README.md) y [operación en Windows](HOSTING.md).

1. **CPU**. Ejecutar `pnpm dev`, abrir la dirección local indicada, elegir calidad y Duelo contra CPU. Seleccionar reglas, mesa y dificultad. La PWA de producción precargada permite jugar sin red.
2. **Dos personas aquí**. Elegir Multijugador local, nombres distintos, colores y reglas. Pasar teclado y ratón al jugador anunciado. Al terminar elegir Revancha.
3. **Dos ordenadores en LAN**. Tras autorizar la red privada, configurar interfaz, URL HTTPS, clave de creación y certificado según el manual. Ejecutar `pnpm multiplayer:doctor` y `pnpm multiplayer:lan`. Abrir el origen de confianza en ambos equipos. Crear sala, compartir en privado la invitación, unirse y pulsar Listo en ambos.
4. **Prueba online privada**. Autorizar participantes, ruta privada, certificados y ventana de prueba. Con el acceso privado ya preparado, configurar el perfil online y `IGNITE_ALLOW_ONLINE=private-test` solo en ese proceso. Pasar doctor y usar `pnpm multiplayer:online`. El comando no publica la máquina. Para practicar sin acceso externo ejecutar `pnpm multiplayer:local` y abrir [el origen local](http://127.0.0.1:4286) en dos navegadores.
5. **Parar**. Pulsar Ctrl+C en la terminal del host. Sin persistencia se pierden las salas activas.
6. **Consultar estado**. Usar `pnpm multiplayer:status` en otra terminal con el mismo perfil. La consola del servidor en nivel info emite cifras agregadas cada 30 segundos. Evitar compartir secretos.
7. **Recuperar**. Continuar partida para CPU o Continuar duelo local en hot-seat. Para red, volver al mismo origen y modalidad en la pestaña original y elegir Recuperar sala dentro de la gracia. Tras reinicio se necesita persistencia y la misma clave.
8. **Continuar el desarrollo**. Seguir [RESUME](RESUME.md), verificar la punta y repetir las pruebas antes de tocar red, autoridad o guardados.
