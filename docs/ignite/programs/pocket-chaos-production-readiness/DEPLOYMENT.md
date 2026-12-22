# Publicación de Pocket Chaos

Guía para administrar el juego en The Dev Hub. El motivo de cada paso está en [PLATFORM](PLATFORM.md).

Hay seis operaciones distintas. La primera se hace una sola vez.

| Operación | Cuándo | Quién |
| --- | --- | --- |
| [Configuración inicial](#1-configuración-inicial) | Una vez | Administrador del servidor y del panel |
| [Build ordinario](#2-build-ordinario) | Al desarrollar | Cualquiera, en su equipo. No publica nada |
| [Generar una entrega](#3-generar-una-entrega) | Al decidir publicar | Quien pueda lanzar flujos en GitHub |
| [Actualizar el servicio](#4-actualizar-el-servicio) | Tras generar una entrega | Administrador del panel |
| [Migrar datos](#5-migración-de-datos) | Automática al arrancar | Nadie. Solo hay que saber que ocurre |
| [Volver atrás](#6-volver-atrás) | Si algo falla | Administrador del panel |

## 1. Configuración inicial

**En GitHub**, con el PR ya fusionado: abrir *Actions → Release branch → Run workflow*. Crea la rama `pocket-chaos-release` con el juego compilado. No despliega nada.

**En el servidor**, una sola vez:

1. Añadir a la `location` interna de las webs dinámicas las [dos líneas de WebSocket](PLATFORM.md#cambio-imprescindible-en-nginx).
2. Validar y recargar:

   ```sh
   sudo nginx -t && sudo systemctl reload nginx
   ```

3. Comprobar en Cloudflare que **Network → WebSockets** está activado.

**En el panel del club**, dentro del proyecto Billar:

1. Activar la web del proyecto. La dirección pública depende de que el identificador del proyecto sea `billar` y el curso `2026-2027`.
2. Elegir web **dinámica** con entorno **Node** y este comando de arranque:

   ```sh
   node service/main.mjs serve
   ```

3. Generar la clave de los datos en un equipo de confianza y guardarla en el gestor de contraseñas del club:

   ```sh
   openssl rand -hex 32
   ```

4. Añadir las variables:

   | Variable | Valor | Secreta |
   | --- | --- | --- |
   | `IGNITE_ORIGIN` | `https://thedevhub.santiagof.dev` | No |
   | `IGNITE_STORAGE_KEY` | La clave generada | **Sí** |

   La clave firma las partidas guardadas. Si se pierde o se cambia, los datos existentes dejan de poder abrirse.

5. Conectar GitHub: repositorio `billar-2026`, rama `pocket-chaos-release` y subcarpeta vacía.
6. Pulsar **Sincronizar**, después **Iniciar** y, por último, abrir la web.

**Comprobación.** En un navegador, `…/billar/web/online/status` debe mostrar `"ready":true`. Después, crear una sala privada en un equipo y entrar desde otro. Si `status` responde pero no se puede entrar en Online, faltan las líneas de WebSocket.

Variables opcionales, con su valor por defecto: `IGNITE_GUESTS` (`true`), `IGNITE_TURN_TIMEOUT` (180 s), `IGNITE_LOBBY_TIMEOUT` (600 s), `IGNITE_RECONNECT_TIMEOUT` (90 s), `IGNITE_SESSION_TTL` (7200 s), `IGNITE_MAX_ROOMS` (2), `IGNITE_MAX_CONNECTIONS` (12) e `IGNITE_MAX_PER_ADDRESS` (8). Los topes de salas y conexiones coinciden con los valores por defecto. `PORT`, `BASE_PATH` y `DATA_DIR` los pone la plataforma.

## 2. Build ordinario

```sh
pnpm install --frozen-lockfile
pnpm build
```

Genera `dist/` para desarrollo. Para obtener la entrega completa en `.ignite/release/` y comprobarla:

```sh
pnpm test:online
pnpm release:verify
```

Ninguna de estas órdenes publica ni modifica la rama de entrega.

> El repositorio conserva un flujo anterior llamado `Deploy`, apagado. **No activar `DEPLOY_ENABLED`**: subiría solo la web estática por otra vía, sin Online.

## 3. Generar una entrega

*Actions → Release branch → Run workflow* sobre `main`. El flujo compila, prueba el servicio, comprueba el manifiesto y añade un commit a `pocket-chaos-release`. También crea una etiqueta `pocket-chaos-release-<commit>` para poder volver a esa versión. No sobrescribe el historial de la rama.

Para prepararla sin GitHub Actions, desde un checkout limpio:

```sh
pnpm install --frozen-lockfile
pnpm test:online
git fetch origin pocket-chaos-release
node scripts/online/publish.mjs
git push origin pocket-chaos-release
```

`publish.mjs` solo crea el commit local. La publicación es el `git push`.

## 4. Actualizar el servicio

En el panel, pulsar **Sincronizar** con la web en marcha. La plataforma reconstruye la imagen y sustituye el contenedor.

> Si la web está **parada**, sincronizar no reconstruye nada y **Iniciar** arranca la versión anterior. En ese caso hay que pulsar **Reconstruir**.

- Durante la construcción y el arranque la web no responde. En el ensayo fueron unos segundos. En la Raspberry Pi puede tardar más.
- Las partidas en curso continúan. Los jugadores ven «Reconectando…» y vuelven solos si dejan la pestaña abierta. Tienen 90 segundos desde que el servicio arranca.
- Las salas que aún no habían empezado y la cola de emparejamiento se pierden.
- La web y el servicio se actualizan juntos. Nunca hay que publicar archivos por separado.

Cambiar una variable en el panel también recrea el contenedor.

Cada actualización deja en el servidor la imagen anterior sin etiqueta. Se pueden borrar de vez en cuando con `docker image prune`.

## 5. Migración de datos

El servicio migra la base al arrancar. Si el esquema cambia, antes guarda una copia `schema-<versión>-<fecha>.sqlite` en `/data/online/backups/`. Si la migración falla, la web sigue publicada con CPU y local, Online queda en mantenimiento y los datos originales no se tocan.

## 6. Volver atrás

En la configuración de GitHub del panel, cambiar la rama por la etiqueta de la versión buena, por ejemplo `pocket-chaos-release-26a4bd0cd99f`, y pulsar **Sincronizar**. Funciona también si la versión nueva no llegaba a arrancar. Si la web estaba parada, pulsar **Reconstruir**. Los datos se conservan.

Si la versión retirada había cambiado el esquema, hay que restaurar además la copia previa. Ver [ROLLBACK](ROLLBACK.md).
