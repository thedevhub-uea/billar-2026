import { checkpoint, finish, onCourse, barriers } from './course';
import { move, type Controller } from '@ignite/sdk/network';
export function controller(mode: string): Controller {
  if (mode === 'drive')
    return (p, m, dt) => {
      p.angle += m.x * dt * 2.7;
      const speed = Math.min(
        13,
        Math.max(
          -5,
          (p.vx * Math.sin(p.angle) - p.vz * Math.cos(p.angle) - m.z * dt * 9) *
            Math.exp(-dt * 0.5),
        ),
      );
      p.vx = Math.sin(p.angle) * speed;
      p.vz = -Math.cos(p.angle) * speed;
      p.x = Math.min(10, Math.max(-10, p.x + p.vx * dt));
      p.z = Math.min(95, Math.max(-95, p.z + p.vz * dt));
    };
  if (mode === 'obby')
    return (p, m, dt) => {
      move(p, m, dt);
      const next = checkpoint(p.score + 1);
      if (p.score < finish && Math.hypot(p.x - next.x, p.z - next.z) < 1.35) p.score++;
      if (!onCourse(p.x, p.z, p.score)) {
        const c = checkpoint(p.score);
        p.x = c.x;
        p.z = c.z;
        p.vx = p.vz = 0;
      }
    };
  return (p, m, dt) => {
    const x = p.x,
      z = p.z;
    move(p, m, dt);
    if (mode === 'arena') {
      for (const b of barriers) {
        if (Math.abs(p.x - b.x) < 1.9 && Math.abs(p.z - b.z) < 0.96) {
          if (Math.abs(x - b.x) >= 1.9) {
            p.x = x;
            p.vx = 0;
          } else {
            p.z = z;
            p.vz = 0;
          }
        }
      }
      p.z = Math.min(14, Math.max(-14, p.z));
    }
    p.x = Math.min(10, Math.max(-10, p.x));
    p.z = Math.min(90, Math.max(-90, p.z));
  };
}
