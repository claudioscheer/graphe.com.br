// Cubits. East is +X and north is -Z, as at the Tabernacle. The threshold of
// the great hall is the origin. The Bible gives the inner measures of the
// rooms (1 Kings 6). Wall thickness follows the offsets of the side chambers
// (1 Kings 6:6). The platform and the courts are our own estimates.
export const cubit = 0.45;
export const floor = 3;
export const half = 10;
export const hall = { west: -40, east: 0, top: floor + 30 };
export const shrine = { west: -60, east: -40, top: floor + 20 };
export const porch = { west: 5, east: 15 };
// The wall narrows by a cubit at each story, so that no beam cut into it.
export const wall = [5, 4, 3];
export const chamber = { inner: 15, outer: 20, face: 22.5, back: -72.5 };
export const story = 5.8;
export const roof = 35;
export const platform = { west: -76, east: 21, side: 26 };
export const steps = { count: 6, tread: 1.1, side: 13 };
export const pillar = { x: 17.6, z: 7.4, radius: 6 / Math.PI, height: 18 };
export const altar = { x: 64, z: 0, half: 10, top: 10 };
export const ramp = { half: 4, from: 38, to: 10 };
export const sea = { x: 36, z: 31, radius: 5 };
export const stands = [-57, -42, -27, -12, 3].flatMap(x =>
  [-1, 1].map(side => ({ x, z: side * 34 })),
);
export const court = { west: -92, east: 104, side: 54, gate: 9 };
export const stage = { x: 86, z: 0, width: 5, height: 3 };
export const ark = { x: -50, z: 0 };
export const incense = { x: -36.6, z: 0 };
export const lamps = [-34, -27, -20, -13, -6].flatMap(x =>
  [-1, 1].map(side => ({ x, z: side * 7.6 })),
);
export const tables = [-30.5, -23.5, -16.5, -9.5, -2.8].flatMap(x =>
  [-1, 1].map(side => ({ x, z: side * 7.9 })),
);
export const windows = [-35, -27.5, -20, -12.5, -5];

export const rampHeight = (z: number) =>
  altar.top * Math.min(1, Math.max(0, (ramp.from - z) / (ramp.from - ramp.to)));
// The ground under anyone who walks through the court and into the house.
export function ground(x: number, z: number) {
  const { count, tread, side } = steps;
  if (Math.abs(x - altar.x) < altar.half && Math.abs(z) < altar.half)
    return altar.top;
  if (
    Math.abs(x - altar.x) < ramp.half &&
    z >= altar.half &&
    z < ramp.from
  )
    return rampHeight(z);
  if (
    Math.abs(x - stage.x) < stage.width / 2 &&
    Math.abs(z) < stage.width / 2
  )
    return stage.height;
  if (Math.abs(z) > platform.side || x < platform.west) return 0;
  if (x <= platform.east) return floor;
  if (Math.abs(z) > side) return 0;
  const n = Math.ceil((x - platform.east) / tread);
  return n > count - 1 ? 0 : floor * (1 - n / count);
}
