import type * as T from "three/webgpu";
import type { structures } from "./structures.js";
import { openPack, type Attribute } from "./pack.js";

declare const __SCENE__: { scene: string; images: string[]; figures: string };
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

export async function loadAssets() {
  const [pack, images, T] = await Promise.all([
    import("three/webgpu").then(T =>
      openPack<Manifest>(__SCENE__.scene, T.BufferAttribute),
    ),
    Promise.all(
      __SCENE__.images.map(async src => {
        const image = new Image();
        // Keep the textures readable when another host serves the assets.
        image.crossOrigin = "anonymous";
        image.src = src;
        await image.decode();
        return image;
      }),
    ),
    import("three/webgpu"),
  ]);
  const { roots, materials } = pack.header;
  const attr = pack.attribute;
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
