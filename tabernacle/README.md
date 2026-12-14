# Graphe Tabernacle

Explore the courtyard and both rooms of Moses' Tabernacle in the browser. The static build includes the sanctuary, terrain and textures. The browser adds the furnishings, camp and people. All text and fonts ship with the build.

## Run locally

Use Node.js 22 or 24 and npm. From this directory, install and start the static preview.

```sh
npm ci
npm run dev
```

Open [English](http://127.0.0.1:4173/en/tabernacle/), [Português](http://127.0.0.1:4173/pt/tabernaculo/) or [Español](http://127.0.0.1:4173/es/tabernaculo/). The server listens only on loopback. Rebuild after a source change.

WebGPU requires a browser that exposes a working adapter on HTTPS or localhost. If Chrome on Linux reports that WebGPU is unavailable, try `npm run preview`. It opens an isolated Chrome session with Vulkan enabled on a temporary port. Close the preview window to shut down that session. The app never requests a WebGL context.

## Visit the courtyard

Drag to move the landscape with your pointer. Double-click the ground to send the visitor there. You can move the camera while the visitor walks. Select a tent or open Tribes to highlight a group and see which side it occupied. The tribes and nearer camps follow [Numbers 2 and 3](../docs/tabernacle/research/encampment.md). The precise locations and number of tents are illustrative.

Zoom toward the gate or press C to see the visitor up close. Select an object or press Space to examine it. Click Objects for the full list, including the courtyard perimeter. A shared link can open [the basin directly](http://127.0.0.1:4173/en/tabernacle/?object=bronze-basin).

| Action                            | Controls                                                           |
| --------------------------------- | ------------------------------------------------------------------ |
| Pan the camera                    | Drag, WASD, arrows or the touch pad. Hold Shift for faster travel. |
| Rotate the view                   | Right-drag or twist with two fingers.                              |
| Zoom                              | Scroll toward a point, pinch, use Q and E or select − and +.       |
| Walk to a point                   | Double-click or double-tap reachable ground.                       |
| Center on the visitor             | C or the center button.                                            |
| Choose a role or occasion         | R or the role button below the title.                              |
| Open object list, inspect, close  | M, Space, Escape.                                                  |
| Rotate an isolated model          | Drag or use arrow keys. Use the zoom buttons, + or − for detail.   |
| Hide controls or show performance | H or P. Tap to restore hidden controls.                            |

The visitor walks around obstacles. Aim near an opening to help them through the gate, screen or veil. The selected role and preparation determine where they can walk.

Choose Automatic, Performance, Balanced or High in the settings. Automatic lowers detail when the browser repeatedly misses the 30 FPS target. The scene runs at 15 FPS when idle. Static inspections redraw when you interact with them.

The day and night buttons work during inspection. Language changes retain the camera and selected object. Your lighting and quality choices persist when storage is available. Measurements show cubits and approximate meters using 0.45 m per cubit. The reconstruction notes follow the [site plan](../docs/tabernacle/ARCHITECTURE.md) and [object catalog](../docs/tabernacle/OBJECTS.md). Choose a role to try the access rules below.

## Examine the garments

Open **Garments** next to **Ceremonies**, or select the shirt icon on a phone. Compare the [priest](http://127.0.0.1:4173/en/tabernacle/?garments=priest), the [high priest](http://127.0.0.1:4173/en/tabernacle/?garments=high-priest) and the [Day of Atonement](http://127.0.0.1:4173/en/tabernacle/?garments=linen). Drag to rotate, scroll or pinch to zoom, and select a garment on the figure or in the panel. **Full view** restores the whole figure. Close the study to resume your visit. The [garment notes](../docs/tabernacle/ROLES.md#priestly-garments) explain the sources and reconstruction choices.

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

Changing roles, families or occasions starts a new assignment. **Start over** repeats the current assignment. Shared links retain the role, family and occasion. Each new visit starts with fresh preparation. Object inspection and architectural views let you study any room without moving your character there.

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

Open **Sanctuary** above the compass to frame the [Holy Place](http://127.0.0.1:4173/en/tabernacle/?place=holy-place). The roof and walls facing the camera move out of view as you explore the interior. Scroll down to pull back or scroll up over a furnishing to see it up close. The camera can show both rooms in every role. A notice explains any restriction on the visitor.

In the [Most Holy Place](http://127.0.0.1:4173/en/tabernacle/?place=most-holy-place), select the chest or press Space to examine the [ark](http://127.0.0.1:4173/en/tabernacle/?place=most-holy-place&object=ark-of-the-covenant). Choose **Reveal tablets** to lift the cover out of the inspection view. The ark in the room stays closed. Select the cover itself for a separate view of the cherubim.

The location button now shows the room name. Open it to turn on **Study lighting**, see the [plan](http://127.0.0.1:4173/en/tabernacle/?place=plan), [longitudinal section](http://127.0.0.1:4173/en/tabernacle/?place=longitudinal), [cross section](http://127.0.0.1:4173/en/tabernacle/?place=transverse) or [roof layers](http://127.0.0.1:4173/en/tabernacle/?place=layers). In a study view, drag to pan and scroll to zoom. Click a material to hide or restore its layer. Press Escape to return to your previous position. See the [interior screenshots and test notes](../docs/tabernacle/interior/README.md).

## Build and deploy

`npm run build` compiles strict TypeScript into ES modules with tsc. The build uses `@napi-rs/canvas` to generate WebP textures and packs the sanctuary structures and terrain into a compressed binary file. esbuild bundles the modules and fonts. The browser loads the models and textures alongside the WebGPU renderer. The ceremony stage loads on demand.

The local server caches content-hashed assets for a year and revalidates HTML. Configure equivalent cache headers on hosts that support them. Deploy the contents of `dist/` at the domain root with directory indexes enabled. No parent installation, React, Next.js or server runtime is needed.

Pushes to `main` trigger GitHub Pages unless all changes are Markdown or under `docs/`. You can also start the workflow manually in Actions.

The workflow caches the website and Tabernacle separately. A website edit reuses the last matching viewer build. A viewer edit reuses the matching website export. A missing or expired cache triggers a fresh build of that part. The website key also includes the year for the footer.

Each fresh viewer build runs `node checks.mjs`. Every deployment combines both exports and runs `node pages.test.mjs` before uploading the complete site. A failed check blocks publication.

To check the combined site locally, start at the repository root with dependencies installed in both directories.

```sh
npm run build
cd tabernacle
npm run build
npm run integrate
npm run test:deploy
```

Run integration only once per fresh Graphe export. It refuses to overwrite existing paths. Run the full browser suite locally before pushing changes to the viewer.

## Verify

- `npm test` builds and runs movement tests and browser checks. The browser suite uses a local Chrome installation and software WebGPU for functional coverage. Set `CHANNEL=chromium` after installing Playwright Chromium to use that browser instead.
- `HARDWARE=1 npm test` runs the same checks with a windowed browser and Vulkan. The tests cover missing WebGPU, denied adapter, rejected device, device loss, direct links, localization, history, blocked storage, touch, camera movement and role restrictions.
- `npm run benchmark` opens a hardware WebGPU desktop session and measures seven scenes. It counts frames that request a WebGPU canvas texture. The default is ten seconds per scene after two seconds of warm-up. Use `SECONDS_PER_CASE=60 WARMUP=15 LIGHT=night REPORT=night.json npm run benchmark` for a longer night run. See the [performance comparison](../docs/tabernacle/performance.md) for the method and limitations.

Three.js, Lucide, Fraunces and Outfit ship with license files under `assets/tabernacle/`. Models and material maps are procedural. The background tents suggest a larger encampment. Their locations are illustrative.
