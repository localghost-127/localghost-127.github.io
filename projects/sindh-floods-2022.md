---
layout: default
title: "Mapping the 2022 Sindh floods from radar"
description: "Change detection vs a U-Net for the 2022 Sindh floods, checked against the UN's expert flood map, and why global flood models fail in Pakistan."
permalink: /projects/sindh-floods-2022/
thumb: /assets/img/thumb_flood.jpg
stats:
  - [peak flooded area, "3,863 km²"]
  - [U-Net vs UN map, "IoU 0.82, recall 94%"]
  - [people in flood water at the peak, "~1.2 million"]
  - [still flooded in late December, "967 km²"]
stack: Sentinel-1 · Google Earth Engine · PyTorch · WorldPop
repo: https://github.com/localghost-127/sindh-flood-mapping-2022
next_title: mountain-lakes-2019-2025/
next_url: /projects/mountain-lakes-2019-2025/
---

![Flood extent every 12 days, July to December 2022](https://raw.githubusercontent.com/localghost-127/sindh-flood-mapping-2022/main/docs/figures/flood_extent_2022.gif)

**In short:** I mapped the 2022 Sindh floods from satellite radar with two methods, a classic change-detection
rule and a deep-learning model (U-Net), and checked both against the UN's expert flood map. The U-Net found
**94% of the mapped flood** (IoU 0.82), compared with 75% for change detection (IoU 0.72). More importantly, I
worked out *where* and *why* each method goes wrong. That pointed to a real gap: global flood models have almost
no training data that looks like Pakistan.

| | |
|---|---|
| Peak flooded area | **3,863 km²** (30 Aug – 10 Sep 2022) |
| Still under water in late December | **967 km²**, a quarter of the peak |
| People living in flooded areas at the peak | **about 1.2 million** |
| People in areas flooded for ~3 months or more | **about 430,000**, 265,000 of them in Dadu |
| U-Net vs UN expert map | IoU 0.82, recall 94% |

---

## The problem

The 2022 monsoon floods were among the worst in Pakistan's history, and parts of Sindh stayed under water for
months. Optical satellites were often blocked by cloud during that time. Radar (Sentinel-1) sees through cloud, which makes it the
main tool for mapping floods as they happen.

But a flood map is only useful if you know how far to trust it. A map that misses flooded villages, or marks
dry desert as water, sends help to the wrong places. So the question I set myself wasn't just *"can I map the
flood?"* but *"how good is the map, where does it fail, and why?"*

## What I did

**1. Change detection.** For each 12-day window from July to December, I compared radar backscatter against a
pre-flood baseline (May–June). A pixel counts as flooded if it darkened by more than 3 dB *and* is dark in absolute
terms (below −16 dB). Permanent rivers and lakes, and slopes steeper than 5°, are masked out.

**2. A U-Net.** I trained a deep-learning segmentation model (U-Net with a ResNet-34 encoder) on Sen1Floods11, a
public dataset of hand-labelled flood images from around the world. It works from a single post-flood radar image,
with no "before" image needed.

**3. Validation against three independent references:**

- **Labelled test data:** Sen1Floods11's held-out test set, plus a whole flood event (Bolivia) the model never saw.
- **The UN's expert map:** UNOSAT's flood extent for Sindh on 31 August 2022, rasterised to 10 m and compared only
  where it was cloud-free and actually analysed (2,118 km²).
- **Sentinel-2 optical imagery:** to check, zone by zone, what the disputed pixels really were.

**4. Who was in the water.** I overlaid the flood maps on WorldPop population estimates to count how many people
lived in flooded areas in each window and how long their area stayed under water.

The code is packaged with 35 automated tests and runs on GitHub Actions: one command recomputes every number
quoted in the write-up from the data, and fails if they disagree.

## What I found

![Both flood maps scored against UNOSAT](https://raw.githubusercontent.com/localghost-127/sindh-flood-mapping-2022/main/docs/figures/scores_vs_unosat.png)

### 1. The U-Net is more complete; change detection is more precise

Against UNOSAT, the U-Net found far more of the flood (recall 0.94 vs 0.75) at some cost in precision (0.86 vs
0.95). The two methods disagree over about 800 km², almost all of it pixels the U-Net calls flooded and change
detection doesn't.

### 2. The disagreement is systematic, and explainable

Checking those pixels against Sentinel-2 showed two very different stories:

| Where | Really water? | Why |
|---|---|---|
| **Indus riverbed** | 65% water | Dry-season sand is already dark in radar, so change detection sees "no change" even when it floods. **The U-Net is mostly right.** |
| **Kirthar foothills** | 3% water (96% bare ground) | Smooth, dry ground looks like calm water in a single radar image. **The U-Net is wrong.** |

Neither method is simply "better". Each fails in a specific landscape, for a physical reason, and knowing which
is which is what makes the maps usable.

![Sentinel-2 check of U-Net-only pixels](https://raw.githubusercontent.com/localghost-127/sindh-flood-mapping-2022/main/docs/figures/sentinel2_check.png)

### 3. Radar misses water under crops and buildings

UNOSAT marks 11% of the area both methods call dry as flooded. Much of this is likely water hidden under
vegetation, which radar struggles to see. The same blind spot means flooded villages are probably undercounted.

### 4. Global models fail on Pakistan, and it's a data problem

On Sen1Floods11's handful of Pakistan test chips, **every method scored IoU 0.21 or below**, far worse than in
any other country.

![Water IoU per flood event](https://raw.githubusercontent.com/localghost-127/sindh-flood-mapping-2022/main/docs/figures/iou_per_event.png)

To test why, I retrained the U-Net with the pre-flood image as extra input, three runs each to separate real
effects from noise. It helped on unseen Bolivia (+0.07 IoU) but **not on Pakistan** (−0.09 on the Pakistan chips).
So the failures aren't from missing context. The training data simply contains almost nothing like Sindh's arid
floodplains, braided riverbeds and saline flats.

### 5. The flood lasted for months

Flooded area peaked at 3,863 km² in early September. In late December, 967 km² was still under water. About 1.2
million people lived in flooded areas at the peak, and about 430,000 lived in areas flooded for three months or
more.

![People living in flood water by window and duration](https://raw.githubusercontent.com/localghost-127/sindh-flood-mapping-2022/main/docs/figures/exposure_2022.png)

## Limits, stated plainly

- **The UN map is a reference, not ground truth.** It's preliminary, from one date, and covers about half the
  comparison area.
- **Pakistan results rest on few examples:** 6 test chips and one scene. They are a strong hint, not proof.
- **"Living in a flooded area" is not "displaced".** WorldPop models where people live, not where they were in
  August 2022, and radar misses water under buildings.
- **Areas are ±5% for now.** The area table was measured at 30 m; a 10 m rerun is pending and may raise the
  figures slightly.

## What's next: Pakistan's own training data

Since the gap is data, I'm building it: **93 Sentinel-1 chips from Sindh**, chosen from exactly the landscapes
where the models fail (open flood, Indus riverbed, foothills, flooded crops, dry land), labelled by hand against
same-day Sentinel-2 imagery. I wrote a one-page labelling protocol and built a browser-based labelling tool for
it, and the protocol includes a self-agreement check so the labels' reliability is measured, not assumed.

Once the labels are finished, I'll retrain the U-Net with them and measure how much local data closes the gap,
then publish the dataset openly so others can use it.

## Tools

Google Earth Engine (JavaScript) · Python · PyTorch · segmentation-models-pytorch · rasterio · Sentinel-1 GRD ·
Sentinel-2 · WorldPop · pytest · GitHub Actions

## Data and credits

Contains modified Copernicus Sentinel-1 and Sentinel-2 data (2022). UNOSAT (2022), *Satellite detected water
extent in Sindh Province, Pakistan as of 31 August 2022* (FL20220808PAK), via the Humanitarian Data Exchange.
Bonafilia et al. (2020), *Sen1Floods11*, CVPR Workshops. JRC Global Surface Water (Pekel et al., 2016).
WorldPop 2020. HydroSHEDS.
