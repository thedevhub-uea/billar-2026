import { table } from './view/table.ts';
import { Stick } from './view/stick.ts';
import { antique } from './view/antique.ts';
import { wearField } from './view/wear.ts';
import type { Materials } from './view/model.ts';

const original = (m: Materials) => m;
type Assembly = Parameters<typeof table>;
export const inventory = {
  table: {
    studio: {
      name: 'Original — Studio Edition',
      description: 'Paño turquesa y pedestales de nogal.',
      finish: original,
      create: table,
      dye: [0.0055, 0.161, 0.136],
      wear: null,
    },
    vintage: {
      name: 'Vintage Worn Edition',
      description: 'Paño oliva reparado, latón y patas torneadas.',
      finish: antique,
      create: (scene: Assembly[0], globals: Assembly[1], m: Materials) =>
        table(scene, globals, m, true),
      dye: [0.034, 0.063, 0.029],
      wear: wearField,
    },
  },
  cue: {
    studio: {
      name: 'Original — Studio Cue',
      description: 'Fresno pulido y puño de cuero.',
      finish: original,
      create: (m: Materials) => new Stick(m),
    },
    vintage: {
      name: 'Vintage Worn Cue',
      description: 'Madera rubia, cinta encerada y latón antiguo.',
      finish: antique,
      create: (m: Materials) => new Stick(m, true),
    },
  },
} as const;
export type Kind = keyof typeof inventory;
export type Gear = { [K in Kind]: keyof (typeof inventory)[K] };
export type Model = Gear[Kind];
export const defaults: Gear = { table: 'studio', cue: 'studio' };
export const equipmentStorageName = 'ignite.equipment.v1';
/** Where the gear is remembered. A page without storage of its own brings another place. */
export const shelf = {
  read: (name: string): string | null => localStorage.getItem(name),
  write: (name: string, value: string): boolean | void => localStorage.setItem(name, value),
};
export function preferences(): Gear {
  const result = { ...defaults };
  try {
    const saved = JSON.parse(shelf.read(equipmentStorageName) ?? '{}');
    for (const kind of ['table', 'cue'] as const)
      if (Object.hasOwn(inventory[kind], saved[kind])) result[kind] = saved[kind];
  } catch {
    /* Storage is optional. */
  }
  return result;
}
export function save(gear: Gear) {
  try {
    return shelf.write(equipmentStorageName, JSON.stringify(gear)) !== false;
  } catch {
    return false;
  }
}
