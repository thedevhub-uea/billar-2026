# 🔀 Flujo de trabajo: ramas, revisiones y CI

## Día a día

```bash
git switch main && git pull
git switch -c grupo-1/colisiones-bandas     # grupo-N/descripcion-corta
# ... trabajas, haces commits pequeños ...
pnpm check                                  # lint + tipos + tests, igual que CI
git push -u origin grupo-1/colisiones-bandas
```

Después abre un **Pull Request** hacia `main` en GitHub. La plantilla trae una checklist. Pide revisión a **alguien de otro grupo**.

- PR pequeños: menos de 400 líneas, como orientación (RNF-17).
- Mensajes de commit en inglés y en imperativo: `Add cushion restitution`, `Fix streak reset on foul`.
- Antes de fusionar, actualiza tu rama con `main` si GitHub lo pide.

## Qué comprueba CI (`.github/workflows/ci.yml`)

| Job | Qué hace |
|---|---|
| `frontend` | `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, tests con cobertura y `pnpm build` |
| `backend` | migraciones pendientes y `python manage.py test` |
| `secrets` | Gitleaks busca claves o contraseñas subidas por error |

Si CI falla, el PR no se puede fusionar. Abre el job en rojo en la pestaña **Checks** para ver qué ha fallado. `pnpm lint:fix` y `pnpm format` arreglan casi todo el estilo solos.

## Proteger `main` (lo hace una vez quien administra el repositorio)

GitHub no permite configurarlo desde un fichero, así que hay que hacerlo en la web:

1. **Settings → Branches → Add branch ruleset** (o *Add rule*), rama `main`.
2. Marca **Require a pull request before merging**, con **1 aprobación**.
3. Marca **Require status checks to pass** y añade `frontend`, `backend` y `secrets`. (Aparecen en la lista después de que CI se haya ejecutado una vez.)
4. Marca **Require branches to be up to date before merging**.
5. Marca **Block force pushes** y desmarca *Allow bypass* para que la regla valga también para administradores.

Con esto se cumple: *nada entra en `main` sin revisión ni con tests rotos*.

## Normas que no se negocian

- Nada entra en `main` sin la revisión de alguien de otro grupo.
- No se sube código con tests rotos ni con errores de lint.
- Código, comentarios y mensajes de consola en inglés. Los textos del jugador van por el sistema de localización.
- Los tipos y eventos de `shared/` solo se cambian avisando a todos los grupos.
- Ningún recurso sin origen y licencia registrados.
- Ningún servicio de pago obligatorio.
