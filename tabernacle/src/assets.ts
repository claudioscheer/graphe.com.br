import type * as T from "three/webgpu";
import type { structures } from "./structures.js";
import { openPack, type Attribute } from "./pack.js";

type Source = { scene: string; images: string[] };
declare const __SCENE__: Source;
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
    relief?: number;
    space: T.ColorSpace;
  }[];
};

export async function loadScene(source: Source) {
  const [pack, images, T] = await Promise.all([
    import("three/webgpu").then(T =>
      openPack<Manifest>(source.scene, T.BufferAttribute),
    ),
    Promise.all(
      source.images.map(async src => {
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
  const load = (image: number, space: T.ColorSpace) => {
    const map = new T.Texture(images[image]);
    map.needsUpdate = true;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    map.colorSpace = space;
    return map;
  };
  const surfaces = materials.map(({ params, texture, relief, space }) => {
    const mat = parser.parse(params) as T.MeshStandardMaterial;
    if (texture !== undefined) mat.map = load(texture, space);
    // A carved surface has normals of its own. Others reuse their color.
    if (relief !== undefined) mat.normalMap = load(relief, T.NoColorSpace);
    else mat.bumpMap = mat.map;
    return mat;
  });
  // Copies of one model share its geometry.
  const shapes = new Map<number, T.BufferGeometry>();
  function restore(n: NodeData): T.Mesh | T.Group {
    let obj: T.Group | T.Mesh;
    if ("children" in n) {
      obj = new T.Group();
      for (const child of n.children) obj.add(restore(child));
    } else {
      const key = n.attributes.position.offset;
      let g = shapes.get(key);
      if (!g) {
        shapes.set(key, (g = new T.BufferGeometry()));
        for (const [name, a] of Object.entries(n.attributes))
          g.setAttribute(name, attr(a));
        if (n.index) g.setIndex(attr(n.index));
      }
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
  return Object.fromEntries(
    Object.entries(roots).map(([id, data]) => [id, restore(data)]),
  );
}
export async function loadAssets() {
  const { ground, ...objects } = await loadScene(__SCENE__);
  return {
    objects: objects as ReturnType<typeof structures>,
    ground: ground as T.Mesh,
  };
}
