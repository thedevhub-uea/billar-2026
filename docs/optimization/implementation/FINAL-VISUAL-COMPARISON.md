> **17-12-2026** · [Campaña RTX, límites y comandos / RTX results, limits and commands](RTX-20261217.md). Código medido / Measured code 855eebe. Revisión humana requerida / Human review required.

# Evidencia visual

Cada lámina textil compara la ruta activa con Texture Only y el mapa de diferencias dentro de esa revisión. El antes/después se comprueba entre archivos B y C. No interpretar la tercera columna como diferencias entre commits.

| Zona | Referencia | Optimizada | Lectura |
|---|---|---|---|
| General | [B](results/B/orbital.webp) | [C](results/C/orbital.webp) | La textura lejana sustituye a 177240 cintas. En B, SSIM 0,999996 y 17 píxeles con diferencia superior a 2 frente a textura. |
| Macro | [B](results/B/macro.webp) | [C](results/C/macro.webp) | WebP idénticos. La trama individual sigue visible en la primera columna. |
| Contacto | [B](results/B/contact.webp) | [C](results/C/contact.webp) | WebP idénticos. |
| Recuperación | [B](results/B/wake.webp) | [C](results/C/wake.webp) | Mismos bytes y valores de huella en tres instantes. |
| Segmentos | [B](results/B/segments.webp) | [C](results/C/segments.webp) | Mismos bytes y variación de imagen en los doce pasos del paneo macro. |

La repetición de IGNITE también coincide en las cuatro láminas de detalle. La compresión WebP limita lo que prueba la igualdad del archivo. Quedan por revisar parpadeos, cambios de escala y transición entre distancias con cámara libre y ambas mesas.

## Laboratorio de efectos

El primer encuadre recortaba la parte alta del [confeti](results/final/mixed.webp). La segunda iteración amplía el encuadre, distribuye los colores sin ligarlos al ángulo, separa las trayectorias y marca el canto y el relieve de las monedas. La mezcla de estrés puede ocultar la acción y no se ha activado en partidas.

![Combinación de seis familias](results/gallery/mixed.webp)

[Monedas](results/gallery/coins1000.webp) · [Confeti](results/gallery/confetti5000.webp) · [Humo](results/gallery/smoke256.webp) · [Fragmentos](results/gallery/chips1000.webp) · [Chispas](results/gallery/sparks5000.webp)

EN · Within each sheet the reference is texture-only. Compare files across revisions. Macro, contact, wake and segment sheets match byte for byte. Artistic approval and temporal review remain open.
