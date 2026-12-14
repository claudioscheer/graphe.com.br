// Sum pointer events until the next frame and consume the full drag there.
// Only the wheel needs easing, since its events arrive in discrete steps.
export class Motion {
  private x = 0;
  private y = 0;
  private wheel = 0;
  private reduced =
    typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)");
  get pending() {
    return !!(this.x || this.y || this.wheel);
  }
  drag(dx: number, dy: number) {
    this.x += dx;
    this.y += dy;
  }
  zoom(delta: number) {
    this.wheel += Math.max(-200, Math.min(200, delta));
  }
  clear() {
    this.x = this.y = this.wheel = 0;
  }
  step(dt: number) {
    const amount =
      this.reduced && this.reduced.matches ? 1 : -Math.expm1(-30 * dt);
    const zoom = Math.abs(this.wheel) < 0.01 ? this.wheel : this.wheel * amount;
    const dx = this.x,
      dy = this.y;
    this.x = this.y = 0;
    this.wheel -= zoom;
    return { dx, dy, zoom };
  }
}
