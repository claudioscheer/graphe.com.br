export const presets = [
  "automatic",
  "performance",
  "balanced",
  "high",
] as const;
export type Preset = (typeof presets)[number];
const levels = [
  { scale: 0.72, shadow: 512, rocks: 0.25 },
  { scale: 0.93, shadow: 1024, rocks: 0.55 },
  { scale: 1.35, shadow: 2048, rocks: 1 },
];
export class Quality {
  preset: Preset = "automatic";
  private automatic = 1;
  private missed = 0;
  private count = 0;
  private smooth = 0;
  get current() {
    return levels[
      this.preset === "automatic"
        ? this.automatic
        : presets.indexOf(this.preset) - 1
    ];
  }
  select(preset: Preset) {
    this.preset = preset;
    this.count = this.missed = this.smooth = 0;
  }
  sample(ms: number) {
    if (this.preset !== "automatic") return false;
    if (ms > 41) this.missed++;
    if (++this.count < 45) return false;
    const previous = this.automatic;
    if (this.missed >= 6) this.automatic = 0;
    // Avoid frequent resizing and oscillation after brief stalls.
    this.smooth = this.missed <= 1 ? this.smooth + 1 : 0;
    if (this.smooth >= 6) this.automatic = 1;
    this.count = this.missed = 0;
    return this.automatic !== previous;
  }
}

// Keep the deadline on the display timeline instead of adding a fixed delay
// after each render. A small tolerance absorbs fractional refresh intervals.
export class FrameClock {
  private due = 0;
  private previous = 0;
  private rate = 0;
  reset() {
    this.previous = this.due = this.rate = 0;
  }
  next(now: number, rate: 0 | 15 | 30) {
    if (!rate) {
      this.reset();
      return;
    }
    if (this.rate === rate && now + 0.85 < this.due) return;
    const dt = this.rate ? Math.min(0.1, (now - this.previous) / 1000) : 0;
    const interval = 1000 / rate;
    if (this.rate !== rate || now - this.due >= interval) this.due = now;
    this.rate = rate;
    this.due += interval;
    this.previous = now;
    return dt;
  }
}
