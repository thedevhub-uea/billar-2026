# Seguridad / Security

## 2026-12-21 · [Pocket Chaos · Entrega web y servicio](programs/pocket-chaos-production-readiness/SECURITY.md)

ES · El proxy de confianza emite una acreditación de cuenta de un solo uso. Solo la autoridad escribe el resultado. No hay autorización de exposición pública.

EN · A trusted gateway issues a single-use account assertion. Only the authority writes a result. Public access remains unauthorized.

### Histórico / Historical

## 2026-12-20 · [Pocket Chaos · alpha.4](programs/pocket-chaos-multiplayer-stability/SECURITY.md)

ES · El perfil local sigue limitado a loopback. Las salas privadas requieren autenticación, validación de origen y TLS fuera del perfil local. Checkpoints y activos se aíslan en directorios distintos. Toda entrada externa continúa desactivada.

EN · The default profile remains on loopback. Private rooms require authentication, origin checks and TLS outside the local profile. Checkpoints and assets are isolated. External access remains disabled.

## 2026-12-20 · [Nexus · alpha.3](programs/rendering-multiplayer-performance/SECURITY.md)

ES · El host de laboratorio comprueba origen, tamaño, frecuencia y autoridad. Falta identidad de producción. No expongas el puerto.

EN · The lab host checks origin, size, rate and authority. Production identity remains open. Keep the port private.

## 17-12-2026 · Revalidación / Recheck

ES · En 416f9e8 se repitieron instalación congelada, pnpm audit y pnpm audit --prod sin avisos conocidos. El cambio 3e6f769 fija solo workbox-build>glob en 14.0.6. Sin exclusiones. Las cuatro advertencias históricas correspondían a patrones y cancelación del proceso de build. No se encontró una ruta desde la entrada del jugador en el paquete servido. Mantener la generación en un entorno de CI controlado y retirar el override cuando la resolución normal esté corregida y pase la prueba PWA. El aviso DEP0169 de pnpm 10 bajo Node 24 sigue visible.

EN · The December 16 findings below are historical. The scoped Workbox override addressed the four development advisories without suppressing audit results. Frozen install and both dependency audits passed on this lock. Treat build inputs as trusted and rerun checks before accepting changes. The pnpm deprecation warning remains distinct from those audit findings.

ES · models() admite HTTP(S) local de confianza sin credenciales ni redirección. Valida cabecera v2, longitud real, límites de chunks, referencias y suma de accesores declarados (128 MiB). Conserva el máximo predeterminado de 32 MiB de entrada. La última liberación aborta la lectura. Si el decodificador ya trabaja, Resources libera el resultado tardío. No se aceptan blobs externos en el manifiesto. No hay presupuesto total de imágenes, extensiones ni grafos. No abrir modelos, snapshots o paquetes de terceros sin revisión.

EN · Bounded input and declared accessor checks reduce obvious allocation errors. The model path is for reviewed assets only. Data URIs and loader-generated object URLs are supported. Decoder cancellation after parsing starts is best effort. Test cases include short headers, stream overflow, invalid chunk lengths, external URIs, large sparse accessors and shared request cancellation. Keep upload validation separate from this renderer. See [tests](../../tests/ignite/assets.test.ts), [notices](PROVENANCE.md) and [host checks](../optimization/implementation/KNOWN-LIMITATIONS.md).

## 16-12-2026 · Historial / Historical baseline


ES · 2026-12-16. `pnpm audit --prod` no encontró avisos conocidos en las dependencias de ejecución. La auditoría completa devolvió cuatro moderados en glob y minimatch de desarrollo. Entre los caminos está vite-plugin-pwa → workbox-build → glob. No se forzaron versiones mayores transitivas. Mantener patrones y rutas del build bajo control del repositorio. Validar al actualizar con instalación congelada, auditoría completa, PWA y prueba offline.
EN · The production audit returned no known advisories. Four moderate development advisories remain. Avoid feeding external globs to build tools. Test upstream updates against frozen installation, PWA precaching and offline use before changing major versions.

[minimatch amplification](https://github.com/advisories/GHSA-g3hv-75wg-m249) · [escape](https://github.com/advisories/GHSA-c859-jr93-m5j4) · [glob cancellation](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) · [ignore](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g)

ES · Procesa solo GLB locales de confianza. El cargador rechaza redirecciones y referencias externas, y limita la transferencia a 32 MiB. El tamaño descomprimido y la memoria de texturas requieren validación previa. No cargues snapshots WASM externos. El formato de red limita longitud a 1024 caracteres, IDs y posición. El cliente no determina recompensas. Limita también el tamaño, frecuencia y permisos en el servidor.
EN · The trusted GLB path rejects redirects, bounds transferred bytes and allows internal blob/data references. It cannot bound the decoded scene. Do not deserialize untrusted Rapier snapshots. Validate IDs, coordinates, rate and authority server-side even when the input passes client checks.

ES · Sirve por HTTPS o localhost. Limita scripts y conexiones al origen y endpoints aprobados. Prueba [wasm-unsafe-eval](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src) solo donde uses WASM. Evita permisos generales de evaluación. No se necesita SharedArrayBuffer para este SDK. No se certifica una CSP completa de producción.
EN · Serve via HTTPS or localhost. Allow only approved script and connection origins. Scope the WebAssembly CSP permission narrowly. No new eval or dynamic Function is used. The SDK avoids [shared memory](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer) and does not change isolation or CORS headers. A deployed CSP still requires site validation.
