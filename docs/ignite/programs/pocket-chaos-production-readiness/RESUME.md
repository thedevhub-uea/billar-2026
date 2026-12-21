# Continuación de la entrega

Trabajar en codex/ignite-rendering-multiplayer-performance y en el [PR 36](https://github.com/thedevhub-uea/billar-2026/pull/36). Mantener borrador, sin solicitudes de revisión, sin fusión ni publicación. Leer AGENTS.md y CONTRIBUTING.md antes de editar. Verificar `git status -sb`, `git log -5`, `gh pr view 36` y `gh pr checks 36`.

El programa vigente es el de [108 fases](PLAN.md). La separación en tres modalidades sustituye el cuarto botón de red del programa anterior. No recuperar los flujos de alojamiento personal. [Cambios](PROGRESS.md) y [contrato](INTEGRATION_CONTRACT.md).

Para reproducir el recorrido en Windows con Node 24.14.0, pnpm 10.0.0, Python 3, OpenSSL 3 y Firefox de Playwright instalado, ejecutar `pnpm install --frozen-lockfile` y `pnpm release:check`. El servidor queda detenido tras la prueba. Para inspección interactiva temporal usar `pnpm multiplayer:local` y cerrar con Ctrl+C. El perfil de desarrollo está limitado a loopback. Nunca copiar sus datos al paquete.

Revisar [matriz](TEST_MATRIX.md), [mediciones](BENCHMARKS.md) e [informe](FINAL_REPORT.md) antes de repetir campañas. Solo el operador puede validar los requisitos de destino, la confianza de cuentas y las dos máquinas reales. La siguiente etapa externa consiste en contrastar el contrato y preparar la prueba controlada de [DEPLOYMENT](DEPLOYMENT.md). No modificar la plataforma ni solicitar revisión hasta recibir autorización independiente.
