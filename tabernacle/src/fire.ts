import * as T from "three/webgpu";
import {
  float,
  mix,
  modelPosition,
  mx_fractal_noise_float,
  mx_noise_float,
  smoothstep,
  uniform,
  uv,
  vec3,
} from "three/tsl";

const { lerp } = T.MathUtils;
const clock = () => uniform(0);
type Clock = ReturnType<typeof clock>;
const hash = (i: number, k: number) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

// Flames are upright cards whose edges are eaten away by rising noise.
// All of them read one clock, so a paused lesson also holds its fire.
function flameMaterial(time: Clock) {
  const m = new T.SpriteNodeMaterial();
  const seed = modelPosition.x.mul(3.7).add(modelPosition.z.mul(5.1));
  const p = uv();
  const x = p.x.sub(0.5).mul(2);
  const sway = mx_noise_float(vec3(p.y.mul(1.7).sub(time.mul(1.5)), seed, 0))
    .mul(p.y)
    .mul(0.5);
  const across = x.add(sway);
  const turbulence = mx_fractal_noise_float(
    vec3(
      across.mul(2.1),
      p.y.mul(2.3).sub(time.mul(2.1)),
      seed.add(time.mul(0.35)),
    ),
    3,
  );
  // Narrow tongues over a broad base.
  const body = float(1)
    .sub(across.abs().div(float(0.94).sub(p.y.mul(0.72))))
    .sub(p.y.mul(0.62))
    .add(turbulence.mul(p.y.mul(0.95).add(0.24)));
  const heat = smoothstep(0, 0.75, body);
  const ember = vec3(0.85, 0.15, 0.012),
    orange = vec3(1.05, 0.48, 0.03),
    yellow = vec3(1.1, 0.92, 0.2);
  m.colorNode = mix(
    mix(ember, orange, smoothstep(0.04, 0.34, heat)),
    yellow,
    smoothstep(0.42, 0.98, heat),
  );
  m.opacityNode = smoothstep(0.03, 0.34, heat)
    .mul(smoothstep(0, 0.09, p.y))
    .mul(0.86);
  m.transparent = true;
  m.depthWrite = false;
  m.blending = T.AdditiveBlending;
  return m;
}

function smokeMaterial(time: Clock, tone: number) {
  const m = new T.SpriteNodeMaterial();
  const p = uv().sub(0.5);
  const seed = modelPosition.x.mul(0.31).add(modelPosition.z.mul(0.47));
  const wisps = mx_fractal_noise_float(
    vec3(
      p.x.mul(3.2),
      p.y.mul(3.2).sub(time.mul(0.22)),
      seed.add(time.mul(0.09)),
    ),
    3,
  );
  const round = float(1).sub(p.length().mul(2));
  const strength = uniform(1).onObjectUpdate(
    ({ object }) => object!.userData.alpha ?? 0,
  );
  m.opacityNode = smoothstep(0.02, 0.75, round.add(wisps.mul(0.55)))
    .mul(smoothstep(0, 0.3, round))
    .mul(strength);
  const light = uniform(new T.Color(tone));
  m.colorNode = light.mul(wisps.mul(0.22).add(0.9).add(p.y.mul(0.35)));
  m.transparent = true;
  m.depthWrite = false;
  return { material: m, light };
}

export class Smoke {
  readonly group = new T.Group();
  private readonly clock = clock();
  private readonly puffs: T.Sprite[];
  readonly light: { value: T.Color };
  constructor(
    count: number,
    private readonly shape: {
      height: number;
      start: number;
      end: number;
      drift: number;
      rate: number;
    },
    tone = 0xb9ab9b,
  ) {
    const { material, light } = smokeMaterial(this.clock, tone);
    this.light = light;
    this.puffs = Array.from({ length: count }, () => {
      const puff = new T.Sprite(material);
      puff.raycast = () => {};
      this.group.add(puff);
      return puff;
    });
  }
  update(time: number, strength: number) {
    this.group.visible = strength > 0.01;
    if (!this.group.visible) return;
    this.clock.value = time;
    const { height, start, end, drift, rate } = this.shape;
    this.puffs.forEach((puff, i) => {
      const cycle = i / this.puffs.length + time * rate;
      const u = cycle % 1,
        n = i + 31 * (Math.floor(cycle) % 7);
      const curl = 0.5 * end * u;
      puff.position.set(
        (hash(n, 1) - 0.5) * start * 1.1 +
          drift * u * u +
          curl * 0.34 * Math.sin(u * 7 + n),
        height * u ** 0.9,
        (hash(n, 2) - 0.5) * start * 1.1 +
          curl * 0.34 * Math.cos(u * 6 + n * 2),
      );
      const size = lerp(start, end, u ** 0.8) * (0.8 + 0.4 * hash(n, 3));
      puff.scale.set(size, size * 1.15, 1);
      puff.material.rotation = 0;
      puff.userData.alpha = strength * Math.min(1, u * 7) * (1 - u) ** 1.35;
    });
  }
}

