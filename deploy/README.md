# 🚀 Publicación en el servidor del club

> **Guía vigente para jugar online** · [Publicación de Pocket Chaos](../docs/ignite/programs/pocket-chaos-production-readiness/DEPLOYMENT.md). El proceso de partidas, la identidad y el volumen persistente requieren una integración adicional. Los pasos de esta página corresponden a la web estática y la API de Django históricas. No activan el servicio de partidas.

El juego son ficheros estáticos (la carpeta `dist/`) servidos por **nginx**, más la API de Django detrás de **gunicorn**. Todo es software libre y gratuito.

```text
navegador ──HTTPS──> nginx ──/──────────> /srv/pocketchaos/web      (juego, PWA)
                          └──/api, /admin> gunicorn 127.0.0.1:8001 (Django)
```

## Preparación del servidor (una sola vez)

Necesitas acceso con `sudo`. Sustituye `pocketchaos.club.example` por el subdominio real (pendiente de confirmar con el promotor, ver `docs/06-decisiones.md`).

```bash
# 1. Paquetes
sudo apt install nginx python3-venv sqlite3 certbot python3-certbot-nginx rsync

# 2. Usuario y carpetas
sudo useradd --system --create-home --shell /bin/bash pocketchaos
sudo mkdir -p /srv/pocketchaos/{web,backend,backups}
sudo chown -R pocketchaos:pocketchaos /srv/pocketchaos

# 3. Configuración de Django: crea /srv/pocketchaos/backend/.env
#    a partir de backend/.env.example con DJANGO_DEBUG=false, un DJANGO_SECRET_KEY nuevo:
python3 -c "import secrets; print(secrets.token_urlsafe(50))"
#    DJANGO_ALLOWED_HOSTS=pocketchaos.club.example
#    DJANGO_CSRF_TRUSTED_ORIGINS=https://pocketchaos.club.example

# 4. Servicio de la API
sudo cp deploy/pocketchaos-api.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable pocketchaos-api
# Permite al usuario del despliegue reiniciar SOLO este servicio:
echo 'pocketchaos ALL=(root) NOPASSWD: /usr/bin/systemctl restart pocketchaos-api' \
  | sudo tee /etc/sudoers.d/pocketchaos

# 5. nginx + HTTPS
sudo cp deploy/nginx.conf /etc/nginx/sites-available/pocketchaos
sudo ln -s /etc/nginx/sites-available/pocketchaos /etc/nginx/sites-enabled/
#    añade la línea limit_req_zone que se indica al final de nginx.conf
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d pocketchaos.club.example

# 6. Copias de seguridad diarias a las 4:00
sudo -u pocketchaos crontab -e
#   0 4 * * * /srv/pocketchaos/backup.sh /srv/pocketchaos
sudo cp deploy/backup.sh deploy/rollback.sh /srv/pocketchaos/
```

Los logs de la API van a `journalctl -u pocketchaos-api` (journald los rota solo) y los de nginx a `/var/log/nginx/`, que rota `logrotate`.

## Despliegue automático desde GitHub

`.github/workflows/deploy.yml` publica cada vez que CI pasa en `main`. Está **desactivado** hasta que configures el repositorio (Settings → Secrets and variables → Actions):

| Tipo | Nombre | Valor |
|---|---|---|
| Variable | `DEPLOY_ENABLED` | `true` |
| Variable | `PUBLIC_URL` | `https://pocketchaos.club.example` |
| Secret | `DEPLOY_HOST` | IP o nombre del servidor |
| Secret | `DEPLOY_USER` | `pocketchaos` |
| Secret | `DEPLOY_PATH` | `/srv/pocketchaos` |
| Secret | `DEPLOY_SSH_KEY` | clave privada ed25519 creada solo para esto |
| Secret | `DEPLOY_KNOWN_HOSTS` | salida de `ssh-keyscan <servidor>` |

Crea la clave con `ssh-keygen -t ed25519 -f deploy_key -N ""`, pon `deploy_key.pub` en `/home/pocketchaos/.ssh/authorized_keys` del servidor y el contenido de `deploy_key` en el secret. **Borra el fichero `deploy_key` de tu ordenador después.**

También se puede lanzar a mano: pestaña Actions → Deploy → Run workflow.

## Si algo sale mal

- **Volver a la versión anterior del juego:** `bash /srv/pocketchaos/rollback.sh /srv/pocketchaos`
- **La API no arranca:** `journalctl -u pocketchaos-api -n 100`
- **Restaurar la base de datos:** para el servicio, descomprime la copia (`gunzip`) sobre `backend/db.sqlite3` y arráncalo. Prueba una restauración al menos una vez por trimestre en otra máquina.

## PWA

El build genera `manifest.webmanifest` y `sw.js`. Al abrir el juego por HTTPS, Chrome y Edge muestran el botón **Instalar** en la barra de direcciones. Después de la primera carga funciona sin conexión (RNF-11). Las nuevas versiones se instalan solas al recargar.
