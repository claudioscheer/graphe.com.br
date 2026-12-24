// Run the same procedural builders as the editor at publish time. Keep the
// scene tree (cut planes, movable curtains and pickable groups) intact.
import { createCanvas, Path2D } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { readFile, writeFile } from "node:fs/promises";
import { BufferAttribute, Mesh } from "three/webgpu";
import { structures } from "./.emit/structures.js";
import { terrain } from "./.emit/desert.js";

// Keep mesh data lossless and four-byte aligned for typed array views.
function packer() {
  const chunks = [];
  let offset = 0;
  return {
    attribute(a) {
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
    },
    finish(manifest) {
      const header = Buffer.from(JSON.stringify(manifest));
      const length = Buffer.alloc(4);
      length.writeUInt32LE(header.length);
      return gzipSync(
        Buffer.concat([
          length,
          header,
          Buffer.alloc((4 - (header.length % 4)) % 4),
          ...chunks,
        ]),
        { level: 9 },
      );
    },
  };
}

// Sculpting takes some seconds, so reuse the result until its sources change.
export async function bakeFigures() {
  const sources = [
    "sculpt",
    "rig",
    "people",
    "people-wraps",
    "beast-rig",
    "beasts",
  ];
  const hash = createHash("sha256");
  for (const name of sources) hash.update(await readFile(`.emit/${name}.js`));
  const cache = `.emit/figures-${hash.digest("hex").slice(0, 16)}.bin`;
  const saved = await readFile(cache).catch(() => undefined);
  if (saved) return saved;
  const { people } = await import("./.emit/people.js");
  const { beasts } = await import("./.emit/beasts.js");
  const pack = packer();
  const manifest = Object.fromEntries(
    Object.entries({ ...people(), ...beasts() }).map(([name, g]) => [
      name,
      {
        ...g.userData,
        parts: Object.fromEntries(
          Object.entries(g.attributes).map(([k, a]) => [k, pack.attribute(a)]),
        ),
        index: pack.attribute(g.index),
      },
    ]),
  );
  const bytes = pack.finish(manifest);
  await writeFile(cache, bytes);
  return bytes;
}

async function asset(dir, label, ext, bytes) {
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
  const name = label + "-" + hash + "." + ext;
  await writeFile(dir + "/" + name, bytes);
  return "/assets/tabernacle/" + name;
}
function drawing() {
  globalThis.document = { createElement: () => createCanvas(1, 1) };
  globalThis.Path2D = Path2D;
}

// Pack a set of models with their materials and textures.
async function bakeScene(dir, label, models, fine = true) {
  const images = [],
    materials = [];
  const pack = packer();
  const { attribute } = pack;
  const materialIds = new Map(),
    textures = new Map(),
    shared = new Map();
  // Fractions finer than the eye can tell only make the download larger.
  const steps = { position: 2048, normal: 100, uv: 2048 };
  function shape(g) {
    if (shared.has(g)) return shared.get(g);
    if (!fine)
      for (const [k, a] of Object.entries(g.attributes))
        if (steps[k])
          a.array.forEach((v, i) => {
            a.array[i] = Math.round(v * steps[k]) / steps[k];
          });
    const item = {
      attributes: Object.fromEntries(
        Object.entries(g.attributes).map(([k, a]) => [k, attribute(a)]),
      ),
    };
    if (g.index) item.index = attribute(g.index);
    shared.set(g, item);
    return item;
  }
  function finish(mat) {
    if (materialIds.has(mat)) return materialIds.get(mat);
    const i = materials.length;
    materialIds.set(mat, i);
    const { map, normalMap } = mat;
    const copy = mat.clone();
    copy.map = copy.bumpMap = copy.normalMap = null;
    copy.userData = {};
    const params = copy.toJSON();
    delete params.uuid;
    const save = (texture, quality) => {
      if (!texture) return;
      if (!textures.has(texture))
        textures.set(
          texture,
          images.push(
            asset(
              dir,
              "surface",
              "webp",
              texture.image.toBuffer("image/webp", quality),
            ),
          ) - 1,
        );
      return textures.get(texture);
    };
    materials.push({
      params,
      texture: save(map, 89),
      relief: save(normalMap, 93),
      space: map?.colorSpace,
    });
    return i;
  }
  function node(o) {
    const item = {
      position: o.position.toArray(),
      rotation: o.quaternion.toArray(),
      scale: o.scale.toArray(),
      userData: o.userData,
    };
    if (o.isMesh) {
      item.surface = finish(o.material);
      Object.assign(item, shape(o.geometry));
      item.cast = o.castShadow;
      item.receive = o.receiveShadow;
    } else item.children = o.children.map(node);
    return item;
  }
  const roots = Object.fromEntries(
    Object.entries(models).map(([id, o]) => [id, node(o)]),
  );
  const scene = await asset(
    dir,
    label,
    "bin",
    pack.finish({ roots, materials }),
  );
  return { scene, images: await Promise.all(images) };
}

