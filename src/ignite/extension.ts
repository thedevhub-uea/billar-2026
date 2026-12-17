/**
 * Optional sandbox extension. It lets a host project add one panel and follow the shots
 * without IGNITE knowing anything about it. With no extension nothing changes.
 */
export interface Extension {
  /** Panel and command ID. */
  id: string;
  title: string;
  /** Keyboard shortcut, in lower case. */
  key: string;
  panel(): string;
  /** Return true when the command is fully handled. */
  command(name: string): boolean;
  /** A scene is about to be loaded. */
  beforeLoad(): void;
  /** Return false to refuse the shot. */
  beforeShot(): boolean;
  /** Runs every frame after the simulation. */
  update(): void;
}
