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

1. El menú online muestra **Entrar con mi cuenta** si la plataforma ofrece cuentas. Fuera de ella solo se puede jugar como invitado.
2. El juego enseña un código y un enlace. El jugador da permiso en una página del club, donde ve ese mismo código. El juego nunca recibe su contraseña.
3. El juego guarda en la pestaña un pase que solo sirve aquí.
4. Cada conexión gasta un pase de un solo uso. La plataforma lo cambia por la cabecera `X-Game-Identity`, firmada para este juego y válida 45 segundos.
5. El servicio comprueba la firma con la clave pública que la plataforma deja en `DEVHUB_GAMING_PUBLIC_KEY`. No hay que copiar claves.

El identificador del jugador es distinto en cada juego y no permite saber qué miembro del club es. El nivel, la clasificación y el historial siguen en la base de datos del juego.

## Dejar de guardar `dist/`

The Dev Hub Cloud no usa `dist/`. La página actual del club sí: se sirve desde esa carpeta de `main`. Por eso se retira **después** de cambiar la publicación a Cloud:

```sh
git rm -r dist
```

En `.gitignore` se borra la línea `!/dist/`, y con ella [compiled-dist.md](compiled-dist.md) deja de tener sentido. Está comprobado que el juego se publica desde un commit sin `dist/`.
