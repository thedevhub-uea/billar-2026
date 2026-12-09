# 🗄️ Backend (Django): cuentas y sincronización

Servidor opcional: el juego funciona entero sin él (decisión D-10). Sirve para tener cuenta, sincronizar el progreso entre ordenadores y guardar las Fichas permanentes.

## Arrancarlo en local

Necesitas Python 3.12 o superior.

```bash
cd backend
python -m venv .venv
# Windows:      .venv\Scripts\activate
# macOS/Linux:  source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # en Windows: copy .env.example .env
python manage.py migrate
python manage.py createsuperuser   # opcional, para entrar en /admin
python manage.py runserver
```

Con `pnpm dev` en otra terminal, el juego en `http://localhost:5173` ya habla con la API: Vite redirige `/api` a `http://127.0.0.1:8000`.

Tests: `python manage.py test`

## API (`/api/v1/`)

Autenticación por **cookie de sesión**. Toda petición que cambia datos lleva la cabecera `X-CSRFToken` con el valor de la cookie `csrftoken` (la pone `GET auth/csrf`). El cliente ya lo hace en `src/api/api-client.ts`.

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| GET | `auth/csrf` | | pone la cookie `csrftoken` |
| POST | `auth/register` | `{username, password, email?}` | perfil (201) · 400 contraseña débil · 409 usuario repetido |
| POST | `auth/login` | `{username, password}` | perfil |
| POST | `auth/logout` | | `{ok}` |
| GET | `auth/me` | | `{user: perfil o null}` (siempre 200) |
| GET | `profile` | | `{username, email, chips, dateJoined}` · 401 sin sesión |
| POST | `profile/delete` | `{password}` | borra la cuenta y todos sus datos |
| GET | `sync` | | `{revision, envelope, updatedAt}` |
| PUT | `sync` | `{baseRevision, envelope}` | guarda si `baseRevision` coincide; si no, **409** con la copia del servidor |
| POST | `runs` | `{seed, engineVersion}` | `{id}` |
| POST | `runs/{id}/finish` | `{roundsReached, shotLog?}` | `{chipsEarned, chips}` |
| GET | `health` | | `{status: "ok"}` |

## Reglas de seguridad (RNF-12, RNF-15)

- El saldo de Fichas es siempre la **suma del ledger** (`LedgerEntry`). El servidor ignora cualquier saldo que mande el cliente y decide él cuántas Fichas vale una run.
- Una run solo se puede cerrar una vez y no puede terminar más rápido de lo posible (15 s por ronda como mínimo).
- Solo se guarda usuario, email opcional y progreso. Borrar la cuenta elimina todo.
- Ninguna clave en el repositorio: `.env` está en `.gitignore` y CI pasa un escáner de secretos.
