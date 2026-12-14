// Consume a fraction of the pending input each frame. The total rotation is
// independent of how the browser groups pointer events, or how often we draw.
export class Motion {
  private x = 0;
  private y = 0;
  private wheel = 0;
  private reduced =
    typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)");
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
      this.reduced && this.reduced.matches ? 1 : -Math.expm1(-18 * dt);
    const take = (value: number) =>
      Math.abs(value) < 0.01 ? value : value * amount;
    const dx = take(this.x),
      dy = take(this.y),
      zoom = take(this.wheel);
    this.x -= dx;
    this.y -= dy;
    this.wheel -= zoom;
    return { dx, dy, zoom };
  }
}
