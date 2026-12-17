// Sandbox only. A slow presentation clock alone does not establish GPU pressure.
export class ResolutionController {
  private frames: number[] = [];
  private gpu: number[] = [];
  private cpu: number[] = [];
  private level = 0;
  private missing = 0;
  private stable = 0;
  private cooldown = 0;
  private clear() {
    this.frames.length = this.cpu.length = this.gpu.length = 0;
  }
  reset() {
    this.clear();
    this.missing = this.level = this.stable = this.cooldown = 0;
    return 1;
  }
  sample(ms: number, cpu: number, gpu: number) {
    // Never infer graphics load from presentation stalls alone. Drop a
    // fragmented window if queries stop arriving, holding the current scale.
    if (
      !Number.isFinite(cpu) ||
      cpu < 0 ||
      !Number.isFinite(gpu) ||
      gpu <= 0 ||
      !(ms > 0 && ms < 150)
    ) {
      if (++this.missing >= 30) {
        this.stable = 0;
        this.clear();
      }
      return 1 - 0.05 * this.level;
    }
    this.missing = 0;
    if (this.cooldown > 0) this.cooldown--;
    else {
      this.frames.push(ms);
      this.cpu.push(cpu);
      this.gpu.push(gpu);
      if (this.frames.length === 90) {
        for (const a of [this.frames, this.gpu, this.cpu]) a.sort((x, y) => x - y);
        const busy = this.frames[85]! > 19 && this.gpu[85]! > 16 && this.gpu[44]! > this.cpu[44]!;
        const comfortable = this.gpu[85]! < 12 && this.frames[85]! < 18 && this.frames[89]! < 25;
        this.stable = comfortable ? this.stable + 1 : 0;
        const next = busy
          ? Math.min(5, this.level + 1)
          : this.stable >= 3
            ? Math.max(0, this.level - 1)
            : this.level;
        if (next !== this.level) {
          this.level = next;
          this.cooldown = 90;
          this.stable = 0;
        }
        this.clear();
      }
    }
    return 1 - 0.05 * this.level;
  }
}
