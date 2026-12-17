# 04 · Cuándo merece la pena dibujar una fibra

## Contabilidad del trabajo

`fiber-settings.ts:31–117` y `view/coverage.ts:8–46` definen 200 × 100 celdas de 12,7 mm. La integración 128² solo se aplica en bocas. Quedan 19.980 tiles con paño, 52 parciales y 3,2184932401 m². No se conoce una población física real por microscopía. La simulación almacena un campo continuo discretizado y la población visual equivalente debe deducirse de cobertura y reflectancia, nunca de contar cuerpos.

| Preset | F/mm² y tramos | Raíces por área útil, redondeadas | Triángulos teóricos a densidad uniforme | Envío orbital Adaptive |
|---|---|---:|---:|---:|
| Balanced | 46 × 2 | 148.050.689 | 592.202.756 | 177.240 |
| Realistic | 210 × 3 | 675.883.580 | 4.055.301.480 | 177.240 |
| Extreme | 460 × 5 | 1.480.506.890 | 14.805.068.900 | 177.240 |

Se multiplica el entero redondeado por 2s. [Plan ejecutado](evidence/chrome-test-1920.json) en cámara general. Full Table sin límites reserva enteros incluso en los tiles cortados y produce 1.482.384.097 candidatas a 460. La fracción de superficie explica la diferencia. `expected` integra demanda aproximada **sobre la mesa**, incluso fuera del encuadre. No se puede restar de `submitted` para inferir rechazo.

| Vista, mismo aspecto 16/9 | Antes del frustum | Enviadas | Salida temprana del VS | Llegan al final | Ancla dentro del clip | Triángulos enviados |
|---|---:|---:|---:|---:|---:|---:|
| Studio orbital | 177.240 | 177.240 | 196 | 177.044 | 177.044 | 1.063.440 |
| Tejido 16 mm | 1.329.872 | 466.996 | 77.892 | 389.104 | 155.655 | 2.801.976 |
| Contacto 17 mm | 1.330.108 | 550.448 | 102.028 | 448.420 | 236.076 | 3.302.688 |
| Vintage orbital | 177.240 | 177.240 | 4.943 | 172.297 | 172.297 | 1.063.440 |
| Juego, zonas Low | 2.318 | 2.318 | 440 | 1.878 | 1.878 | 4.636 |

[Diagnóstico independiente](evidence/chrome-visual-1280.json) con las mismas reglas de raíz. Se comprueba un punto por ordinal en el shader original modificado al final, con posición local cero, sin profundidad ni prueba de fragmento real. `inside` clasifica el ancla a −3 µm, no su cinta completa. Una punta puede entrar desde fuera. Una raíz interior puede quedar tapada, perder el test de profundidad o no cubrir muestras. No se midieron invocaciones físicas, píxeles por hebra ni capas exactas. En macro hay mucho margen de recorte conservador incluso con solo 19 tiles visibles.

## Lo que conviene preservar

