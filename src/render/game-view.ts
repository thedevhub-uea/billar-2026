/**
 * GameView: builds and connects the whole graphics part on top of a container element.
 *
 *   const view = createGameView({ container, game: engine, shots: engine, time: engine });
 *   view.start();            // own requestAnimationFrame loop
 *   ...
 *   view.dispose();          // frees every GPU resource and listener
 *
 * Per frame, in this order:
 *   1. slow motion decides the time scale for this instant of the precomputed shot
 *   2. the engine advances (`tickEngine`), using that time scale
 *   3. the frame source copies the ball positions
 *   4. cameras, table, labels, cue and guides are updated, and the scene is drawn
 *
 * Nothing here writes to the game: decisions go out through `ShotSink`, slow motion
 * through `TimeScaleSink`.
 */
import {
  Color,
  Fog,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  WebGLRenderer,
  type Camera,
  type Texture,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CameraController, type ViewMode } from '../cameras/camera-controller';
import { ShotInputController } from '../input/shot-input-controller';
import { HintMemory } from '../input/shot-overlays';
import { SHOT_TEXTS } from '../input/strings';
import type { KeyValueStore } from '../storage/key-value-store';
import type { GameView as GameReadView, ShotSink, TableFrame, TimeScaleSink } from './contracts';
import { AimGuide } from './aim-guide';
import type { GuideLevel, GuideStyle } from './aim-geometry';
import { FrameSource } from './frame-source';
import { QUALITY_PRESETS, type QualitySettings, type QualityTier } from './quality';
import { TableRenderer } from './table-renderer';
import { TABLE_THEME } from './table-theme';

export interface GameViewOptions {
  container: HTMLElement;
  game: GameReadView;
  shots: ShotSink;
  time: TimeScaleSink;
  /** Called with the real frame time when this view also drives the engine. */
  tickEngine?: (dt: number) => void;
  quality?: QualityTier;
  view?: ViewMode;
  /** Aim guide difficulty (docs/04 section 5). */
  difficulty?: GuideLevel;
  /** Where small flags (first-time hint seen...) are kept. Defaults to memory only. */
  store?: KeyValueStore;
}

export class GameViewport {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly cameras: CameraController;
  readonly table: TableRenderer;
  readonly frames: FrameSource;
  readonly canvas: HTMLCanvasElement;
  readonly input: ShotInputController;
  readonly hints: HintMemory;
  readonly guide: AimGuide;

  private quality: QualitySettings;
  private envTexture: Texture | null = null;
  private running = false;
  private rafId = 0;
  private lastTime = 0;
  private contextLost = false;
  private readonly cleanups: (() => void)[] = [];
  private readonly resizeObserver: ResizeObserver;
  private readonly frameHooks: ((dt: number) => void)[] = [];
  private readonly ghost: Mesh;

