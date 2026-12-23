# Graphe Tabernacle

Explore the courtyard and both rooms of Moses' Tabernacle in the browser. The static build includes the sanctuary, terrain and textures. The browser adds the furnishings, camp and people. All text and fonts ship with the build.

The same build also makes the page of [Solomon's Temple](http://127.0.0.1:4173/en/solomons-temple/). See [its notes](../docs/temple/README.md).

## Run locally

Use Node.js 22 or 24 and npm. From this directory, install and start the static preview.

```sh
npm ci
npm run dev
```

Open [English](http://127.0.0.1:4173/en/tabernacle/), [Português](http://127.0.0.1:4173/pt/tabernaculo/) or [Español](http://127.0.0.1:4173/es/tabernaculo/). The server listens only on loopback. Rebuild after a source change.

WebGPU requires a browser that exposes a working adapter on HTTPS or localhost. If Chrome on Linux reports that WebGPU is unavailable, try `npm run preview`. It opens an isolated Chrome session with Vulkan enabled on a temporary port. Close the preview window to shut down that session. The app never requests a WebGL context.

## Look around

Drag to turn the view. Scroll to move toward whatever is under the pointer. Click anything to learn about it. The three buttons at the bottom take you to the **Courtyard**, the **Holy Place** and the **Most Holy Place**. The camera passes through the screen and then through the veil, so it stays clear which room you are in.

| To do this               | Mouse                             | Touchpad                           | Touch screen    |
| ------------------------ | --------------------------------- | ---------------------------------- | --------------- |
| Look around              | Drag                              | Drag, or move two fingers sideways | Drag            |
| Move closer or away      | Wheel                             | Two fingers up or down, or pinch   | Pinch           |
| Slide across the court   | Right-button drag or Shift + drag | Shift + drag                       | Two-finger drag |
| Learn about an object    | Click                             | Click                              | Tap             |
| Go to a spot on the sand | Double-click                      | Double-click                       | Double-tap      |

Outside, the camera circles a point on the ground. Inside a room, you stand at eye level and turn your head. Scrolling takes a few steps and stops before the walls and furnishings. **How to move**, at the bottom right, repeats this list.

The keyboard mirrors the mouse for people who need it. Use the arrow keys to turn, + and − to move, Tab and Enter to choose a control and Escape to go back. H hides the controls and P shows drawing statistics.

Click a tent or open **Tribes** to see which side each group occupied. The tribes and nearer camps follow [Numbers 2 and 3](../docs/tabernacle/research/encampment.md). The precise locations and number of tents are illustrative. Open **Objects** for the full list. A shared link can open [the basin directly](http://127.0.0.1:4173/en/tabernacle/?object=bronze-basin).

Choose Automatic, Performance, Balanced or High under **Graphics**. Automatic lowers detail when the browser repeatedly misses the 30 FPS target. The scene runs at 15 FPS when idle. Static inspections redraw when you interact with them.

Language changes retain the camera and selected object. Your lighting and quality choices persist when storage is available. Measurements show cubits and approximate meters using 0.45 m per cubit. The reconstruction notes follow the [site plan](../docs/tabernacle/ARCHITECTURE.md) and [object catalog](../docs/tabernacle/OBJECTS.md).

## Examine the garments

Open **Garments**, or the shirt icon on a phone. The high priest puts on each piece in the order of Leviticus 8:7–9. **Watch him dress** plays it again. Compare the [priest](http://127.0.0.1:4173/en/tabernacle/?garments=priest), the [high priest](http://127.0.0.1:4173/en/tabernacle/?garments=high-priest) and the [Day of Atonement](http://127.0.0.1:4173/en/tabernacle/?garments=linen). Select a piece on the figure or in the panel to glide in for a closer look. The robe and its bells sway as he walks.

In the [breastpiece](http://127.0.0.1:4173/en/tabernacle/?garments=high-priest&detail=breastpiece), select one of the twelve stones. The panel gives the tribe, the meaning of the name in Genesis, the Hebrew name of the stone and how certain the identification is. A link can open [Judah’s stone](http://127.0.0.1:4173/en/tabernacle/?garments=high-priest&detail=breastpiece&stone=4). The [garment notes](../docs/tabernacle/ROLES.md#priestly-garments) explain the sources and reconstruction choices.

## Watch a ceremony

Open **Ceremonies**, choose an offering, a regular service or a sacred occasion and select **Watch**. The scene plays by itself. A label over each person says who they are and what they are doing. Select a segment of the bar under the caption to jump to that step. Click the scene or press Space to pause. Drag and scroll to adjust the view within a shot.

**Read the lesson** opens the transcript, passage references and study notes. Expand **Christian reading** for a separate comparison with Hebrews. Audio uses a local speech voice when one is available for the selected language.

Try [Aaron’s return behind the veil](http://127.0.0.1:4173/en/tabernacle/?ceremony=atonement&step=return). Links preserve the lesson and step. On exit, the previous sky and view return. See [the ceremony notes](../docs/tabernacle/CEREMONIES.md).

## Study the structure

In the [Most Holy Place](http://127.0.0.1:4173/en/tabernacle/?place=most-holy-place), select the chest to examine the [ark](http://127.0.0.1:4173/en/tabernacle/?place=most-holy-place&object=ark-of-the-covenant). Choose **Reveal tablets** to lift the cover out of the inspection view. The ark in the room stays closed. Select the cover itself for a separate view of the cherubim.

Open **Structure** for the [plan](http://127.0.0.1:4173/en/tabernacle/?place=plan), [longitudinal section](http://127.0.0.1:4173/en/tabernacle/?place=longitudinal), [cross section](http://127.0.0.1:4173/en/tabernacle/?place=transverse), [roof layers](http://127.0.0.1:4173/en/tabernacle/?place=layers) or brighter **Study lighting** in the rooms. In a study view, drag to pan and scroll to zoom. Click a material to hide or restore its layer. Press Escape to return. See the [interior screenshots and test notes](../docs/tabernacle/interior/README.md).

## Build and deploy

`npm run build` compiles strict TypeScript into ES modules with tsc. The build uses `@napi-rs/canvas` to generate WebP textures and packs the sanctuary structures and terrain into a compressed binary file. It also sculpts the people, garments and animals as skinned meshes. The first sculpting takes about half a minute and is then cached in `.emit/`. esbuild bundles the modules and fonts. The browser loads the models and textures alongside the WebGPU renderer. The figures and the ceremony stage load on demand.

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

- `npm test` builds and runs the camera, ceremony, garment and browser checks. `node checks.mjs` runs everything that needs no browser. The browser suite uses a local Chrome installation and software WebGPU for functional coverage. Set `CHANNEL=chromium` after installing Playwright Chromium to use that browser instead.
- `HARDWARE=1 npm test` runs the same checks with a windowed browser and Vulkan. The tests cover missing WebGPU, denied adapter, rejected device, device loss, direct links, localization, history, blocked storage, touch, camera movement, garments and ceremonies.
- `npm run benchmark` opens a hardware WebGPU desktop session and measures seven scenes. It counts frames that request a WebGPU canvas texture. The default is ten seconds per scene after two seconds of warm-up. Use `SECONDS_PER_CASE=60 WARMUP=15 LIGHT=night REPORT=night.json npm run benchmark` for a longer night run. See the [performance comparison](../docs/tabernacle/performance.md) for the method and limitations.

Three.js, Lucide, Fraunces and Outfit ship with license files under `assets/tabernacle/`. Models and material maps are procedural. The background tents suggest a larger encampment. Their locations are illustrative.
