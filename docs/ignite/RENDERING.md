# Renderizado / Rendering

ES · Stage(canvas,{quality,ratio,shadow,environment,exposure}) crea WebGL 2, luz de hemisferio, sol con PCF, mapa de entorno opcional y ACES. Configura el tamaño CSS del canvas, ResizeObserver mantiene la proporción. Añade pases con pass(nombre, función, predecesor). Se ejecutan por inserción. Devuelve una función para retirarlos. El pase scene ya existe.

EN · Pass callbacks own their targets and must restore renderer state. Use stage.own for exclusive disposable resources. Stage walks scene geometry, materials and direct texture properties when disposed. Avoid sharing these between stages. createRenderer from the webgpu entry is separate. Integrate compute is an experimental readback check, unsuitable for every frame.

[Ejemplo ejecutable / Runnable example](../../src/labs/materials.ts) · [API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
