# Red / Networking

ES · Replica(id) acepta instantáneas JSON pequeñas con tick, id y posición de tres números. Rechaza muestras antiguas y acota la interpolación. InputLink envía dos ejes por WebSocket, limita cola y emite snapshots y disconnected. Solo se permite ws local o wss. El servidor debe validar identidad, acciones y frecuencia.

EN · For local games omit the transport. For cooperative play interpolate delayed snapshots. For competitive games keep state and validation on an authoritative server. WebRTC requires signaling, WebTransport needs server and browser support. Only packet validation and interpolation have automated coverage. No online demo, prediction or reconciliation.

[API](API_REFERENCE.md) · [Pruebas / Tests](TESTING.md)