1. `coverage.ts:133–357` combina zonas por máximo y máscara de 16 bits, mantiene historial y usa seis planos con margen. El fondo Adaptive vale min(pico, 0,055/mm²). A 4,56 m el LOD de 45–420 mm se ha agotado y domina ese mínimo. También limita las zonas de 0,12 del juego. El radio de foco Adaptive de 48 mm no equivale a unos milímetros de píxeles a toda resolución.
2. `fibers.ts:8–32,52–146` empaqueta bloques binarios. Una entrada RGBA32F de 16 bytes identifica tile, inicio, flags y máscara. Hay 24 tamaños con geometría indexada y un shader compartido. Los rangos `first/skip/block` y `gl_InstanceID` recuperan ordinales sin matrices por fibra. Mantener el identificador original aunque cambie la partición.
3. `fiber-material.ts:28–105` usa desplazamiento entero, secuencia R2 y prefijos deterministas. Aplica boca, primera raíz especial, desgaste, cinta adhesiva y rampa. La salida anticipada conserva coste de lanzamiento e índices. Curvatura cúbica, torsión, dirección, presión y ancho se reconstruyen por vértice. A s segmentos son 2(s+1) posiciones únicas y 6s índices por instancia. Orbital Realistic tiene 1.417.920 posiciones lógicas y macro 3.735.968. No equivalen a invocaciones medidas tras caché.
4. `fiber-material.ts:107–161` reconstruye normal cilíndrica, filtra variaciones según grosor proyectado, modula glints, dos fuentes y sombras de proximidad. `baize.ts:191–246` ya usa derivadas, trama, ruido mipmap, relieve, resplandor rasante y memoria. El filtrado de brillo no ahorra geometría.
5. [Datos de tramos](evidence/chrome-isolate-1920.json) para 466.996 cintas, 120 imágenes por nivel. Medianas de región GPU 1,20 / 1,59 / 1,84 / 2,21 ms con 1/2/3/5. La variante de fragmento constante con 3 dio 0,73 ms. Puede cambiar optimizaciones del compilador, interpoladores y rechazo temprano. No mide solo el VS. Las colas se solapan. Con dos tramos frente a tres, SSIM por bloques de 0,655 en macro, con uno 0,232. Reservar la simplificación para tamaños menores.

![Detalle central a tres, dos y un tramo](evidence/segments.webp)

## Diseño propuesto para tiempo real

