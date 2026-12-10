/** Frees the GPU memory of a Three.js subtree (geometries, materials and their textures). */
import type { Material, Object3D, Texture } from 'three';

const TEXTURE_KEYS = [
  'map',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'emissiveMap',
  'envMap',
  'lightMap',
  'metalnessMap',
  'normalMap',
  'roughnessMap',
  'specularMap',
] as const;

export interface DisposeOptions {
  /** Textures owned by someone else (e.g. the ball texture cache) that must survive. */
  keepTextures?: ReadonlySet<Texture>;
}

export function disposeMaterial(material: Material, options: DisposeOptions = {}): void {
  const record = material as unknown as Record<string, unknown>;
  for (const key of TEXTURE_KEYS) {
    const texture = record[key] as Texture | null | undefined;
    if (texture && !options.keepTextures?.has(texture)) texture.dispose();
  }
  material.dispose();
}

/** Disposes everything under `root` and detaches it from its parent. */
export function disposeObject(root: Object3D, options: DisposeOptions = {}): void {
  const materials = new Set<Material>();
  root.traverse((node) => {
    const mesh = node as Object3D & {
      geometry?: { dispose(): void };
      material?: Material | Material[];
    };
    mesh.geometry?.dispose();
    const list = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
        ? [mesh.material]
        : [];
    for (const m of list) materials.add(m);
  });
  for (const material of materials) disposeMaterial(material, options);
  root.removeFromParent();
}
