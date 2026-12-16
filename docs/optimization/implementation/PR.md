## Qué cambia / Changes

- ES: Optimización incremental desde la auditoría 29b535c sobre 9412be0. Referencia local y transferencias por bandas.
- EN: Incremental engine optimization from the graphics audit, local baseline and bounded cloth uploads.
- Responsable y colaboradores / Owner and collaborators: Dani Fielding (Git), The Dev Hub.
- IA y funciones / AI and roles: OpenAI Codex GPT-6, código, pruebas y documentación.
- Registro y notas / Record and release notes: docs/changes/2026-12-16-engine.md, RELEASE_NOTES.md
- SemVer e incompatibilidades / SemVer and breaking changes: patch, none.
- Riesgos y límites / Risks and limitations: Firefox estable, Safari y hardware externo sin validar. En borrador.
- Procedencia / External origin: none.

## Cómo probarlo / Test steps and results

pnpm check, pnpm format:check, pnpm build, node docs/optimization/lab/verify.mjs. Ver docs/optimization/implementation/STATUS.md. Ryzen 7 7730U Radeon, Firefox Playwright P95 de rotura 431 → 33 ms. Exigir equivalencia de física e imagen antes de integrar.

## Checklist

- [x] Pruebas nuevas / New tests
- [ ] Validación externa / External validation
- [ ] Revisión de propietarios / Owner review
