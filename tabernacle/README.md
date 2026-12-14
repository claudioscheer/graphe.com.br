# Graphe Tabernacle

Explore the courtyard and both rooms of Moses' Tabernacle in the browser. The application generates the desert, tents, cloth, furnishings and walking figure locally. All text and fonts ship with the build.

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
| Move with the mouse               | Hold Ctrl and drag, or toggle Move. Pull down to go forward.     |
| Change distance or field of view  | Scroll or pinch.                                                 |
| Cycle camera or toggle flight     | C or F. Use Q and E to descend and ascend.                       |
| Choose a role or occasion         | R or the role button below the title.                            |
| Open object list, inspect, close  | M, Space, Escape.                                                |
| Rotate an isolated model          | Drag or use arrow keys. Use the zoom buttons, + or − for detail. |
| Hide controls or show performance | H or P. Tap to restore hidden controls.                          |

On foot, pull down to go forward, push up to step back, and drag sideways to sidestep. In aerial view, Ctrl-drag pans the landscape at the same altitude. The four-arrow **Move** button keeps this mode on until you select it again. You can still click the ground to walk or click an object to inspect it.

The day and night buttons work during inspection. Language changes retain the camera and selected object. Day or night persists when storage is available. Measurements show cubits and approximate meters using 0.45 m per cubit. The reconstruction notes follow the [site plan](../docs/tabernacle/ARCHITECTURE.md) and [object catalog](../docs/tabernacle/OBJECTS.md). Choose a role to try the access rules below. Full ceremonies, the full camp and narration belong to later milestones.

## Choose a role

Press **R** or select **Observer** below the title. Choose a person and an occasion. The panel shows which areas are open, which require preparation and which are restricted. Select **Continue** to close it. The instruction at the bottom gives the next action and a passage to read. You can walk to the indicated location or use the shortcut.

