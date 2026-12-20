/**
 * GameEngine: drives a game from the menu to the end and connects every part.
 *
 * - It owns the phase (state machine) and the game state (table, run, turn).
 * - It calls physics, rules, scoring, run and CPU through the ports in ./ports.ts.
 * - It publishes everything that happens on the EventBus so render/audio/FX/UI can react.
 * - It never touches the DOM: the browser loop calls `update(dt)` every frame.
 *
 * Typical player turn:
 *   beginRound() -> [placeCueBall()] -> startCharging() -> shoot(shot)
 *   -> update(dt) every frame during playback -> evaluation happens automatically.
 */
import {
  PHASE_TRANSITIONS,
  PHYSICS_TICK_RATE,
  isResumablePhase,
  type CpuLevel,
  type GameEventMap,
  type GameMode,
  type GamePhase,
  type PhysicsEvent,
  type PhysicsState,
  type RuleResult,
  type RunState,
  type ShotInput,
  type ShotResult,
  type Vec2,
} from '@shared';
import { EventBus } from './event-bus';
import type { EnginePorts, Shooter } from './ports';
import type { CpuDecision } from '../ai/types';
import { StateMachine } from './state-machine';
import { emptyEightBallRulesState } from '../rules';
import { CHAOS_SHOTS, newMatch, type Match } from './match';
import type { Variant, DuelStyle, EightBallRulesState } from '../rules/types';
import type { DetailedScoreBreakdown } from '../scoring/types';

export type EngineEventMap = Omit<GameEventMap, 'score_computed'> & {
  score_computed: DetailedScoreBreakdown;
};

/** Everything needed to resume a game. Plain JSON: this is what SaveManager stores. */
export interface EngineSnapshot extends Match {
  mode: GameMode;
  cpuLevel: CpuLevel;
  seed: string;
  phase: GamePhase;
  turn: Shooter;
  ballInHand: boolean;
  physics: PhysicsState;
  rulesState: EightBallRulesState;
  run: RunState | null;
  winner: Shooter | null;
  shotCount: number;
}

/** Shot currently being played back. Render can use it to animate the balls. */
export interface Playback {
  shooter: Shooter;
  shot: ShotInput;
  before: PhysicsState;
  result: ShotResult;
  /** Current playback position, in physics ticks (fractional). */
  tick: number;
  /** Tick of the last event (shot_ended). */
  endTick: number;
}

export interface GameEngineOptions {
  ports: EnginePorts;
  bus?: EventBus<EngineEventMap>;
  /** Seed generator for new games. Tests pass a fixed one. */
  createSeed?: () => string;
}

type GameState = Omit<EngineSnapshot, 'phase'>;

const clone = <T>(value: T): T => structuredClone(value);

export class GameEngine {
  readonly bus: EventBus<EngineEventMap>;
  private readonly ports: EnginePorts;
  private readonly createSeed: () => string;
  private readonly fsm: StateMachine<GamePhase>;

  /** Seat keys stay compatible with existing rules and saves. */
  private opponent: 'human' | 'cpu' = 'cpu';
  private resolution: EngineSnapshot | null = null;

  get twoPlayers() {
    return this.opponent === 'human';
  }

  setOpponent(controller: 'human' | 'cpu') {
    this.assertPhase('menu');
    this.opponent = controller;
  }

  private game: GameState | null = null;
  private playback: (Playback & { cursor: number }) | null = null;
  private lastStable: EngineSnapshot | null = null;
  private timeScale = 1;
  /** Increases on every new game/restore so stale async CPU answers are ignored. */
  private session = 0;
  private pendingDecision: 'eight_on_break' | null = null;
  private pendingRuleResult: RuleResult | null = null;
  private cpuDecisionError: string | null = null;

  constructor(options: GameEngineOptions) {
    this.ports = options.ports;
    this.bus = options.bus ?? new EventBus<EngineEventMap>();
    this.createSeed = options.createSeed ?? (() => Math.random().toString(36).slice(2, 10));
    this.fsm = new StateMachine<GamePhase>('menu', PHASE_TRANSITIONS, (from, to) => {
      if (isResumablePhase(to) && this.game) this.lastStable = this.buildSnapshot(to);
      this.bus.emit('phase_changed', { from, to });
    });
  }

  // ---------------------------------------------------------------- read-only state

  get phase(): GamePhase {
    return this.fsm.state;
  }

