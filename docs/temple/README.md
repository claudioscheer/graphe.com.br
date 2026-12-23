# Solomon's Temple

The temple is a second page of the viewer in [`tabernacle/`](../../tabernacle/README.md). It opens at `/en/solomons-temple/`, `/pt/templo-de-salomao/` and `/es/templo-de-salomon/`. Both pages share the figures, the animals, the ceremony player and the camera.

## How the page separates its information

Every place has three labelled parts, and none of them is optional:

- **In the Bible:** what 1 Kings 5–8 and 2 Chronicles 2–7 say, with the verses.
- **Historical information, not in the Bible:** archaeology and comparison with other buildings and objects of the region.
- **How we imagined it:** choices that neither the text nor the finds can settle.

The header always says "A historical reconstruction" and opens **What we know**, with the background and the sources.

## Where the two books differ

| Subject          | 1 Kings       | 2 Chronicles | In the model             |
| ---------------- | ------------- | ------------ | ------------------------ |
| Pillars          | 18 cubits     | 35 cubits    | 18 cubits                |
| Bronze Sea       | 2,000 baths   | 3,000 baths  | the measures only        |
| Bread tables     | one           | ten          | ten                      |
| Porch height     | not given     | 120 cubits   | a little above the house |
| Veil             | not mentioned | 3:14         | shown with the doors     |
| Altar size       | not given     | 20 × 20 × 10 | 20 × 20 × 10             |
| Platform         | not mentioned | 5 × 5 × 3    | shown                    |
| Fire from heaven | not mentioned | 7:1–3        | shown                    |

## The inauguration

Eleven steps follow 1 Kings 8 and 2 Chronicles 5–7. The slaughter is described and not shown. The covering of the ark on its way follows Numbers 4:5–6, because the text of Kings does not mention one. Clothes, faces, gestures, places in the court, the size of the crowds and the look of the cloud and the fire are reconstructions.

## Code

- `src/temple/plan.ts` holds every measure. `house.ts`, `vessels.ts`, `cherubim.ts` and `surfaces.ts` build the models at build time.
- `casts.ts` and `frozen.ts` turn dressed figures into light models with recorded poses. `crowd.ts` draws many of them at once.
- `dedication.ts` stages the scenes and `lesson.ts` holds their text.
- `temple.test.mjs` checks the translations, the feet, the framing and that nobody stands inside another person. Run it with `node checks.mjs` after a build.
