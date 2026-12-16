import { it, expect } from 'vitest';
import * as T from 'three';
import { ShadowChanges } from '../src/reality/view/shadow-changes';
it('invalidates directional depth on movement, deformation, lighting or removal', () => {
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(),
    mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial());
  scene.add(sun, mesh);
  mesh.castShadow = true;
  const cache = new ShadowChanges();
  const changed = () => {
    scene.updateMatrixWorld();
    return cache.changed(scene, sun);
  };
  expect(changed()).toBe(true);
  expect(changed()).toBe(false);
  mesh.position.y = 0.2;
  expect(changed()).toBe(true);
  mesh.geometry.attributes.position!.needsUpdate = true;
  expect(changed()).toBe(true);
  sun.position.x++;
  expect(changed()).toBe(true);
  mesh.visible = false;
  expect(changed()).toBe(true);
  expect(changed()).toBe(false);
});
