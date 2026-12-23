# Moses' Tabernacle

We are designing a reconstruction of the wilderness sanctuary for Graphe. Visitors can explore the courtyard and both rooms, inspect the furnishings and check their sources in Portuguese, English or Spanish. Open the [garments](ROLES.md#priestly-garments) to see each piece and the twelve stones up close. Open [Ceremonies](CEREMONIES.md) to watch a service, with a label over each person, or read the lesson.

This directory contains the approved scope, initial research and acceptance criteria. The [standalone application](../../tabernacle/README.md) runs locally. See the [courtyard report](courtyard/README.md), [interior report](interior/README.md) and [milestones](ROADMAP.md). The application uses standalone TypeScript compiled to JavaScript, native browser controls, Three.js and WebGPU only. The existing Graphe site stays independent.

![Plan of the Tabernacle courtyard with north up and entry from the east](research/plan.svg)

Read the [plan at full size](research/plan.svg). The court and eastern gate have specified dimensions. The drawing uses proposed positions for the furnishings. [See the coordinate table](ARCHITECTURE.md) for the basis of each placement.

## Start with a visitor's question

| Question                                                   | Specification                                           | Supporting research                                                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| How do I look around or change the language and time?      | [Visitor experience](PRODUCT.md)                        | [Visual direction and assets](VISUAL_DIRECTION.md)                                                           |
| How do we know what this looked like?                      | [Evidence and translation policy](BIBLICAL_RESEARCH.md) | [Disputed interpretations](research/disputed-interpretations.md)                                             |
| How large was it and what lay on each side?                | [Plan and construction](ARCHITECTURE.md)                | [Measurements](research/measurements.md), [materials](research/materials.md), [camp](research/encampment.md) |
| What did this object do?                                   | [Object catalog](OBJECTS.md)                            | [Furnishings and a translated basin example](research/furnishings.md)                                        |
| Where could each person go?                                | [Who served where](ROLES.md)                            | [Priesthood and garments](research/priesthood.md)                                                            |
| How did the service work and how does it relate to Christ? | [Ceremonies](CEREMONIES.md)                             | [Christian interpretation](research/symbolism.md)                                                            |
| How will the application run?                              | [Technical design](TECHNICAL.md)                        | [Milestones and acceptance tests](ROADMAP.md)                                                                |

## Decisions from the interview

The final answers supersede the earlier suggestions on rendering and frameworks. The three public entry points are `/pt/tabernaculo`, `/en/tabernacle` and `/es/tabernaculo`. The day and night controls and language selection remain available during exploration and teaching. The Temple is a separate future project.

| Questions | Decisions recorded                                                                                                           |
| --------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1 to 12   | Scope, historical evidence, immersive environment, roles, ceremony style, theology, transport, devices and guided tour       |
| 13 to 28  | Navigation, inspection, cubits, study views, role rules, historical scenarios, WebGPU requirement, URLs and delivery order   |
| 29 to 42  | Time slider, lighting, materials, inventory, translation editions, Hebrew, presentation, local preferences and documentation |
| 43 to 53  | Standalone TypeScript, asset production, performance, hosting, interface, review and first playable courtyard                |

The reconstruction choices are subject to evidence review. We have not completed an edition-by-edition comparison of every passage or an independent scholarly review.
