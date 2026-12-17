# Validación local

Las series de results/B parten del producto de 29b535c y las de results/C de 02a3785. Se recompiló el laboratorio sobre cada árbol. Los puntos intermedios transfer, worker, lod y restore se midieron con cambios locales antes de sus commits, de modo que el SHA en el JSON es el padre. Comparar únicamente las parejas con igual protocolo. La segunda pareja ignite-pair usa el adaptador de 0e4553f tras incorporar main. El cambio de cancelación de 4c1c934 se probó en results/final. El ajuste visual de galería se midió sobre ese padre con cambios locales. Ninguna serie controla frecuencia GPU, temperatura ni potencia. Hubo actividad local de desarrollo en paralelo.

## Pruebas

- pnpm check, pnpm format:check, pnpm build --outDir node_modules/.final-build. 150 pruebas en 24 archivos. Vite avisa del chunk de 708 kB. PWA precache de 18 entradas. No se editaron dependencias.
- python -B -m unittest discover -s scripts, 7 pruebas. python -B scripts/contributions.py origin/main. Django y secrets en GitHub Actions.
- node docs/optimization/lab/verify.mjs, 23 JSON y 1270 distribuciones históricas. node docs/optimization/implementation/verify-results.mjs verifica evidencia capturada, no ejecuta el navegador.
- node docs/optimization/implementation/compare.mjs verifica el manifiesto y exporta results/chrome-core-1280.csv. Ver [reproducción externa](CROSS-HARDWARE-VALIDATION.md) para volver a ejecutar. En results/final los arrays samples de core contienen intervalo, CPU, GPU, planificación en ms y fibras dibujadas. Activar AUDIT_RAW=1 para futuras series optimizadas.
- Con Playwright Core 1.66.0 instalado en el directorio temporal indicado en la auditoría o PW_CORE configurado, fijar AUDIT_OUT a una carpeta nueva. Ejecutar node docs/optimization/lab/run.mjs chrome visual 1280, después chrome cpu 1280, chrome gallery 960 1 1 1, chrome celebration 1280 2 24 10, chrome soak 960 8 180 16. Para filas usar AUDIT_CASES=bands,native y argumentos chrome rows 960 3 12 6 o firefox rows 960 3 12 6. Quitar el filtro después. Para entradas fijar AUDIT_BUILD a la carpeta de build y ejecutar node docs/optimization/lab/entries.mjs chrome.

## Equivalencia

Los tres hashes SHA-256 del resultado de gamePhysics, hashes de posiciones a 30/60/144 FPS, tiempos de final y número de eventos coinciden entre B, C e IGNITE. Rotura 896 ticks/37 eventos, giro 1396/44, individual 674/2. En la build final el Worker devuelve JSON idéntico al solver local en los tres casos. El controlador de sesión ignora respuestas antiguas. La prueba de cancelación verifica que restore no repita el tiro cancelado en el hilo UI. No extrapolar a todas las partidas o combinaciones posibles.

En results/ignite, rows, tres repeticiones por método y navegador, hashes del campo completo CPU/GPU iguales en 12 comprobaciones. Los píxeles finales de cada navegador coinciden entre bandas y rangos nativos. Mediana de llamadas 4 → 1 con 131072 bytes en ambos. Firefox P95 de intervalo 416 → 36 ms. Chrome 18,6 → 18,8 ms. El coste P95 de texSubImage2D en Chrome pasa de 0,6 a 0,2 ms. No implica medición del ancho de banda interno.

Al comprobar la pérdida de contexto se detectó una carrera de la sonda. Podía avanzar una imagen entre consultar el reloj y solicitar la pérdida. La prueba final captura también el instante del evento y exige igualdad exacta al restaurar, pausa y error GL 0. En 8 ciclos de 180 imágenes con cambios de cámara se mantuvieron 68 geometrías, 16 texturas y 12 programas. Heap observado entre 85 y 99 MB, insuficiente para certificar ausencia de fugas.

EN · Local tests and replay digests passed. Full texture readback matched on both browsers. Restoration checks use event-time timestamps. Eight cycles are a short stability check only.
