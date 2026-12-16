> **Nota de nombre / Name note** · ES: este directorio conserva sin cambios los documentos del proyecto original **Billiards Reality**. Desde el 16 de diciembre de 2026 su motor se integra en Pocket Chaos como **IGNITE** (`src/ignite`). EN: this directory keeps the original **Billiards Reality** documents unchanged. Since 16 December 2026 its engine is integrated into Pocket Chaos as **IGNITE** (`src/ignite`).

# Billiards Reality

## Integración local del 14 de diciembre de 2026

[Informe de integración](INTEGRATION_REPORT.md) · [Pruebas](TESTING.md) · [Capturas nuevas](evidence/integration/comparison.jpg) · [Preparación para Pocket Chaos](POCKET_CHAOS_READINESS.md). El ZIP Source permite compilar con npm ci y npm run build. Las galerías y sus pruebas requieren el ZIP completo. Para regenerar los paquetes desde main con macOS, ejecutar npm run build:mac, npm run package y python3 scripts/audit.py.

## Documentación de las etapas anteriores

Mesa de pool de nueve pies para experimentar con el movimiento, los materiales y la fotografía. El sandbox no tiene reglas ni puntuaciones. Todos los escenarios se calculan localmente con el mismo simulador.

![Mesa interactiva en el estudio](evidence/01-sandbox.jpg)

## Equipamiento Vintage

Abre **[Billiards-Reality.html](Billiards-Reality.html)** sin conexión o ejecuta **Billiards Reality.app** en macOS 13 o posterior con Apple Silicon. La aplicación local utiliza WebKit y una firma ad hoc sin notarización. El HTML se puede abrir directamente en un navegador con WebGL 2, también en otras plataformas.

1. Abre **Equipment** con el icono del taco junto al altavoz. Elige **Vintage Worn Edition** en Table Model y **Vintage Worn Cue** en Cue Model. Las preferencias son independientes y se guardan en el almacenamiento local de cada aplicación o navegador, si está disponible.
2. Prueba **Empuñadura**, **Taco entero**, **Reparación** y **Desgaste**. Arrastra para girar y usa la rueda para acercarte. Pulsa **1** para volver al encuadre general. Con la blanca en reposo puedes preparar el tiro y aplicar tiza desde **T**.
3. Para observar las hebras, abre **B**, elige Magnified Interaction y aplica. Elige Fiber Contact o pulsa **C** para seguir el contacto. Con **Alt + clic** inspeccionas otro punto del paño. **F8** vuelve al perfil textil Performance si una configuración es demasiado pesada.
4. Abre Pocket Impact o Multiple Pocket Balls para ver la caída. El cambio de equipamiento conserva la partida. **Restaurar originales** recupera los dos modelos iniciales.

[Galería con comparadores y animaciones](evidence/equipment/index.html) · [Análisis de las dos referencias y límites](EQUIPMENT_RECONSTRUCTION.md) · [Pruebas del selector](evidence/equipment/tests.json)

## Abrir la aplicación

**Abre [Billiards-Reality.html](Billiards-Reality.html) en un navegador de escritorio con WebGL 2.** Es una compilación autónoma con el código, los materiales y el motor integrados. Se puede copiar a otro equipo. No necesita instalación ni conexión a Internet. El audio comienza con el primer gesto.

Para modificar el proyecto, instala Node.js y npm. La ejecución se comprobó con Node 25.6.1 y npm 11.9.0. Las dependencias se fijan en `package-lock.json`. Desde la raíz del proyecto ejecuta lo siguiente.

```sh
npm ci
npm run dev
```