export class Fire {
  readonly group = new T.Group();
  readonly light = new T.PointLight(0xff8c29, 0, 24, 1.7);
  readonly smoke = new Smoke(26, {
    height: 13,
    start: 1.5,
    end: 6.4,
    drift: 3.4,
    rate: 0.085,
  });
  private readonly clock = clock();
  private readonly tongues: {
    card: T.Sprite;
    x: number;
    z: number;
    size: number;
  }[] = [];
  private readonly sparks: T.InstancedMesh<
    T.SphereGeometry,
    T.MeshBasicMaterial
  >;
  private readonly item = new T.Object3D();
  constructor(private readonly radius: number) {
    const material = flameMaterial(this.clock);
    for (let i = 0; i < 17; i++) {
      const card = new T.Sprite(material);
      const a = i * 2.4,
        r = radius * Math.sqrt((i + 0.35) / 17);
      card.center.set(0.5, 0.06);
      card.raycast = () => {};
      this.tongues.push({
        card,
        x: r * Math.cos(a),
        z: r * Math.sin(a),
        size: (1 - 0.42 * (r / radius)) * (0.78 + 0.44 * hash(i, 5)),
      });
      card.position.set(r * Math.cos(a), 0, r * Math.sin(a));
      this.group.add(card);
    }
    this.sparks = new T.InstancedMesh(
      new T.SphereGeometry(1, 5, 4),
      new T.MeshBasicMaterial({
        color: 0xffa040,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
      42,
    );
    this.sparks.frustumCulled = false;
    this.sparks.raycast = () => {};
    this.light.position.y = 1.5;
    this.group.add(this.sparks, this.light, this.smoke.group);
  }
  // Strength one is a steady wood fire. Fresh fat flares above it.
  update(time: number, strength: number, smoke = strength * 0.42) {
    this.clock.value = time;
    const flutter =
      0.86 +
      0.08 * Math.sin(time * 11.3) +
      0.06 * Math.sin(time * 17.9 + 1) +
      0.05 * Math.sin(time * 5.1);
    this.light.intensity = 82 * strength * flutter;
    this.light.position.x = 0.16 * Math.sin(time * 7);
    this.light.position.z = 0.16 * Math.cos(time * 6.1);
    const near = Math.min(1, strength * 1.6);
    for (const { card, size } of this.tongues) {
      card.visible = strength > 0.02;
      const height = size * lerp(0.7, 2.7, Math.min(1.6, strength) * 0.72);
      card.scale.set(1.32 * size * near ** 0.5, height, 1);
    }
    const { item } = this;
    for (let i = 0; i < this.sparks.count; i++) {
      const life = time * (0.32 + 0.22 * hash(i, 7)) + hash(i, 8);
      const u = life % 1,
        n = i + 53 * (Math.floor(life) % 11);
      const on = hash(n, 4) < strength * 0.75 ? 1 : 0;
      item.position.set(
        (hash(n, 1) - 0.5) * this.radius * 1.5 +
          0.55 * u * Math.sin(n + 6 * u) +
          0.8 * u * u,
        0.4 + (2.2 + 3.4 * hash(n, 2)) * u,
        (hash(n, 3) - 0.5) * this.radius * 1.5 +
          0.5 * u * Math.cos(n * 2 + 5 * u),
      );
      const s = on * 0.019 * (1 - u) * (0.6 + 0.8 * hash(n, 6));
      item.scale.set(s, s * 1.7, s);
      item.updateMatrix();
      this.sparks.setMatrixAt(i, item.matrix);
    }
    this.sparks.instanceMatrix.needsUpdate = true;
    this.smoke.update(time, smoke);
  }
}
