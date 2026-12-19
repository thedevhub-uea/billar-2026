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
      if (Math.hypot(p.x - next.x, p.z - next.z) < 1.35) p.score++;
      if (p.x < -6 || p.x > 6 || p.z < -80 || p.z > 3 || Math.abs(p.z + 5 * p.score) > 6.6) {
        const c = checkpoint(p.score);
        p.x = c.x;
        p.z = c.z;
      }
    };
  return (p, m, dt) => {
    move(p, m, dt);
    p.x = Math.min(10, Math.max(-10, p.x));
    p.z = Math.min(90, Math.max(-90, p.z));
  };
}
export function checkpoint(n: number) {
  return { x: n ? Math.sin(n * 1.9) * 3 : 0, z: -5 * n };
}
