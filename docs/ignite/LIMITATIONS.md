# Límites / Limits

## 2026-12-21 · [Pocket Chaos · Entrega web y servicio](programs/pocket-chaos-production-readiness/LIMITATIONS.md)

ES · Un proceso por volumen. Identidad, admisión y recuperación requieren validación en destino. WebKit automatizado no cubre Safari físico.

EN · One process per volume. Identity, admission and recovery need validation on target hardware. Automated WebKit does not cover physical Safari.

### Histórico / Historical

## 2026-12-20 · [Pocket Chaos · alpha.4](programs/pocket-chaos-multiplayer-stability/LIMITATIONS.md)

ES · La modalidad online necesita acceso privado autorizado y TLS. Solo se ensayó la red en loopback. A 256 clientes sintéticos el proceso servidor aún excedió el presupuesto. La oclusión permanece experimental.

EN · Online requires approved private connectivity and TLS. Network testing used loopback. At 256 synthetic clients the dedicated process still exceeded budget. Occlusion remains experimental.

## 2026-12-20 · [Nexus · alpha.3](programs/rendering-multiplayer-performance/LIMITATIONS.md)

ES · Solo servidor local experimental. Persisten picos urbanos, variación GPU y crecimiento de consumidores. Las restricciones de red previas describen Replica.

EN · Experimental loopback only. Urban spikes, GPU variance and consumer growth remain. Earlier network limitations apply to Replica.

## 18-12-2026 · Candidato unificado / Unified candidate

- **Integración** · IG-36 requiere revisión de otro grupo y CODEOWNERS. La aprobación debe cubrir el último SHA. No se identificó una regresión bloqueante en la reconstrucción. / Independent approval is an integration gate. Identity edits preserved every Git tree.
- **Riesgos medidos** · Cinco ventanas bajo 60 FPS en la hora de City y P95 macro sensible al orden. Se mantiene el seguimiento de ambos. / The sustained slowdown and inconsistent macro tails remain open. Refresh-capped frames do not guarantee display latency.
- **Externo** · M2 de 16 GB, M5 Pro de 48 GB y Safari real siguen NOT_TESTED. Los diez commits del M1 quedan para un [PR independiente](integration/M1-FOLLOW-UP.md). / PC measurements cannot certify Apple hardware.
- **Mejoras futuras** · Calibración óptica y VFX, memoria, reducción de Rapier, hidráulica, Studio, red autoritativa y WebGPU completo permanecen en la [hoja de ruta](ROADMAP.md). / Advanced rendering, physics and tools remain future milestones.

ES · Esta entrega es una versión alfa parcial. El motor y el sandbox clásico comparten utilidades y repositorio. La simulación de billar no se distribuye con el paquete nuevo. No se validó equivalencia visual exhaustiva de todas las combinaciones de fibras y materiales. La ciudad genera sectores en memoria, ofrece interiores abiertos sencillos y tráfico ilustrativo. No guarda cambios por barrio. Las acciones de red no incluyen servidor. El agua no resuelve el río completo de Sierra Water.
EN · This is a partial alpha. The independent package excludes the existing billiard implementation. No exhaustive pixel or gameplay parity across all classic settings. Synchronous city generation, simple open interiors and scripted traffic do not provide persistence or full simulation LOD. Water is a closed basin. The network helpers lack an authority server. No worker pool, full editor, navmesh pipeline, cloth solver, volumetric weather, skinned character showcase, advanced post stack or full WebGPU parity. See [roadmap](ROADMAP.md).
