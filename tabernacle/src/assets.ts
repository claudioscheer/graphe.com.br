import type * as T from "three/webgpu";
import type { structures } from "./structures.js";

declare const __SCENE__: { scene: string; images: string[] };
const arrays = { Float32Array, Uint16Array, Uint32Array };
type Attribute = {
  type: keyof typeof arrays;
  offset: number;
  count: number;
  size: number;
};
type NodeData = {
  position: number[];
  rotation: number[];
  scale: number[];
  userData: Record<string, unknown>;
} & (
  | { children: NodeData[] }
  | {
      surface: number;
      attributes: Record<string, Attribute>;
      index?: Attribute;
      cast: boolean;
      receive: boolean;
    }
);
type Manifest = {
  roots: Record<string, NodeData>;
  materials: {
    params: Parameters<T.MaterialLoader["parse"]>[0];
    texture?: number;
    space: T.ColorSpace;
  }[];
};

async function geometry() {
  const res = await fetch(__SCENE__.scene);
  if (!res.ok || !res.body) throw Error("Missing sanctuary geometry");
  return new Response(
    res.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
}
export async function loadAssets() {
  const [data, images, T] = await Promise.all([
    geometry(),
    Promise.all(
      __SCENE__.images.map(async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image;
      }),
    ),
    import("three/webgpu"),
  ]);
  const length = new DataView(data).getUint32(0, true);
  const start = 4 + Math.ceil(length / 4) * 4;
  const { roots, materials }: Manifest = JSON.parse(
    new TextDecoder().decode(new Uint8Array(data, 4, length)),
  );
  const parser = new T.MaterialLoader();
  const surfaces = materials.map(({ params, texture, space }) => {
    const mat = parser.parse(params) as T.MeshStandardMaterial;
    if (texture !== undefined) {
      const map = new T.Texture(images[texture]);
      map.needsUpdate = true;
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
      map.colorSpace = space;
      mat.map = mat.bumpMap = map;
    }
    return mat;
  });
  function attr(a: Attribute) {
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
    return new T.BufferAttribute(values, a.size);
  }
  function restore(n: NodeData): T.Mesh | T.Group {
    let obj: T.Group | T.Mesh;
    if ("children" in n) {
      obj = new T.Group();
      for (const child of n.children) obj.add(restore(child));
    } else {
      const g = new T.BufferGeometry();
      for (const [name, a] of Object.entries(n.attributes))
        g.setAttribute(name, attr(a));
      if (n.index) g.setIndex(attr(n.index));
      obj = new T.Mesh(g, surfaces[n.surface]);
      obj.castShadow = n.cast;
      obj.receiveShadow = n.receive;
    }
    obj.position.fromArray(n.position);
    obj.quaternion.fromArray(n.rotation);
    obj.scale.fromArray(n.scale);
    obj.userData = n.userData;
    return obj;
  }
  const { ground, ...models } = roots;
  const objects = Object.fromEntries(
    Object.entries(models).map(([id, data]) => [id, restore(data)]),
  ) as ReturnType<typeof structures>;
  return { objects, ground: restore(ground) as T.Mesh };
}
