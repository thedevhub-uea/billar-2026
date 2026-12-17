import * as T from 'three';

// A CPU-only source. Three initializes the destination from the entire current
// field on first use, including after a context restore. Never bind this source.
export class ClothUpload {
  private source = new T.DataTexture(null, 1, 1, T.RGBAFormat, T.FloatType);
  private offset = new T.Vector2();
  private rows: number[] = [];
  constructor(private renderer: Pick<T.WebGLRenderer, 'copyTextureToTexture'>) {}

  send(map: T.DataTexture, data: Float32Array, width: number, changed: ReadonlySet<number>) {
    const rows = this.rows;
    rows.length = 0;
    for (const y of changed) rows.push(y);
    rows.sort((a, b) => a - b);
    const stride = width * 4;
    for (let i = 0; i < rows.length;) {
      const start = rows[i++]!;
      let end = start + 1;
      while (rows[i] === end) {
        i++;
        end++;
      }
      this.source.image = {
        width,
        height: end - start,
        data: data.subarray(start * stride, end * stride),
      };
      this.renderer.copyTextureToTexture(this.source, map, null, this.offset.set(0, start));
    }
    // Do not retain the old field when the sandbox changes resolution.
    this.source.image.data = null;
  }
}
