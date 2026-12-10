/**
 * Graphics demo page (graficos.html): the REAL GameEngine with the toy DemoPhysics and the
 * engine's mock rules/scoring/run/CPU, so the graphics part can be tried on its own.
 * Developer page: its texts are not localized.
 */
import { GameEngine } from '../../engine/game-engine';
import { createMockPorts } from '../../engine/mocks';
import { createGameView } from '../../render/game-view';
import { DemoPhysics } from './demo-physics';
import './demo.css';

const root = document.getElementById('graficos-demo');
if (!root) throw new Error('#graficos-demo missing');

const params = new URLSearchParams(location.search);
const engine = new GameEngine({
  ports: { ...createMockPorts({ cpuDelayMs: 600 }), physics: new DemoPhysics() },
  createSeed: () => params.get('seed') ?? 'demo',
});
engine.startRun();
engine.beginRound();

const stage = document.createElement('div');
stage.className = 'demo-stage';
root.append(stage);

const view = createGameView({
  container: stage,
  game: engine,
  shots: engine,
  time: engine,
  tickEngine: (dt) => engine.update(dt),
  difficulty: (params.get('guia') as 'easy' | 'normal' | 'hard' | null) ?? 'easy',
});
view.start();

// Handy from the console while developing.
Object.assign(window, { engine, view });
