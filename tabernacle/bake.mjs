// Run the same procedural builders as the editor at publish time. Keep the
// scene tree (cut planes, movable curtains and pickable groups) intact.
import { createCanvas, Path2D } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { writeFile } from "node:fs/promises";
import { structures } from "./.emit/structures.js";
import { terrain } from "./.emit/desert.js";

export async function bake(dir) {
  globalThis.document = { createElement: () => createCanvas(1, 1) };
  globalThis.Path2D = Path2D;
  const images = [],
    materials = [],
    chunks = [];
  const materialIds = new Map();
  let offset = 0;
  async function asset(label, ext, bytes) {
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
    const name = label + "-" + hash + "." + ext;
    await writeFile(dir + "/" + name, bytes);
    return "/assets/tabernacle/" + name;
  }
  function finish(mat) {
    if (materialIds.has(mat)) return materialIds.get(mat);
    const i = materials.length;
    materialIds.set(mat, i);
    const map = mat.map;
    const copy = mat.clone();
    copy.map = copy.bumpMap = null;
    const params = copy.toJSON();
    delete params.uuid;
    const texture = map
      ? images.push(
          asset("surface", "webp", map.image.toBuffer("image/webp", 89)),
        ) - 1
      : undefined;
    materials.push({ params, texture, space: map?.colorSpace });
    return i;
  }
  // Keep mesh data lossless and four-byte aligned for typed array views.
  function attribute(a) {
    const bytes = Buffer.from(
      a.array.buffer,
      a.array.byteOffset,
      a.array.byteLength,
    );
    const item = {
      offset,
      count: a.array.length,
      size: a.itemSize,
      type: a.array.constructor.name,
    };
    // Group like bytes of successive vertices. Delta-encode the regular
    // triangle index patterns, including the large terrain grid.
    const stride = a.array.BYTES_PER_ELEMENT * a.itemSize;
    const packed = Buffer.alloc(bytes.length);
    let k = 0;
    for (let lane = 0; lane < stride; lane++) {
      let previous = 0;
      for (let i = lane; i < bytes.length; i += stride) {
        packed[k++] = bytes[i] - previous;
        if (a.itemSize === 1) previous = bytes[i];
      }
    }
    chunks.push(packed);
    offset += bytes.length;
    if (offset % 4) {
      chunks.push(Buffer.alloc(4 - (offset % 4)));
      offset += 4 - (offset % 4);
    }
    return item;
  }
  function node(o) {
    const item = {
      position: o.position.toArray(),
      rotation: o.quaternion.toArray(),
      scale: o.scale.toArray(),
      userData: o.userData,
    };
    if (o.isMesh) {
      const g = o.geometry;
      item.surface = finish(o.material);
      item.attributes = Object.fromEntries(
        Object.entries(g.attributes).map(([k, a]) => [k, attribute(a)]),
      );
      if (g.index) item.index = attribute(g.index);
      item.cast = o.castShadow;
      item.receive = o.receiveShadow;
    } else item.children = o.children.map(node);
    return item;
  }
  const roots = Object.fromEntries(
    Object.entries({ ...structures(), ground: terrain() }).map(([id, o]) => [
      id,
      node(o),
    ]),
  );
  const header = Buffer.from(JSON.stringify({ roots, materials }));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(header.length);
  const data = Buffer.concat([
    length,
    header,
    Buffer.alloc((4 - (header.length % 4)) % 4),
    ...chunks,
  ]);
  const scene = await asset("sanctuary", "bin", gzipSync(data, { level: 7 }));
  return { scene, images: await Promise.all(images) };
}
