# 05 · Efectos y partículas

## Sistema existente

En `src/reality/view/particles.ts:6–98`, `Dust` es un solo `THREE.Points` transparente sin escritura de profundidad, capacidad de 2.000, geometría preasignada y tamaño limitado a 0,38–11 px. `hit` solo emite polvo al contacto del taco y en bandas con impulso >0,45. El residuo de tiza sobre la blanca también se actualiza ahí. `puff` genera vectores y objetos JS, usa semilla temporal y `shift` al saturarse. Emisores del mismo milisegundo repiten secuencia. `update` integra gravedad y arrastre en forma cerrada en CPU hasta aterrizar. Los depósitos siguen en el array. Retroceder el reloj lo limpia. Cada frame reescribe posición y tamaño y marca ambos buffers, incluso sin partículas. Se observaron **32.000 B y dos actualizaciones** en el control orbital vacío, además de la presentación de un lote de cero puntos. `innerHeight` no siempre coincide con la altura del target del juego.

La prueba `dust` satura al inicio y `burst` añade cuatro ráfagas por paso. No hay un enjambre de monedas o un sistema de confeti integrado que se pueda medir. Las referencias visuales externas no proporcionan evidencia técnica sobre el juego.

## Experimento de alcance acotado

[Prototipo](lab/probes.mjs) de un lote transparente analítico superpuesto a Studio Medium + Adaptive, semilla 23, tres floats por punto, sin test de profundidad, movimiento y alpha en shader por reloj simulado. 1080p, 3 × 40 imágenes tras 15 de calentamiento. [Región GPU aislada](evidence/chrome-isolate-1920.json). Las parejas son P50/P95 en ms de la llamada, no del juego completo.

| Puntos | 4 px de lado | 32 px de lado | Área nominal a 32 px, millones de muestras a 1× |
|---:|---:|---:|---:|
| 1.000 | 0,002 / 0,003 | 0,025 / 0,027 | 1,024 |
| 5.000 | 0,011 / 0,012 | 0,119 / 0,141 | 5,12 |
| 10.000 | 0,018 / 0,021 | 0,199 / 0,214 | 10,24 |
| 25.000 | 0,044 / 0,046 | 0,541 / 0,875 | 25,6 |
| 50.000 | 0,087 / 0,090 | 0,892 / 1,280 | 51,2 |
| 100.000 | 0,171 / 0,177 | 1,731 / 2,211 | 102,4 |

A igual recuento y una llamada, el ancho importa. 102,4 millones equivalen a 49,4 pantallas antes de recortes, sin contar cobertura real, fragmentos auxiliares o muestras MSAA. El alpha cero del borde también ejecuta shader. Con 25.000 puntos de 4 px y 466.996 cintas, región de puntos P50 0,039 ms y [ensayo conjunto](evidence/chrome-vfx-1920.json) P95 de intervalo 7,4 ms. El prototipo no contiene atlas, emisores jugables, colisión 3D ni ordenación individual. No habilita automáticamente 100.000 recompensas. La temporización de grupos diminutos es orientativa.

## Contrato de integración propuesto

Un controlador local de la vista, más un adaptador en cada entrada. No extender el contrato común mientras alcance la información actual. Recibir un evento inmutable con `runId, shotId, secuencia, tick, familia, prioridad, semilla, posición, dirección, magnitud, reloj, vida`. Generar ID fuera de los RNG del juego. Encolar al reproducir, jamás durante el cálculo anticipado. Usar la posición resuelta de `World.onImpact` para polvo. El bus de `game-engine.ts:258–306` ya publica colisión, banda, tronera, final y slowmo, pero carece de posición exacta. Asociar por tick, clase, ID y ordinal, o usar solo el impacto local para la familia espacial. Evitar dos emisiones al recibir ambos. Separar mensajes futuros de combo, multiplicador, habilidad o cinemática de los eventos reales.

