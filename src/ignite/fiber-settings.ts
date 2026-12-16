export const fiberModes = [
  'Texture Only',
  'Adaptive LOD',
  'Dynamic Ball Zones',
  'Full Table Geometry',
] as const;
export type FiberMode = (typeof fiberModes)[number];
export const fiberViews = [
  'Material',
  'Cobertura',
  'Alta resolución',
  'Límites de tiles',
  'Contacto',
  'Vectores',
  'Orientación original',
  'Orientación actual',
  'Interacción',
  'Recuperación',
  'LOD',
];
export const presets = [
  'Performance',
  'Balanced',
  'Realistic',
  'Extreme',
  'Unrestricted',
  'Magnified Interaction',
  'Custom',
] as const;
export type Preset = (typeof presets)[number];
// Optical dimensions in µm. Radius of a contact and zones in mm, distances in m.
const base = {
  mode: 'Adaptive LOD' as FiberMode,
  density: 210,
  length: 320,
  thickness: 21,
  segments: 3,
  unlimited: true,
  distance: 2,
  lod: true,
  near: 0.045,
  far: 0.42,
  transition: 2,
  region: 48,
  zone: 35,
  shadows: true,
  shading: 2,
  aa: 2,
  optimize: false,
  enabled: true,
  stiffness: 1,
  damping: 1,
  recovery: 1.65,
  radius: 2.55,
  precision: 2,
  resolution: 2048,
  hz: 720,
  magnification: 1,
  persistent: true,
};
export type FiberSettings = typeof base;
export type Simulation = Pick<
  FiberSettings,
  | 'enabled'
  | 'stiffness'
  | 'damping'
  | 'recovery'
  | 'radius'
  | 'precision'
  | 'resolution'
  | 'hz'
  | 'persistent'
>;
export function preset(name: Preset): FiberSettings {
  const max = {
    ...base,
    segments: 5,
    resolution: 4096,
    precision: 3,
    hz: 1440,
    transition: 3,
    shading: 3,
    aa: 3,
  };
  switch (name) {
    case 'Performance':
      return {
        ...base,
        mode: 'Texture Only',
        density: 0.12,
        segments: 1,
        precision: 1,
        hz: 120,
        shadows: false,
        shading: 1,
        aa: 1,
        resolution: 1024,
      };
    case 'Balanced':
      return { ...base, density: 46, segments: 2, shading: 1, precision: 1, hz: 360, aa: 1 };
    case 'Extreme':
      return { ...max, density: 460, region: 62 };
    case 'Unrestricted':
      return { ...max, mode: 'Full Table Geometry', density: 460, lod: false };
    case 'Magnified Interaction':
      return {
        ...base,
        mode: 'Dynamic Ball Zones',
        density: 14,
        zone: 45,
        magnification: 3.2,
        length: 930,
        thickness: 64,
        radius: 5,
        recovery: 3,
        lod: false,
      };
    default:
      return { ...base };
  }
}
// Preset recipes retain their historical simulation values for explicit experiments.
export function visualPreset(name: Preset, current: Simulation): FiberSettings {
  const { enabled, stiffness, damping, recovery, radius, precision, resolution, hz, persistent } =
    current;
  return {
    ...preset(name),
    enabled,
    stiffness,
    damping,
    recovery,
    radius,
    precision,
    resolution,
    hz,
    persistent,
  };
}
export const textileConfig = { ...preset('Realistic'), preset: 'Realistic' as Preset, view: 0 };
// WebGL integer indexing and Float32 exact-integer representation in per-tile descriptors.
export const NX = 200,
  NZ = 100,
  side = 0.0127,
  areaMM = side ** 2 * 1e6;
export const limitDensity = Math.floor((2 ** 24 - 1) / areaMM);
export const fieldBytes = (width: number) => 8 * width * width;
export function validate(s: FiberSettings, maxTexture: number) {
  if (!fiberModes.includes(s.mode)) throw Error('Modo de fibra desconocido.');
  if (![512, 1024, 2048, 4096].includes(s.resolution) || s.resolution > maxTexture)
    throw Error(
      'Campo no compatible. Anchos disponibles hasta ' +
        Math.min(maxTexture, 4096) +
        ' px. Un campo de 4096 ocupa 128 MiB por copia.',
    );
  if (s.near >= s.far) throw Error('El inicio del LOD debe ser menor que el final.');
  const bounds: Partial<Record<keyof FiberSettings, [number, number]>> = {
    density: [1 / areaMM, limitDensity],
    length: [20, 3000],
    thickness: [2, 350],
    segments: [1, 12],
    near: [0, 100],
    far: [0.001, 100],
    distance: [0.001, 100],
    transition: [1, 3],
    region: [12, 3000],
    zone: [12, 3000],
    shading: [1, 3],
    aa: [0, 3],
    stiffness: [0.1, 10],
    damping: [0.1, 10],
    radius: [0.5, 15],
    recovery: [0.03, 120],
    precision: [1, 3],
    hz: [30, 1440],
    magnification: [0.05, 12],
  };
  for (const [k, [min, max]] of Object.entries(bounds)) {
    const value = Number(s[k as keyof FiberSettings]);
    if (!Number.isFinite(value) || value < min || value > max)
      throw Error(k + ' fuera del intervalo ' + min.toFixed(3) + ' – ' + max + '.');
  }
  for (const k of ['segments', 'transition', 'shading', 'aa', 'precision', 'hz'] as const)
    if (!Number.isInteger(s[k])) throw Error('Se necesita un valor entero para ' + k + '.');
}
