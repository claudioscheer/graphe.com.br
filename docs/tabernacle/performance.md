# Camera and rendering measurements

These figures come from the viewer before the figures, rooms and controls were rebuilt in December 2026. The new version has not been measured on a graphics card yet. Repeat the check below before publishing it. The whole build is about 7.6 MB before the host compresses it. The figures account for 1.9 MB of that and arrive a few seconds after the first frame.

The new viewer aims for 30 frames per second during movement and ceremonies. In the Holy Place, the browser drew about 398,000 triangles per frame, down from 1.48 million. It issued 82 draw calls per sampled frame, down from 235. The idle scene still animates at 15 FPS. A settled bronze altar inspection drew no further frames.

## Desktop comparison

We ran the same six-second input sequence against the build from `1c3aac1` and the updated viewer, with two seconds of warm-up per scene. The values below come from a single daytime run of each build. The new viewer used Automatic graphics. The camera paths differ because the old keys moved the visitor in some views. Draw calls and triangle counts come from the last sample in the on-screen meter.

| Scene                           | Previous FPS | New FPS | New 95th percentile frame interval | Draw calls before → after | Triangles before → after |
| ------------------------------- | -----------: | ------: | ---------------------------------: | ------------------------: | -----------------------: |
| Overview                        |         46.6 |    30.1 |                            33.4 ms |                 294 → 143 |            1,582k → 565k |
| Courtyard near the visitor      |         52.3 |    30.1 |                            33.4 ms |                  294 → 45 |            1,582k → 379k |
| Holy Place                      |         35.0 |    30.1 |                            33.4 ms |                  235 → 82 |            1,480k → 398k |
| Most Holy Place                 |         54.0 |    30.1 |                            33.4 ms |                  172 → 27 |            1,365k → 381k |
| Day of Atonement                |         39.1 |    30.0 |                            33.4 ms |                 211 → 205 |            1,414k → 973k |
| Idle overview                   |         45.9 |    15.2 |                            66.8 ms |                 294 → 143 |            1,582k → 565k |
| Settled bronze altar inspection |         57.6 |       0 |                                  — |                     7 → 0 |                  13k → 0 |

We counted distinct display timestamps when the renderer requested the WebGPU canvas texture. This measures how often the viewer draws. The graphics driver and compositor determine when those frames reach the screen. The moving scenes and ceremony had no intervals over 50 ms in this run. The idle interval is intentionally longer.

We used Chrome 159.0.8154.58 with Vulkan on Linux Mint at 1920 × 1080, an NVIDIA GTX 1660 with driver 595.112.07, a Ryzen 9 5900X and 62 GiB of system RAM. Another browser was using the GPU during testing. These figures show changes in rendering work. They cannot establish a percentage reduction in GPU utilization or power consumption.

## First visit and cache

| Local request                |  Previous build |       New build |
| ---------------------------- | --------------: | --------------: |
| First visit transfer         | 1,573,049 bytes | 5,172,583 bytes |
| Repeat visit transfer        | 1,573,049 bytes |     1,977 bytes |
| First frame on initial visit |        1,457 ms |        1,407 ms |
| First frame on repeat visit  |          374 ms |          333 ms |

The build now ships compressed geometry and eight WebP maps. This saves browser work and increases the first download. First-frame timing varied between runs, including an earlier 1,162 ms baseline. We cannot conclude that a cold visit is faster. These transfers include the local preview server’s cache headers. A production host and a slower network can give different results.

## Repeat the check

From `tabernacle/`, run the following in a desktop session with hardware WebGPU.

```sh
SECONDS_PER_CASE=6 WARMUP=2 npm run benchmark
```

The benchmark writes `benchmark.json`. Use `LIGHT=night` for the night scene and `REPORT` to change the output path. These short desktop samples leave the [longer acceptance runs](ROADMAP.md#repeatable-performance-test), throttled network and physical mobile hardware checks open.
