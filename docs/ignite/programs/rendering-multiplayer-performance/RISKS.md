# Riesgos y decisiones de revisión / Review risks

| Priority | Observación / Observation | Acción y puerta de salida / Action and exit |
| --- | --- | --- |
| P0 public | Sin identidad de producción, ticket de navegador y mesa persistente compartida / no production identity, browser ticket, shared checkpoint | Solo loopback. Revisar amenazas y recuperación antes de ampliar acceso. / Loopback only. Threat and recovery review before wider access. |
| P1 | 256 aperturas simultáneas fallan, 256 escalonadas superan P99 y el tráfico crece / burst fails, staggered P99 and traffic increase | Medir servidor y clientes separados y fijar presupuesto por sala. / Split processes and enforce a room budget. |
| P1 | Ciudad con intervalos de 55,5 ms / 55.5 ms urban stalls | Correlacionar GC, subida de geometría, CPU y activación en el mismo reloj. / Correlate GC, uploads, CPU and activation on one clock. |
| P1 | Presión gráfica y advertencia X3595 de ANGLE / graphics pressure and ANGLE gradient warning | Revisar FXAA, SSR, PCF y presión de memoria en movimiento. / Inspect FXAA, SSR, PCF and memory in motion. |
| P1 | Guardado durante cierre o fallo del Worker / crash during checkpoint | Probar reinicio durante escritura y aislar por identidad antes de permitir reanudación externa. / Test interruption and require identity before external resume. |
| P2 | Siete paquetes mayores, chunks de Vite sobre 500 kB / seven larger bundles and large Vite chunks | Comparar grafo de imports por ruta. Conservar perfiles sin física. / Compare entry graphs and keep physics-free profiles. |

ES · Retirada operativa local. Detener Nexus con Ctrl+C. Usar las entradas normales de Pocket Chaos. En consumidores, desactivar FX con effects vacío, cerrar Session y llamar dispose en los recursos propios. Si hay una regresión compartida, revertir el cambio específico en una rama revisada. Sin migración de partidas ni etiquetas que retirar.

EN · Local rollback. Stop Nexus with Ctrl+C and use the standard Pocket Chaos entry. Consumers can set effects to an empty array, close Session and dispose owned resources. Revert any shared regression separately on a reviewed branch. Saves and tags require no migration.
