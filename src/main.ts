import { registerSW } from 'virtual:pwa-register';
import { createApp } from './app';
import { mountDebugPanel } from './debug/debug-panel';
import './style.css';

// PWA: installs the service worker so the game works offline and updates itself.
registerSW({ immediate: true });

const root = document.getElementById('app');
if (!root) throw new Error('#app element missing in index.html');

createApp()
  .then((app) => {
    // Until the real UI (src/ui, group 6) exists, show the developer panel.
    mountDebugPanel(root, app);
  })
  .catch((error: unknown) => {
    console.error('[main] failed to start', error);
    root.textContent = 'Error starting the game. Check the console.';
  });
