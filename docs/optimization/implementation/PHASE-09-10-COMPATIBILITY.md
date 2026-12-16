# Compatibilidad y publicación

El cambio de main a 10f11dc se incorporó con autorización explícita en 0e4553f. IGNITE 0.2.0 contiene el render y la simulación. El adaptador de juego y Worker se encuentran en src/adapters/ignite. La versión de guardado procede de shared/version.ts como en main. No hay cambios propios en contratos compartidos, dependencias, lockfile, CI, CSP o despliegue. Build relativa aislada con Vite y PWA. No se actualizó el dist versionado.

entries sirve archivos locales mediante Playwright en /club/pocket-chaos/, sin backend ni service worker. Se cargaron juego, sandbox y Worker de módulo del mismo origen. Los dos 404 de /api/v1/auth/csrf corresponden al backend ausente. Sin errores de página. Ver results/ignite. No prueba cabeceras reales, CORS, CSP de hosting, caché offline, autenticación ni despliegue. El Worker no necesita SharedArrayBuffer, eval ni orígenes externos. Ante fallo de carga existe vía síncrona.

Chrome y Edge identificaron D3D11 Radeon, Firefox de Playwright enmascara el adaptador y no expone tiempos GPU. No extrapolar a Safari. Mantener WebGL 2. WebGPU, transform feedback y GPGPU aumentarían rutas, pruebas y sincronización sin demostrar ventajas sobre vistas acotadas o animación analítica. WASM todavía exigiría comprobar determinismo. TAA y shells implican historia o sobrepintado adicional. Revisar si la GPU sigue limitando macro en varias arquitecturas. Procedimiento en CROSS-HARDWARE-VALIDATION.md.

EN · IGNITE integration keeps the Worker in the game adapter. Local nested-path tests omit the backend and service worker. No production settings changed.
