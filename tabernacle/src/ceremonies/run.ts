import type { Actor, Lesson } from "./lessons.js";

// A lesson has its own clock and marked approach. It never writes preparation
// or physical access into the free exploration that is waiting underneath.
export class Run {
  index = 0;
  elapsed = 0;
  playing = true;
  ended = false;
  approach = 0;
  walking = false;
  confirmed = false;
  constructor(
    readonly lesson: Lesson,
    readonly participant?: Actor,
    index = 0,
  ) {
    if (participant && !lesson.steps.some(s => s.actor === participant))
      throw Error("Unknown assignment");
    this.seek(index);
  }
  get step() {
    return this.lesson.steps[this.index];
  }
  get waiting() {
    return this.step.actor === this.participant && !this.confirmed;
  }
  get ready() {
    return this.waiting && this.approach === 1;
  }
  get duration() {
    return Math.max(8, this.step.caption.en.length / 13 + 1.8);
  }
  get fraction() {
    return Math.min(1, this.elapsed / this.duration);
  }
  get linen() {
    return (
      this.lesson.id === "atonement" &&
      this.index < this.lesson.steps.findIndex(s => s.visual === "change")
    );
  }
  get indoor() {
    return ["lamp", "table", "ark", "incense", "veil"].includes(this.step.site);
  }
  get stride() {
    return this.indoor ? 1.12 : 2.5;
  }
  seek(index: number) {
    this.index = Math.max(0, Math.min(this.lesson.steps.length - 1, index));
    this.confirmed = false;
    this.walking = false;
    this.approach = 0;
    this.elapsed = 0;
    this.ended = false;
  }
  advance() {
    if (this.waiting || this.ended) return;
    if (this.index === this.lesson.steps.length - 1) {
      this.ended = true;
      this.playing = false;
      this.elapsed = this.duration;
    } else this.seek(this.index + 1);
  }
  toggle() {
    if (this.ended) {
      this.seek(0);
      this.playing = true;
    } else this.playing = !this.playing;
  }
  act() {
    if (!this.waiting) return;
    this.playing = true;
    if (this.ready) {
      this.confirmed = true;
      this.elapsed = 0;
    } else this.walking = true;
  }
  tick(dt: number, direction = 0, narrating = false) {
    if (!this.playing) return;
    if (this.waiting) {
      if (direction) this.walking = false;
      const amount = ((this.walking ? 1 : direction) * dt * 1.65) / this.stride;
      this.approach = Math.max(0, Math.min(1, this.approach + amount));
      if (this.ready) this.walking = false;
      return;
    }
    this.elapsed += dt;
    if (
      this.elapsed >= this.duration &&
      (!narrating || this.elapsed >= this.duration + 4)
    )
      this.advance();
  }
}
