import { el, en, makeLab, params, tr } from './lab';
import { profiles, type Quality } from '@ignite/sdk/graphics';
import './style.css';
const demos = {
  city: ['Open World', () => import('./city')],
  obby: ['Obby', () => import('./obby')],
  drive: ['Drive', () => import('./drive')],
  physics: ['Physics Lab', () => import('./physics')],
  water: ['Water Lab', () => import('./water')],
  materials: ['Material Gallery', () => import('./materials')],
  adventure: ['Adventure', () => import('./adventure')],
  vfx: ['VFX Stress Lab', () => import('./vfx')],
} as const;
document.documentElement.lang = en ? 'en' : 'es';
function select(id: string, values: Record<string, string>, fallback: string) {
  const box = el<HTMLSelectElement>(id);
  for (const [key, name] of Object.entries(values)) box.add(new Option(name, key));
  const raw = params.get(id) ?? '';
  box.value = Object.hasOwn(values, raw) ? raw : fallback;
  box.onchange = () => {
    params.set(id, box.value);
    location.search = params.toString();
  };
  return box.value;
}
const demo = select(
  'demo',
  Object.fromEntries(Object.entries(demos).map(([id, [label]]) => [id, label])),
  'city',
) as keyof typeof demos;
const q = select(
  'quality',
  Object.fromEntries(
    Object.keys(profiles).map((id, i) => [
      id,
      tr(
        ['Mínima', 'Baja', 'Media', 'Alta', 'Ultra'][i]!,
        ['Ultra low', 'Low', 'Medium', 'High', 'Ultra'][i]!,
      ),
    ]),
  ),
  'medium',
) as Quality;
for (const id of ['debug', 'adaptive']) {
  const b = el<HTMLButtonElement>(id);
  b.setAttribute('aria-pressed', String(params.has(id)));
  b.onclick = () => {
    if (params.has(id)) params.delete(id);
    else params.set(id, '1');
    location.search = params.toString();
  };
}
el('lang').onclick = () => {
  params.set('lang', en ? 'es' : 'en');
  location.search = params.toString();
};
for (const node of document.querySelectorAll<HTMLElement>('[data-en]'))
  if (en) node.textContent = node.dataset.en!;
document.title = 'IGNITE · ' + demos[demo][0];
async function boot() {
  const module = await demos[demo][1]();
  const lab = await makeLab(q, demo !== 'vfx' && demo !== 'materials');
  const stage = lab.stage;
  window.addEventListener('pagehide', (e) => {
    if (!e.persisted) stage.dispose();
  });
  try {
    module.run(lab);
    stage.errors.on(({ cause }) => showError(cause));
    stage.on('maintenance', () => {
      if (!document.body.dataset.ready) {
        performance.mark('ignite-first-frame');
        document.body.dataset.ready = demo;
      }
    });
    if (params.has('test')) Object.assign(window, { lab });
    stage.start();
  } catch (e) {
    stage.dispose();
    throw e;
  }
}
function showError(e: unknown) {
  el('hint').textContent = String(e);
  document.body.dataset.failed = 'true';
  console.error(e);
}
void boot().catch(showError);
