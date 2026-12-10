/**
 * Graphics demo page (graficos.html): the REAL GameEngine with the toy DemoPhysics and the
 * engine's mock rules/scoring/run/CPU, so the graphics part can be tried on its own.
 * Developer page: its texts are not localized.
 *
 * URL options:
 *   ?guia=easy|normal|hard        aim guide level (default easy)
 *   ?calidad=auto|low|medium|high starting quality preset (default auto)
 *   ?adaptativa=0                 keep the preset fixed (to measure FPS per preset)
 *   ?fps=1                        show the FPS counter from the start (F3 toggles it)
 *   ?lenta=0                      no slow motion
 *   ?seed=...                     rack seed
 * Keys: C = find and play a combo shot (to see slow motion) · R = new rack · F3 = FPS.
 */
import { GameEngine } from '../../engine/game-engine';
import { createMockPorts } from '../../engine/mocks';
import type { GuideLevel } from '../../render/aim-geometry';
import { createGameView } from '../../render/game-view';
import { QUALITY_TIERS, type QualityTier } from '../../render/quality';
import { findComboShot } from './combo-search';
import { DemoPhysics } from './demo-physics';
import './demo.css';

const root = document.getElementById('graficos-demo');
if (!root) throw new Error('#graficos-demo missing');

const params = new URLSearchParams(location.search);
const physics = new DemoPhysics();
let racks = 0;
const engine = new GameEngine({
  ports: { ...createMockPorts({ cpuDelayMs: 600 }), physics },
  createSeed: () => `${params.get('seed') ?? 'demo'}${racks++ ? `-${racks}` : ''}`,
});
engine.startRun();
engine.beginRound();

const stage = document.createElement('div');
stage.className = 'demo-stage';
root.append(stage);

const qualityParam = params.get('calidad');
const quality: QualityTier | 'auto' = QUALITY_TIERS.includes(qualityParam as QualityTier)
  ? (qualityParam as QualityTier)
  : 'auto';
const guide = params.get('guia');

const view = createGameView({
  container: stage,
  game: engine,
  shots: engine,
  time: engine,
  tickEngine: (dt) => engine.update(dt),
  quality,
  adaptiveQuality: params.get('adaptativa') !== '0',
  showFps: params.get('fps') === '1',
  slowMotion: { enabled: params.get('lenta') !== '0' },
  difficulty: guide === 'normal' || guide === 'hard' ? (guide as GuideLevel) : 'easy',
});
view.start();

// Small help text and status line.
const help = document.createElement('div');
help.className = 'demo-help';
help.textContent = 'C: tiro combo (cámara lenta) · R: nueva mesa · F3: FPS';
root.append(help);
const status = (text: string) => {
  help.textContent = text || 'C: tiro combo (cámara lenta) · R: nueva mesa · F3: FPS';
};

let searching = false;
async function playCombo(): Promise<void> {
  if (searching || engine.phase !== 'aiming' || !engine.table) return;
  searching = true;
  status('Buscando un tiro que meta varias bolas…');
  const found = await findComboShot(physics, structuredClone(engine.table));
  searching = false;
  if (!found || engine.phase !== 'aiming') {
    status('No he encontrado un combo desde aquí. Prueba R (nueva mesa).');
    return;
  }
  status(`Tiro de ${found.potted} bolas`);
  view.input.resetAim(found.shot.angle);
  engine.startCharging();
  engine.shoot(found.shot);
  setTimeout(() => status(''), 4000);
}

function newRack(): void {
  if (engine.phase.match(/simulating|playback|evaluating/)) return;
  if (engine.phase !== 'menu') engine.backToMenu();
  engine.startRun();
  engine.beginRound();
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  if (event.code === 'KeyC') void playCombo();
  if (event.code === 'KeyR') newRack();
});

// Handy from the console while developing (and for measuring FPS).
Object.assign(window, { engine, view });