  /** Table to draw. During playback this is still the state *before* the shot. */
  get table(): PhysicsState | null {
    return this.game?.physics ?? null;
  }

  get run(): RunState | null {
    return this.game?.run ?? null;
  }

  get mode(): GameMode | null {
    return this.game?.mode ?? null;
  }

  get turn(): Shooter | null {
    return this.game?.turn ?? null;
  }

  get winner(): Shooter | null {
    return this.game?.winner ?? null;
  }

  get pendingRuleDecision(): 'eight_on_break' | null {
    return this.pendingDecision;
  }

  get pendingRuleOutcome(): RuleResult | null {
    return this.pendingRuleResult ? clone(this.pendingRuleResult) : null;
  }

  get rulesState(): Readonly<EightBallRulesState> | null {
    return this.game ? clone(this.game.rulesState) : null;
  }

  get lastCpuDecisionError(): string | null {
    return this.cpuDecisionError;
  }

  get isBreak() {
    return !!this.game?.isBreak;
  }
  get ballInHand(): boolean {
    return this.game?.ballInHand ?? false;
  }

  get currentPlayback(): Readonly<Playback> | null {
    return this.playback;
  }

  get speed(): number {
    return this.timeScale;
  }

  // ---------------------------------------------------------------- starting games

  startRun(seed: string = this.createSeed()): void {
    const run = this.ports.run.createRun(seed);
    this.newGame({
      variant: 'eight',
      style: 'classic',
      mode: 'run',
      cpuLevel: 'normal',
      seed,
      run,
    });
  }

  startDuel(
    cpuLevel: CpuLevel,
    seed: string = this.createSeed(),
    variant: Variant = 'nine',
    style: DuelStyle = 'classic',
  ): void {
    this.newGame({ variant, style, mode: 'duel', cpuLevel, seed, run: null });
  }

  private newGame(init: {
    variant: Variant;
    style: DuelStyle;
    mode: GameMode;
    cpuLevel: CpuLevel;
    seed: string;
    run: RunState | null;
  }): void {
    this.assertPhase('menu');
    this.session++;
    this.pendingDecision = null;
    this.pendingRuleResult = null;
    this.cpuDecisionError = null;
    this.game = {
      ...init,
      ...newMatch(init.variant, init.style),
      turn: 'player',
      ballInHand: init.mode === 'duel' || !!this.ports.run.variant, // break with ball in hand behind the head string
      physics: this.ports.physics.createRack(init.seed, init.mode, init.variant),
      rulesState: emptyEightBallRulesState(),
      winner: null,
      shotCount: 0,
    };
    this.fsm.transition('round_intro');
  }

  /** Leaves the round intro screen. */
  beginRound(): void {
    this.assertPhase('round_intro');
    this.fsm.transition(this.requireGame().ballInHand ? 'placing' : 'aiming');
  }

  // ---------------------------------------------------------------- player shot

  /** Ball in hand: puts the cue ball at `pos`. Validation of the spot belongs to rules/UI. */
  placeCueBall(pos: Vec2): void {
    this.assertPhase('placing');
    const game = this.requireGame();
    game.physics = this.ports.physics.placeCueBall(game.physics, pos, game.isBreak);
    game.ballInHand = false;
    this.fsm.transition('aiming');
  }

  startCharging(): void {
    this.assertPhase('aiming');
    this.fsm.transition('charging');
  }

  cancelCharging(): void {
    this.assertPhase('charging');
    this.fsm.transition('aiming');
  }

  /** Player shot (from `charging`). The CPU shot goes through the same code. */
  shoot(shot: ShotInput): void {
    this.assertPhase('charging');
    this.simulateShot(shot, this.requireGame().turn);
  }

  /** Play the accepted input and semantic events without scoring on the replica. */
  present(shot: ShotInput, events: PhysicsEvent[], official: EngineSnapshot) {
    this.assertPhase('aiming');
    const game = this.requireGame();
    if (
      !this.twoPlayers ||
      official.shotCount !== game.shotCount + 1 ||
      official.last?.shooter !== game.turn ||
      official.seed !== game.seed ||
      !['placing', 'aiming', 'game_over'].includes(official.phase)
    )
      throw Error('Incompatible resolution');
    this.resolution = clone(official);
    this.startCharging();
    this.fsm.transition('simulating');
    this.beginPlayback({ events, finalState: official.physics }, game.physics, shot, game.turn);
  }

