# What visitors can inspect

Each object has one stable identifier across all three languages. A visitor who selects the bronze basin should be able to see where it stood, who washed there and which parts of its appearance we chose.

## Inventory

Each row identifies a parent object or group. Give the named parts selectable entries in the inspector, including parts too small to select from across the courtyard. Repeated parts share an explanation. Selecting a specific post, ring or socket also identifies its position.

| Identifier              | Components to show                                                                                                                                                                           | Evidence                                                                                                           |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `east-gate`             | Woven entrance screen, four posts, bases, hooks, bands and capitals                                                                                                                          | [Ex 38:18-19](https://bible.usccb.org/bible/exodus/38)                                                             |
| `court`                 | Four sides, linen hangings, posts, bronze sockets, silver fittings, cords and pegs                                                                                                           | [Ex 27:9-19](https://bible.usccb.org/bible/exodus/27), [Num 4:25-26](https://bible.usccb.org/bible/numbers/4)      |
| `bronze-altar`          | Hollow body, four horns, bronze overlay, ledge, grating, four rings and carrying poles                                                                                                       | [Ex 27:1-8](https://bible.usccb.org/bible/exodus/27)                                                               |
| `altar-utensils`        | Ash pots, shovels, bowls, forks and fire pans                                                                                                                                                | [Ex 38:3](https://bible.usccb.org/bible/exodus/38)                                                                 |
| `bronze-basin`          | Basin, stand and water. Keep the altar bowls distinct                                                                                                                                        | [Ex 30:17-21](https://bible.usccb.org/bible/exodus/30)                                                             |
| `framework`             | Uprights, corner pairs, tenons, sockets, rings and crossbars                                                                                                                                 | [Ex 26:15-30](https://bible.usccb.org/bible/exodus/26)                                                             |
| `coverings`             | Linen with cherubim, goat hair, red ram skins, outer skins, loops, clasps, cords and pegs                                                                                                    | [Ex 26:1-14](https://bible.usccb.org/bible/exodus/26), [Num 4:24-32](https://bible.usccb.org/bible/numbers/4)      |
| `tent-screen`           | Entrance screen, five posts, hooks and bronze sockets                                                                                                                                        | [Ex 26:36-37](https://bible.usccb.org/bible/exodus/26)                                                             |
| `lampstand`             | Base, stem, six branches, almond blossoms, knobs, flowers, seven lamps, oil, tongs and trays                                                                                                 | [Ex 25:31-40](https://bible.usccb.org/bible/exodus/25), [Lev 24:1-4](https://bible.usccb.org/bible/leviticus/24)   |
| `bread-table`           | Gold overlay, molding, rim, legs, four rings, poles, plates, cups, pitchers and bowls                                                                                                        | [Ex 25:23-30](https://bible.usccb.org/bible/exodus/25)                                                             |
| `bread-of-the-presence` | Twelve loaves in two groups of six, pure frankincense                                                                                                                                        | [Lev 24:5-9](https://bible.usccb.org/bible/leviticus/24)                                                           |
| `incense-altar`         | Gold overlay, horns, molding, two rings, poles and incense                                                                                                                                   | [Ex 30:1-10, 34-38](https://bible.usccb.org/bible/exodus/30)                                                       |
| `inner-veil`            | Woven cherubim, four posts, hooks and silver sockets                                                                                                                                         | [Ex 26:31-35](https://bible.usccb.org/bible/exodus/26)                                                             |
| `ark-of-the-covenant`   | Gold inside and outside, molding, four rings, poles and covenant tablets                                                                                                                     | [Ex 25:10-16](https://bible.usccb.org/bible/exodus/25), [Ex 40:20-21](https://bible.usccb.org/bible/exodus/40)     |
| `atonement-cover`       | Gold cover with two cherubim, wings and direction of gaze                                                                                                                                    | [Ex 25:17-22](https://bible.usccb.org/bible/exodus/25)                                                             |
| `priestly-garments`     | Tunic, sash, headgear, linen undergarments, robe, bells, pomegranates, ephod, shoulder stones, breastpiece, twelve stones, chains, cords, Urim and Thummim, gold plate and special linen set | [Ex 28](https://bible.usccb.org/bible/exodus/28), [Lev 16:4](https://bible.usccb.org/bible/leviticus/16)           |
| `service-supplies`      | Anointing oil, incense, offering vessels and the fire pan used on the Day of Atonement                                                                                                       | [Ex 30:22-38](https://bible.usccb.org/bible/exodus/30), [Lev 16:11-15](https://bible.usccb.org/bible/leviticus/16) |
| `transport`             | Object-specific wrappings, carrying poles, carrying frames, carts and oxen                                                                                                                   | [Num 4:4-15, 24-32](https://bible.usccb.org/bible/numbers/4), [Num 7:1-9](https://bible.usccb.org/bible/numbers/7) |

## What each entry needs

- Identity, parent, locale-independent identifier, location, scenario and matching geometry. Reuse the [architectural measurements](ARCHITECTURE.md) for both labels and geometry.
- Names in Portuguese, English and Spanish, plus the Hebrew term, transliteration and plain meaning where established. Mark Hebrew as right-to-left text.
- A short description, construction, materials, purpose, historical context, authorized participants and links to [roles](ROLES.md) and [ceremonies](CEREMONIES.md).
- Biblical references for each claim. Record explicit dimensions in cubits. If a value is unknown, leave it empty and store the modeled value separately with its explanation.
- Evidence for each feature. Distinguish biblical descriptions, historical reconstructions and artistic choices. Show calculations as deductions with their inputs. Include a source for any historical comparison and identify disputed alternatives.
- An optional [Christian reading](research/symbolism.md) and separate links to related objects. A missing direct connection needs no invented substitute.

## Inspection behavior

Hover or keyboard focus shows the localized name. Click, tap or press Space to inspect. Major objects open an isolated model with rotation, zoom and a labeled exploded view. Keep a parts list available for small items. A visitor can see how the cover fits the ark without watching a character open it during service.

Opening `/en/tabernacle?object=ark-of-the-covenant` shows its study view. The character stays outside any restricted space. Switching languages keeps the object, selected part, view angle and ceremony step. Closing inspection restores the previous view, location, focus and playback state.

Check all three routes for the [bronze basin example](research/furnishings.md). The explanation of its unknown size should be as easy to find as the description of its purpose.

### Access to the bronze altar

[Exodus 27:1–8](https://bible.usccb.org/bible/exodus/27) gives the altar’s dimensions and describes poles for carrying it. The courtyard shows the altar in service. The isolated object view shows the poles in their rings.

[Exodus 20:26](https://bible.usccb.org/bible/exodus/20) rules out steps. [Rashi on Exodus 27:5](https://www.chabad.org/library/bible_cdo/aid/9888/jewish/Chapter-27.htm) describes a smooth ramp on the south and gives a length of ten cubits for the reading in which the altar stands three cubits high. The model measures those ten cubits along the incline. Its width and packed earth are illustrative.

In [Leviticus 1:7–9](https://bible.usccb.org/bible/leviticus/1), the priests arrange the portions on the wood. The lesson shows the last portion going onto the fire. In [Leviticus 9:22–24](https://bible.usccb.org/bible/leviticus/9), Aaron has already come down by the time the fire consumes the burnt offering and fat. The number and shapes of the pieces are illustrative.
