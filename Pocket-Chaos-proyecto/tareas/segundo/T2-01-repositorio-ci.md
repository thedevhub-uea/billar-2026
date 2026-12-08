# T2-01 · Repositorio, herramientas y CI

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H0 |
| Tamaño | S |
| Depende de | — |
| Bloquea | Todas las tareas |
| Requisitos | RNF-05, RNF-06, RNF-13, RNF-17 |
| Asignado a | |
| Revisor | |

## Contexto
Esta es la primera tarea del proyecto. Sin ella nadie puede empezar. Define cómo se instala, se ejecuta y se comprueba el código.

## Objetivo
Crear un monorepo con la estructura de [docs/05](../../docs/05-arquitectura-y-contratos.md), herramientas de calidad y CI en GitHub Actions.

## Entregables
- Monorepo con pnpm workspaces: `apps/web` (Vite + React + TS estricto) y `packages/shared`.
- Carpetas vacías con `README.md` para cada módulo de `apps/web/src/`.
- ESLint + Prettier. Regla `no-restricted-imports`: `physics/`, `rules/`, `scoring/`, `run/`, `abilities/` y `ai/` no pueden importar `react`, `three` ni usar DOM.
- Vitest con cobertura y Playwright con un test de humo ("la página carga").
- Workflow de CI: lint, typecheck, tests y build en cada PR. Protección de `main`: CI en verde y 1 revisión.
- Plantillas de issue y de PR, `CONTRIBUTING.md` (ramas, commits convencionales) y `.env.example`.
- Escaneo de secretos (por ejemplo, gitleaks) en CI.
- Scripts `pnpm dev`, `pnpm test`, `pnpm lint` y `pnpm build`, y el README raíz con la instalación real.

## Criterios de aceptación
- [ ] Un compañero clona el repositorio, ejecuta `pnpm install && pnpm dev` y ve una página en menos de 5 minutos siguiendo el README.
- [ ] Un PR que importa `three` dentro de `physics/` falla el lint.
- [ ] Un PR con un test roto no se puede fusionar.
- [ ] La CI tarda menos de 5 minutos.

## Consejos
- Pide a la IA el workflow base, pero revisa versiones y permisos (`permissions: contents: read`).
- No añadas aún dependencias que nadie usa (Dexie, Django…). Cada tarea añade las suyas.