  private simulateShot(shot: ShotInput, shooter: Shooter): void {
    const game = this.requireGame();
    const resumePhase = this.fsm.state;
    this.fsm.transition('simulating');

    const before = clone(game.physics);
    const session = this.session;
    const physics = this.ports.physics;
    const input = clone(shot);
    const cancel = (error: unknown) => {
      if (session !== this.session) return;
      console.error('[GameEngine] physics.simulate failed, shot cancelled', error);
      if (shooter === 'cpu' && !this.twoPlayers) this.cpuDecisionError = 'Simulation failed';
      this.fsm.force(resumePhase === 'charging' ? 'aiming' : resumePhase);
    };
    if (physics.simulateAsync) {
      void physics.simulateAsync(clone(before), clone(input)).then((result) => {
        if (session === this.session && this.fsm.is('simulating'))
          this.beginPlayback(result, before, input, shooter);
      }, cancel);
      return;
    }
    let result: ShotResult;
    try {
      result = physics.simulate(clone(before), clone(input));
    } catch (error) {
      cancel(error);
      throw error;
    }
    this.beginPlayback(result, before, input, shooter);
  }
  private beginPlayback(
    result: ShotResult,
    before: PhysicsState,
    shot: ShotInput,
    shooter: Shooter,
  ) {
    const game = this.requireGame();
    const events = [...result.events].sort((a, b) => a.tick - b.tick);
    const endTick = events.at(-1)?.tick ?? 0;
    this.playback = {
      shooter,
      shot,
      before,
      result: { ...result, events },
      tick: 0,
      endTick,
      cursor: 0,
    };
    game.shotCount++;
    this.bus.emit('shot_started', { shot, by: shooter });
    this.fsm.transition('playback');
  }

  // ---------------------------------------------------------------- frame loop

  /**
   * Call once per frame with the elapsed real time in seconds.
   * During playback it advances the shot at the current time scale (slow motion).
   */
  update(dtSeconds: number): void {
    if (!this.fsm.is('playback') || !this.playback) return;
    const dt = Math.max(0, Math.min(dtSeconds, 0.25)); // ignore huge gaps (tab in background)
    this.playback.tick += dt * PHYSICS_TICK_RATE * this.timeScale;
    this.flushPlaybackEvents(this.playback.tick);
    if (this.playback.tick >= this.playback.endTick) this.finishPlayback();
  }

  /** Jumps to the end of the current shot (e.g. the player clicks to skip). */
  skipPlayback(): void {
    if (!this.fsm.is('playback') || !this.playback) return;
    this.playback.tick = this.playback.endTick;
    this.flushPlaybackEvents(Number.POSITIVE_INFINITY);
    this.finishPlayback();
  }

  /** 1 = normal speed, 0.25 = slow motion. Emits `slowmo` when entering/leaving it. */
  setTimeScale(factor: number): void {
    const next = Math.max(0.05, Math.min(factor, 4));
    const wasSlow = this.timeScale < 1;
    const isSlow = next < 1;
    this.timeScale = next;
    if (!wasSlow && isSlow) this.bus.emit('slowmo', { phase: 'start', factor: next });
    if (wasSlow && !isSlow) this.bus.emit('slowmo', { phase: 'end', factor: next });
  }

  private flushPlaybackEvents(untilTick: number): void {
    const pb = this.playback;
    if (!pb) return;
    const events = pb.result.events;
    while (pb.cursor < events.length) {
      const event = events[pb.cursor];
      if (!event || event.tick > untilTick) break;
      pb.cursor++;
      this.emitPhysicsEvent(event);
    }
  }

  private emitPhysicsEvent(event: PhysicsEvent): void {
    switch (event.type) {
      case 'ball_collision':
        this.bus.emit('ball_collision', {
          tick: event.tick,
          a: event.a,
          b: event.b,
          speed: event.speed,
        });
        break;
      case 'cushion_hit':
        this.bus.emit('cushion_hit', { tick: event.tick, ball: event.ball, speed: event.speed });
        break;
      case 'ball_potted':
        this.bus.emit('ball_potted', { tick: event.tick, ball: event.ball, pocket: event.pocket });
        break;
      case 'pocket_rattle':
        this.bus.emit('pocket_rattle', {
          tick: event.tick,
          ball: event.ball,
          pocket: event.pocket,
        });
        break;
      case 'shot_ended':
        this.bus.emit('shot_ended', { tick: event.tick });
        break;
    }
  }

