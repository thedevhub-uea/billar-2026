/** Sandbox entry: starts IGNITE and adds the Pocket Chaos jokers. */
import { startSandbox } from '../../ignite/main';
import { JokerTable } from './jokers';

import { config } from '../../ignite/config';
import { ShotTracker, type Feedback } from '../../effects/shot-tracker';
import { FeedbackOverlay } from '../../effects/feedback-overlay';
import { GameAudio } from '../../audio/game-audio';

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
});
if (app) new JokerTable(app).attach();
