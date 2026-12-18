# Migración / Migration

ES · Versión privada 0.1.0-alpha.1. Los consumidores nuevos importan @ignite/sdk y sus subrutas declaradas. Ejecuta `pnpm build:sdk` para obtener .ignite/sdk y usa una dependencia file: en tu proyecto. Mantén una sola versión de Three. Añade el peer Rapier 0.21.0 si utilizas game o physics. No se ha publicado ningún paquete.
EN · Use the private local file dependency and explicit exports. Keep Three and its types compatible, and install the optional Rapier peer for physics or game. No package is published. Do not rely on internal relative filenames.

ES · El arranque interno del sandbox pasa de importar app a llamar a startSandbox(connect). src/adapters/ignite/sandbox.ts ya hace la migración. Los consumidores que copiasen ese archivo interno deben pasar su propia fábrica de TableFeedback. Los puertos, reglas, guardados y repeticiones del juego mantienen sus versiones. La distribución dist/ publicada sigue en la revisión anterior y debe regenerarse en el flujo de distribución del club.
EN · The internal sandbox entry now calls startSandbox(connect). The included adapter is migrated. External copies of the old internal bootstrap must call the factory, with a TableFeedback implementation if needed. No save, replay or shared contract migration. The existing portable dist remains unchanged. Rebuild through the club distribution workflow.

ES · Al estabilizar la API, marcar primero las retiradas con @deprecated, indicar sustitución y probar consumidores. Registrar cambios incompatibles en Breaking Changes y elevar la versión correspondiente al publicar.
EN · For future removals, deprecate with a replacement, test consumers and record a migration before increasing the relevant release version. See [release notes](../../RELEASE_NOTES.md).
