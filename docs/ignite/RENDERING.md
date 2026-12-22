# Renderizado / Rendering

## 2026-12-20 · [Nexus · alpha.3](programs/rendering-multiplayer-performance/ARCHITECTURE.md)

ES · `AdvancedRenderer` se instala opcionalmente en Stage con límites de memoria y comparación directa.

EN · AdvancedRenderer optionally integrates with Stage with a target cap and bypass.

ES · Fijar ancho y alto CSS del canvas, por ejemplo 100vw y 100vh. Stage adapta el búfer a clientWidth y clientHeight con el menor valor entre DPR y el perfil inicial. Sin tamaño CSS independiente, el tamaño intrínseco puede realimentar al observador de cambios.

EN · Give the canvas its own CSS size. Drawing-buffer dimensions depend on the layout size and initial DPR cap. The 100-mount test uses 640 × 360 CSS pixels and verifies actual framebuffer dimensions. See [probe](../../tests/browser/sdk-probe.ts).

ES · Stage(canvas,{quality,ratio,shadow,environment,exposure}) crea WebGL 2, luz de hemisferio, sol con PCF, mapa de entorno opcional y ACES. Configura el tamaño CSS del canvas, ResizeObserver mantiene la proporción. Añade pases con pass(nombre, función, predecesor). Se ejecutan por inserción. Devuelve una función para retirarlos. El pase scene ya existe.

EN · Pass callbacks own their targets and must restore renderer state. Use stage.own for exclusive disposable resources. Stage walks scene geometry, materials and direct texture properties when disposed. Avoid sharing these between stages. createRenderer from the webgpu entry is separate. Integrate compute is an experimental readback check, unsuitable for every frame.

[Ejemplo ejecutable / Runnable example](../../src/labs/materials.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