**Primera versión con dos extremos fiables.** Mantener el material vivo lejos y la cinta completa cerca. Añadir relieve intermedio solo si falla la continuidad. Las tarjetas agrupadas deben competir en el mismo plano con ese control. El trabajo académico de [Wu y colaboradores](https://people.csail.mit.edu/kuiwu/rtfr.html) respalda investigar niveles de representación. No establece el rendimiento de esta pelusa en WebGL.

| Nivel | Técnica candidata | Motivo de elección y descarte |
|---|---|---|
| 0, no resuelto | Trama y tinte actuales, momentos de pendientes filtrados, distribución de alturas, sheen direccional, rugosidad aparente y AO estadística | El ensayo orbital cambia 22 de 921.600 píxeles en más de dos códigos. Iniciar con el material existente y calibrar antes de añadir muestras. Conservar dirección de la estela y tono Vintage. |
| 1, relieve | Normal de detalle o bump derivado de altura, momentos en mip y variación de tangente | Comparar 1–2 lecturas con cálculo actual. Parallax simple desplaza UV y puede deslizar el surco. POM requiere búsqueda dependiente y refinamiento, sobre todo rasante. Solo ensayo acotado a 4/8/16 pasos contra coste y perfil de silueta. No sustituye una punta. |
| 2, experimental | Mechones de 4/8/16 raíces, cinta opaca con cobertura precalculada o microcard recortada | Muestrear memoria, carga, rodadura, slip y giro en base y eje. Deformar altura y tangente con la misma recuperación. Dividir donde el gradiente de presión varíe demasiado. Comparar quads, impostor y volumen analítico. Shells multiplican capas, alpha blend requiere orden y relleno, alpha test puede recortar contornos, hashing añade ruido. Descartar si no gana en GPU P95 a calidad equivalente. |
| 3, resuelto | Cintas individuales de 1/2/3/5 tramos según error de curvatura y ancho | Conservar raíz, flexión, torsión, perfil de punta y normales en macro. Ensayar 1 programa común y geometrías separadas primero. Especializar como máximo una variante lejana sin iluminación secundaria y otra próxima solo tras medir ramas, compilación y cambios de programa. |

### Selección antes de enviar

Para un punto en cámara `(x,y,-d)` usar `fx=W·P00/2` y `fy=H·P11/2` con las dimensiones efectivas del target. Para desplazamiento `(dx,dy,-dd)` aproximar `Δpx=(fx(dx·d−x·dd),fy(dy·d−y·dd))/d²`. Proyectar extremos y punto medio de una curva envolvente, y un desplazamiento lateral de grosor. Cerca del plano near, recortar antes de dividir o elevar el nivel. Usar la longitud de arco proyectada, ancho perpendicular, área y error de cuerda. El ángulo de vista y la orientación entran por la proyección. No multiplicar de nuevo por DPR. El motor calcula tamaño CSS × escala y limita por GPU.

Para longitud transversal nominal de 320 µm y ancho 21 µm a 1080p, `fy≈2189 px` en home da aproximadamente 0,154 y 0,010 px a 4,56 m. En tejido con focal 55 a 16 mm da ≈50 y 3,29 px. Son cotas de diseño locales, con profundidad, orientación, curvatura y variación reales distintas. A 4K se duplican. La vista lateral puede proyectar poca longitud y un brillo importante.

- Calcular primero sobre bloques de 8 × 8 tiles con límites inflados por flexión. Recortar frustum e importancia antes de integrar estadísticas. Refinar solo fronteras hasta tile. En macro, comprobar subregiones de 4 × 4 dentro de los tiles grandes en pantalla. El plan completo cuesta O(20.000 + huellas + zonas + descriptores), frente a O(N candidatas) por raíz. Comparar CPU con el recorrido plano. Conservar contadores globales exactos en investigación, diferidos y etiquetados en tiempo real.
- Subdividir en espacio no da prefijos espaciales gratuitos en R2. Para no mover raíces, evaluar una tabla estática compacta de ordinales ordenados por subcelda para tiles residentes, bitset de visibilidad y prefijo por rango. Medir su indirección y memoria antes de adoptarla. Alternativa inicial más simple, acotar por tile usando el máximo en su intersección visible. No recalcular la secuencia con el ID del subtile.
- Ensayar umbrales de longitud 0,25/0,5/1, 2, 5 y 15 px, con ancho <0,1 o >0,5 px, error de cuerda 0,25 px y contraste. Si el tramo es largo pero delgado preservar cobertura integrada. Ascender al 115 % y descender al 85 % del umbral durante varias imágenes válidas, transición de 120–250 ms, ordinales anidados y variación espacial fija. Reiniciar historia temporal en corte y desoclusión. Un solo dueño por raíz, interpolar la forma sobre la misma curva, sin duplicar lotes enteros.
- Prioridad por área resoluble × contraste × relevancia, dividida por coste marginal. Reservar primero el contacto de la bola observada y siluetas de cine visibles. Añadir presión, movimiento y recuperación perceptibles por máximo, con caída continua. La sombra ocluida debajo del centro de la esfera no justifica máxima resolución. No crear carga durante vuelo. La estela sobrevive al salto. No eliminar el contorno usando una esfera sin margen. Clipmaps solo si varios focos rasantes exceden la malla actual.
- Aplicar un límite de imagen en vértices, triángulos y coste GPU acumulado estimado. Reservar también presupuesto para composición y VFX. Ordenar por bandas de prioridad estables y desempatar por ID. Reducir subpíxel, tramos sobrantes, periferia, muestras de microsombra y lóbulo secundario en ese orden. [Presupuestos y protección](07-ADAPTIVE-QUALITY.md).

### Compensación sin doble iluminación

Medir referencia densa en HDR lineal por ángulo, mesa, presión, giro y huella del píxel. Guardar media, covarianza de pendiente paralela y transversal, varianza de color, anchura del lóbulo y oclusión. Inspiración en [LEAN Mapping](https://userpages.cs.umbc.edu/olano/papers/lean/). Filtrar momentos, normalizar y acotar varianza no negativa. Una aproximación inicial de cobertura es `C=1−exp(−ρ·Aproy)` en unidades coherentes. Las correlaciones de mechas, el solape y la función de visibilidad invalidan interpretar C como medida física.

Sea `Cg` la fracción cubierta por cintas resueltas y `Ct` el objetivo. Sobre píxeles restantes usar `Cr=clamp((Ct−Cg)/max(1−Cg,ε),0,1)`. Entonces `Cg+(1−Cg)Cr≈Ct` si Cg≤Ct. Mezclar respuesta de trama y pelusa residual en el material, sin añadir el brillo íntegro a ambas capas. En cintas opacas usar el z-buffer para elegir superficie. Si Cg supera Ct, corregir la distribución, nunca restar luz. Ajustar AO y rugosidad por visibilidad conjunta, sin duplicar la microsombra del post. Verificar energía hemisférica con luz blanca y barrido angular. La mezcla de radiancias no garantiza reciprocidad ni conservación exacta con las luces artísticas actuales. Evitar igualar solo el promedio de sRGB.

## Campo persistente y transporte

`sim/cloth.ts:155–289` mezcla rodadura, velocidad material, giro tangencial, compresión y sobremuestreo barrido. El reposo reduce escrituras, las discontinuidades cortan el barrido. Decaimiento exponencial con `τ=recovery·damping/√stiffness`, poda a 6τ y reinicio al cargar mesa. `state` realimenta el coeficiente de fricción. `track` visual evalúa edad por texel antes de interpolar cuatro vecinos. `respond` añade carga analítica solo con apoyo y usa el máximo para presión. La mezcla secuencial de inclinaciones en solapes exige preservar el orden por ID.

| Opción | CPU, GPU y tráfico | Precisión, memoria y decisión |
|---|---|---|
| A + E actuales | Estampación CPU y filas sucias, lectura visual más hasta 16 contactos | Recomendada. Sin retorno GPU. La presión viva funciona entre escrituras. Mantener el solver aunque no se dibuje geometría. |
| B, copia visual adicional | Se sigue calculando A, más conversión y carga de atlas | Condicionada a ancho de banda medido. Evitar dos historiales incompatibles. |
| C, multirresolución | Campo general y páginas visuales locales, tabla de páginas y gutters | Experimental si falla detalle de contacto. Reproyectar memoria y filtrar bordes. No aumentar la resolución física según cámara. |
| D, ping-pong o stamping | Dibujo de impactos y lecturas visuales, dos objetivos, sincronización entre pasadas | Pospuesta. A 2048 × 1024 dos RGBA16F añaden 32 MiB. Exige renderabilidad y política para saltos, pausa y restauración. Mantener CPU para rozamiento. |
| Solo E | Sin historia, menos escrituras | Descartada. Perdería estela y respuesta del rozamiento. |

RGBA32F cuesta 2/8/32/128 MiB por copia a anchos 512/1024/2048/4096. Las filas ya son parciales bajo media altura. `WebGLTextures.js:863–889` de Three r187 usa rangos por fila y `texSubImage2D`. En el ensayo de rotura se capturaron 40 filas de 32 KiB, 1,25 MiB. Probar intervalos X por fila y fusionar huecos cuando cueste menos que una llamada. Comparar bytes **y** llamadas más coste de empaquetado. El timestamp absoluto en half pierde resolución con la sesión, por ejemplo a 1024 s el paso es 1 s. Si hubiera presión, ensayar RG16F de inclinación y presión cuantizada con reloj R32F separado o épocas relativas, comprobando error y vencimiento. No cambiar el Float32Array autoritativo. RGBA8 requiere codificación de signo y edad. Texturas dispersas nativas y mapeo persistente de buffers no son supuestos válidos de WebGL 2. Reutilizar DataTexture, capacidad y arrays ya presentes. Para el tiempo de transferencia puro falta un contador de bus.

**Condición para reutilizar.** Validar proyección y pose, región, altura efectiva, preset, longitud y alcance, equipo, máscaras, bolas y caducidad de estelas. `cloth.revision` sola es insuficiente porque el tiempo modifica pesos y la poda. Separar plan estático, flags dinámicos, reloj y datos del campo. Mantener sincronía de `now`, `foot`, `rolling` y texturas incluso con plan cacheado. En fotografía cada desplazamiento de lente cambia la proyección. Ensayar primero pausa exacta, comparar descriptores y píxeles y retroceder al plan completo si divergen.
