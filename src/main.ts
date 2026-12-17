import { registerSW } from 'virtual:pwa-register';
import './adapters/ignite/sandbox.ts';

// The official game page: opening the site starts the IGNITE table with the Pocket Chaos jokers.
// PWA: installs the service worker so the game works offline and updates itself.
registerSW({ immediate: true });
