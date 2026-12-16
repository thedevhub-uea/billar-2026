import { it, expect } from 'vitest';
import { quality } from '../src/reality/config';
import { presets, visualPreset, preset } from '../src/reality/fiber-settings';
import { Cloth } from '../src/reality/sim/cloth';
it('keeps solver and active cloth calibration independent of every visual preset', () => {
  for (const profile of Object.values(quality)) {
    expect(profile).not.toHaveProperty('hz');
    expect(profile).not.toHaveProperty('iterations');
  }
  const cloth = new Cloth(preset('Performance'));
  cloth.configure({ ...cloth.settings, radius: 4.2 }, 0);
  const before = { ...cloth.settings };
  const data = cloth.data;
  for (const name of presets) {
    cloth.configure(visualPreset(name, cloth.settings), 1);
    expect(cloth.settings).toEqual(before);
    expect(cloth.data).toBe(data);
  }
});
