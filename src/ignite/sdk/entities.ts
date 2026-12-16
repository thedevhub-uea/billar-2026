import { Object3D } from 'three';
export type Prefab<T> = { components: T; tags?: string[]; position?: [number, number, number] };
export class Entity<T> extends Object3D {
  readonly tags: Set<string>;
  readonly components: T;
  constructor(prefab: Prefab<T>) {
    super();
    this.components = structuredClone(prefab.components);
    this.tags = new Set(prefab.tags);
    if (prefab.position) this.position.fromArray(prefab.position);
  }
  snapshot(): Prefab<T> {
    return {
      components: structuredClone(this.components),
      tags: [...this.tags],
      position: this.position.toArray(),
    };
  }
}

/** Stable non-recycled Object3D IDs. Parent transforms are propagated by Three. */
export class Entities<T extends object> {
  readonly root = new Object3D();
  private byId = new Map<number, Entity<T>>();
  add(prefab: Prefab<T>, parent?: Entity<T>) {
    if (parent && !this.byId.has(parent.id)) throw Error('Unknown parent');
    const e = new Entity(prefab);
    this.byId.set(e.id, e);
    (parent ?? this.root).add(e);
    return e;
  }
  remove(e: Entity<T>) {
    if (!this.byId.has(e.id)) return;
    e.traverse((child) => this.byId.delete(child.id));
    e.removeFromParent();
  }
  get(id: number) {
    return this.byId.get(id);
  }
  each(key: keyof T, fn: (entity: Entity<T>) => void, tag?: string) {
    this.root.traverseVisible((node) => {
      const e = this.byId.get(node.id);
      if (e && Object.hasOwn(e.components, key) && (!tag || e.tags.has(tag))) fn(e);
    });
  }
  dispose() {
    this.byId.clear();
    this.root.clear();
  }
}