  private finishPlayback(): void {
    if (this.timeScale < 1) this.setTimeScale(1);
    this.fsm.transition('evaluating');
    const resolution = this.resolution;
    if (!resolution) return this.evaluate();
    this.resolution = null;
    this.playback = null;
    const { phase, ...state } = resolution;
    const side = state.last!.shooter;
    const previous = this.requireGame().sides[side].streak;
    this.game = state;
    if (state.last!.foul) this.bus.emit('foul', { type: state.last!.foul });
    if (state.isBreak || state.physics.balls.every((b) => !b.id || b.potted))
      this.bus.emit('table_cleared', {});
    const { breakdown, streak } = state.sides[side];
    if (breakdown) this.emitScore(breakdown, !!state.last!.foul, previous, streak);
    this.fsm.transition(phase);
  }

  // ---------------------------------------------------------------- evaluation

  private evaluate(): void {
    const game = this.requireGame();
    const pb = this.playback;
    if (!pb) throw new Error('evaluate() without a shot');
    this.playback = null;

    const { events, finalState } = pb.result;
    const evaluation = this.ports.rules.evaluate({
      mode: game.mode,
      variant: game.variant,
      style: game.style,
      shooter: pb.shooter,
      isBreak: game.isBreak,
      state: clone(game.rulesState),
      events,
      before: pb.before,
      after: finalState,
    });
    if (evaluation.pendingDecision) {
      this.pendingDecision = evaluation.pendingDecision;
      this.pendingRuleResult = evaluation.result;
      return;
    }
    const rule = evaluation.result;
    game.rulesState = evaluation.nextState;
    game.isBreak = false;
    const pots = events.flatMap((e) => (e.type === 'ball_potted' && e.ball ? [e.ball] : []));
    game.last = { shooter: pb.shooter, foul: rule.foul, pots };
    const side = game.sides[pb.shooter];
    side.shots++;
    side.pots += pots.length;
    if (!rule.foul && side.bestCombo !== undefined)
      side.bestCombo = Math.max(side.bestCombo, pots.length);
    if (rule.foul) side.fouls++;
    game.physics = clone(finalState);
    if (rule.foul) this.bus.emit('foul', { type: rule.foul });

    const tableCleared = finalState.balls.every((b) => b.id === 0 || b.potted);
    if (tableCleared) this.bus.emit('table_cleared', {});

    if (game.mode === 'run') this.evaluateRunShot(game, pb, rule, tableCleared);
    else if (game.style === 'chaos') {
      this.score(game, pb, rule);
      const { player, cpu } = game.sides;
      if (player.shots >= CHAOS_SHOTS && cpu.shots >= CHAOS_SHOTS) {
        game.winner =
          player.score === cpu.score ? null : player.score > cpu.score ? 'player' : 'cpu';
        this.fsm.transition('game_over');
        return;
      }
      if (tableCleared) this.reloadRack(game);
      this.evaluateDuelShot(game, pb.shooter, { ...rule, keepsTurn: false });
    } else this.evaluateDuelShot(game, pb.shooter, rule);
  }

  private score(game: GameState, pb: Playback, rule: RuleResult) {
    const old = game.run?.streak ?? game.sides[pb.shooter].streak;
    const score = this.ports.scoring.score({
      events: pb.result.events,
      before: pb.before,
      after: game.physics,
      run: { streak: old },
      rule,
    });
    const side = game.sides[pb.shooter];
    side.breakdown = score.breakdown;
    side.streak = score.streak;
    if (side.bestStreak !== undefined) side.bestStreak = Math.max(side.bestStreak, score.streak.k);
    side.score += score.breakdown.total;
    this.emitScore(score.breakdown, !!rule.foul, old, score.streak);
    return score;
  }

