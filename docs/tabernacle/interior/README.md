# Sanctuary interior

Enter from the east and face west. In this view the lampstand is on the left, the table is on the right and the incense altar stands in front of the veil. Select a marker to see an object from all sides. The [standalone app guide](../../../tabernacle/README.md) has controls and direct links.

[![View of the Holy Place from the entrance](holy-place.jpg)](holy-place.jpg)

[Ark and cherubim](ark.jpg) · [Tablets in the inspection model](tablets.jpg) · [Measured plan](plan.jpg) · [Separated coverings](layers.jpg)

## Reading the reconstruction

- The [site plan](../ARCHITECTURE.md) and [measurement register](../research/measurements.md) distinguish biblical dimensions from reconstructed spans. The floor plan shows the proposed division into rooms 20 and 10 cubits long, approximately 9 and 4.5 meters. Exact furniture positions and clearances are estimates.
- The sections cut at Z = 1.4 and X = −18 cubits, approximately 0.63 m and −8.1 m relative to the courtyard center. These offsets keep the bodies of the furniture visible. The separated roof layers illustrate their order from inside to outside. Their spacing in this view is for visibility.
- The gilding, woven figures, lamp height, cherubim, tablet profiles and roof shape reflect artistic choices. The gathered screen and veil, continuously lit lamps, incense plume and added illumination help visitors explore. The notices in each room describe historical service.
- The [ark](https://bible.usccb.org/bible/exodus/40) remains covered in the room. Revealing the tablets affects the inspection copy only. See [Exodus 25](https://bible.usccb.org/bible/exodus/25), [26](https://bible.usccb.org/bible/exodus/26) and [30](https://bible.usccb.org/bible/exodus/30) for the furnishings and structure, [Leviticus 24](https://bible.usccb.org/bible/leviticus/24) for the loaves and [Leviticus 16](https://bible.usccb.org/bible/leviticus/16) for the Day of Atonement.

## Verification

The checks below describe the first version of the interior, before the camera and lighting were rebuilt. On December 14, 2026, the movement tests followed a route from the gate through both rooms and back. They checked collisions with the central entrance post, the incense altar, the ark and the roof. Playwright tests in Chrome 159 with Vulkan enabled covered all 14 inspection entries, the cover toggle, translated routes, plan picking, lighting, architectural views, layer visibility, touch emulation, browser history and WebGPU failures. Run `HARDWARE=1 npm test` in `tabernacle/` to repeat the checks.

On the GTX 1660 at 1920 × 1080, we sampled 220 animation frame intervals after 2.8 seconds of warm-up per fixed view.

| View | Median FPS | 95th percentile frame interval |
| --- | ---: | ---: |
| Holy Place by day | 59.9 | 16.7 ms |
| Most Holy Place by day | 59.9 | 16.7 ms |
| Most Holy Place by night | 59.9 | 16.8 ms |
| Separated roof layers | 59.9 | 16.7 ms |

These short samples cover stationary views. They exclude loading, walking and first-time shader compilation. Physical phones, other graphics hardware, longer trials and an independent historical review remain unverified.
