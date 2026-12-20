import { z } from 'zod';
import type { ShotInput, Vec2, PhysicsEvent } from '@shared';
import type { Shooter } from './engine/ports';
import type { GameEngine } from './engine/game-engine';
import type { KeyValueStore } from './storage/key-value-store';
import { humanSnapshotSchema } from './storage/save-schema';

export const nickname = z
  .string()
  .trim()
  .normalize()
  .min(1)
  .max(18)
  .regex(/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u);
export const identity = z.strictObject({
  name: nickname,
  color: z.enum(['mint', 'coral', 'sky', 'gold']),
});
export const players = z
  .strictObject({ player: identity, cpu: identity })
  .refine(
    (p) =>
      p.player.name.toLowerCase() !== p.cpu.name.toLowerCase() && p.player.color !== p.cpu.color,
  );
export type Players = z.infer<typeof players>;
export type MatchCommand = { place: Vec2 } | { shot: ShotInput };
export interface MatchEvent {
  shot: ShotInput;
  events: PhysicsEvent[];
}
export interface RemoteAuthority {
  seat: Shooter;
  status: string;
  enabled: boolean;
  aim?: ShotInput;
  preview(shot: ShotInput): void;
  conceded?: boolean;
  send(command: MatchCommand): void;
  rematch(): void;
  leave(): void;
  settled(): void;
}

const save = z.strictObject({
  version: z.literal(1),
  players,
  elapsed: z.number().nonnegative(),
  game: humanSnapshotSchema,
});
const key = 'pocket.hotseat.v1';

export class MatchSession {
  names?: Players;
  remote?: RemoteAuthority;
  private started = 0;
  private blockedUntil = 0;
  private pending = Promise.resolve();

  constructor(
    readonly engine: GameEngine,
    private readonly store: KeyValueStore,
  ) {
    engine.bus.on('phase_changed', ({ from, to }) => {
      if (from === 'evaluating' && this.names) {
        this.blockedUntil = performance.now() + 650;
        this.remote?.settled();
      }
      if (this.names && !this.remote && ['placing', 'aiming', 'game_over'].includes(to)) {
        const raw = JSON.stringify({
          version: 1,
          players: this.names,
          elapsed: this.elapsed,
          game: engine.snapshot(),
        });
        this.enqueue(() => store.set(key, raw));
      }
    });
  }
  private enqueue(task: () => Promise<void>) {
    this.pending = this.pending
      .then(task)
      .catch(() => this.engine.bus.emit('save_failed', { reason: 'hotseat' }));
  }
  async saved() {
    await this.pending;
    try {
      return save.parse(JSON.parse((await this.store.get(key)) ?? 'null'));
    } catch {
      return null;
    }
  }
  get elapsed() {
    return Math.max(0, performance.now() - this.started);
  }
  get locked() {
    return performance.now() < this.blockedUntil;
  }
  controller(side: Shooter) {
    if (this.remote && this.remote.seat !== side) return 'remote';
    if (!this.names && side === 'cpu') return 'cpu';
    return 'local';
  }
  get canAct() {
    return (
      !!this.engine.turn &&
      this.controller(this.engine.turn) === 'local' &&
      !this.locked &&
      (!this.remote || this.remote.enabled) &&
      ['placing', 'aiming'].includes(this.engine.phase)
    );
  }
  configure(roster?: Players, remote?: RemoteAuthority, elapsed = 0) {
    this.names = roster ? players.parse(roster) : undefined;
    this.remote = remote;
    this.engine.setOpponent(roster ? 'human' : 'cpu');
    this.started = performance.now() - elapsed;
    this.blockedUntil = 0;
  }
  play(command: MatchCommand) {
    if (!this.canAct) return;
    if (this.remote) return this.remote.send(command);
    if ('place' in command) this.engine.placeCueBall(command.place);
    else {
      this.engine.startCharging();
      this.engine.shoot(command.shot);
    }
  }
  async close(clear: boolean) {
    if (this.remote) this.remote.leave();
    else if (clear && this.names) this.enqueue(() => this.store.remove(key));
    this.engine.suspend();
    this.configure();
    await this.pending;
  }
}
