// Cubits. The altar is five across and three high (Ex 27:1). For that
// reading Rashi on Ex 27:5 describes ten cubits of ramp on the south.
// We use the length along the incline and choose the width and clearance.
export const altarX = 23;
export const woodTop = 2.89;
export const ramp = {
  top: 2.54,
  halfWidth: 1.45,
  height: 3,
  run: Math.sqrt(10 ** 2 - 3 ** 2),
};
export const rampHeight = (z: number) =>
  ramp.height * (1 - (z - ramp.top) / ramp.run);
