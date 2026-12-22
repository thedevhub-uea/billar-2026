# Operación y diagnóstico

## Comprobar el servicio

| Dónde | Qué mirar |
| --- | --- |
| `…/billar/web/online/status` | `ready` en `true`. También indica versión, esquema, salas y jugadores |
| Panel, registro de la aplicación | Eventos y, cada 10 minutos, métricas agregadas sin nombres, direcciones ni credenciales |
| Dentro del servidor | `/online/healthz` y `/online/readyz` en el puerto local de la web. Desde Internet responden 404 |

| Evento | Significado |
| --- | --- |
| `online-ready` | El servicio online está disponible |
| `online-unavailable` | Falló la apertura o hubo un error de almacenamiento. Lo reintenta solo, con esperas de 5 a 60 segundos |
| `online-disabled` | Falta configuración. El motivo aparece al lado. Corregir las variables en el panel |
| `backup`, `backup-failed` | Resultado de la copia automática |

## Problemas frecuentes

| Síntoma | Causa y solución |
| --- | --- |
| La web abre pero Online dice que no está disponible | Consultar `online/status`. Si responde, falta el [reenvío de WebSocket](PLATFORM.md#cambio-imprescindible-en-nginx) o está desactivado en Cloudflare |
| `ready` es `false` al arrancar | Normal durante unos segundos. El servicio prueba el solver antes de admitir jugadores |
| `online-disabled` | `IGNITE_ORIGIN` o `IGNITE_STORAGE_KEY` ausentes o mal escritas |
| «is not the key that created this database» | La clave cambió. Recuperar la original. No borrar los datos |
| «does not match its manifest» | La entrega está incompleta o alterada. Generar otra o [volver atrás](DEPLOYMENT.md#6-volver-atrás) |
| «The database belongs to another release» | Se ha instalado una versión más antigua que los datos. Ver [ROLLBACK](ROLLBACK.md) |
| «Web no disponible» de la plataforma | El contenedor no está en marcha. Mirar su registro en el panel e iniciarlo |
| Un jugador no puede entrar y hay sitio | Más de 8 conexiones desde la misma red. Subir `IGNITE_MAX_PER_ADDRESS` hasta 12 si el club juega desde una sola conexión |
| Un jugador recarga y pierde la partida | Tiene 90 segundos y debe usar la misma pestaña, con *Online → Recuperar sala* |

## Límites de tiempo

- **Turno:** 180 segundos sin jugar pierden la partida. Se avisa en los últimos 45.
- **Sala sin empezar:** se cierra a los 10 minutos.
- **Desconexión:** la plaza se guarda 90 segundos. Si tras un reinicio no vuelve ninguno de los dos, la partida se anula sin derrota.
- **Sala:** dos horas como máximo.

## Parar y mantener

Para un mantenimiento sin cortar partidas, usar la [copia inmediata](ROLLBACK.md#copia-inmediata), esperar a que `status` muestre `"rooms":0` y parar desde el panel. Los modos CPU y local dejan de cargarse mientras la web está parada. Quien ya tenía la página abierta puede seguir jugando.

El registro del contenedor lo conserva Docker sin rotación. El servicio escribe poco a propósito. Conviene revisar su tamaño una vez al trimestre.

## Desarrollo

`pnpm multiplayer:local` sirve el cliente y el servicio en el propio equipo con datos desechables. No es una forma de publicar.
