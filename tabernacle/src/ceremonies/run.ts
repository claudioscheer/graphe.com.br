import type { Beat, Lesson, Step } from "./lessons.js";

// A lesson has its own clock, separate from free exploration underneath.
export class Run<S extends Beat = Step> {
  index = 0;
  elapsed = 0;
  playing = true;
  ended = false;
  constructor(
    readonly lesson: Lesson<S>,
    index = 0,
  ) {
    this.seek(index);
  }
  get step() {
    return this.lesson.steps[this.index];
  }
  // Leave time to read the caption after the slower gestures finish.
  get duration() {
    const {
      visual = "",
      caption,
      site,
      seconds,
    } = this.step as Partial<Step> & Beat;
    const gesture =
      seconds ??
      (["dedicate", "linen", "change", "cleanse", "fire"].includes(visual) ||
      site === "table"
        ? 12.5
        : visual === "wash"
          ? 13.6
          : visual === "blood"
            ? 11.6
            : 9.5);
    return Math.max(gesture, caption.en.length / 13 + 2.2);
  }
  get fraction() {
    return Math.min(1, this.elapsed / this.duration);
  }
  get linen() {
    return (
      this.lesson.id === "atonement" &&
      this.index < this.lesson.steps.findIndex(s => s.id === "change")
    );
  }
  get indoor() {
    const { site, visual, indoor } = this.step as Partial<Step> & Beat;
    return (
      indoor ??
      (["lamp", "table", "ark", "incense"].includes(site) ||
        (site === "veil" && visual !== "turn"))
    );
  }
  seek(index: number) {
    this.index = Math.max(0, Math.min(this.lesson.steps.length - 1, index));
    this.elapsed = 0;
    this.ended = false;
  }
  advance() {
    if (this.ended) return;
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
  tick(dt: number, narrating = false) {
    if (!this.playing) return;
    this.elapsed += dt;
    if (
      this.elapsed >= this.duration &&
      (!narrating || this.elapsed >= this.duration + 4)
    )
      this.advance();
  }
}
