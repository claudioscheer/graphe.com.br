import * as T from "three/webgpu";
import { openPack, type Attribute } from "./pack.js";

declare const __SCENE__: { figures: string };

// Restore the compact attributes written by the sculptor.
export type Figures = Record<string, T.BufferGeometry>;
export function unpack(g: T.BufferGeometry) {
  const { min, size } = g.userData as { min: number[]; size: number[] };
  const packed = g.attributes.position.array;
  const place = new Float32Array(packed.length);
  for (let i = 0; i < packed.length; i++)
    place[i] = min[i % 3] + (packed[i] / 65535) * size[i % 3];
  const shade = g.attributes.color.array;
  const colors = new Float32Array((shade.length / 4) * 3);
  for (let i = 0, j = 0; i < shade.length; i++)
    if (i % 4 < 3) colors[j++] = (shade[i] / 255) ** 2;
  const weights = Float32Array.from(
    g.attributes.skinWeight.array,
    w => w / 255,
  );
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.BufferAttribute(place, 3));
  out.setAttribute("color", new T.BufferAttribute(colors, 3));
  out.setAttribute("skinIndex", g.attributes.skinIndex);
  out.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
  out.setIndex(g.index);
  out.computeVertexNormals();
  return out;
}

type Manifest = Record<
  string,
  {
    min: number[];
    size: number[];
    parts: Record<string, Attribute>;
    index: Attribute;
  }
>;
let pending: Promise<Figures> | undefined;
// People and animals arrive only once a ceremony or a garment needs them.
export function loadFigures(url = __SCENE__.figures) {
  return (pending ??= restoreFigures(url).catch(error => {
    pending = undefined;
    throw error;
  }));
}
export async function restoreFigures(url: string) {
    const { header, attribute } = await openPack<Manifest>(
      url,
      T.BufferAttribute,
    );
    const out: Figures = {};
    for (const [name, { min, size, parts, index }] of Object.entries(header)) {
      const g = new T.BufferGeometry();
      for (const [key, a] of Object.entries(parts))
        g.setAttribute(key, attribute(a));
      g.setIndex(attribute(index));
      g.userData = { min, size };
      out[name] = unpack(g);
      // Yield between figures to keep the current view moving.
      await new Promise(done => setTimeout(done));
    }
    return out;
}
