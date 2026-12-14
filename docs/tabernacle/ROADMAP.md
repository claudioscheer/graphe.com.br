# Delivery and acceptance

The playable route now extends from the eastern gate through both rooms. See the [courtyard checks](courtyard/README.md) and [interior checks](interior/README.md). The [role selector and access checks](ROLES.md) cover six perspectives and nine occasions. The [ceremony player](CEREMONIES.md) covers thirteen lessons. Departure and arrival are still planned.

## To do after stabilization

- [ ] Discuss how to show and explain priestly clothing. Compare the garments of the priests and the high priest, including the linen garments for the Day of Atonement. Identify which details the biblical text specifies and which the model reconstructs.
- [ ] Show how the Levites disassemble the Tabernacle for departure and assemble it again at the next camp. Follow the [departure and arrival sequence](CEREMONIES.md#departure-and-arrival) and show which tasks belong to the priests and each Levite family.

## Order of work

| Stage                                 | Deliverable                                                                                  | How we check it                                                                                        |
| ------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1. Specification and initial research | Requirements, references, scale drawing, proposed coordinates, uncertainties and test plan   | Check internal links, recalculate dimensions and review each major decision against the interview.     |
| 2. Courtyard                          | Standalone TypeScript build, desert, court, gate, bronze altar, basin and sanctuary exterior | Run the first playable checks below. Save benchmark results and reference images.                      |
| 3. Interior                           | Coverings, structure, furnishings, utensils, animated lamp light and study views             | Verify orientation from the east, measurements, sections, object isolation and reconstruction labels.  |
| 4. People                             | Clothing, role selection, family duties, access and explanation panels                       | Run the [role tests](ROLES.md) with walking, double-click navigation, camera movement, links and restored sessions.    |
| 5. Camp                               | Tribal divisions, Levite families, daily activity, animals, terrain, sound and cloud         | Compare every compass sector to the [camp plan](research/encampment.md). Test near and distant views.  |
| 6. Worship                            | Daily service, offerings, ordination, inauguration and annual atonement                      | Run [each lesson](CEREMONIES.md) in Watch and Participate. Check every participant and return step.    |
| 7. Teaching                           | Guided tour, narrated study, assembly, breakdown, travel and arrival                         | Pause and switch language at every transition. Verify captions, garments, load assignments and access. |
| 8. Release                            | Full localization, device checks, accessibility, attribution and performance records         | Complete the four reviews below. List unresolved historical questions in the interface.                |

Develop all three languages alongside each stage. Profile each addition. Keep future Temple content outside this project.

## First playable checks

1. Build from the standalone project. Serve the result with a static server. Open all three [routes](PRODUCT.md) directly and refresh. Simulate missing WebGPU, rejected initialization and device loss. Verify zero WebGL requests.
2. Approach through the rocky landscape. Confirm the east gate occupies 20 of the 50 cubits on that side. Verify both 100-cubit sides, the five-cubit hanging height, light transmission, embroidery, shadows and the tent exterior.
3. Walk west around the 5 × 5 × 3 altar toward the basin. Inspect each up close, from above and in isolation. Verify the bronze basin shows a source and a visible size disclaimer in all three languages. Check near and far textures.
4. Pan, orbit and zoom through both rooms. Verify that dragging moves the scene with the pointer. Double-click to walk through an allowed doorway and center the camera on the visitor. Check that exploring a restricted room leaves the visitor at a safe position.
5. Open the basin, change to Spanish, change to night, then return to Portuguese. Keep the selected object, camera and sky. Check the URL and browser history. Confirm sunlight, fire, sky and shadows update.
6. Test desktop first, then laptop, tablet and phone where WebGPU works. Record unsupported combinations separately. Repeat with reduced motion, blocked storage and keyboard-only navigation.

## Repeatable performance test

Use a GTX 1660 with 6 GB at 1920 × 1080 as the reference. Record CPU, RAM, OS, driver, browser version, render scale and quality preset. Confirm hardware WebGPU. A headless software adapter can test correctness but cannot establish this performance baseline.

- For a cold visit clear site data and use a 25 Mbps connection. Start at navigation and stop when a visitor can move and inspect the gate. Aim for under 20 MB transferred and interaction within 10 seconds. Count scripts, models, textures and data. Keep optional audio outside this path.
- Warm up for 15 seconds. Record three 60-second runs of the same walk, gate inspection and aerial return. Repeat with night lighting, then the busiest available camp scene. Report median FPS and 95th percentile frame time for each run. Target 30 FPS while navigating, walking or playing ceremonies, 15 FPS in the idle landscape and no redraws in a hidden tab or a settled static inspection. Flag sustained drops and long stalls separately.
- Log asset sizes, draw calls, triangles, estimated memory and any automatic quality changes. Compare repeated inspections and scenario changes for resource growth. Hide the tab and confirm the render loop pauses.

See the [camera and performance comparison](performance.md) and the [first courtyard test report](courtyard/README.md) for measured results and limitations.

## Four reviews before release

| Review     | Required evidence                                                                                                                             |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Biblical   | Verse-level checks for dimensions, material, order of service, duties, theological claims and three-language text                             |
| Historical | Sources for parallels, garment choices, visual alternatives and clearly disclosed uncertainties                                               |
| Visual     | Consistent views from the [visual review](VISUAL_DIRECTION.md), plus animation contact, garment motion and readability                        |
| Technical  | Reproducible static build, locale and permission checks, device report, performance results, distribution rights and keyboard and touch tests |

Record the build, date, reviewer, observations and remaining issues for each review. Keep automated checks and specialist assessments separate.
