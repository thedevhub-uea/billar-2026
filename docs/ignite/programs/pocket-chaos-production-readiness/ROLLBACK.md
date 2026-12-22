# Copias y reversión

## Copias automáticas

El servicio copia la base al arrancar por primera vez y cada 24 horas. También al reiniciarse, si la última copia tiene más de una hora. Cada copia se verifica antes de sustituir a la más antigua. Se conservan siete en `/data/online/backups/`.

Están en el **mismo volumen** que los datos. Protegen de un error de la aplicación, no de la pérdida del disco. Para eso hay que sacarlas del servidor de forma periódica. El nombre del contenedor se ve con `docker ps`. El volumen se llama igual, con el sufijo `-data`.

```sh
WEB=<contenedor de la web>
docker cp "$WEB:/data/online/backups" ./copias-billar
```

Guardar la clave `IGNITE_STORAGE_KEY` en otro sitio. Una copia no se puede abrir sin su clave.

## Copia inmediata

```sh
docker kill --signal USR2 "$WEB"
```

Crea una copia y deja de admitir partidas nuevas. Las que están en curso terminan con normalidad. Para volver a admitir, reiniciar desde el panel.

## Restaurar una copia

1. Listar las copias y elegir una:

   ```sh
   docker exec "$WEB" ls -l /data/online/backups
   ```

2. **Parar** la web desde el panel. La restauración se niega a trabajar con el servicio en marcha.
3. Preparar un archivo `restaurar.env` legible solo por el administrador, con los mismos valores que el panel:

   ```sh
   IGNITE_ORIGIN=https://thedevhub.santiagof.dev
   IGNITE_STORAGE_KEY=<clave>
   DATA_DIR=/data
   ```

4. Restaurar:

   ```sh
   docker run --rm --network none --read-only --user 10001:10001 \
     --volume "$WEB-data:/data" --env-file restaurar.env "$WEB:latest" \
     node service/main.mjs restore /data/online/backups/<archivo>
   ```

   Debe responder `{"ok":true,…}`. Comprueba clave, esquema, integridad y partidas guardadas sobre un duplicado antes de tocar los datos. La base sustituida se conserva junto a la nueva con el sufijo `.replaced-<fecha>`.

5. Borrar `restaurar.env` e **iniciar** la web desde el panel.

Después de restaurar, los jugadores conectados tienen que volver a entrar. Los invitados reciben una identidad nueva y su historial anterior queda sin dueño visible. Los resultados posteriores a la copia se pierden.

## Volver a una versión anterior

Seguir [Volver atrás](DEPLOYMENT.md#6-volver-atrás). Una versión antigua rechaza una base con un esquema más nuevo. En ese caso:

1. Con la web en marcha, cambiar a la etiqueta anterior y sincronizar. Arranca con CPU y local, y Online queda en mantenimiento.
2. Parar la web.
3. Restaurar la copia `schema-<versión>-<fecha>.sqlite` creada antes de la migración. La imagen `latest` ya es la de la versión antigua.
4. Iniciar la web.

Los esquemas 1 y 2 son anteriores a la primera publicación en la plataforma. La primera versión publicable ya usa el 3.

## Qué se ha comprobado

El [ensayo](data/rehearsal.json) cubre, con el código real de la plataforma, una copia y su restauración, una actualización con partida en curso, una entrega dañada que no arranca y la vuelta a la etiqueta anterior con los datos intactos. La migración desde los esquemas 1 y 2 se prueba en `pnpm test:online`. No se ha ensayado una reversión entre dos versiones públicas, porque todavía no existe ninguna.
