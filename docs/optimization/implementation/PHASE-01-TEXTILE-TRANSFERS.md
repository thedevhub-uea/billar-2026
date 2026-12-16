# Bandas de deformación

En Firefox Playwright 162, quick, 3×12, el P95 de rotura pasa de 431 a 33 ms y el orbital de 457 a 60 ms (results/B y transfer). No se identifica el coste interno del driver. El origen RGBA32F de 32 MiB se acota con subarray y se agrupan filas contiguas. Three r187 copyTextureToTexture inicializa destino, conserva coordenadas y gestiona unpack. Con media textura sucia o más se mantiene subida completa. Sin copia de campo ni parches GL. En Chrome la mediana orbital pasa de 24,1 a 22,6 ms en suites de distinto orden, sin atribuir causalidad.

Pruebas: tests/cloth-upload.test.ts, tipos, ESLint, GL sin errores. Riesgo de primera carga y restauración, falta comparación de todos los texels y Firefox estable. Para volver a rangos, omitir tercer argumento de sync en render.ts. La sonda rows histórica intercepta solo el array original y no contabiliza las bandas.

EN · Adjacent dirty rows share bounded zero-copy views. Playwright Firefox improved locally. Stable Firefox and full texture readback remain unverified.
