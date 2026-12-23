import * as T from "three/webgpu";
import {
  attribute,
  float,
  int,
  ivec2,
  mix,
  normalize,
  step,
  textureLoad,
  transformNormalToView,
  varying,
  vec3,
  vertexIndex,
} from "three/tsl";
import { openPack, type Attribute } from "../pack.js";
import type { Clip } from "./casts.js";

export type Kind =
  | "man"
  | "youth"
  | "priest"
  | "trumpeter"
  | "harpist"
  | "cymbalist"
  | "ox"
  | "sheep"
  | "lamb";
type Manifest = Record<
  Kind,
  {
    count: number;
    clips: Record<string, Clip>;
    place: Attribute;
    shade: Attribute;
    index: Attribute;
  }
>;
type Model = {
  geometry: T.BufferGeometry;
  frames: T.DataTexture;
  clips: Record<string, Clip>;
};
export type Models = Record<Kind, Model>;

let pending: Promise<Models> | undefined;
export function loadCrowd(url: string) {
  return (pending ??= (async () => {
    const { header, attribute } = await openPack<Manifest>(
      url,
      T.BufferAttribute,
    );
    return Object.fromEntries(
      Object.entries(header).map(
        ([kind, { count, clips, place, shade, index }]) => {
          const packed = attribute(place).array;
          const total = packed.length / (count * 3);
          const order = attribute(index);
          const geometry = new T.BufferGeometry();
          // Two rows per pose: the places and the normals of every vertex.
          const data = new Float32Array(count * total * 2 * 4);
          const at = new Float32Array(count * 3);
          for (let f = 0; f < total; f++) {
            for (let i = 0; i < count * 3; i++)
              at[i] = packed[f * count * 3 + i] / 8191 - 4;
            const g = new T.BufferGeometry();
            g.setAttribute("position", new T.BufferAttribute(at, 3));
            g.setIndex(order);
            g.computeVertexNormals();
            const n = g.attributes.normal;
            for (let i = 0; i < count; i++) {
              data.set(at.subarray(i * 3, i * 3 + 3), (2 * f * count + i) * 4);
              data.set(
                [n.getX(i), n.getY(i), n.getZ(i)],
                ((2 * f + 1) * count + i) * 4,
              );
            }
            if (!f) {
              geometry.setAttribute(
                "position",
                new T.BufferAttribute(at.slice(), 3),
              );
              geometry.setAttribute("normal", n);
            }
          }
          const frames = new T.DataTexture(
            data,
            count,
            total * 2,
            T.RGBAFormat,
            T.FloatType,
          );
          frames.needsUpdate = true;
          const s = attribute(shade).array;
          const color = new Float32Array(count * 4);
          for (let i = 0; i < color.length; i++)
            color[i] = i % 4 < 3 ? (s[i] / 255) ** 2 : s[i];
          geometry.setAttribute("dye", new T.BufferAttribute(color, 4));
          geometry.setIndex(order);
          return [kind, { geometry, frames, clips }];
        },
      ),
    ) as Models;
  })().catch(error => {
    pending = undefined;
    throw error;
  }));
}

export type Member = {
  x: number;
  z: number;
  y?: number;
  heading: number;
  size?: number;
  // Colors of the robe and of the headdress. White keeps the undyed linen.
  robe?: number;
  head?: number;
};
const white = 0xffffff;

