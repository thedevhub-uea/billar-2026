import { segments, pockets, holeRadius, H } from './sim/table.ts';
import {
  textileConfig as textile,
  preset as textilePreset,
  visualPreset,
} from './fiber-settings.ts';
import { App, type TableFeedback } from './app.ts';
import { config, quality } from './config.ts';
/** Undefined when the browser cannot run IGNITE. */
export function startSandbox(
  connect?: (app: App) => TableFeedback,
  requested: keyof typeof quality = 'Low',
) {
  // Turns on ui/style.css, which stays inert until the sandbox owns the page.
  document.documentElement.classList.add('ignite');
  try {
    if (
      !document
        .querySelector('canvas')
        ?.getContext('webgl2', { powerPreference: 'high-performance' })
    )
      throw Error(
        'Esta experiencia requiere WebGL 2. Activa la aceleración gráfica o abre el proyecto en otro navegador.',
      );
    const gl = document.querySelector('canvas')!.getContext('webgl2')!;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const adapter = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
    const reduced = /swiftshader|llvmpipe|software/i.test(adapter);
    let recovering = false;
    try {
      recovering = sessionStorage.getItem('ignite-recovery') === 'true';
      sessionStorage.removeItem('ignite-recovery');
    } catch {
      /* Storage is optional. */
    }
    if (reduced || recovering || requested === 'Low')
      Object.assign(textile, visualPreset('Performance', textile), { preset: 'Performance' });
    const preset = reduced || recovering ? 'Low' : requested;
    Object.assign(config, quality[preset], { profile: preset });
    const app = new App(connect);
    if (location.search.includes('test=1'))
      Object.assign(window, {
        collisionPlan: { segments, pockets, holeRadius, H },
        textile,
        textilePreset,
        app,
        w: app.w,
        view: app.view,
        config,
        shot: app.shot,
      });
    const warnings = app.view.post.warnings;
    if (recovering) warnings.push('Se ha restaurado Performance tras perder el contexto gráfico.');
    if (reduced)
      warnings.push(
        'Rasterización por software detectada. Perfil inicial Low. Puedes cambiarlo en Configuración.',
      );
    if (!window.AudioContext) warnings.push('Web Audio no disponible.');
    if (warnings.length) app.ui.notice(warnings.join(' '), 10000);
    return app;
  } catch (err) {
    const message = document.createElement('div');
    message.id = 'problem';
    message.textContent = 'Pocket Chaos · ' + String(err);
    document.body.append(message);
    console.error(err);
  }
}
