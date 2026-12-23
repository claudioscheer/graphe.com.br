import type * as T from "three/webgpu";

// The build writes attributes with grouped, delta-encoded bytes.
const arrays = { Float32Array, Uint32Array, Uint16Array, Uint8Array };
export type Attribute = {
  type: keyof typeof arrays;
  offset: number;
  count: number;
  size: number;
};
export type Pack<H> = { header: H; attribute(a: Attribute): T.BufferAttribute };

export async function openPack<H>(
  url: string,
  Buffer: typeof T.BufferAttribute,
): Promise<Pack<H>> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw Error("Missing scene data");
  const data = await new Response(
    res.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  const length = new DataView(data).getUint32(0, true);
  const start = 4 + Math.ceil(length / 4) * 4;
  const header = JSON.parse(
    new TextDecoder().decode(new Uint8Array(data, 4, length)),
  ) as H;
  return {
    header,
    attribute(a) {
      const values = new arrays[a.type](a.count);
      const bytes = new Uint8Array(values.buffer);
      const packed = new Uint8Array(data, start + a.offset, bytes.length);
      const stride = values.BYTES_PER_ELEMENT * a.size;
      let k = 0;
      for (let lane = 0; lane < stride; lane++) {
        let previous = 0;
        for (let i = lane; i < bytes.length; i += stride) {
          bytes[i] = packed[k++] + previous;
          if (a.size === 1) previous = bytes[i];
        }
      }
      return new Buffer(values, a.size);
    },
  };
}
