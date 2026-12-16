# Prueba pareada / Paired test

Windows PowerShell y macOS Terminal, incluida Apple Silicon. Usar un clon con historial completo en la rama codex/full-optimization y Node 24, pnpm 10.0.0, Git y Chrome local. En PowerShell usar pnpm.cmd y npm.cmd si se bloquean los scripts ps1. No hace falta cambiar el código ni la rama entre series.

```sh
git fetch origin
git status --short
pnpm install --frozen-lockfile
npm install --prefix ./node_modules/pocket-tools --no-save --ignore-scripts --no-audit --no-fund playwright-core@1.66.0
```

PowerShell

```powershell
$env:PW_CORE=(Resolve-Path node_modules/pocket-tools/node_modules/playwright-core).Path
```

macOS

```sh
export PW_CORE="$PWD/node_modules/pocket-tools/node_modules/playwright-core"
```

Ambas plataformas / Both platforms

```sh
node docs/optimization/implementation/paired.mjs run-01 chrome 1280
node docs/optimization/implementation/paired.mjs run-02 chrome 1280 game,orbital,macro,break CB
```

En PowerShell escribir 'game,orbital,macro,break' entre comillas. Usar carpetas nuevas. El plugin local carga desde Git 29b535c para B y el checkout actual para C. No tocar el código durante las pruebas. Exporta JSON en B y C y CSV en la raíz de la prueba. El comparador comprueba equipo, navegador, perfil, cámara, resolución, reloj y muestras completas. Repetir en orden inverso con los mismos casos. En Firefox instalar primero el binario con node node_modules/pocket-tools/node_modules/playwright-core/cli.js install firefox y sustituir chrome por firefox. WebKit automatizado no certifica Safari. Para Safari estable usar la prueba manual de ../lab/browser.html con pnpm dev y anotar versión y DPR.

Registrar alimentación, refresco, driver, uso simultáneo, avisos térmicos y GPU realmente indicada. Separar software, integrada y dedicada. Iniciar a 1280, repetir a 1920 y solo con margen 2560. Cerrar ante pérdida de contexto, paginación o parones sostenidos. No ejecutar research ni history. No agregar porcentajes entre equipos. Matriz pendiente: MacBook Air M2 16 GB, MacBook Pro M5 Pro 48 GB y RTX 3060 Ti 32 GB de RAM del sistema. Comparar por pareja y conservar JSON y CSV sin rutas personales. Las herramientas de prueba no son dependencias de producción.

EN · Use a clean full clone. Run the two orders on the same machine and browser, recording power, refresh and thermal conditions. Compare within each pair. The runner reads the historic sources from Git and keeps results separate. Browser GPU timings are optional. Stop on sustained stalls.