// Many people drawn together. Each one is a place in the recorded poses.
export class Crowd {
  readonly mesh: T.Mesh;
  private readonly pose: T.InstancedBufferAttribute;
  private readonly spot: T.InstancedBufferAttribute;
  private readonly clips: Record<string, Clip>;
  constructor(
    model: Model,
    readonly members: Member[],
  ) {
    const n = members.length;
    this.clips = model.clips;
    const g = new T.InstancedBufferGeometry();
    g.instanceCount = n;
    g.index = model.geometry.index;
    for (const name of ["position", "normal", "dye"])
      g.setAttribute(name, model.geometry.attributes[name]);
    this.spot = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.pose = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.pose.setUsage(T.DynamicDrawUsage);
    this.spot.setUsage(T.DynamicDrawUsage);
    const robe = new Float32Array(n * 3),
      head = new Float32Array(n * 3);
    const c = new T.Color();
    members.forEach((m, i) => {
      this.put(i, m.x, m.z, m.heading, m.y);
      c.setHex(m.robe ?? white).toArray(robe, i * 3);
      c.setHex(m.head ?? white).toArray(head, i * 3);
    });
    g.setAttribute("spot", this.spot);
    g.setAttribute("pose", this.pose);
    g.setAttribute("robe", new T.InstancedBufferAttribute(robe, 3));
    g.setAttribute("scarf", new T.InstancedBufferAttribute(head, 3));
    const mat = new T.MeshStandardNodeMaterial({ roughness: 0.88 });
    const spot = attribute<"vec4">("spot", "vec4"),
      pose = attribute<"vec4">("pose", "vec4"),
      dye = attribute<"vec4">("dye", "vec4");
    const read = (row: T.Node<"float">, k: number) =>
      textureLoad(model.frames, ivec2(int(vertexIndex), int(row).mul(2).add(k)))
        .xyz;
    const blend = (k: number) => mix(read(pose.x, k), read(pose.y, k), pose.z);
    // Heading as a turn around Y, with the size of the person.
    const turn = (p: T.Node<"vec3">) => {
      const s = spot.w.sin(),
        cos = spot.w.cos();
      return vec3(
        p.x.mul(cos).add(p.z.mul(s)),
        p.y,
        p.z.mul(cos).sub(p.x.mul(s)),
      );
    };
    mat.positionNode = turn(blend(0) as T.Node<"vec3">)
      .mul(pose.w)
      .add(vec3(spot.x, spot.y, spot.z));
    mat.normalNode = normalize(
      varying(transformNormalToView(turn(blend(1) as T.Node<"vec3">))),
    );
    const part = dye.w;
    const isRobe = step(0.5, part).mul(step(part, 1.5)),
      isHead = step(1.5, part).mul(step(part, 2.5)),
      isMetal = varying(step(2.5, part).mul(step(part, 3.5)));
    const tint = mix(
      mix(vec3(1), attribute<"vec3">("robe", "vec3"), isRobe),
      attribute<"vec3">("scarf", "vec3"),
      isHead,
    );
    mat.colorNode = varying(dye.xyz.mul(tint));
    mat.metalnessNode = isMetal.mul(0.8);
    mat.roughnessNode = mix(float(0.88), float(0.28), isMetal);
    mat.side = T.DoubleSide;
    this.mesh = new T.Mesh(g, mat);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.raycast = () => {};
    this.every(() => ["calm", 0]);
  }
  get size() {
    return this.members.length;
  }
  put(i: number, x: number, z: number, heading: number, y?: number) {
    this.spot.setXYZW(i, x, y ?? this.members[i].y ?? 0, z, heading);
    this.spot.needsUpdate = true;
  }
  // Choose a clip and a moment for everyone. A loop wraps from 1 back to 0,
  // and a gesture ends at 1.
  every(at: (i: number, member: Member) => [clip: string, moment: number]) {
    this.members.forEach((m, i) => {
      const [name, u] = at(i, m);
      const { from, count } = this.clips[name] ?? Object.values(this.clips)[0];
      let a: number, b: number, k: number;
      if (name === "kneel") {
        const f = T.MathUtils.clamp(u, 0, 1) * (count - 1);
        a = Math.min(count - 2, Math.floor(f));
        b = a + 1;
        k = f - a;
      } else {
        const f = (((u % 1) + 1) % 1) * count;
        a = Math.floor(f) % count;
        b = (a + 1) % count;
        k = f - Math.floor(f);
      }
      this.pose.setXYZW(i, from + a, from + b, k, m.size ?? 1);
    });
    this.pose.needsUpdate = true;
  }
  has(clip: string) {
    return clip in this.clips;
  }
}
// Undyed wool, madder, indigo and walnut.
export const robes = [
  0xb99c74, 0x8a6244, 0x66727f, 0x99503d, 0xd8c8a4, 0x7b6f50, 0x4d5767,
  0xb3965f, 0xe3d8bd,
];
export const scarves = [0xe6d6b4, 0xcfb98f, 0xf1e6cd, 0xb7a07a];
