# Capacidades necesarias

| Capacidad | Evidencia y estado |
| --- | --- |
| Generar una web estática con el gestor y lockfile del proyecto | CONFIRMED en el checkout local |
| Entrega de archivos mediante el flujo existente | INFERRED por el build estático y la configuración del proyecto |
| Ejecutar workers de Node en el servidor solo con archivos web | INCOMPATIBLE. Requiere un proceso persistente |
| HTTPS, ruta de proxy con Upgrade WSS, confianza TLS y CSP | UNKNOWN en operación |
| Node 24, proceso reiniciable o contenedor, dos workers, CPU y RAM | UNKNOWN en operación |
| Inyección de variables, custodia de secretos, identidad por afirmación firmada | UNKNOWN en operación |
| Volumen local persistente, escritura transaccional, backup, migraciones y rollback | UNKNOWN en operación |
| Readiness, observabilidad, gestión de versiones y drenaje | UNKNOWN en operación |

Validar cada capacidad externa con el operador responsable. No se presupone que una configuración de repositorio confirme el servicio real.
