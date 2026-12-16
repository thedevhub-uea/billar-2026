# Pocket Chaos · dist/

[The Dev Hub · Pocket Chaos](https://thedevhub.santiagof.dev/proyectos/2026-2027/billar/web/) · [IGNITE · Sandbox](https://thedevhub.santiagof.dev/proyectos/2026-2027/billar/web/sandbox.html)

## Ejecutar sin compilar / Run without building

Desde la raíz del repositorio / From the repository root

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

[Local · Pocket Chaos](http://localhost:8080/) · [Local · Sandbox](http://localhost:8080/sandbox.html)

## Despliegue / Deployment

ES · Copia el contenido de dist/ a `/proyectos/2026-2027/billar/web/` sin añadir dist/ a la URL. Redirige web a web/ con la barra final. Sirve los dos HTML y los módulos con sus tipos MIME correctos. Usa HTTP local o HTTPS. file:// y los iframes con origen opaco pueden bloquear módulos o almacenamiento. Abre la URL directamente para diagnosticar errores. La aplicación no necesita acceder al DOM del contenedor ni ampliar CORS.

EN · Copy the contents of dist/ to `/proyectos/2026-2027/billar/web/` without adding dist/ to the URL. Redirect web to web/ with the trailing slash. Serve both HTML pages and modules with correct MIME types. Use local HTTP or HTTPS. file:// and opaque-origin frames can block modules or storage. Open the URL directly to diagnose errors. The app needs neither parent DOM access nor broader CORS.

ES · Vite usa ./ por defecto. El manifiesto y el registro de sw.js usan el directorio de instalación. Abre primero el juego con conexión para precargar ambas páginas. Publica los recursos antes de actualizar los HTML, el manifiesto y sw.js. Revalida estos últimos con Cache-Control: no-cache. Reserva esta subruta para Pocket Chaos y comprueba que el worker del sitio no intercepte su primera carga. No elimines registros ajenos. El ejemplo Nginx de deploy/ es para un dominio dedicado.

EN · Vite defaults to ./. The manifest and sw.js registration use the installation directory. Open the game online first to precache both pages. Publish assets before updating HTML, manifest and sw.js. Revalidate the latter files with Cache-Control: no-cache. Reserve this path for Pocket Chaos and check that the host worker does not intercept its first load. Leave unrelated registrations intact. The Nginx example in deploy/ targets a dedicated domain.

ES · Sin [Django](../backend/README.md) se espera un 404 de /api/v1/auth/csrf. Cuentas, perfiles, sincronización y registro de partidas requieren un proxy del mismo origen hacia Django. El cliente conserva /api/v1 por defecto. Si antes usabas PUBLIC_BASE_PATH para prefijar también la API, define VITE_API_BASE_URL al compilar con la ruta real hasta /v1 sin barra final. No incluyas secretos. PUBLIC_BASE_PATH sigue disponible como base fija opcional y para que server.js retire el prefijo al arrancar en producción.

EN · Without [Django](../backend/README.md), expect a 404 for /api/v1/auth/csrf. Accounts, profiles, sync and run reporting require a same-origin proxy to Django. The client defaults to /api/v1. If PUBLIC_BASE_PATH previously prefixed the API too, set VITE_API_BASE_URL at build time to the actual API path through /v1 without a trailing slash. Never include secrets. PUBLIC_BASE_PATH remains available as an optional fixed base and for server.js to strip the prefix at production startup.

## Regenerar / Rebuild

ES · Usa Node según .nvmrc y pnpm según package.json. Para la distribución portable deja PUBLIC_BASE_PATH y VITE_API_BASE_URL sin definir. Vite reemplaza dist/. Repite la prueba HTTP de ambas páginas antes del commit.

EN · Use Node from .nvmrc and pnpm from package.json. Leave PUBLIC_BASE_PATH and VITE_API_BASE_URL unset for the portable distribution. Vite replaces dist/. Repeat both HTTP smoke tests before committing.

```sh
pnpm install --frozen-lockfile
pnpm build
python3 -B -m unittest discover -s scripts
git add -A -- dist/
git diff --cached --stat -- dist/
```