  constructor(private readonly options: GameViewOptions) {
    this.quality = { ...QUALITY_PRESETS[options.quality ?? 'medium'] };
    this.renderer = new WebGLRenderer({
      antialias: this.quality.antialias,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = NeutralToneMapping;
    this.canvas = this.renderer.domElement;
    this.canvas.classList.add('table-canvas');
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('aria-label', SHOT_TEXTS.canvasLabel);
    options.container.append(this.canvas);

    this.scene.background = new Color(TABLE_THEME.background);
    this.cameras = new CameraController(options.view ?? '3d');
    this.table = new TableRenderer(this.scene, this.quality);
    this.frames = new FrameSource(options.game);
    this.applyRendererQuality();

    // Shot control: decisions go to the ShotSink, never straight into the game state.
    this.hints = new HintMemory(options.store);
    void this.hints.load();
    const { shots, game } = options;
    this.input = new ShotInputController(
      {
        canvas: this.canvas,
        overlayParent: options.container,
        sceneParent: this.scene,
        cameras: this.cameras,
        frames: this.frames,
        game,
        ballRadius: () => this.table.ballRadius,
        hints: this.hints,
        listen: (target, type, handler, opts) => this.listen(target, type, handler, opts),
      },
      {
        onChargeStart: () => game.phase === 'aiming' && shots.startCharging(),
        onChargeCancel: () => game.phase === 'charging' && shots.cancelCharging(),
        onShot: (shot) => game.phase === 'charging' && shots.shoot(shot),
        onPlaceCueBall: (pos) => game.phase === 'placing' && shots.placeCueBall(pos),
      },
    );
    this.ghost = new Mesh(
      new SphereGeometry(1, 24, 16),
      new MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    );
    this.ghost.visible = false;
    this.scene.add(this.ghost);
    this.guide = new AimGuide(this.scene);
    this.guide.setLevel(options.difficulty ?? 'normal');

    // V switches view instantly; it never touches the game.
    this.listen(window, 'keydown', (event: KeyboardEvent) => {
      if (event.code !== 'KeyV' || event.repeat || isTyping(event)) return;
      this.cameras.toggle();
    });
    // At the start of each turn, aim (and look) towards the balls.
    this.cleanups.push(
      game.bus.on('phase_changed', ({ from, to }) => {
        if ((to === 'aiming' && from !== 'charging') || to === 'placing') this.aimAtBalls();
      }),
    );

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(options.container);
    this.resize();

    this.listen(this.canvas, 'webglcontextlost', (event) => {
      // Keep the game running; only drawing stops until the context comes back (RNF-20).
      event.preventDefault();
      this.contextLost = true;
    });
    this.listen(this.canvas, 'webglcontextrestored', () => {
      this.contextLost = false;
      this.setQuality(QUALITY_PRESETS.low);
    });
  }

  get currentQuality(): Readonly<QualitySettings> {
    return this.quality;
  }

  /** Runs `hook(dt)` every frame, before the scene is drawn. Returns an unsubscribe. */
  onFrame(hook: (dt: number) => void): () => void {
    this.frameHooks.push(hook);
    return () => {
      const i = this.frameHooks.indexOf(hook);
      if (i >= 0) this.frameHooks.splice(i, 1);
    };
  }

  /** Adds an event listener that is removed on dispose. */
  listen<E extends Event = Event>(
    target: EventTarget,
    type: string,
    handler: (event: E) => void,
    options?: AddEventListenerOptions,
  ): void {
    const listener = handler as EventListener;
    target.addEventListener(type, listener, options);
    this.cleanups.push(() => target.removeEventListener(type, listener, options));
  }

  setDifficulty(level: GuideLevel): void {
    this.guide.setLevel(level);
  }

  setGuidePresets(presets: Readonly<Record<GuideLevel, GuideStyle>>): void {
    this.guide.setPresets(presets);
  }

  setLabelsVisible(visible: boolean): void {
    this.table.setLabelsVisible(visible);
  }

  setQuality(quality: QualitySettings): void {
    const keepAntialias = this.quality.antialias;
    this.quality = { ...quality, antialias: keepAntialias };
    this.applyRendererQuality();
    this.table.applyQuality(this.quality);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(Math.max((now - this.lastTime) / 1000, 0), 0.25);
      this.lastTime = now;
      this.frame(dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  /** One frame. Public so an external loop can drive it instead of `start()`. */
  frame(dt: number): void {
    for (const hook of this.frameHooks) hook(dt);
    this.options.tickEngine?.(dt);
    const frame = this.frames.read();
    if (frame) this.followGame(frame);
    this.input.update(dt);
    this.cameras.update(dt);
    const camera = this.cameras.active;
    if (frame) {
      const sizing = {
        is2D: this.cameras.is2D,
        worldPerPixel: (p: Vector3, c: Camera) => this.cameras.worldPerPixel(p, c),
      };
      this.table.update(frame, camera, sizing, dt);
      this.updateGuide(frame, camera);
    } else {
      this.guide.hide();
    }
    this.scene.fog = this.cameras.is2D ? null : this.fog;
    if (!this.contextLost) this.renderer.render(this.scene, camera);
  }

  dispose(): void {
    this.stop();
    this.resizeObserver.disconnect();
    for (const cleanup of this.cleanups.splice(0)) cleanup();
    this.input.dispose();
    this.guide.dispose();
    this.ghost.geometry.dispose();
    (this.ghost.material as MeshBasicMaterial).dispose();
    this.table.dispose();
    this.envTexture?.dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }

  // ------------------------------------------------------------------ internals

  private readonly fog = new Fog(TABLE_THEME.background, 3.2, 9);
  private aimedOnce = false;

  /** Camera phase, pivot and ball-in-hand ghost follow the game (read only). */
  private followGame(frame: TableFrame): void {
    const { phase } = this.options.game;
    this.cameras.setTableSize(frame.table.width, frame.table.height);
    this.cameras.setPhase(
      phase === 'charging'
        ? 'charging'
        : phase === 'aiming' || phase === 'placing'
          ? 'aiming'
          : phase === 'simulating' || phase === 'playback' || phase === 'evaluating'
            ? 'moving'
            : 'idle',
    );
    const placing = this.input.placingPosition;
    const cue = frame.balls.find((b) => b.id === 0);
    if (placing) this.cameras.setPivot(placing);
    else if (cue && !cue.potted) this.cameras.setPivot(cue);
    if (!this.aimedOnce && cue) {
      this.aimedOnce = true;
      this.aimAtBalls();
    }
    const r = this.table.ballRadius;
    this.ghost.visible = placing !== null;
    if (placing) {
      this.ghost.scale.setScalar(r);
      this.ghost.position.set(placing.x, r, placing.z);
    }
  }

  private readonly cuePoint = new Vector3();

  private updateGuide(frame: TableFrame, camera: Camera): void {
    const cue = frame.balls.find((b) => b.id === 0);
    if (!this.input.canShoot || !cue || cue.potted) {
      this.guide.hide();
      return;
    }
    const r = frame.table.ballRadius;
    this.cuePoint.set(cue.x, r, cue.z);
    const pixel = this.cameras.worldPerPixel(this.cuePoint, camera);
    this.guide.update(
      {
        cue,
        balls: frame.balls.filter((b) => b.id !== 0 && !b.potted),
        width: frame.table.width,
        height: frame.table.height,
        radius: r,
        pockets: frame.table.pockets,
      },
      this.input.aimAngle,
      this.input.currentSpin,
      Math.min(Math.max(pixel * 3, 0.003), 0.012),
    );
  }

  /** Points the aim and the 3D camera from the cue ball towards the remaining balls. */
  private aimAtBalls(): void {
    const frame = this.frames.read();
    if (!frame) return;
    const cue = frame.balls.find((b) => b.id === 0);
    const others = frame.balls.filter((b) => b.id !== 0 && !b.potted);
    if (!cue || others.length === 0) return;
    const cx = others.reduce((sum, b) => sum + b.x, 0) / others.length;
    const cz = others.reduce((sum, b) => sum + b.z, 0) / others.length;
    const from = cue.potted ? { x: -frame.table.width / 4, z: 0 } : cue;
    const angle = Math.atan2(cz - from.z, cx - from.x);
    this.input.resetAim(angle);
    this.cameras.lookAlong(angle);
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.options.container;
    const width = Math.max(1, clientWidth);
    const height = Math.max(1, clientHeight);
    this.renderer.setSize(width, height, false);
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.cameras.resize(width, height);
  }

  private applyRendererQuality(): void {
    const q = this.quality;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.maxPixelRatio));
    this.renderer.shadowMap.enabled = q.shadows !== 'blob';
    this.renderer.shadowMap.type = PCFShadowMap;
    if (q.envMap && !this.envTexture) {
      const pmrem = new PMREMGenerator(this.renderer);
      this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }
    this.scene.environment = q.envMap ? this.envTexture : null;
    this.resizeIfReady();
  }

  private resizeIfReady(): void {
    if (this.resizeObserver) this.resize();
  }
}

export function createGameView(options: GameViewOptions): GameViewport {
  return new GameViewport(options);
}

function isTyping(event: KeyboardEvent): boolean {
  const target = event.target as HTMLElement | null;
  return !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}
