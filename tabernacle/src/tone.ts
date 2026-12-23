import * as T from "three/webgpu";
import { div, float, max, mix, select, vec3 } from "three/tsl";

// Khronos Neutral without its shadow offset, which drained the dyed cloth in
// the dark rooms. Colors stay as painted up to the knee. Beyond it, bright
// gold and fire fade to a warm white instead of clipping to a flat yellow.
const knee = 0.82;
export function softHighlights(renderer: T.Renderer) {
  renderer.library.addToneMapping((color, exposure) => {
    const lit = vec3(color as T.Node<"vec3">)
      .mul(float(exposure as T.Node<"float">))
      .toVar();
    const peak = max(lit.r, max(lit.g, lit.b)).toVar();
    const span = 1 - knee;
    const top = float(1)
      .sub(div(span * span, peak.add(span - knee)))
      .toVar();
    const fade = float(1).sub(div(1, peak.sub(top).mul(0.06).add(1)));
    const rolled = mix(lit.mul(top.div(peak)), vec3(top), fade);
    return select(peak.lessThan(knee), lit, rolled);
  }, T.CustomToneMapping);
  renderer.toneMapping = T.CustomToneMapping;
}
