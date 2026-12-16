# Render

ES · WebGL 2 como base. Limitar píxeles y actualizaciones de sombras, agrupar materiales, evitar lecturas síncronas. Una sonda estática evita seis pases por fotograma. Medir GPU antes de adaptar resolución. SSR necesita profundidad, color e historial adicional. WebGPU permite cómputo y buffers de almacenamiento, pero la lectura a CPU puede anular la ganancia.
EN · Use WebGL 2, cap pixel cost, share materials and cache environment lighting. SSR adds depth, color and history requirements. Test compute, indirect draws and GPU culling with GPU-resident data before paying readback costs. Three's renderer fallback does not imply parity of custom GLSL materials.
[Three](https://threejs.org/docs/pages/WebGPURenderer.html) · [WebGL practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) · [WebGPU](https://www.w3.org/TR/webgpu/).
