/** Sandbox entry: starts IGNITE and adds the Pocket Chaos jokers. */
import { startSandbox } from '../../ignite/main';
import { shelf } from '../../ignite/equipment';
import { pageStore } from '../../storage/page-store';
import { JokerTable } from './jokers';

import { Vector3 } from 'three';
import { config } from '../../ignite/config';
import { ShotTracker, type Feedback } from '../../effects/shot-tracker';
import { FeedbackOverlay } from '../../effects/feedback-overlay';
import { GameAudio } from '../../audio/game-audio';

import '../../ignite/ui/style.css';
export function sandbox(profile: 'Low' | 'Medium' | 'High' | 'Ultra') {
  shelf.read = (name) => pageStore.get(name);
  shelf.write = (name, value) => pageStore.set(name, value);
  const app = startSandbox((table) => {
    const tracker = new ShotTracker();
    const audio = new GameAudio(() => table.sound.ctx);
    const overlay = new FeedbackOverlay(
      document.body,
      (i) => table.pocketOnScreen(i),
      () => (config.particles <= 0 ? 'off' : 'full'),
      () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
    function dispatch(events: Feedback[]) {
      for (const event of events) {
        audio.play(event);
        overlay.show(event);
        if (event.type === 'combo') table.view.bursts.burst('combo', table.w.balls[0]!.p, event.n);
        if (event.type === 'cleared') table.view.bursts.burst('clear', new Vector3(0, 0.06, 0), 1);
      }
    }
    return {
      reset() {
        tracker.reset();
        overlay.clear();
      },
      impact(e) {
        dispatch(tracker.contact(e, e.impulse));
      },
      update(time, resting, left, elapsed) {
        dispatch(tracker.update(time, resting, left));
        audio.update(config);
        overlay.update(elapsed);
      },
    };
  }, profile);
  if (app) new JokerTable(app).attach();
}
