## Qué cambia / Changes

- ES: Optimización desde la auditoría 29b535c sobre 9412be0, adaptada a IGNITE de main 10f11dc. Bandas de textura, perfiles visuales independientes, Worker cancelable, LOD, sombras, restauración y resolución adaptativa opcional. Seis familias VFX en laboratorio.
- EN: Bounded cloth uploads, isolated visual profiles, cancellable shot worker, projected fibers, shadow reuse, context recovery, optional scaling and a lab-only effects gallery.
- Responsable y colaboradores / Owner and collaborators: Dani Fielding (identidad Git), The Dev Hub.
- IA y funciones / AI and roles: OpenAI Codex GPT-6, código, pruebas, mediciones y documentación.
- Registro y notas / Record and release notes: [registro](https://github.com/thedevhub-uea/billar-2026/blob/codex/full-optimization/docs/changes/2026-12-16-engine.md) y [notas](https://github.com/thedevhub-uea/billar-2026/blob/codex/full-optimization/RELEASE_NOTES.md).
- SemVer e incompatibilidades / SemVer and breaking changes: patch, sin cambio de contrato de guardado frente a main.
- Procedencia / External origin: none. Se conserva auditoría y procedencia de IGNITE.

## Cómo probarlo / Test steps and results

[Informe](https://github.com/thedevhub-uea/billar-2026/blob/codex/full-optimization/docs/optimization/implementation/FINAL-REPORT.md) · [Estado](https://github.com/thedevhub-uea/billar-2026/blob/codex/full-optimization/docs/optimization/implementation/STATUS.md) · [Capturas](https://github.com/thedevhub-uea/billar-2026/blob/codex/full-optimization/docs/optimization/implementation/FINAL-VISUAL-COMPARISON.md) · [Prueba cruzada](https://github.com/thedevhub-uea/billar-2026/blob/codex/full-optimization/docs/optimization/implementation/CROSS-HARDWARE-VALIDATION.md)

Ryzen 7 7730U Radeon integrada, Chrome 158, 720p. Pareja IGNITE, P95 orbital 24,9 → 18,5 ms y rotura 20,1 → 18,2 ms. Macro 33,6 → 45,3 ms en serie corta y 45,6 → 44,4 ms al ampliar e invertir el orden. Firefox Playwright, filas nativas frente a bandas 416 → 36 ms P95, mismos hashes. Clic 139,7 → 2,6 ms en una muestra, reproducción observada a 159,3 ms.

Ejecutar pnpm check, pnpm format:check, pnpm build, node docs/optimization/implementation/verify-results.mjs. 150 pruebas locales y 7 de gobernanza. Build aislada correcta con aviso de chunk grande. La prueba estática registra dos 404 de CSRF sin backend. No se publica dist.

## Riesgos y aceptación / Risks and acceptance

Mantener en borrador. Revisar la cola macro y seguimiento, primer movimiento, transiciones del tapete, memoria prolongada, CSP y PWA en entorno de prueba. Repetir en Apple Silicon, Safari, Firefox estable y GPU dedicada. Require deterministic shot equality, stable frame pacing and independent visual review before integration.

## Checklist

- [x] pnpm check y formato
- [x] Pruebas nuevas y registro bilingüe
- [x] Sin cambios propios en shared ni dependencias
- [ ] Validación gráfica y de estabilidad externa
- [ ] Revisión de propietarios y de otro grupo
