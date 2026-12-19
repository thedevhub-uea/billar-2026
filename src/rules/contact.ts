import type { BallId, PhysicsEvent, FoulType } from '@shared';
import type { RuleInput } from './types';
export function pottedInShot(events: PhysicsEvent[]): Set<BallId> {
  return new Set(events.flatMap((event) => (event.type === 'ball_potted' ? [event.ball] : [])));
}

export function pottedOffTable(input: RuleInput): BallId[] {
  const eventPots = pottedInShot(input.events);
  return input.after.balls
    .filter((ball) => {
      const before = input.before.balls.find((item) => item.id === ball.id);
      return before && !before.potted && ball.potted && !eventPots.has(ball.id);
    })
    .map((ball) => ball.id);
}

export function firstCueContact(input: RuleInput): { tick: number; balls: BallId[] } | null {
  const contacts = input.events.flatMap((event) => {
    if (event.type !== 'ball_collision') return [];
    if (event.a === 0 && event.b !== 0) return [{ tick: event.tick, ball: event.b }];
    if (event.b === 0 && event.a !== 0) return [{ tick: event.tick, ball: event.a }];
    return [];
  });
  if (contacts.length === 0) return null;
  const tick = Math.min(...contacts.map((contact) => contact.tick));
  return {
    tick,
    balls: [...new Set(contacts.filter((item) => item.tick === tick).map((item) => item.ball))],
  };
}

export function hasCushionAfterContact(input: RuleInput, contactTick: number): boolean {
  return input.events.some((event) => event.type === 'cushion_hit' && event.tick > contactTick);
}

export function chooseFoul(
  input: RuleInput,
  contact: { tick: number; balls: BallId[] } | null,
  legalFirstContact: (input: RuleInput, contact: { tick: number; balls: BallId[] }) => boolean,
): FoulType | null {
  const potted = pottedInShot(input.events);
  if (potted.has(0)) return 'scratch';
  if (pottedOffTable(input).length > 0) return 'ball_off_table';
  if (contact === null) return 'no_contact';
  if (!legalFirstContact(input, contact)) return 'wrong_ball_first';
  if (
    input.mode === 'duel' &&
    input.style !== 'chaos' &&
    [...potted].every((id) => id === 0) &&
    !hasCushionAfterContact(input, contact.tick)
  )
    return 'no_cushion_after_contact';
  return null;
}