  private emitScore(
    points: DetailedScoreBreakdown,
    foul: boolean,
    old: Match['sides']['player']['streak'],
    streak: typeof old,
  ) {
    this.bus.emit('score_computed', points);
    const potted = points.perBall.length;
    if (!foul && (points.simultaneous >= 2 || potted >= 2)) {
      this.bus.emit('combo_detected', { n: potted });
    }
    if (points.chaosClear) this.bus.emit('chaos_clear', {});
    if (streak.k !== old.k || streak.last !== old.last) {
      this.bus.emit('streak_changed', streak);
    }
  }
  private reloadRack(game: GameState) {
    game.physics = this.ports.physics.createRack(
      `${game.seed}:${game.shotCount}`,
      game.mode,
      game.variant,
    );
    game.isBreak = true;
  }
  private evaluateRunShot(
    game: GameState,
    pb: Playback,
    rule: RuleResult,
    tableCleared: boolean,
  ): void {
    const run = game.run;
    if (!run) throw new Error('Run mode without RunState');

    const score = this.score(game, pb, rule);
    const nextRun = this.ports.run.applyShot(run, score, rule);
    this.setRun(nextRun);

    const status = this.ports.run.roundStatus(nextRun, game.physics, score.breakdown);
    if (status === 'won') {
      this.bus.emit('round_won', this.roundSummary(nextRun));
      this.fsm.transition('round_end');
      return;
    }
    if (status === 'lost') {
      this.bus.emit('round_lost', this.roundSummary(nextRun));
      this.fsm.transition('game_over');
      return;
    }

    // Round still going: re-rack if the table was emptied so the player can keep shooting.
    if (tableCleared) this.reloadRack(game);
    game.ballInHand = rule.ballInHand;
    this.fsm.transition(rule.ballInHand ? 'placing' : 'aiming');
  }

  private evaluateDuelShot(game: GameState, shooter: Shooter, rule: RuleResult): void {
    if (rule.winner) {
      game.winner = rule.winner;
      this.fsm.transition('game_over');
      return;
    }
    const next: Shooter = rule.keepsTurn ? shooter : shooter === 'player' ? 'cpu' : 'player';
    game.turn = next;
    game.ballInHand = rule.ballInHand;
    if (next === 'cpu' && !this.twoPlayers) {
      this.fsm.transition('cpu_turn');
      void this.playCpuTurn();
    } else {
      this.fsm.transition(rule.ballInHand ? 'placing' : 'aiming');
    }
  }

  private async playCpuTurn(): Promise<void> {
    const session = this.session;
    const game = this.requireGame();
    this.cpuDecisionError = null;
    let decision: CpuDecision;
    try {
      const legalTargetBalls = this.ports.rules.getLegalTargets({
        shooter: 'cpu',
        variant: game.variant,
        style: game.style,
        state: clone(game.rulesState),
        table: clone(game.physics),
      });
      decision = await this.ports.cpu.chooseDecision({
        shooter: 'cpu',
        variant: game.variant,
        style: game.style,
        state: clone(game.physics),
        rules: clone(game.rulesState),
        legalTargetBalls,
        ballInHand: game.ballInHand,
        difficulty: game.cpuLevel,
        streak: game.sides.cpu.streak,
        isBreak: game.isBreak,
        seed: `${game.seed}:cpu:${game.shotCount}`,
      });
    } catch (error) {
      if (session !== this.session) return;
      this.cpuDecisionError = error instanceof Error ? error.message : String(error);
      console.error('[GameEngine] CPU could not produce an executable decision', error);
      return;
    }
    // The player may have gone back to the menu or loaded a game meanwhile.
    if (session !== this.session || !this.fsm.is('cpu_turn')) return;
    const { action } = decision;
    if (game.ballInHand) {
      if (action.kind !== 'place-and-shot' || !action.cuePos) {
        this.cpuDecisionError = 'CPU decision omitted the required cue-ball placement.';
        return;
      }
      try {
        game.physics = this.ports.physics.placeCueBall(game.physics, action.cuePos, game.isBreak);
      } catch (error) {
        this.cpuDecisionError = error instanceof Error ? error.message : String(error);
        return;
      }
    }
    game.ballInHand = false;
    this.simulateShot(action.shot, 'cpu');
  }

  /** Retries a CPU turn after an explicit recoverable decision failure. */
  retryCpuTurn(): void {
    this.assertPhase('cpu_turn');
    if (!this.cpuDecisionError) throw new Error('CPU has no failed decision to retry');
    void this.playCpuTurn();
  }

  // ---------------------------------------------------------------- between rounds

  /** From the round summary to the card reward screen. */
  continueAfterRound(): void {
    this.assertPhase('round_end');
    const run = this.requireRun();
    this.setRun(this.ports.run.grantRoundReward(run));
    this.fsm.transition('reward');
  }

  finishReward(): void {
    this.assertPhase('reward');
    this.fsm.transition('shop');
  }

