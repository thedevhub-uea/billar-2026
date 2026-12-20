# ADR · 2026-12-20

## RMP-1 · Separación / Isolation · accepted

ES · El juego servido por Vite conserva sus entradas. Nexus tiene HTML y compilación propios. El núcleo sigue sin importar Three, Rapier ni red. El adaptador de duelo inyecta decisiones en el puerto de CPU existente. El segundo jugador necesita un Worker de Node por mesa y su vista es cenital.

EN · Preserve the original game entries and build Nexus separately. The core stays independent of Three, Rapier and networking. Reuse the CPU decision port to inject second-seat commands. Each table needs a Node worker and uses a top-down display.

## RMP-2 · Render graph · accepted

ES · El grafo se compila por tamaño y configuración. Los recursos transitorios compatibles se reutilizan tras su último lector. Al exceder memoria se mantiene la escena directa. Los efectos espaciales evitan depender de historiales inválidos al cambiar cámara. Persisten aliasing y pérdidas de información fuera de pantalla.

EN · Compile on size and setting changes. Compatible temporary surfaces share slots after the last reader. Keep direct rendering above the memory limit. Spatial effects avoid dependence on stale history after a camera cut. Aliasing and missing off-screen data remain.

## RMP-3 · Autoridad local / Local authority · experimental

ES · Adelantar parte de Gameplay & Multiplayer permite medir el coste antes de fijar la API. WebSocket ordenado, mensajes v1 JSON, simulación fija y acciones semánticas aprovechan el navegador y las reglas actuales. La entrega ordenada puede bloquear mensajes posteriores. Se necesita autenticar usuarios y probar redes externas antes de ampliar el acceso.

EN · Bring forward part of Gameplay & Multiplayer to measure costs before stabilizing the API. Ordered WebSockets, v1 JSON, fixed ticks and semantic commands reuse browser capabilities and existing rules. Ordered transport may delay subsequent messages. Identity and real network tests gate wider access.

## RMP-4 · Trabajo diferido / Deferred work · accepted

ES · La prueba de 250.000 entidades expuso una expansión de argumentos excesiva. Dividir la retirada mantiene el contrato. Crear matrices directamente reduce trabajo temporal. Preparar sectores visuales en Workers y limitar montaje mantiene la física crítica síncrona. Las transferencias opcionales evitan exigir aislamiento de origen.

EN · A 250,000-entity run exposed excessive argument expansion. Chunked teardown preserves the contract. Direct instance matrices reduce temporary work. Workers prepare visual sectors while critical collision remains synchronous. Optional transfers avoid requiring cross-origin isolation.
