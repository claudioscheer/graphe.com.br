# First playable courtyard

The [standalone application](../../../tabernacle/README.md) supports exploration and inspection of five objects. Enter from the east, walk around the altar and basin and approach the tent. The tent entrance is the boundary of this milestone.

[![Daytime aerial view of the courtyard](overview.jpg)](overview.jpg)

[Third person at the gate](east-gate.jpg) · [Night from the entrance](night.jpg) · [Basin inspection](basin.jpg) · [Mobile layout](mobile.jpg)

## What we tested

On December 14, 2026 we ran the browser checks in Google Chrome 159 on Linux Mint 22.3. The machine reported an AMD Ryzen 9 5900X, about 62 GiB of usable memory and a GeForce GTX 1660 with 6 GB of VRAM, driver 595.112.07. Default Chrome exposed no adapter on this setup. A separate Chrome profile with Vulkan enabled reported a hardware NVIDIA Turing adapter.

- Strict compilation and a clean install in a directory outside Graphe. Localized static paths, refresh with a query, history navigation and language changes during inspection.
- Forward travel through the gate, blocking at the altar and tent, click routing around both furnishings and preservation of the walking position during flight.
- Keyboard, hover, direct click, model rotation controls, touch selection in a 390 × 824 viewport, reduced motion and blocked storage. Physical phones and tablets remain untested.
- Missing GPU API, unavailable adapter, rejected device, loss of a live device and synthetic page visibility changes. The tests instrument canvas requests to check for WebGL use.
- Copying the built pages into a temporary copy of the existing Graphe export. A second integration attempt stopped on a path collision. No public deployment took place.

## Frame timing

The [benchmark](../../../tabernacle/benchmark.mjs) used a 1920 × 1080 viewport and a 15-second warm-up. Each 60-second sample switches cameras, walks, inspects the gate, altar and basin and returns to the aerial view. We measured browser animation callbacks. These timings do not measure GPU execution time directly.

A fresh load at 25 Mbps and 30 ms simulated latency transferred 1,425,119 bytes and reached visible, interactive object markers in 2.20 seconds. The final aerial samples reported roughly 86 to 87 MiB of tracked resources, 109 to 110 draw calls and about one million triangles including shadows. This is a development snapshot. The compass and input refinements followed the start of this benchmark. Other local tests also ran during the trials.

| Trial   | Frames | Median FPS | 95th percentile interval | Longest interval | Intervals above 34 ms |
| ------- | -----: | ---------: | -----------------------: | ---------------: | --------------------: |
| Day 1   |   3600 |       59.9 |                  16.7 ms |          16.8 ms |                     0 |
| Day 2   |   3599 |       59.9 |                  16.7 ms |          33.3 ms |                     0 |
| Day 3   |   3600 |       59.9 |                  16.8 ms |          16.8 ms |                     0 |
| Night 1 |   3569 |       59.9 |                  16.8 ms |          66.7 ms |                     7 |
| Night 2 |   3571 |       59.9 |                  16.8 ms |          66.7 ms |                     7 |
| Night 3 |   3569 |       59.9 |                  16.8 ms |           350 ms |                     3 |

Median cadence met the target on this machine. Night trials had isolated stalls. The cause of the 350 ms interval remains unverified. Retest those transitions in an isolated session before treating 30 FPS as a continuous minimum.
