import { createApp } from '../app';
import { mountDebugPanel } from './debug-panel';
import '../style.css';

// Developer panel for the engine infrastructure (mocks, saves, sync). The game itself is index.html.
const root = document.getElementById('app');
if (!root) throw new Error('#app element missing in debug.html');

createApp()
  .then((app) => {
    // Until the real UI (src/ui, group 6) exists, show the developer panel.
    mountDebugPanel(root, app);
  })
  .catch((error: unknown) => {
    console.error('[main] failed to start', error);
    root.textContent = 'Error starting the game. Check the console.';
  });
