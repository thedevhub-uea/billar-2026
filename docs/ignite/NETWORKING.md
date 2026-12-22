# Red / Networking

## 2026-12-21 · [Pocket Chaos · Entrega web y servicio](programs/pocket-chaos-production-readiness/INTEGRATION_CONTRACT.md)

ES · El cliente usa el mismo origen y ruta relativa. El laboratorio mantiene su transporte anterior.

EN · The web client uses a same-origin relative path. The lab retains the earlier transport.

### Histórico / Historical

## 2026-12-20 · [Nexus · alpha.3](programs/rendering-multiplayer-performance/ARCHITECTURE.md)

ES · `Session` y `Authority` implementan la ruta v1 de Nexus con predicción, reconciliación y reconexión. Replica e InputLink se conservan para los consumidores anteriores.

EN · Nexus uses Session and Authority for v1 prediction, reconciliation and reconnect. Replica and InputLink remain available to earlier consumers.

ES · Replica(id) acepta instantáneas JSON pequeñas con tick, id y posición de tres números. Rechaza muestras antiguas y acota la interpolación. InputLink envía dos ejes por WebSocket, limita cola y emite snapshots y disconnected. Solo se permite ws local o wss. El servidor debe validar identidad, acciones y frecuencia.

EN · For local games omit the transport. For cooperative play interpolate delayed snapshots. For competitive games keep state and validation on an authoritative server. WebRTC requires signaling, WebTransport needs server and browser support. Use the separate v1 path above for the online demo and its authority tests.

[API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