| Try this role                                                                              | What to do                                                                                               |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| [Observer](http://127.0.0.1:4173/en/tabernacle/)                                           | Explore both rooms freely. Switch to a participant to perform an action.                                 |
| [Israelite](http://127.0.0.1:4173/en/tabernacle/?role=israelite)                           | Bring the offering to the tent entrance and hand off the service to a priest.                            |
| [Levite](http://127.0.0.1:4173/en/tabernacle/?role=levite&family=kohath&occasion=wrapping) | Wait while the priests cover the objects. Choose **Assigning the loads** to see the duty of each family. |
| [Priest](http://127.0.0.1:4173/en/tabernacle/?role=priest)                                 | Wash hands and feet at the basin, enter the Holy Place and approach the veil.                            |
| [High priest](http://127.0.0.1:4173/en/tabernacle/?role=high-priest&occasion=atonement)    | Try the Day of Atonement. Bathe, put on linen and begin the incense entry at the tent.                   |
| [Moses](http://127.0.0.1:4173/en/tabernacle/?role=moses&occasion=meeting)                  | Compare the meeting, placement of the ark and the moment the cloud fills the tent.                       |

The nine occasions model access at selected moments. Buttons represent preparation and handoffs. The tent remains assembled during the lessons. Open **Ceremonies** to follow a service. Wrapping and transport remain separate from these scenes. See [the role rules and examples](../docs/tabernacle/ROLES.md).

Changing roles, families or occasions starts a new assignment. **Start over** repeats the current assignment. Shared links retain the role, family and occasion. Each new visit starts with fresh preparation. Object inspection and architectural views let you study any room without moving your character there. Flight leaves the character on the ground and suspends participation.

## Follow a ceremony

Choose **Ceremonies** below the language controls. Select an offering, a regular service or a sacred occasion. **Watch** follows the full sequence. **Read the lesson** opens the transcript, passage references and study notes. Expand **Christian reading** for a separate comparison with Hebrews. Audio uses a local speech voice when one is available for the selected language.

Try the [burnt offering as the worshipper](http://127.0.0.1:4173/en/tabernacle/?ceremony=burnt&participant=israelite) or [Aaron’s return behind the veil](http://127.0.0.1:4173/en/tabernacle/?ceremony=atonement&step=return). In **Participate**, the camera follows the whole ceremony and waits for your part.

| Control                       | Action                                                                                   |
| ----------------------------- | ---------------------------------------------------------------------------------------- |
| W and S or up and down arrows | Move along the short marked approach on your turn.                                       |
| Space or the gold button      | Walk to the mark, then press again to confirm. During playback, Space pauses or resumes. |
| Left and right arrows         | Review a step or advance after your action.                                              |
| Drag and wheel or pinch       | Adjust the framed view within each shot.                                                 |
| Escape                        | Close the reading or return to exploration.                                              |

Links preserve the lesson, step and assigned participant. A fresh visit starts the step again. You can switch languages or change the sky during a lesson. On exit, the previous sky, exploration role, position and permissions return. See [the ceremony notes and examples](../docs/tabernacle/CEREMONIES.md).

## Visit the sanctuary

Open **Sanctuary** above the compass or walk west from the basin. The entrance screen gathers just left of the middle post as you approach from the east. In the [Holy Place](http://127.0.0.1:4173/en/tabernacle/?place=holy-place), turn left to inspect the seven lamps and right to inspect the table. Walk around the incense altar and return to the centerline to pass through the veil. A notice explains historical access. You can explore both rooms as an observer.

Scroll down or pinch inward in either room to raise the camera and pull back for a [wider view](../docs/tabernacle/interior/wide.jpg). Your feet stay in place. Scroll up or spread your fingers to return to eye level.

In the [Most Holy Place](http://127.0.0.1:4173/en/tabernacle/?place=most-holy-place), select the chest or press Space to examine the [ark](http://127.0.0.1:4173/en/tabernacle/?place=most-holy-place&object=ark-of-the-covenant). Choose **Reveal tablets** to lift the cover out of the inspection view. The ark in the room stays closed. Select the cover itself for a separate view of the cherubim.

The location button now shows the room name. Open it to turn on **Study lighting**, see the [plan](http://127.0.0.1:4173/en/tabernacle/?place=plan), [longitudinal section](http://127.0.0.1:4173/en/tabernacle/?place=longitudinal), [cross section](http://127.0.0.1:4173/en/tabernacle/?place=transverse) or [roof layers](http://127.0.0.1:4173/en/tabernacle/?place=layers). In a study view, drag to pan and scroll to zoom. Click a material to hide or restore its layer. Press Escape to return to your previous position. See the [interior screenshots and test notes](../docs/tabernacle/interior/README.md).

## Build and deploy

`npm run build` compiles strict TypeScript into ES modules with tsc. esbuild bundles those modules and fonts into static assets. Deploy the contents of `dist/` at the domain root with directory indexes enabled. No parent installation, React, Next.js or server runtime is needed.

For the combined Graphe deployment, the Pages workflow builds the parent site separately and then runs `npm run integrate` here once against its fresh export. This checks for collisions before copying the localized pages and their shared assets. No redirect service is needed.

## Verify

- `npm test` builds and runs movement tests and browser checks. The browser suite uses a local Chrome installation and software WebGPU for functional coverage. Set `CHANNEL=chromium` after installing Playwright Chromium to use that browser instead.
- `HARDWARE=1 npm test` runs the same checks with a windowed browser and Vulkan. The tests cover missing WebGPU, denied adapter, rejected device, device loss, direct links, localization, history, blocked storage, touch and camera switching.
- `npm run benchmark` runs six one-minute trials after warm-up. Use a hardware WebGPU desktop session. It writes local results to `benchmark.json`. FPS and frame intervals reflect animation callbacks. The memory estimate covers resources tracked by Three.js.

Three.js, Lucide, Fraunces and Outfit ship with license files under `assets/tabernacle/`. Models and material maps are procedural. The background tents suggest a larger encampment. Their locations are illustrative.
