# API · 0.1.0-alpha.1

ES · Paquete privado. Las firmas exactas están en .ignite/sdk/*.d.ts tras `pnpm build:sdk`. Metros, kg, segundos, radianes y eje Y hacia arriba.
EN · Private package. Build declarations locally for exact signatures. Use metres, kg, seconds and radians with Y up.

|Entrada / Entry|Contrato / Contract|Coste y cierre / Cost and teardown|
|---|---|---|
|@ignite/sdk|Runtime(dt,maxSteps), Events, Lifetime, Resources, random, Entities, math, Actions, Sectors, Water, Terrain, Particles, route, Replica, AudioMixer, InputLink|O(active systems) per phase. Dispose lifetimes in reverse. Queries walk visible hierarchy. Leases release once.|
|@ignite/sdk/graphics|Stage, profiles, material, grid, Animator, Resolution, adaptive, disposeTree, Three|One scene pass by default. Stage owns the scene. Drop private targets with own.|
|@ignite/sdk/physics|PhysicsWorld.create, add, ray, sweep, contacts, snapshot, buoyancy, Character, Vehicle, Rapier|Async WASM. Free controllers before their world. Raw handles are local to a world.|
|@ignite/sdk/game|PhysicsScene.create(stage), block, bind|Captured transforms per binding. Call remove or unbind before manual body deletion.|
|@ignite/sdk/assets|models(maxBytes), acquire(key), value, release|Trusted same-origin self-contained GLB, 32 MiB transfer limit. Release leases after removing objects.|
|@ignite/sdk/webgpu|createRenderer(canvas,backend), integrate(particles,dt,backend)|Experimental. Explicit gpu throws on failure. Auto can fall back. Dispose renderer. Readback creates a temporary device.|

ES · Los plugins reciben Runtime y devuelven limpieza opcional. `on` y `after` devuelven funciones de cancelación. Los errores de sistemas pausan la instancia, emiten errors y se propagan. No reentrar en advance. Destruir dos veces un Lifetime es seguro. El caché deduplica por clave y aborta al soltar la última referencia. Un rechazo permite reintento.
EN · Plugins receive Runtime and may return cleanup. Cancel on/after using their returned functions. A system error pauses that instance, emits errors and propagates. Reentrant advance is rejected. Lifetime disposal is idempotent. Assets deduplicate by key, abort on last release and can retry after rejection. Prefab snapshots contain component data, tags and local position only.
