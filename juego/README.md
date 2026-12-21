# Pocket Chaos 2D

Billar roguelike en pixel art, con tienda y bar. Es un juego independiente de la versión 3D (IGNITE) del repositorio.

*EN: standalone 2D pixel-art roguelike pool game, separate from the 3D version. Open `publicado/Jugar.html` to play.*

## Jugar

- **Sin instalar nada:** abre `publicado/Jugar.html` en el navegador.
- **Aplicación de Windows:** abre `publicado/Pocket Chaos.exe` (necesita WebView2 Runtime).
- **Con detección de ratón en el navegador:** ejecuta `Jugar.cmd` (necesita Node.js).

## Carpetas

| Carpeta | Contenido |
|---|---|
| `src/` | Código del juego: `game.js` (mesa y física), `shop.js` (tienda y bar), `whisky.js` e `index.html` |
| `arte/` | Dibujos editables en Krita (`.ora`), por zonas. Lee `arte/LEEME.txt` |
| `herramientas/` | `portable.cjs` genera `Jugar.html`; `raton.cjs` es el servidor local |
| `windows/` | Código de la aplicación, script de compilación y WebView2 con su licencia |
| `tests/` | Pruebas del juego |
| `publicado/` | Archivos generados. No los edites a mano |

## Modificar

Desde esta carpeta, con Node.js 22.2 o posterior:

```sh
node tests/test.cjs              # pruebas
node herramientas/portable.cjs   # regenera publicado/Jugar.html
```

`Actualizar arte.cmd` regenera también el `.exe` y lo abre (solo Windows).

La procedencia está en [PROCEDENCIA.md](PROCEDENCIA.md).
