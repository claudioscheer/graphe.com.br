# Standalone TypeScript application

Build the Tabernacle as its own project in `tabernacle/`. TypeScript compiles to browser JavaScript. Native HTML, CSS and DOM events provide the interface. Three.js handles 3D rendering. The project has no Next.js, React, JSX, server runtime or application framework dependency.

## Build and publish

Give the project its own package manifest, lockfile and strict TypeScript configuration. Run the build from its directory with only its declared dependencies installed. Use `tsc` with emit enabled, ES modules, DOM declarations, source maps for development and failure on type errors. Use explicit .js paths for local module imports. Bundle the emitted entry with a build-only tool such as esbuild to resolve Three.js and split heavy modules. No runtime transpiler.

Keep three real HTML entry points, one shared JavaScript entry and shared assets. The static server needs the following directory structure.

```text
dist/
  pt/tabernaculo/index.html
  en/tabernacle/index.html
  es/tabernaculo/index.html
  assets/tabernacle/
    app.[hash].js
    app.[hash].css
    models/
    textures/
    audio/
    locales/
```

Support the public paths with and without a trailing slash through directory indexes. Preserve queries on redirects. Set the localized title, canonical URL, alternate language links and document language in the static HTML. Serve the directory on localhost or HTTPS. Verify direct navigation, refresh and a shared object URL using a plain static server.

The existing site can continue to publish separately. For shared hosting, build both independently, then merge the four output directories into the Pages artifact after the site export, checking for collisions before copying. Keep the Tabernacle sources out of the host project's broad TypeScript include pattern and lint scope during integration. The standalone build must pass without the parent project's dependencies or configuration. Do not change unrelated Graphe routes.

[GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) currently include a 1 GB published site and a soft 100 GB monthly bandwidth limit. Measure the combined artifact. Store asset URLs behind one manifest so large files can later move to static hosting with appropriate CORS headers.

## WebGPU only

The [Three.js rendering guide](https://threejs.org/manual/pages/webgpurenderer) describes the automatic WebGL 2 fallback. Setting forceWebGL to false alone leaves that fallback enabled.

1. Check the secure context and GPU API. Request an adapter and device. Handle a [missing adapter](https://developer.mozilla.org/en-US/docs/Web/API/GPU/requestAdapter), rejected requests and initialization errors separately.
2. Pin a Three.js release. Use its WebGPU backend with the common renderer, standard material support and no fallback factory. Verify the chosen release's [exports](https://github.com/mrdoob/three.js/blob/dev/src/Three.WebGPU.js) and [renderer initialization](https://github.com/mrdoob/three.js/blob/dev/src/renderers/common/Renderer.js) during integration. Test standard materials, shadows and TSL before committing to the release.
3. Await initialization and verify the backend before loading heavy assets. On device loss, stop rendering, preserve session state and allow a clean retry. Dispose previous resources and listeners.
4. Instrument canvas context requests in browser tests. Fail if any path requests WebGL or WebGL 2, including adapter denial and device loss. Unsupported devices get a localized explanation, never another renderer.

## Responsibilities

| Module     | Owns                                                           | Independent test                                              |
| ---------- | -------------------------------------------------------------- | ------------------------------------------------------------- |
| Catalog    | Object IDs, cubits, evidence, alternative designs, asset links | Reject missing evidence or dimensions of unknown origin       |
| World      | Coordinate transforms, structures, terrain, collision, zones   | Check cardinal directions, gate width and relative placements |
| Simulation | Role, duty, scenario, prerequisites and ceremony step          | Replay permitted and denied transitions without a GPU         |
| Input      | Keyboard, pointer, touch and focus                             | Opening a dialog stops walking and clears held keys           |
| Camera     | Walking, following, flight, restored ground pose               | Flight cannot move the participant                            |
| Rendering  | WebGPU, TSL materials, animation and resource disposal         | Compare fixed day, night and study views                      |
| Interface  | Native controls, history, translations, storage and audio      | Swap locales mid-step with the same scene instance            |

Keep one authoritative session in memory. Use stable object and step IDs independent of language. Store versioned preferences in localStorage. Validate restored values and reapply access checks. Use history.pushState for same-origin language changes and handle popstate. Do not construct a second GPU scene when translations change.

Advance movement and collision at a fixed simulation step with a bounded catch-up interval. Render at display cadence. Suspend drawing and clear held keys on document hide. Resume without jumping time or replaying actions. Keep ceremony progression separate from sky time and environmental animation.

## Cost controls

Instance repeated posts, tents and stones. Cull distant objects and use simpler meshes at distance. Prioritize the east gate and courtyard. Stream close inspection models, narration and selected ceremony assets on demand. Use GLB, KTX2 mipmaps, content hashes and a bounded cache. Release unused GPU resources when changing scenarios.

High, Balanced and Performance presets vary render scale, shadow resolution, distant detail, particles and postprocessing. Adapt gradually based on sustained frame time. Keep user overrides, geometry ratios, accessible routes, evidence panels and translations intact. Show FPS, frame times, draw calls, triangles and estimated resource sizes in an optional developer panel. Label estimates because they do not measure total GPU memory.

See [acceptance tests](ROADMAP.md) for the benchmark procedure.
