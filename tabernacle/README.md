# Graphe courtyard

This standalone application renders the first playable part of Moses' Tabernacle in the browser. The desert, tents, courtyard, altar, basin, cloth and walking figure are generated locally. All text and fonts ship with the build.

## Run locally

Use Node.js 22 or 24 and npm. From this directory, install and start the static preview.

```sh
npm ci
npm run dev
```

Open [English](http://127.0.0.1:4173/en/tabernacle/), [Português](http://127.0.0.1:4173/pt/tabernaculo/) or [Español](http://127.0.0.1:4173/es/tabernaculo/). The server listens only on loopback. Rebuild after a source change.

WebGPU requires a browser that exposes a working adapter on HTTPS or localhost. If Chrome on Linux reports that WebGPU is unavailable, try `npm run preview`. It opens an isolated Chrome session with Vulkan enabled on a temporary port. Close the preview window to shut down that session. The app never requests a WebGL context.

## Visit the courtyard

Drag the aerial view to move the landscape with your pointer. Click the ground to send the visitor there while keeping the current camera. Select a tent or open Tribes to highlight a group and see which side it occupied. The tribes and nearer camps follow [Numbers 2 and 3](../docs/tabernacle/research/encampment.md). The precise locations and number of tents are illustrative.

Choose First person to stand at the gate. Walk through the opening with W, then move to one side of the altar to reach the basin. Select an object or press Space to examine it. Click Objects for the full list, including the courtyard perimeter. A shared link can open [the basin directly](http://127.0.0.1:4173/en/tabernacle/?object=bronze-basin).

| Action                            | Controls                                                         |
| --------------------------------- | ---------------------------------------------------------------- |
| Walk or fly                       | WASD, arrows or touch pad. Hold Shift for faster travel.         |
| Walk to a point                   | Click or tap reachable ground.                                   |
| Look around                       | Drag the scene.                                                  |
| Change distance or field of view  | Scroll or pinch.                                                 |
| Cycle camera or toggle flight     | C or F. Use Q and E to descend and ascend.                       |
| Open object list, inspect, close  | M, Space, Escape.                                                |
| Rotate an isolated model          | Drag or use arrow keys. Use the zoom buttons, + or − for detail. |
| Hide controls or show performance | H or P. Tap to restore hidden controls.                          |

The day and night buttons work during inspection. Language changes retain the camera and selected object. Day or night persists when storage is available. Measurements show cubits and approximate meters using 0.45 m per cubit. The reconstruction notes follow the [site plan](../docs/tabernacle/ARCHITECTURE.md) and [object catalog](../docs/tabernacle/OBJECTS.md). The camera and the illustrative visitor share one exploration mode. The sanctuary interior, historical role permissions, ceremonies, full camp and narration belong to later milestones.

## Build and deploy

`npm run build` compiles strict TypeScript into ES modules with tsc. esbuild bundles those modules and fonts into static assets. Deploy the contents of `dist/` at the domain root with directory indexes enabled. No parent installation, React, Next.js or server runtime is needed.

For the combined Graphe deployment, the Pages workflow builds the parent site separately and then runs `npm run integrate` here once against its fresh export. This checks for collisions before copying the localized pages and their shared assets. No redirect service is needed.

## Verify

- `npm test` builds and runs movement tests and browser checks. The browser suite uses a local Chrome installation and software WebGPU for functional coverage. Set `CHANNEL=chromium` after installing Playwright Chromium to use that browser instead.
- `HARDWARE=1 npm test` runs the same checks with a windowed browser and Vulkan. The tests cover missing WebGPU, denied adapter, rejected device, device loss, direct links, localization, history, blocked storage, touch and camera switching.
- `npm run benchmark` runs six one-minute trials after warm-up. Use a hardware WebGPU desktop session. It writes local results to `benchmark.json`. FPS and frame intervals reflect animation callbacks. The memory estimate covers resources tracked by Three.js.

Three.js, Lucide, Fraunces and Outfit ship with license files under `assets/tabernacle/`. Models and material maps are procedural. The background tents suggest a larger encampment. Their locations are illustrative.