export async function bake(dir) {
  drawing();
  const scene = await bakeScene(dir, "sanctuary", {
    ...structures(),
    ground: terrain(),
  });
  const figures = await asset(dir, "figures", "bin", await bakeFigures());
  return { ...scene, figures };
}

// Solomon's Temple shares the people and the animals of the Tabernacle. They
// also stand as statues and, much simplified, as the crowd.
export async function bakeTemple(dir, figures) {
  drawing();
  const [
    { surfaces },
    { structures: building },
    { vessels },
    { cherubim },
    { sanctuaryFinishes },
    { project },
    casts,
    { restoreFigures },
  ] = await Promise.all(
    [
      "temple/surfaces",
      "temple/house",
      "temple/vessels",
      "temple/cherubim",
      "textiles",
      "temple/build",
      "temple/casts",
      "figures",
    ].map(name => import(`./.emit/${name}.js`)),
  );
  const bytes = await readFile("dist" + figures);
  const cast = await restoreFigures(
    "data:application/octet-stream;base64," + bytes.toString("base64"),
  );
  const finishes = surfaces();
  const models = {
    ...building(finishes, sanctuaryFinishes().cherubim),
    ...vessels(finishes),
    cherubim: cherubim(finishes, casts.guardian(cast)),
    ox: new Mesh(project(casts.ox(cast), finishes.bronze), finishes.bronze),
  };
  const scene = await bakeScene(dir, "temple", models, false);
  const pack = packer();
  const manifest = Object.fromEntries(
    [
      ...Object.entries(casts.shapes).map(([name, shape]) => [
        name,
        casts.crowdModel(cast, shape),
      ]),
      ...Object.keys(casts.herd).map(name => [
        name,
        casts.herdModel(cast, name),
      ]),
    ].map(([name, model]) => {
      const count = model.part.length;
      const place = new Uint16Array(count * 3 * model.frames.length);
      // Cubits, with room for an ox from nose to tail.
      model.frames.forEach((frame, f) =>
        frame.forEach((value, i) => {
          place[f * count * 3 + i] = Math.round((value + 4) * 8191);
        }),
      );
      const shade = new Uint8Array(count * 4);
      model.part.forEach((part, i) => {
        for (let j = 0; j < 3; j++)
          shade[4 * i + j] =
            255 * Math.sqrt(Math.min(1, Math.max(0, model.color[3 * i + j])));
        shade[4 * i + 3] = part;
      });
      return [
        name,
        {
          count,
          clips: model.clips,
          place: pack.attribute(new BufferAttribute(place, 3)),
          shade: pack.attribute(new BufferAttribute(shade, 4)),
          index: pack.attribute(
            new BufferAttribute(new Uint32Array(model.index), 1),
          ),
        },
      ];
    }),
  );
  const crowd = await asset(dir, "crowd", "bin", pack.finish(manifest));
  return { ...scene, figures, crowd };
}
