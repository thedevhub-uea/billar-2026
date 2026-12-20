# IGNITE Nexus · Aster

ES · Laboratorio local de renderizado, red y rendimiento del SDK privado 0.1.0-alpha.3. Estado global **PARTIAL**. La aplicación publicada y las partidas guardadas siguen separadas.

EN · Local rendering, networking and performance lab for private SDK 0.1.0-alpha.3. Overall **PARTIAL**. The production game and existing saves stay separate.

[Plan](PLAN.md) · [Registro / Log](PROGRESS.md) · [A](BASELINE.md) · [Arquitectura / Architecture](ARCHITECTURE.md) · [ADR](DECISIONS.md) · [Dependencias / Dependencies](DEPENDENCIES.md) · [Seguridad / Security](SECURITY.md) · [Riesgos / Risks](RISKS.md) · [Pruebas / Tests](TEST_MATRIX.md) · [Mediciones / Measurements](BENCHMARKS.md) · [Límites / Limits](LIMITATIONS.md) · [Continuar / Resume](RESUME.md) · [Informe / Report](FINAL_REPORT.md)

## Inicio / Start

```sh
pnpm install --frozen-lockfile
pnpm nexus
```

ES · Con Node 24 y pnpm 10.0.0 abre http://127.0.0.1:4198/nexus.html. Para volver a iniciar sin compilar usa `node scripts/ignite-nexus.mjs`. WASD mueve, arrastrar gira la cámara. «Recorrido» anima la cámara. «Sin efectos» omite el grafo y conserva luces y materiales. FX ajusta luces, HDR, sombra, reflejo, exposición, curva y efectos. Profiler exporta CSV y JSON. Ctrl+C detiene el proceso.

EN · Use Node 24 and pnpm 10.0.0. Open the loopback address above. Restart the built lab with `node scripts/ignite-nexus.mjs`. WASD moves. Drag to orbit. Tour animates the camera. Bypass FX skips the graph while retaining lights and materials. FX controls lighting, HDR, shadow, reflection, exposure, tone curve and effects. Profiler exports CSV and JSON. Stop with Ctrl+C.

| Query | ES | EN |
| --- | --- | --- |
| `?view=station&quality=medium&tour&lang=es` | Andén y tranvía originales | Original platform and tram |
| `?view=gallery&still` | Diez materiales con sonda local en Medium o superior | Ten surfaces with a local probe at Medium or above |
| `inside`, `night`, `volume`, `post`, `reflection`, `stress` | Valores de view para escenas y luces, hasta 32 con el control | Other view values, up to 32 lights via the slider |
| `?view=arena&room=test` | Dos pestañas independientes en la misma sala, obstáculos sólidos | Use two independent tabs in one room, move around solid barriers |
| `city`, `drive`, `obby`, `network` | Calle, coche, 16 tramos de equilibrio y telemetría | Street, car, 16 balance sections and network metrics |
| `?view=table&room=aster` | Dos plazas. Apunta en el paño, ajusta potencia y efecto, dispara por turnos. Coloca la blanca a la izquierda tras falta si procede. | Two seats. Aim on the cloth, choose power and spin, take turns. Place the cue ball on the left when required. |

ES · Abre cada pestaña desde la barra de direcciones. Duplicarla puede copiar el ticket de sesión. Tras caducar usa Desconectar y Conectar. En una mesa terminada usa otro nombre de sala. Solo letras minúsculas ASCII y cifras, 1–14 caracteres. No compartas el almacenamiento de sesión.

EN · Open tabs from the address bar. Duplicating a tab can copy its ticket. Disconnect and reconnect after expiry. Use another room after a finished match. Names accept 1–14 lowercase ASCII letters or digits. Keep session storage private.

## Consumidores independientes / Independent consumers

```sh
pnpm starters
cd .ignite/starters/visual
pnpm install
pnpm build
pnpm dev
```

ES · Sustituye visual por lighting, first, prediction, stream, profile o adaptive. El par multiplayer y server se ejecuta desde `.ignite/starters/server` con `pnpm install` y `pnpm start` en 127.0.0.1:4197. El servidor incluye el cliente compilado. Consulta [código fuente](../../../../examples/ignite) y sizes.json generado para dependencias. Si falla la resolución regenera desde la raíz y conserva vendor/sdk. Para otro puerto cambia el host y vuelve a abrir la URL local impresa.

EN · Replace visual with lighting, first, prediction, stream, profile or adaptive. For the multiplayer pair, run `pnpm install` then `pnpm start` in .ignite/starters/server at 127.0.0.1:4197. It serves the bundled multiplayer client. See the source and generated sizes.json for dependencies. Regenerate from the root and keep vendor/sdk if imports fail. If the port is busy, change the host port and use its printed local URL.
