# Área gráfica · Producción de recursos

## Restricción de participación
El equipo de generación gráfica con IA está reservado a integrantes que ya tengan acceso a ChatGPT o Gemini de pago, tal como se ha indicado. No se obliga a comprar suscripciones, compartir cuentas ni abonar API. El proyecto no financiará herramientas de pago. Si no hay suficientes voluntarios con acceso, se priorizarán assets procedurales/originales y se revisará el alcance gráfico; la programación de shaders, UI y render sigue abierta a todos. Esta interpretación separa generación gráfica de ingeniería gráfica.

## Flujo
1. Leer dirección artística y especificación del asset.
2. Crear bocetos/conceptos con la herramienta elegida; seleccionar en revisión.
3. Refinar, recortar, limpiar y comprobar consistencia con paleta y legibilidad.
4. Exportar a formatos aptos para el juego (SVG para vectores reales, WebP/PNG para imágenes, glTF/GLB para modelos cuando proceda). Una imagen IA no equivale a SVG editable ni modelo 3D.
5. Registrar autor, herramienta, fecha, prompt si procede, origen, licencia/condiciones de uso y versión; no usar material ajeno sin permiso.
6. PR con preview, dimensiones, peso, licencia y prueba dentro del juego.

## Backlog de assets (sin responsables asignados)
| ID | Entrega | Formato orientativo | Prioridad |
|---|---|---|---|
| ART-01 | Logo e icono | SVG original, PNG | Alta |
| ART-02 | Mockups HUD, menú y tienda | PNG/WebP + especificación | Alta |
| ART-03 | Concepto mesa, taco, paño y sala | WebP de referencia | Alta |
| ART-04 | Bolas especiales y numeración | atlas/texturas WebP/PNG | Alta |
| ART-05 | Cartas y amuletos | iconos/atlas | Alta |
| ART-06 | Partículas, confeti, estelas | referencia + especificación | Alta |
| ART-07 | Avatares CPU/jefes | WebP/PNG | Media |
| ART-08 | Skins y pantallas de victoria | WebP/PNG | Media |
| ART-09 | Material promocional | PNG/WebP | Baja |

Texturas deben funcionar con UV y rotación; preferir generación procedural para numeración y franjas. No copiar código, texturas o assets del repositorio estudiado sin licencia. El estudio menciona un pack CC0 de audio: comprobar licencia en fuente original antes de incorporar. Mantener un manifiesto de licencias; comprobar condiciones de las herramientas IA antes de distribución pública. Evitar logotipos ajenos, marcas y personas reales sin autorización. No almacenar claves API en repo.