| Clase | Entidad y señal | Representación | Tiempo y prioridad |
|---|---|---|---|
| A | Bolas, golpe y cualquier objeto que afecte resultado | World, solver actual y PhysicsPort | Autoridad absoluta. La cámara y el presupuesto no alteran entradas. |
| B | Monedas decorativas de premio y fragmentos | Malla instanciada con posición inicial, velocidad y giro. Intersección con plano precalculada, uno o dos rebotes amortiguados, fricción y reposo | Tick relativo si están en la mesa. Culminación visual alta, relleno bajo. El abono se resuelve en reglas. |
| C | Destello de impacto, ondas, estela, confeti, humo, chispas | Points para redondas pequeñas, quad instanciado para orientación, atlas y billboards. Cinta corta para estela | Tick del tiro para contacto y cine, reloj de interfaz para celebración independiente. Dar prioridad al indicador legible. |

**Relojes.** Calcular edad desde el tick fraccional de reproducción o `w.time`, congelar con pausa y reanudar sin sumar tiempo oculto. El reloj UI usa tiempo activo monotónico, con política explícita para menús y reducción de movimiento. En seek/repetición limpiar y reconstruir solo nacimientos vivos desde la semilla. Al saltar, omitir eventos visuales caducados y conservar el resultado y la señal final. Reiniciar antes de cargar un mundo nuevo. No alimentar latencia gráfica al RNG o a la puntuación.

**Animación.** En libre vuelo `p=p0+v0 t+g t²/2`. Para tiza con arrastre k=5 conservar `u=(1−exp(−kt))/k` y `p=p0+v0 u+g(t−u)/k`. El momento de aterrizaje con arrastre no es la raíz de la parábola. Usar tiempo precalculado o retener CPU para depósitos y separar capa estática. Aplicar rotación, escala, ruido barato, color y fundido por semilla. Una moneda que bloquee una bola pasa a A y necesita diseño de reglas.

**Almacenamiento.** Probar 48 B por nacimiento con posición y velocidad float32 (24), inicio y vida (8), tamaño y giro (8), RGBA8 y semilla/tipo empaquetados (8). 25k son 1,14 MiB por copia, 100k son 4,58 MiB, antes de índices y buffers duplicados. Para CPU usar SoA, rangos contiguos por emisor, lista libre o anillo por duración. Reutilizar expirados, expulsar primero relleno, agrupar impactos vecinos, limitar ráfagas y registrar intentos, activos, descartes por motivo y máximo. Mantener prefijo compacto o páginas visibles, evitar procesar huecos. Límite de emisores más límite de partículas y de área proyectada. Sin crecimiento en un frame caliente.

**Lotes.** Empezar por familia, material, mezcla y zona visible. Monedas opacas con profundidad, indicadores separados de partículas, aditivos agrupables, alpha normal en franjas de profundidad de atrás hacia delante. Dividir emisores muy extendidos, cota balística conservadora y caducidad barata fuera de vista. No ordenar por partícula salvo prueba de artefacto. Los [atributos instanciados](https://threejs.org/docs/pages/InstancedMesh.html) con matrices completas convienen si se reutiliza el material de malla. Para decenas de miles de transformaciones analíticas preferir atributos compactos. Medir presión de fill y overdraw antes de probar targets reducidos con reconstrucción por profundidad.

**Aceptación.** La primera prueba real debe cruzar 1k–100k con tamaños 4/16/32 px, una y ocho ráfagas, perfil fijo, macro, oclusión y MSAA. Registrar P95 de CPU de emisión y GPU del efecto, altas, ocupación, reciclaje, bytes y composición. Limitar al presupuesto de [07](07-ADAPTIVE-QUALITY.md) con respuesta determinista ante saturación. Comparar hashes con VFX apagado y activo, verificar que no desaparezcan eventos obligatorios, marcas ni sonido. Conservar Dust como reversión. No introducir GPGPU hasta que la evolución precise memoria entre fotogramas.
