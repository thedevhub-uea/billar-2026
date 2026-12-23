import { theme } from './ui/settings';
import { club } from './audio/club';
import { registerSW } from 'virtual:pwa-register';
import { isolated } from './adapters/workers';
import './ui/game.css';
import {
  byId,
  t,
  remember,
  preference,
  profiles,
  qualityOptions,
  button,
  value,
  type Profile,
} from './ui/preferences';

const host = byId('pocket');
if (location.hash.startsWith('#invite=')) {
  const value = location.hash.slice(8);
  history.replaceState(history.state, '', location.pathname + location.search);
  if (/^[a-f0-9]{12}\.[a-f0-9]{64}$/.test(value)) host.dataset.invite = value;
}
theme();
club.init();
document.documentElement.lang = preference('lang', ['es', 'en']);
let profile = preference('quality', profiles);
/** Which font draws the title depends on the device, so the styles need its width, in em. */
function measureTitle() {
  // WebKit may run this script before the styles arrive.
  const link = document.querySelector<HTMLLinkElement>('link[rel=stylesheet]');
  if (link && !link.sheet) return link.addEventListener('load', measureTitle, { once: true });
  const title = host.querySelector<HTMLElement>('.brand h1');
  const wide = title ? title.offsetWidth / parseFloat(getComputedStyle(title).fontSize) : 0;
  if (wide) host.style.setProperty('--wide', wide.toFixed(3));
}
function welcome() {
  host.innerHTML = `<section class="lobby">
 <div class="brand"><div class="studio">The Dev Hub</div><h1>Pocket<br><em>Chaos</em></h1><div class="rail" aria-hidden="true">◆</div></div>
 <div class="deck">
 <div id="menu"><div class="languages">${button('language', t('English', 'Español'))}</div>
 <h2>${t('Prepara la mesa', 'Set the table')}</h2>${qualityOptions(profile)}
 <p>${t('Empieza en Bajo si no conoces el rendimiento de tu equipo. Puedes cambiarlo en Ajustes.', 'Start on Low if you’re unsure about your device. You can change this in Settings.')}</p>
 ${button('confirm', t('Entrar al juego', 'Enter game'), true)}</div>
 <p role="status" id="notice"></p><p role="status" id="progress"></p>
 </div></section>`;
  measureTitle();
  byId('language').onclick = () => {
    profile = value('quality') as Profile;
    const lang = t('en', 'es');
    document.documentElement.lang = lang;
    remember('lang', lang);
    welcome();
  };
  byId('confirm').onclick = async () => {
    profile = value('quality') as Profile;
    remember('quality', profile);
    byId('menu').textContent = t('Abriendo menú…', 'Opening menu…');
    try {
      const { lobby } = await import('./ui/lobby');
      await lobby(profile);
      // An opaque origin cannot register one.
      if (!isolated) registerSW({ immediate: true });
    } catch (error) {
      console.error(error);
      welcome();
      byId('notice').textContent = t(
        'No se pudo cargar el juego. Vuelve a intentarlo.',
        'Could not load the game. Try again.',
      );
    }
  };
}
welcome();
