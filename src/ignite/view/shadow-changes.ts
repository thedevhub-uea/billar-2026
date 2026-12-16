import * as T from 'three';

// Studio uses one directional shadow, opaque meshes and dynamic basket positions.
// Compare after world matrices have been updated, before Three draws the shadow map.
export class ShadowChanges {
  private values: number[] = [];
  private index = 0;
  private dirty = false;
  private check(value: number) {
    if (this.values[this.index] !== value) this.dirty = true;
    this.values[this.index++] = value;
  }
  private matrix(m: T.Matrix4) {
    for (const x of m.elements) this.check(x);
  }
  private visit = (obj: T.Object3D) => {
    if (!obj.castShadow || !(obj instanceof T.Mesh)) return;
    this.check(obj.id);
    this.check(obj.geometry.id);
    this.check(obj.geometry.attributes.position.version);
    this.matrix(obj.matrixWorld);
    if (Array.isArray(obj.material)) {
      this.dirty = true;
      return;
    }
    this.check(obj.material.id);
    this.check(obj.material.version);
    this.check(+obj.material.visible);
  };
  changed(scene: T.Scene, sun: T.DirectionalLight) {
    this.index = 0;
    this.dirty = false;
    this.matrix(sun.matrixWorld);
    this.matrix(sun.target.matrixWorld);
    this.matrix(sun.shadow.camera.projectionMatrix);
    scene.traverseVisible(this.visit);
    if (this.index !== this.values.length) this.dirty = true;
    this.values.length = this.index;
    return this.dirty;
  }
}
