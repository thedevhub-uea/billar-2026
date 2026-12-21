# Publicación de Pocket Chaos para Santiago

**NO, existen bloqueos concretos.** El flujo de archivos estáticos permite abrir la web. Jugar online requiere además una instancia persistente, el enrutamiento HTTPS/WSS, almacenamiento y confianza de identidad bajo control del club. La automatización de esos pasos y la integración real aún se deben validar. El ordenador de desarrollo puede permanecer apagado una vez operativo el servicio administrado.

## 1. Configuración inicial del operador

- [ ] Aprobar un origen HTTPS con código de confianza y la ruta definitiva del juego con barra final. Servir únicamente el contenido de `.ignite/release/web/`. Las rutas de recursos son relativas.
- [ ] Reservar una instancia de Node 24.14.0 de 64 bits, el runtime del ensayo. Validar la versión mantenida elegida antes de sustituirlo. Un solo escritor, dos worker_threads, almacenamiento local persistente con bloqueo de archivos y permisos exclusivos. Sin GPU. El servicio no necesita pnpm en ejecución.
- [ ] Instalar `.ignite/release/service/` completo incluido node_modules/ws fuera de cualquier raíz web. Configurar el supervisor para usar ese directorio como origen del proceso y reiniciar ante fallos con retardo. Aplicar las variables de la tabla mediante la gestión de configuración del servicio.
- [ ] Aprobar el [contrato](INTEGRATION_CONTRACT.md). El proceso escucha en loopback del servidor del club. En el mismo espacio de red, configurar la pasarela con TLS, Upgrade, filtro de Host y Origin, límites previos a la conexión y sustitución de cabeceras internas. Enrutar solo status y sync. Mantener privadas las sondas.
- [ ] Acordar la emisión de identidad, controles de privacidad y política de invitados. No exponer un acceso de cuenta hasta validar al emisor. Aprobar conservación, copia y restauración en un volumen de prueba.
- [ ] Inicializar, verificar y arrancar desde el directorio que contiene service/. Las variables se inyectan desde el exterior. Estos comandos se ejecutan **en el entorno autorizado del servicio**, una vez aprobada la integración.

```sh
node service/main.mjs migrate
node service/main.mjs verify
node service/main.mjs start
```

El tercer comando se mantiene en primer plano bajo supervisión. No arrancar copias en paralelo. migrate crea el esquema o migra desde v1. verify comprueba la instalación existente y sus salas. start exige una base preparada. Si falla, detener la publicación y consultar [operación](OPERATIONS.md). La clave usada en la primera migración debe coincidir con la original en instalaciones de ensayo v1, incluso si ya no quedan salas para comprobarla.

### Variables del proceso

La plantilla pública de configuración vacía está junto a las dos carpetas, en `.ignite/release/service.env.example`. El proceso lee variables de entorno. No carga esa plantilla de forma automática.

| Variable | Contrato |
| --- | --- |
| IGNITE_ENV | Obligatoria. production en el servicio gestionado, test para el ensayo. El comando multiplayer:local tiene perfil de desarrollo propio |
| IGNITE_ORIGIN | Obligatoria. Origen HTTPS canónico exacto, con puerto solo si no es el predeterminado. Sin ruta ni barra final |
| IGNITE_DATA | Obligatoria. Directorio absoluto persistente y privado fuera de web/ y service/. Sin enlaces simbólicos |
| IGNITE_STORAGE_KEY | Secreto obligatorio. 32 bytes aleatorios del gestor de secretos en 64 dígitos hexadecimales minúsculos. Mantener estable, respaldar separado de los datos |
| IGNITE_GUESTS | true por defecto. false exige emisor configurado |
| IGNITE_IDENTITY_KEY | Ruta a la clave **pública** Ed25519 PEM. Configurar junto con las dos variables siguientes para cuentas |
| IGNITE_ISSUER / IGNITE_AUDIENCE | Emisor y audiencia acordados. Mismo valor que en las acreditaciones |
| IGNITE_PORT | 4286 por defecto, entre 1024 y 65535. Solo interno |
| IGNITE_MAX_CONNECTIONS / IGNITE_MAX_ROOMS | 12 y 2 por defecto y como tope. Admitir al menos dos conexiones por sala |
| IGNITE_SESSION_TTL | Duración de sala en segundos, 7200 por defecto, entre 60 y 10800. Sesión del jugador de 4 horas |
| IGNITE_RECONNECT_TIMEOUT | Gracia de 90 segundos, intervalo de 5 a 600 e inferior a la duración de sala |

## 2. Publicaciones posteriores

En checkout limpio del SHA aprobado y con pnpm 10.0.0, ejecutar desde la raíz del proyecto.

```sh
pnpm install --frozen-lockfile
pnpm build:release
pnpm release:verify
```

Para ejecutar el build y la aceptación en un solo comando después de instalar las dependencias, usar `pnpm release:check` en la máquina de pruebas con los requisitos del paso 1. La salida se queda en el repositorio local.

El comando tradicional `pnpm build` conserva su salida dist/ de desarrollo general. Para el producto completo usar **build:release**, que genera web/, service/ con migraciones 001.sql y 002.sql, service.env.example y release.json bajo .ignite/release/. El manifiesto registra SHA Git, versión de aplicación, SDK, esquema, protocolo, runtime y SHA-256 por fichero. Conservarlo junto a los paquetes y verificar su procedencia por un canal de confianza. No colocar service/ ni los dos ficheros auxiliares en el sitio web.

1. Ejecutar la aceptación local con el artefacto recién generado. Se necesitan Python 3, OpenSSL 3 y Firefox de Playwright instalado para el ensayo. No se toca el almacén de certificados del sistema.

```sh
node --test scripts/online/service.test.mjs
pnpm test:publication
```

2. Entregar los artefactos al flujo autorizado. Si el servicio y el contrato coinciden con la versión instalada, basta con actualizar la web y conservar los chunks antiguos durante la transición. Si cambia el servicio, drenar, guardar copia, cambiar el directorio del servicio, ejecutar migrate y verify y arrancar como se indica arriba. Comprobar readiness antes de cambiar la web. Un cambio incompatible requiere ventana coordinada.
3. Comprobar status desde la base publicada, abrir dos sesiones, jugar y verificar estadísticas y clasificación con cuentas de ensayo. Si falla, aplicar [rollback](ROLLBACK.md). El flujo de publicación versionado en este proyecto trata dist/ y la API de Django. Hasta que el operador confirme el paso de web/, service/ y migraciones, entregar las dos carpetas por separado. El cierre de pestañas antiguas permite activar la PWA nueva.

La ejecución de las operaciones externas se delega al operador hasta que exista una integración autorizada para automatizarlas. La prueba local deja el proceso detenido. El usuario final solo necesita un navegador.

## Prueba de dos equipos, una vez autorizada

Con dos ordenadores independientes abrir el mismo enlace HTTPS de preproducción. En el primero seleccionar Online y crear privada, en el segundo introducir su código. Confirmar Listo en ambos, probar calidades distintas, terminar y comparar resultados. Repetir con pública y con rápida competitiva usando dos cuentas de ensayo. Recargar durante un tiro, recuperar la sala dentro de la gracia y comprobar una sola entrada de historial por participante y partida. Probar revancha, salir y abrir ambos modos locales. Registrar versión, hora, RTT y errores agregados sin códigos ni nombres. Repetir con dos redes si se autoriza. Estado actual NOT_TESTED.
