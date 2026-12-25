---
layout: default
title: "Are northern Pakistan's mountain lakes growing?"
description: "A Sentinel-2 inventory of 2,689 lakes above 2,500 m, 2019–2025, with trend tests that correct for testing hundreds of lakes at once."
permalink: /projects/mountain-lakes-2019-2025/
thumb: /assets/img/thumb_lakes.jpg
stats:
  - [lakes mapped, "2,689"]
  - [overall trend, "none (p = 0.32)"]
  - [steady trends after correction, "7 growing, 1 shrinking"]
  - [lakes within 2 km of a glacier, "58%"]
stack: Sentinel-2 · Google Earth Engine · Python · GLIMS
repo: https://github.com/localghost-127/sindh-flood-mapping-2022/blob/main/notes/stage3.md
next_title: checked-guarantees/
next_url: /projects/checked-guarantees/
---

![High-mountain lake area per year and the lakes with a clear trend](https://raw.githubusercontent.com/localghost-127/sindh-flood-mapping-2022/main/docs/figures/stage3_lakes.png)

**In short:** I mapped every lake above 2,500 m in a box over northern Pakistan for seven late summers
(2019–2025) and tested each one for a trend. The headline is a careful *no*: there is **no overall trend** in lake
area, and once you correct for testing hundreds of lakes at once, only **7 lakes grow steadily and 1 shrinks**.
The useful output isn't a dramatic claim. It's a repeatable inventory with a stated precision, and a short list of
lakes worth a closer look.

| | |
|---|---|
| Lakes mapped | **2,689** water bodies above 2,500 m |
| Total late-summer water | 68–87 km² a year |
| Overall trend | none (p = 0.32) |
| Lakes tested for a trend | 363 |
| Steady trends after correction | **7 growing, 1 shrinking** |
| Lakes within 2 km of a glacier | 58% |

---

## The question

As glaciers melt, lakes can form and grow at their edges. When such a lake breaks through its natural dam, the
result is a glacial lake outburst flood, a known hazard in the valleys of northern Pakistan. So a simple-sounding
question matters: **are the region's mountain lakes growing, and which ones?**

The trap is that satellite lake maps are noisy. A lake can look smaller one year just because it was frozen,
snow-covered or under cloud when the images were taken. Comparing two years, or eyeballing a map, can easily
produce a frightening trend that isn't real.

## What I did

**1. Map water every late summer.** For each year from 2019 to 2025, I built a cloud-free Sentinel-2 composite for
1 August – 15 October, when lakes are most likely to be ice-free, and marked water with two water indices plus rules
to exclude snow, steep slopes and ground below 2,500 m.

**2. Define lakes once, then measure them every year.** A lake is any patch of at least 0.01 km² that is water
in *any* year. Its area is then measured in each year, so the same lake is tracked consistently through time.

**3. Test each lake properly.** I fitted a trend to each lake with enough data (363 lakes of at least 0.05 km²,
seen in six or more years). Testing 363 lakes at once guarantees some false alarms by chance, so a trend only
counts if it survives a **false-discovery-rate correction** (Benjamini–Hochberg, 10%).

**4. Separate glacier-adjacent lakes.** Using glacier outlines (GLIMS), I flagged lakes within 2 km of a mapped
glacier and repeated the analysis for that subset.

**5. Check the method on known lakes.** Spot checks matched expectations: Satpara reservoir and Sheosar Lake on the
Deosai plateau come out far from glaciers, Karambar and Borith lakes close to them. When I found the first version
missed Borith Lake entirely, I loosened the water thresholds and reran.

## What I found

### 1. No regional trend

Total late-summer lake area moved between 68 and 87 km² with no trend over the seven years (p = 0.32). The
highest year was 2022; 2023 and 2025 were the lowest. The glacier-adjacent subset shows no trend either (p = 0.46).

### 2. Most "trends" are noise, and the correction matters

At the usual p < 0.05 cut-off, 41 lakes appear to grow and 12 to shrink. But with 363 tests, about 18 would pass
by chance alone. After the false-discovery correction, **7 grow and 1 shrinks**. Without that step, the
inventory would have overstated real change several times over.

### 3. The measurements are precise when lakes are visible

For lakes that are clearly visible every year, the method is stable: Karambar Lake (~2.5 km², at 4,287 m) measures
2.48–2.52 km² across 2019–2024. Other large lakes swing by 30–70%, because of ice, snow or genuinely seasonal water,
which is exactly why comparing just two years is unreliable.

### 4. A short list worth checking

Of the 8 lakes with steady trends, 4 are within 2 km of a glacier. One lake appears from nothing: no water in 2019,
0.06 km² by 2025. It sits 4.4 km from the nearest mapped glacier, so it's probably not glacial, but it needs
checking against imagery before anyone calls it anything.

## Limits, stated plainly

- **Seven years is short.** Trends on seven noisy points are weak; this doesn't show that lakes in the region are
  or aren't growing over the long term.
- **"Within 2 km of a glacier" is a proxy,** not proof that a lake is glacier-fed.
- **The study area is a rectangle,** not an administrative region. It also covers parts of Khyber Pakhtunkhwa,
  Afghanistan's Wakhan corridor and areas administered by India. The analysis takes no position on any boundary.
- **This is a first pass.** The trend lakes haven't yet been checked year by year in true-colour imagery.

## What's next

- Check the 8 trend lakes and the new lake in true-colour imagery, year by year.
- Extend the record back to 2013 with Landsat 8/9, for a 13-year series.
- For lakes that are genuinely growing, map what sits downstream: settlements, roads and bridges in the valley below.

## Tools

Google Earth Engine (JavaScript) · Python · Sentinel-2 · Copernicus GLO-30 DEM · GLIMS glacier outlines ·
FAO GAUL · statistical testing with false-discovery-rate control

## Data and credits

Contains modified Copernicus Sentinel-2 data (2019–2025). Copernicus GLO-30 DEM. GLIMS glacier outlines.
FAO GAUL administrative boundaries.