  /** Leaves the shop and prepares the next round with a fresh rack. */
  leaveShop(practice = false): void {
    this.assertPhase('shop');
    const game = this.requireGame();
    const next = this.ports.run.startNextRound(this.requireRun(), practice);
    game.variant = this.ports.run.variant?.(next.round) ?? 'eight';
    game.isBreak = true;
    game.last = null;
    game.sides = newMatch(game.variant, game.style).sides;
    game.physics = this.ports.physics.createRack(
      `${game.seed}:r${next.round}`,
      game.mode,
      game.variant,
    );
    game.ballInHand = !!this.ports.run.variant;
    this.setRun(next);
    this.fsm.transition('round_intro');
  }

  /**
   * Lets the reward and shop screens change the run (pick a card, buy an amulet...).
   * Only allowed in `reward` and `shop` so a shot can never be altered halfway.
   */
  updateRun(change: (run: RunState) => RunState): void {
    this.assertPhase('reward', 'shop');
    const next = change(clone(this.requireRun()));
    this.setRun(next);
    // Refresh the stable snapshot so purchases are saved.
    this.lastStable = this.buildSnapshot(this.fsm.state);
  }

  /** Abandons the current game (from any phase except mid-shot). */
  backToMenu(): void {
    if (this.fsm.is('menu')) return;
    if (
      this.fsm.is('simulating', 'playback') ||
      (this.fsm.is('evaluating') && !this.pendingDecision)
    ) {
      throw new Error(`Cannot leave the game during "${this.fsm.state}"`);
    }
    if (this.fsm.can('menu')) this.fsm.transition('menu');
    else {
      const from = this.phase;
      this.fsm.force('menu');
      this.bus.emit('phase_changed', { from, to: 'menu' });
    }
    this.suspend();
  }

  /** Leave a stable game without clearing its autosave. */
  suspend(): void {
    this.session++;
    this.ports.cpu.cancel?.();
    this.ports.physics.cancelSimulation?.();
    this.fsm.force('menu');
    this.resolution = null;
    this.game = null;
    this.lastStable = null;
    this.playback = null;
    this.pendingDecision = null;
    this.pendingRuleResult = null;
  }

  // ---------------------------------------------------------------- save / load

  /**
   * State to save, or null in the menu. Mid-shot it returns the last stable state,
   * so a reload during a shot resumes just before that shot.
   */
  snapshot(): EngineSnapshot | null {
    if (!this.game) return null;
    const phase = this.fsm.state;
    if (phase === 'charging') return this.buildSnapshot('aiming');
    if (isResumablePhase(phase)) return this.buildSnapshot(phase);
    return this.lastStable ? clone(this.lastStable) : null;
  }

  restore(snapshot: EngineSnapshot): void {
    if (!isResumablePhase(snapshot.phase)) {
      throw new Error(`Cannot restore into phase "${snapshot.phase}"`);
    }
    if (this.twoPlayers && snapshot.phase === 'cpu_turn') throw Error('Unexpected bot turn');
    this.resolution = null;
    const { phase, ...state } = clone(snapshot);
    this.session++;
    this.ports.cpu.cancel?.();
    this.ports.physics.cancelSimulation?.();
    this.pendingDecision = null;
    this.pendingRuleResult = null;
    this.cpuDecisionError = null;
    this.playback = null;
    this.game = state;
    this.fsm.force(phase);
    this.lastStable = clone(snapshot);
    this.bus.emit('game_loaded', { phase });
    if (state.run) this.bus.emit('run_updated', clone(state.run));
    if (phase === 'cpu_turn') void this.playCpuTurn();
  }

  // ---------------------------------------------------------------- helpers

  private setRun(next: RunState): void {
    const game = this.requireGame();
    const prevCoins = game.run?.coins ?? 0;
    game.run = next;
    if (next.coins !== prevCoins) {
      this.bus.emit('coins_changed', { coins: next.coins, delta: next.coins - prevCoins });
    }
    this.bus.emit('run_updated', clone(next));
  }

  private roundSummary(run: RunState): { round: number; score: number; target: number } {
    return { round: run.round, score: run.score, target: run.target };
  }

  private buildSnapshot(phase: GamePhase): EngineSnapshot {
    return clone({ ...this.requireGame(), phase });
  }

  private requireGame(): GameState {
    if (!this.game) throw new Error('No game in progress');
    return this.game;
  }

  private requireRun(): RunState {
    const run = this.requireGame().run;
    if (!run) throw new Error('This action is only available in run mode');
    return run;
  }

  private assertPhase(...allowed: GamePhase[]): void {
    if (!this.fsm.is(...allowed)) {
      throw new Error(
        `Action not allowed in phase "${this.fsm.state}" (needs ${allowed.join('|')})`,
      );
    }
  }
}
