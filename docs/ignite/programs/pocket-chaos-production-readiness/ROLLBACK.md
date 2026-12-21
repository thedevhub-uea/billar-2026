# Copias y reversión

1. Conservar la versión previa completa, su manifiesto de procedencia conocida y configuración asociada. Drenar y detener según [operación](OPERATIONS.md). Asegurarse de que el volumen no tiene otro escritor. Ejecutar desde el directorio que contiene service/ con las variables de esa versión.
2. En un volumen de copias privado, establecer una ruta de destino nueva. El ejemplo usa una carpeta privada ya preparada fuera de las dos entregas. Sustituirla por la ruta aprobada y no reutilizar nombres.

```sh
node service/main.mjs verify
node service/main.mjs backup ../backups/pre-update.sqlite
```

3. Proteger la copia en reposo, restringir lectores y comprobar su integridad al restaurar. Custodiar por separado la clave original y su versión. No mezclar una base con una clave recién generada. Para rotar la clave pública de cuentas, coordinar cambio de emisor y verificador durante drenaje. La rotación de la clave maestra requiere migración de identificadores y checkpoints y una ventana planificada.
4. Si falla la nueva versión, suspender admisión y guardar el estado fallido por separado. Conmutar a la web, binarios y configuración previos compatibles. Restaurar **en un directorio vacío** el fichero elegido bajo el nombre matches.sqlite y apuntar IGNITE_DATA al destino nuevo. Recuperar la clave correcta. Ejecutar verify con el binario correspondiente antes de start. No intentar rebajar el esquema SQL en sitio.
5. Validar las dos sondas, el acceso, historial, clasificación, partida y funcionamiento sin servidor. Reabrir admisión solo con versión compatible. Si se aceptaron escrituras tras la copia, revisar la diferencia y reconciliarla antes de cambiar la fuente oficial. No aplicar dos veces los deltas de Elo.

`pnpm test:publication` ejerce el drenaje, recuperación de copia en un directorio nuevo, reinicio y comprobación de resultados. El ensayo usa la misma versión compatible. La migración de v1 se prueba con una base sintética. Una reversión entre dos versiones reales publicadas aún debe ensayarse con el operador. La [API de SQLite de Node](https://nodejs.org/docs/latest-v24.x/api/sqlite.html) se consume con una versión de runtime fijada.
