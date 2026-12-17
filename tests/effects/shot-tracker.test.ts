import { describe, expect, it } from 'vitest';
import { ALMOST_WINDOW, ShotTracker, previewBallPoints } from '../../src/effects/shot-tracker';

const cue = { kind: 'cue' as const, id: 0, time: 0 };
const drop = (id: number, pocket: number, time: number) => ({
  kind: 'drop' as const,
  id,
  pocket,
  time,
});

describe('ShotTracker', () => {
  it('climbs one step per object ball potted in the same shot', () => {
    const t = new ShotTracker();
    expect(t.contact(cue, 0.8)).toEqual([{ type: 'shot', power: 0.8 }]);
    expect(t.contact(drop(3, 1, 0.5))).toEqual([
      { type: 'potted', ball: 3, pocket: 1, step: 0, points: 100, multiplier: 1 },
    ]);
    expect(t.contact(drop(5, 4, 0.9))).toEqual([
      { type: 'potted', ball: 5, pocket: 4, step: 1, points: 100, multiplier: 2 },
    ]);
  });

  it('adds 25 per cushion and +0.2 per ball that continues the number streak', () => {
    const t = new ShotTracker();
    t.contact(cue);
    t.contact({ kind: 'rail', id: 2, time: 0.2 });
    t.contact({ kind: 'rail', id: 2, time: 0.3 });
    expect(t.contact(drop(1, 0, 0.4))[0]).toMatchObject({ points: 100 });
    expect(t.contact(drop(2, 1, 0.6))[0]).toMatchObject({ points: 180, multiplier: 2 });
    t.update(1, true, 5);
    t.contact({ ...cue, time: 2 });
    expect(t.contact(drop(3, 2, 2.5))[0]).toMatchObject({ points: 140, multiplier: 1 });
  });

  it('breaks the number streak on a scratch', () => {
    const t = new ShotTracker();
    t.contact(cue);
    t.contact(drop(1, 0, 0.4));
    t.contact(drop(0, 1, 0.5));
    t.update(1, true, 5);
    t.contact({ ...cue, time: 2 });
    expect(t.contact(drop(2, 2, 2.5))[0]).toMatchObject({ points: 100 });
  });

  it('caps cushions at four in the preview score', () => {
    expect(previewBallPoints(9, 0)).toBe(200);
    expect(previewBallPoints(2, 2)).toBe(210);
  });

  it('ignores a second drop of the same ball and repeated cue contacts', () => {
    const t = new ShotTracker();
    t.contact(cue);
    expect(t.contact(cue)).toEqual([]);
    t.contact(drop(3, 1, 0.5));
    expect(t.contact(drop(3, 1, 0.6))).toEqual([]);
  });

  it('reports the cue ball as a scratch, not as a potted ball', () => {
    const t = new ShotTracker();
    t.contact(cue);
    expect(t.contact(drop(0, 2, 1))).toEqual([{ type: 'scratch', pocket: 2 }]);
    expect(t.update(2, true, 7)).toEqual([]);
  });

  it('turns a lip touch without a drop into "almost" after the window', () => {
    const t = new ShotTracker();
    t.contact(cue);
    t.contact({ kind: 'lip', id: 4, pocket: 3, time: 1 });
    t.contact({ kind: 'lip', id: 4, pocket: 3, time: 1.05 });
    expect(t.update(1 + ALMOST_WINDOW / 2, false, 5)).toEqual([]);
    expect(t.update(1 + ALMOST_WINDOW, false, 5)).toEqual([{ type: 'almost', ball: 4, pocket: 3 }]);
    expect(t.update(1 + ALMOST_WINDOW * 2, false, 5)).toEqual([]);
  });

  it('does not call it "almost" when the ball drops after touching the lip', () => {
    const t = new ShotTracker();
    t.contact(cue);
    t.contact({ kind: 'lip', id: 4, pocket: 3, time: 1 });
    t.contact(drop(4, 3, 1.2));
    expect(t.update(5, true, 0)).toEqual([{ type: 'cleared' }]);
  });

  it('announces combos and a cleared table once the balls stop', () => {
    const t = new ShotTracker();
    t.contact(cue);
    t.contact(drop(1, 0, 0.4));
    t.contact(drop(2, 5, 0.5));
    t.contact(drop(3, 2, 0.7));
    expect(t.update(1, false, 0)).toEqual([]);
    expect(t.update(3, true, 0)).toEqual([{ type: 'combo', n: 3 }, { type: 'cleared' }]);
    expect(t.update(4, true, 0)).toEqual([]);
  });

  it('forgets the shot on reset', () => {
    const t = new ShotTracker();
    t.contact(cue);
    t.contact(drop(1, 0, 0.4));
    t.contact(drop(2, 5, 0.5));
    t.reset();
    expect(t.update(3, true, 0)).toEqual([]);
  });
});