Abre [la aplicación local](http://127.0.0.1:5173/). Si ese puerto está ocupado, usa por ejemplo `PORT=5180 npm run dev`. El servidor solo escucha en la interfaz local. `npm run build` comprueba los tipos, genera `dist/` para alojamiento estático y regenera el HTML autónomo de la raíz. No edites ese archivo generado a mano.

## Inspeccionar las fibras en el sandbox

1. Pulsa **B** o abre **Configuración → Fiber Rendering**. En **Rendering**, elige **Full Table Geometry**. Deja **LOD por distancia** desmarcado y **Distancia ilimitada** activada. Empieza por **0,5 fibras/mm²** y pulsa **Aplicar cambios**.
2. En **D → Vista textil → Cobertura** comprueba las 19 980 regiones del plano de juego. Vuelve a **Material**. **Alt + clic** (Opción + clic en macOS) acerca la cámara a cualquier punto del paño. Para ver mayor detalle prueba 64 fibras/mm² desde cerca. **F8** cancela la imagen pesada y activa Performance.
3. Elige la bola en **Cámaras → Macro** y pulsa **C**. Ajusta la cámara en ese mismo menú. Lanza con **Intro** a 0,01×, pausa con **Espacio** y avanza con **.**. **Fijar aquí** permite observar la recuperación tras el paso. Pulsa **1** para volver a la vista general. Elige una densidad baja antes de volver si prefieres fluidez.
4. Prueba **Magnified Interaction** para ver el efecto ampliado. Este perfil experimental modifica dimensiones y deformación. Para un contacto de escala nominal usa **Realistic**. El perfil **Unrestricted** prepara 460 fibras/mm² en toda la mesa y admite densidad manual. En el equipo ensayado una imagen general de esa prueba tardó 24,34 s.

[Guía del sistema textil](FIBERS.md) · [Visor de evidencias sin red](evidence/fibers/index.html) · [Tiro y seguimiento](evidence/fibers/sandbox-shot.mp4) · [Vídeo nominal](evidence/fibers/actual.mp4) · [Vídeo ampliado](evidence/fibers/magnified.mp4)

El HTML de juego funciona por separado. Para usar las dos galerías, extrae el ZIP completo y conserva las carpetas `evidence/fibers` y `evidence/equipment` con sus imágenes y vídeos.

## Primer tiro

1. Pulsa sobre el paño en la dirección que quieres imprimir a la blanca. Arrastra la cámara para revisar la posición.
2. En la diana de la izquierda abre **Preparar tiro**. Ajusta elevación y, si te ayuda, activa la guía recta. La guía geométrica termina en el primer posible contacto y omite el efecto y los rebotes.
3. Arrastra el punto rojo de la bola del panel inferior para variar el golpe. Arriba da avance, abajo da retroceso y los lados imprimen giro. Doble clic centra el punto.
4. Ajusta potencia y pulsa **Tirar** o Intro. Usa el botón circular de reproducción para repetir desde el estado previo al último tiro manual.
5. Con **M** puedes arrastrar bolas, recuperar una embocada o añadir una ausente. Elige su número y pulsa en una zona libre. La blanca es el 0. **Triángulo** prepara la apertura sin ejecutarla.

## Controles de escritorio

| Acción | Control |
|---|---|
| Girar, ampliar, desplazar | Arrastre, rueda, Mayús + arrastre o botón central |
| Apuntar | Clic en el paño, arrastre derecho o ← →. Mayús afina el ángulo |
| Cambiar potencia | ↑ ↓ o deslizador |
| Editar dirección, elevación y efecto, aplicar tiza | T o diana |
| Lanzar | Intro o Tirar |
| Elegir cámara | 1 orbital, 2 primera persona, 3 cine, 4 macro, 5 libre |
| Apuntar en primera persona | Arrastre horizontal. El vertical cambia la altura de la vista |
| Vuelo libre | WASD, Q y E para bajar y subir, Mayús para acelerar |
| Abrir Fiber Rendering & Simulation | B o icono de tejido |
| Macro fija en un punto del paño | Alt + clic, Opción + clic en macOS |
| Seguimiento macro del contacto | C. Abre Cámaras para regular distancia, ángulo, exposición y desplazamiento |
| Cancelar render textil pesado y aplicar Performance | F8 o botón en pantalla |
| Cambiar bola seguida | Selector de bola en Cine o Macro |
| Pausar o reanudar, paso único | Espacio, punto para avanzar 1/60 s simulado |
| Cambiar el ritmo | Selector inferior de 1×, 0,5×, 0,1× o 0,01× |
| Colocar y recuperar bolas | M, número y clic o arrastre |
| Reiniciar el escenario actual | R |
| Fotografía y diagnóstico | P y D. En vuelo libre usa el icono de diagnóstico |
| Ocultar la interfaz, salir del modo oculto | H, Esc |
| Pantalla completa | F, según disponibilidad del navegador |
| Mostrar ayuda | ? o botón superior |
| Nivel de sonido y silencio | Altavoz |

El modo macro tiene accesos al tejido, la bola, la punta, la costura, la cesta central y una banda. El acercamiento es real. Si la cámara entra en una pieza, retrocede con la rueda. La interacción prioriza teclado y ratón.

## Qué probar

En el selector superior de escenas, R repite la prueba actual. Cambiar de cámara no cancela las siguientes entradas programadas de las bolas. Un tiro manual o la recolocación toman el control.

| Escenario | Observación sugerida |
|---|---|
| A · Fiber Contact | Pausa junto al borde de la esfera. En Diagnóstico alterna Materiales y Deformación. |
| B · Pocket Impact | La cámara baja desde la boca a la cesta. Sigue la bola roja a 0,1×. |
| C · Multiple Pocket Balls | Seis bolas sucesivas. Consulta las cargas y la flecha en D. |
| D · Cushion Impact | Tres incidencias. Baja a 0,01× para ver la compresión breve. |
| E · Cue Impact | Observa el despegue, la tiza y la rotación de la blanca. |
| F · Spin Physics | Se repone la pareja para comparar retroceso, avance y golpe lateral. |
| G · Break Shot | Apertura automática. Usa 1 para volver al encuadre general. |
| H · Photorealism Showcase | Recorrido de cámara de 44 segundos en bucle. |
| I · Extreme Macro | Observación milimétrica de las hebras. Prueba la densidad en B y cambia a la vista de orientación en D. |
| J · Sandbox libre | Distribución inicial con 16 bolas. Permite cualquier tiro o colocación. |

En Fotografía se controlan la focal, la exposición, la apertura, el foco y el desenfoque de movimiento. **Acumular 48 muestras** pausa el mundo y desplaza la cámara dentro de una apertura virtual si está activada la profundidad de campo. Cuando aparezca 48/48 pulsa **Guardar**. El PNG sale a resolución de render y sin la interfaz.

## Calidad y compatibilidad

La aplicación empieza en Extreme en escritorio, High en ventanas de menos de 800 px y Low si identifica un rasterizador por software. El usuario puede escoger cualquiera de los cinco perfiles o personalizarlo. Los perfiles textiles son independientes y empiezan en Realistic o Performance en modo reducido. La optimización opcional ajusta el tamaño de las tandas manteniendo la densidad solicitada. En pantallas grandes la escala 2× con MSAA necesita mucha memoria. Si la respuesta se vuelve lenta, empieza por reducir la escala de render.

Se requiere WebGL 2. La ruta HDR necesita `EXT_color_buffer_float`. Hay una alternativa RGBA8 y avisos para reducciones por límites del dispositivo. Sin temporizador GPU aparece «No disponible». El audio usa Web Audio y un gesto del usuario. La prueba real se hizo en Brave con Apple M2 y ANGLE Metal. Otros equipos, navegadores y dispositivos táctiles no tienen certificación de compatibilidad.

## Límites importantes

El tejido usa un campo compartido y puede dibujar hebras en toda el área de juego. Las hebras son cintas curvas. Su flexión se calcula a partir de los contactos de las bolas, sin resolver un cuerpo por hebra. Las sombras microscópicas son aproximadas. El trabajo por imagen crece con la densidad y los tramos. En imágenes de más de 120 ms la simulación pierde ritmo frente al reloj de pared. La cesta usa modos elásticos y colisión contra una envolvente. La fricción, las trayectorias y la óptica son modelos aproximados. No hay calibración de laboratorio, transporte global de luz por caminos ni colisión del mango con cada pieza. En tiradas extremas una bola puede superar la banda y acabar en el suelo. Se recupera con M.

## Documentación y pruebas

- [Arquitectura](ARCHITECTURE.md) y [recursos y licencias](ASSETS.md)
- [Fibras, controles y auditoría](FIBERS.md)
- [Física](PHYSICS.md) y [rendering](RENDERING.md)
- [Pruebas reproducibles](TESTING.md), [rendimiento](BENCHMARKS.md) y [capturas reales](evidence/README.md)
- [Informe final y autoevaluación](FINAL_REPORT.md)

`npm test` ejecuta la batería numérica sin navegador. Las pruebas gráficas usan el navegador instalado localmente. Los comandos completos y el criterio de cada medición están en [TESTING.md](TESTING.md).

Con Python 3 también puedes ejecutar `npm run package` para reconstruir el ZIP con las evidencias existentes. `npm run package:verify` añade una instalación desde la caché local de npm, pruebas en navegador y comparación de la compilación extraída. Para actualizar también la aplicación en un Mac con las herramientas de desarrollo de Apple, usa `npm run package:mac`. Este comando sincroniza la aplicación con el HTML, firma el ejecutable localmente y verifica la copia extraída del ZIP.
