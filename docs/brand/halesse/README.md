# Halesse / هاليس: brand kit

Draft identity. The live site still uses the Memoria name and logo.

- `halesse-brand-guide.pdf`: the guide (Arabic)
- `logo/`: mark, horizontal (en, ar), stacked, custom-drawn wordmarks (`source/lettering.py`, no font). `wordmark-en` carries the light, `wordmark-en-plain` is for use beside the mark or under 160 px wide. In Arabic the two yeh dots are written as one dash, the light. It is clay on light grounds, because champagne there is too faint to read. `wordmark-ar-small` has a heavier pen for use under 160 px wide. Each in light, dark, black, white. SVG, with PNG in `png/`
- `icon/`: favicon (SVG, ICO, PNG), app icons, maskable
- `social/`: avatar, three posts, story, OG image, Facebook cover
- `badge/`: verified photographer badge, photo watermark
- `pattern/`, `print/` (card 85x55 mm + 3 mm bleed, RGB), `motion/`, `tokens/`
- Rebuild: `cd source && python brand.py && python guide.py && node render.cjs && python pack.py`

Letter outlines are overlapping shapes: run a union (Illustrator: Pathfinder > Unite) before vinyl cutting or foil.

## Checks, 2026-12-23

- TMview, "contains halesse": no exact mark. Only THALESSENCE (US), EXHALESSENCE and INHALESSENCES (FR).
- WIPO Global Brand Database, contains the word "halesse": no results.
- Jordan through TMview: nothing similar found, but the Jordan data shown there was last updated 02/07/2022. A fresh search at the Industrial Property Protection Directorate is still needed.
- Closest names: HALESEE (Japan, MOTA, filed 07/2026, classes 35, 36, 39, 42), HALESE (China, class 35), Halys (France, classes 35, 38, 41, 42; reads like the Arabic spelling).
- Mark: "h + door" is a common stock-logo idea. No image found with the same thin h, cut leg and long train of light. Checked by eye on Google Images only; no reverse-image or register logo search was run.
- None of this is legal advice.
