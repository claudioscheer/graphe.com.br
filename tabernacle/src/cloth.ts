import * as T from "three/webgpu";
const { sin, cos, PI } = Math;

export function clothMap(data: Uint8Array, size: number) {
  const map = new T.DataTexture(data, size, size);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
// Fine crossed threads and occasional darker slubs. Keep one mipmapped
// texture across the animated clothing and the close-up view.
function linen() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const thread =
        sin((x * PI) / 2 + 0.13 * cos((y * PI) / 32)) +
        cos((y * PI) / 2 + 0.16 * sin((x * PI) / 16));
      const slub =
        sin((y * PI) / 8) * cos((x * PI) / 64) +
        sin((x * PI) / 4) * sin((y * PI) / 128);
      const light = Math.min(255, 237 + 13 * thread + 5 * slub);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = light;
      data[i + 3] = 255;
    }
  return clothMap(data, size);
}
export const linenWeave = linen();
