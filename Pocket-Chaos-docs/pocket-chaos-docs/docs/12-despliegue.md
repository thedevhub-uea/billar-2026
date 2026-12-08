# Despliegue y operación

## Objetivo
Todo ejecutable en local, sin pago obligatorio. El servidor existente del club puede alojar build estático y API/BD para persistencia central. No se ha comprobado su configuración, permisos ni capacidad. Coste adicional objetivo 0 €, condicionado a infraestructura y dominio existentes; hardware, electricidad y tiempo no son gratis.

## Entorno local previsto
Node.js y gestor de paquetes con lockfile; Python y entorno virtual; PostgreSQL local (o SQLite como perfil de desarrollo simplificado); build frontend y API local. Proponer `.env.example`, scripts de arranque y migraciones, fixtures de desarrollo. Comandos definitivos se escribirán cuando exista código; no afirmar que scripts funcionen hoy. Modo invitado solo necesita frontend servido por localhost; no usar `file://` por módulos/Workers. PWA offline tras precarga de todos los assets requeridos; sin CDN en runtime. Instalación inicial de dependencias requiere disponer de paquetes, normalmente conexión.

## Servidor del club
Nginx sirve `dist/` y enruta `/api/` a Gunicorn/Django; PostgreSQL en localhost o socket privado. HTTPS con certificado gratuito (Let's Encrypt) y DNS/subdominio del club si existe autorización. Subdominio candidato `pocketchaos.thedevhub.santiagof.dev`, no verificado. Usuario de sistema y BD exclusivos, firewall, DEBUG=False, secretos fuera de Git, cookies seguras y CSRF. Configurar tamaño de peticiones, logs rotados y límites de recursos para no perjudicar otros proyectos del club. No exponer PostgreSQL a Internet. CI de GitHub con pruebas, despliegue autorizado y rollback de build/migraciones según procedimiento.

## Operación
Backups de PostgreSQL con pg_dump y copia fuera del disco del servicio si infraestructura existente lo permite; probar restauración. Retención y frecuencia por acordar. Controlar espacio, CPU/RAM, latencia, errores y expiración TLS; mantener dependencias actualizadas. No asumir escalabilidad ilimitada. Si servidor cae, invitado y guardado local siguen funcionando con recursos cacheados; sincronización vuelve al recuperar conexión. Evitar pérdida de progreso por eliminación de datos del navegador ofreciendo exportación.

## Privacidad y seguridad
Recoger mínimo de datos, no registrar credenciales ni datos innecesarios, establecer política de privacidad, eliminación de cuenta y responsables antes de lanzamiento público. Revisar requisitos aplicables con el club; este documento no sustituye revisión legal. Evitar gastos de terceros, pagos in-game y servicios obligatorios. Si se incorporan rankings, medir carga de verificación y separar resultados no verificados.
