# Publicar en The Dev Hub Cloud

The Dev Hub Cloud descarga un commit, lo compila en un contenedor sin red ni secretos y publica el resultado cuando alguien con permiso lo aprueba. Este repositorio solo describe lo que necesita en [`ignite.project.json`](../ignite.project.json).

| Apartado | Valor | Motivo |
| --- | --- | --- |
| `build` | `pnpm build:release` → `.ignite/release` | La misma entrega verificada que usa la imagen de Docker |
| `web.root` | `web` | Lo único público. `service/` y el manifiesto de la entrega se quedan en el servidor |
| `services` | `node service/main.mjs serve`, 256 MB y media CPU | Un proceso con las partidas en `$DATA_DIR`. Al actualizar se para el anterior antes de arrancar el nuevo |
| `routes` | `/online` con WebSocket | El resto lo sirve Nginx sin pasar por el proceso |
| `capabilities` | `blob-workers`, `fullscreen`, `gamepad` | La física y la CPU usan workers. La página corre con `sandbox` y un origen opaco |
| `gaming.identity` | `true` | Cuentas de jugador |

## Valores que se ponen en el panel

- `IGNITE_ORIGIN`: el origen `https` de la web del club, sin ruta.
- `IGNITE_STORAGE_KEY`: secreto de 32 bytes en hexadecimal. Si se pierde, no se pueden leer las partidas guardadas.

## Cuentas

1. El menú online muestra **Usar cuenta del club** si la plataforma ofrece cuentas. Fuera de ella solo se puede jugar como invitado.
2. El juego enseña un código y un enlace. El jugador da permiso en una página del club, donde ve ese mismo código. El juego nunca recibe su contraseña.
3. El juego guarda en la pestaña un pase que solo sirve aquí.
4. Cada conexión gasta un pase de un solo uso. La plataforma lo cambia por la cabecera `X-Game-Identity`, firmada para este juego y válida 45 segundos.
5. El servicio comprueba la firma con la clave pública que la plataforma deja en `DEVHUB_GAMING_PUBLIC_KEY`. No hay que copiar claves.

El identificador del jugador es distinto en cada juego y no permite saber qué miembro del club es. El nivel, la clasificación y el historial siguen en la base de datos del juego.

## Qué se conserva

La plataforma aísla cada proyecto en un origen opaco, así que el navegador no le deja `localStorage`, `IndexedDB` ni cookies. Es lo que impide que un juego lea los datos de otro o de la web del club, y no se relaja. El juego usa lo que queda:

| | Sin cuenta | Con cuenta del club |
| --- | --- | --- |
| Gráficos, sonido, accesibilidad, idioma y modo | En la pestaña. Sobreviven a una recarga | En la cuenta |
| Progreso de las runs, partida contra la CPU y duelo local a medias | En la pestaña | En la cuenta |
| Taco, bolas y mesa libre | En la pestaña | En la cuenta |
| Partida online a medias | En el servicio. Se vuelve a ella desde la misma pestaña | Igual |
| Historial, estadísticas y clasificación online | En el servicio, 90 días. Un invitado los pierde al cerrar la pestaña | En el servicio, con la cuenta |

- El menú dice siempre dónde está el progreso y ofrece guardarlo en la cuenta.
- La copia de la cuenta es la partida guardada 1 de Gaming: unos pocos ajustes y partidas en JSON, con versión. Se sube ocho segundos después del último cambio y al ocultar la página.
- Si otro dispositivo ha guardado antes, no se pisa: el jugador elige cuál conserva.
- La calidad gráfica no pasa de un ordenador a un móvil ni al revés.
- Al salir de la cuenta se borra la copia de la página, pero solo si ya está a salvo.
- Un invitado del portal también tiene copia. Solo la recupera desde ese navegador, y el menú lo avisa.

Fuera de la plataforma el juego sigue usando `localStorage`.

## Comprobar el aspecto

`pnpm test:visual` abre el juego con la política de la plataforma en Chromium, Firefox y WebKit, recorre las pantallas en 21 tamaños y falla si algo se corta, se solapa, queda ilegible o se sale de su sitio. `pnpm test:progress` comprueba lo que se conserva. Con `--url=` se revisa una versión ya publicada:

```sh
node scripts/visual/run.mjs --parts=menus --url=https://ejemplo.org/proyectos/2026-2027/billar/web/
```

Windows y macOS traen Impact; iPad, Android y Linux no. `--display=Arial` enseña el juego como se ve en ellos.

WebKit en Playwright no es Safari: comparte motor, no el sistema. Antes de dar por buena una entrega conviene mirarla en un Mac.

## Dejar de guardar `dist/`

The Dev Hub Cloud no usa `dist/`. La página actual del club sí: se sirve desde esa carpeta de `main`. Por eso se retira **después** de cambiar la publicación a Cloud:

```sh
git rm -r dist
```

En `.gitignore` se borra la línea `!/dist/`, y con ella [compiled-dist.md](compiled-dist.md) deja de tener sentido. Está comprobado que el juego se publica desde un commit sin `dist/`.
