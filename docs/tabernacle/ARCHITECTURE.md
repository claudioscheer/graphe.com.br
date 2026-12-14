# Site plan and construction

We preserve the dimensions given in [Exodus 26](https://bible.usccb.org/bible/exodus/26) and [Exodus 27](https://bible.usccb.org/bible/exodus/27) in cubits. We choose the remaining offsets so visitors can walk around the furnishings. When someone measures a distance, the interface needs to identify which of these two kinds of information they are seeing.

## Reading the plan

![Scaled plan of the courtyard showing the eastern gate on the right and the tent in the west](research/plan.svg)

Place the origin on the ground at the center of the courtyard. East is +X, up is +Y and north is -Z. With north at the top of a plan, we enter from the right. From the eastern gate looking west, the table will be on our right.

The following coordinates define the **proposed model** in cubits. Points give the center of a footprint at ground level. [Exodus 40:18-33](https://bible.usccb.org/bible/exodus/40) establishes the relationships between the furnishings. It gives no survey coordinates.

| Feature         |          X |         Z | Basis                                    |
| --------------- | ---------: | --------: | ---------------------------------------- |
| Courtyard       |  -50 to 50 | -25 to 25 | Explicit length and width                |
| Court screen    |         50 | -10 to 10 | Two 15-cubit flanks leave the central 20 |
| Bronze altar    |         23 |         0 | In front of the entrance to the tent     |
| Basin           |          5 |         0 | Between altar and tent                   |
| Tent entrance   |        -10 |   -5 to 5 | Faces east in this reconstruction        |
| Holy Place      | -30 to -10 |   -5 to 5 | Reconstructed front chamber              |
| Table           |        -20 |        -3 | North, outside the veil                  |
| Lampstand       |        -20 |         3 | South, opposite the table                |
| Incense altar   |        -27 |         0 | Before the veil                          |
| Veil            |        -30 |   -5 to 5 | Under the inner curtain clasps           |
| Most Holy Place | -40 to -30 |   -5 to 5 | Reconstructed rear chamber               |
| Ark             |        -35 |         0 | Behind the veil                          |

Model the long axes of the table and Ark east to west as a design choice. The [measurement register](research/measurements.md) defines dimensions. Preserve separate fields for measured lengths, derived lengths and chosen offsets. Keep display units independent of world geometry.

## Building up the model

1. Lay out the courtyard with a level walking surface. Start at the northeast corner and advance south, then west, north and east. For a working layout place one post at each interval start, every five cubits. Count each corner once. The eastern allocations are 3, 4 and 3. The exact attachment at the gate edges is uncertain.
2. Fit the tent to a nominal rectangle 30 cubits long and 10 wide. Place 20 upright frames along each long wall. At the west end, six widths cover nine cubits. Reserve the final half cubit on each side for the visible return of the corner frames. Resolve the hidden overlap before making joinery close-ups. Do not shrink the corner components to the visible width.
3. Show the paired sockets, bars, rings and upright supports independently. The entrance screen has five supports. The veil has four. Place the veil under the junction of the two linen sets, 20 cubits from the east end in this arrangement.
4. Drape the four [coverings](research/materials.md) independently. The exploded view lifts each layer away from the others. The assembly narrative follows [Exodus 40:17-33](https://bible.usccb.org/bible/exodus/40), where the dwelling precedes the courtyard. Distinguish that narrative from the order in which we create geometry.
5. Place the furniture, then extend the [encampment](research/encampment.md) around the court. Keep gaps clear for the east approach and movement around the altar.

## Review in the browser

- Measure the enclosure, the screen and the altars in plan and section. Rotate the camera and change languages. Labels must continue to follow the same edges.
- Walk west from the entrance. Verify the order of the fixtures and the sides of the table and lampstand. Walk around both sides of the basin.
- Cut a longitudinal section through Z = 0 and a transverse section through X = -20. The first should show the veil separating the two rooms. The second should show the opposing furnishings.
- Check that removing layers, making walls transparent and lifting the camera leave the walking character on the ground. Study views must preserve role restrictions.
- Check every reconstructed span against the [open questions](research/disputed-interpretations.md). An exact distance in the engine can still be an estimate in the study panel.
