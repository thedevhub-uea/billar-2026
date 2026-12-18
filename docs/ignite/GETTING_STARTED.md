# Primer proyecto / First project

ES · Desde la raíz usa Node según .nvmrc y pnpm 10.0.0. Los resultados son locales. Copia el directorio de una plantilla antes de editarla porque se vuelve a generar.
EN · At the repository root use the Node version from .nvmrc and pnpm 10.0.0. Copy a template elsewhere before editing since the generator overwrites its output.

```sh
pnpm install --frozen-lockfile
pnpm templates
pnpm --dir .ignite/templates/first dev
```

ES · Para usar la copia fuera del árbol instala sus dependencias con `pnpm install` y lanza `pnpm dev`. Cada plantilla incluye vendor/sdk. El generador comprueba tipos y compila con Vite sin alias. En un HTML con un canvas de tamaño CSS definido carga [first.ts](../../examples/ignite/first.ts) como módulo desde Vite.
EN · Outside the checkout, run `pnpm install` then `pnpm dev` in the copied directory. Each template includes vendor/sdk. The generator checks types and runs Vite without aliases. Provide a CSS-sized canvas and load this module.

```ts
import { Stage } from '@ignite/sdk/graphics';
import { PhysicsScene } from '@ignite/sdk/game';

const stage = new Stage(document.querySelector('canvas')!);
const game = await PhysicsScene.create(stage);
game.block([0, -0.25, 0], [12, 0.5, 12], 0x275a94);
const cube = game.block([0, 5, 0], [1, 1, 1], 0xff7733, { kind: 'dynamic', bounce: 0.6 });
stage.use((clock) => {
  const lift = () => cube.body.applyImpulse({ x: 0, y: 6, z: 0 }, true);
  return clock.after(2, lift);
});
stage.start();
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) stage.dispose();
});
```

## Recetas ejecutables / Runnable recipes

|Objetivo / Goal|Pasos / Steps|Código / Code|
|---|---|---|
|Escena, cuerpo, plugin / Scene, body, plugin|Crea el Stage, espera PhysicsScene, añade bloques y registra after dentro de use. El retorno cancela el temporizador. / Create Stage, await PhysicsScene, add blocks, register a timer and return its cancellation function.|[first](../../examples/ignite/first.ts)|
|Modelo / Model|Carga GLB propio, añade scene, retira del padre antes de release. / Use a trusted GLB, add the scene and detach before releasing the lease.|[probe](../../tests/browser/sdk-probe.ts)|
|Personaje y obby / Character and obby|Registra cápsula y controles, construye plataformas y guarda puntos de retorno mediante sensores. / Bind a capsule, build platforms and record spawn points on trigger entry.|[actors](../../src/labs/actors.ts), [obby](../../src/labs/obby.ts)|
|Vehículo / Vehicle|Aplica entradas antes de la física y actualiza ruedas y cámara después. / Drive in fixed and update wheels and camera in late.|[drive](../../src/labs/drive.ts)|
|Agua / Water|Mueve el campo y aplica sondas antes de cada paso. / Step the field and apply probes before physics.|[water](../../src/labs/water.ts)|
|Terreno / Terrain|Comparte alturas entre geometría y colisionador. / Share the height array with physics.|[adventure](../../src/labs/adventure.ts)|
|Partículas / Particles|Asigna capacidad, emite y recicla por tiempo. / Set a cap, emit and expire by lifetime.|[vfx](../../src/labs/vfx.ts)|
|Sectores / Sectors|Agrupa por sector, crea cuerpos cercanos y libera al salir. / Batch per cell, activate nearby bodies and dispose on eviction.|[city](../../src/labs/city.ts)|
|Optimizar / Optimize|Mide el mismo recorrido y compara p95 a calidad fija antes de activar Auto. / Compare identical paths and p95 at fixed quality before enabling Auto.|[bench](BENCHMARKS.md)|

```ts
import { models } from '@ignite/sdk/assets';
const cache = stage.own(models());
const lease = cache.acquire('./marker.glb');
const { scene } = await lease.value;
stage.scene.add(scene);
stage.defer(() => {
  scene.removeFromParent();
  lease.release();
});
```

ES · `pnpm prepare:labs` genera marker.glb en .ignite/templates/probe/dist. Para desplegar las demos sirve el contenido de .ignite/labs desde una subruta HTTP con barra final. Abre labs.html. No se requieren CDN ni cuentas. Para un proyecto independiente sirve su dist/ después de `pnpm build`. En despliegue conserva los avisos de licencia de vendor/sdk. El SDK no instala un service worker.
EN · The preparation script creates the sample GLB under .ignite/templates/probe/dist. Serve .ignite/labs via HTTP under a directory URL with a trailing slash. Open labs.html. Independent projects serve their built dist/ and must include dependency notices from vendor/sdk. No CDN, user account or automatic offline cache is required.

## Instalar sin red / Offline install

ES · Para preparar una copia, guarda también el pnpm-lock.yaml que genera la primera instalación y conserva el almacén de pnpm. Después usa `pnpm install --offline --frozen-lockfile` y `pnpm build`. En esta máquina faltaban metadatos de @oxc-project/types 0.161.0 al primer intento sin red. Tras actualizar la caché con una instalación normal, los seis proyectos se instalaron y compilaron por separado fuera del repositorio con `pnpm install --offline --ignore-scripts`. La prueba de first y city conservó el lockfile generado. Los otros cuatro partieron de los manifiestos.
EN · Preserve the generated lockfile and seeded pnpm store. An initial offline attempt failed due to stale registry metadata. After refreshing dependencies, all six standalone copies built without network resolution. First and city reused lockfiles. The other four resolved from the refreshed cache. A new machine needs the dependencies or a prebuilt static site.
