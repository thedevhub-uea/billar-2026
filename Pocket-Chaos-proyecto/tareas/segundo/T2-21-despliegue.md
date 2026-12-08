# T2-21 · Despliegue en el servidor del club

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H8 |
| Tamaño | M |
| Depende de | T2-18 |
| Requisitos | RNF-12, RNF-13, RNF-16, RNF-18 |
| Asignado a | Persona con acceso autorizado al servidor |
| Revisor | Responsable del servidor del club |

## Paso previo obligatorio
Inventario del servidor (CPU, RAM, disco, SO, Python, PostgreSQL y otros servicios del club) y **autorización por escrito** del responsable. Sin eso no se despliega nada.

## Entregables
- Nginx sirve `dist/` y redirige `/api/` a Gunicorn. HTTPS con Let's Encrypt en el subdominio que se autorice.
- Usuario de sistema y base de datos exclusivos, `DEBUG=False`, secretos fuera de Git, firewall, PostgreSQL sin exponer a Internet.
- Unidad systemd con límites de memoria y CPU, y logs rotados.
- Copia de seguridad diaria con `pg_dump` y **prueba de restauración** documentada.
- Workflow de despliegue manual (aprobación) con *rollback* del build y de las migraciones.
- Manifiesto de licencias de las dependencias (generado) y de los assets (de T1-12).

## Criterios de aceptación
- [ ] La guía `docs/despliegue.md` la puede seguir otra persona.
- [ ] Se ha restaurado una copia de seguridad en una máquina limpia.
