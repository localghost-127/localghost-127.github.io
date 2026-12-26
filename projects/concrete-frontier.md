---
layout: default
title: "Concrete frontier: farmland turning into city around Islamabad"
description: "How much open land around Islamabad and Rawalpindi became built-up after 2017, how far the satellite maps can be trusted on it, and why the legal question can't be answered from public maps yet."
permalink: /projects/concrete-frontier/
thumb: /assets/img/thumb_concrete.jpg
stats:
  - [became built-up 2018–2021 (two maps), "20–301 km²"]
  - [mapped change that held up in images, "5 of 25 places"]
  - ["buildings nearby: converted vs not", "42% vs 6%"]
  - ["converted within 1 km of a main road", "1.3–13.2%"]
  - ["listed \"illegal\" schemes I could map", "15 of 775"]
stack: Python · NumPy · rasterio · GeoPandas · Sentinel-2 land cover · OpenStreetMap
repo: https://github.com/localghost-127/concrete-frontier
next_title: "Are northern Pakistan’s mountain lakes growing?"
next_url: /projects/mountain-lakes-2019-2025/
question: "How much farmland has Islamabad built over?"
answer: "Less than one popular satellite map says. Of 25 places it marked as newly built up, only 5 had really gone from open land to buildings."
hero: "/assets/img/concrete/before_after.jpg"
hero_alt: "Built-up land in 2017 and open land that became built-up after"
hero_kind: full
---

## In short

I used yearly satellite maps to find farmland and open land around Islamabad and Rawalpindi that turned into built-up land after 2017, and checked them against a second map, made separately but partly from the same satellite images. The two give 20 to 301 km² by 2021, depending on what counts as "built". Then I had 50 random places checked in dated high-resolution images, and much of the yearly maps' change didn't hold up: only 5 of 25 places they call converted had gone from open land to settlement. On that reading the real part of their 289 km² is about 25 to 113 km². If land already laid out or built in 2017 counts too, it is 66 to 170 km². Neither includes anything the maps missed. I also tried to measure how much of it lies in housing schemes the authorities list as illegal. The honest answer is that public maps can't say yet: I could match only 15 of the 775 list entries to an outline, and 12 more areas have a close name I couldn't settle, 11 of them close to one on an illegal list.

## What I found

1. **The yearly maps overstate it.** Of 25 places they call converted, 15 were still fields, trees or open ground around 2021, many of them near houses. 5 had become part of a settlement, and 5 were already built or laid out as housing in 2017. By area, 20% (9–39%) changed from open to settled. If the two borderline places count as unchanged it is 12% (4–31%), and if everything settled by 2021 counts, whenever it began, 39% (23–59%, or 66 to 170 km²). All but 1 of the 25 unchanged places were open at both dates, and that one was already a housing layout in 2017. A likely reason is that the yearly maps draw settlements with a broad brush, so fields beside houses get painted in. The points below describe what the maps mark, so keep this in mind.
2. **There are buildings around much of it.** The annual maps show 289 km² converted by 2021. WorldCover, the second map, marks a structure on only 7% of those cells. Part of that is definition: the annual maps draw the whole settled area, plots and yards included; WorldCover draws only the structures. New building tends to sit next to old building, so I compared converted land with open land at the same distances from 2017 settlement. Counting only structures on land that wasn't mapped as built in 2017, 42% of converted land has one within about 50 m (95% interval 38–45%), against 6% (6–7%) of land that was never mapped as built. So the second map supports there being buildings around much of this land. It can't show when they were built, or that the cell itself changed.

    ![Converted land by year](/assets/img/concrete/by_year.jpg)

3. **Nearly all of it was farmland or grassland.** 43% of the converted land was cropland and 46% grass and scrub, by the annual maps. Telling those two apart from space is hard, so I trust their sum more than the split.
4. **It is more common near the main roads, but not only there.** Within 1 km of a main road 1.3% to 13.2% of open land converted. Beyond 10 km it was 0.2% to 4.6%, but there is so much more land out there that it adds up to 4 to 126 km².

    ![Where the two maps agree](/assets/img/concrete/agreement.jpg)

5. **More than half is in small pieces.** On the annual maps 55.3% of converted land is in new patches under 10 ha, where a growing village and a small scheme look the same. The other 44.7% is in larger ones. Most of it joins onto land that was already built: counted together with that, 87% is part of a block over 10 ha.

    ![Named areas by official status](/assets/img/concrete/schemes.jpg)

6. **The legal question mostly can't be answered from public maps.** The converted land I could place in a scheme that CDA or RDA lists as illegal is 0.15 to 0.73 km² so far. It rests on 19 mapped areas, and one of them, Yar Muhammad Society, is 63% of the annual-map figure. CDA's entry says Banni Gala, and Bani Gala Road runs through the outline, so it is probably the right site. CDA lists it under Zone 3, though, and the scheme next door under Zone 4, and I have no official boundary to settle it. Another 1 to 5 km² is in areas whose names I couldn't settle.
7. **The outline and the approval can differ.** OpenStreetMap draws Capital Smart City at 2,602 ha. RDA's approved list gives it 7,376 kanal, about 373 ha, and RDA's illegal list has separate entries for an extension and a Phase II. I report it in a group of its own instead of calling it one or the other.
8. **RDA lists Blue World City as illegal.** Its outline covers 1,569 ha, but the annual maps show only 8 ha converted by 2021 and 61 ha by 2022. A large scheme on paper isn't the same as a large built area.

## How I did it

- Took the **Impact Observatory / Esri** 10 m land cover maps for 2017 to 2023 over Islamabad and the tehsils of Rawalpindi and Murree districts, 6,112 km² in all.
- Counted a cell as **converted** if it was crops, rangeland, trees or bare ground in 2017 and was then built in at least two years running. Without the two-year rule the total to 2022 would be 439 km² instead of 376 km². Another 57 km² was first built in 2023 and can't be confirmed yet.
- Checked it against **ESA WorldCover 2021**, a separate map. The low end of my range is cells both call built by 2021, the high end cells either does. Only the annual maps say what was open in 2017.
- Measured distance to five **main roads**, and grouped the converted land into patches by size.
- Downloaded the **official lists** from the CDA and RDA websites on 22 December 2026 and matched them by name to areas on OpenStreetMap. Close names were settled one by one, using the location on the list where there is one. The rest stay open.
- Had **50 random places** looked at in Google Earth's dated images, half converted and half unchanged according to the maps. The readings were saved before they were compared with the maps' answers.
- Put every headline number under a test, so the repository fails its checks if the text and the data disagree.

## Limits

- The spot check is small: 25 places per group, so the interval is wide. The images were read once, by an AI model, before the readings were compared with the maps' answers, and no second reader has gone over them. The interval doesn't cover misread images. The check says how much of the mapped change is real, not how much change the maps missed.
- Nobody has checked these maps on the ground here, me included. The range shows where two maps differ; it isn't a margin of error, and both could be wrong in the same place.
- WorldCover stops in 2021, so the 87 km² the annual maps add in 2022 has no second opinion.
- The annual maps also show 49 km² going the other way, from built to open, by 2021. Most of that is probably error, and the same kind of error must be in the 289 km² too. It can't simply be subtracted, because there was 3.8 times as much open land as built land to get wrong.
- "Built" includes roads, factories and public buildings, not only housing.
- In the hills the annual maps look less reliable: only 36% of converted land in Murree and 38% in Kotli Sattian has a structure nearby.
- Legal status is what the lists said on 22 December 2026, not when the land was built on. The two authorities' lists don't always agree: Faisal Margalla City is on RDA's approved list and on CDA's illegal list.
- Some entries on RDA's approved list carry conditions. Taj Residencia's note says its sanction letter was withdrawn, and three of its blocks are on RDA's illegal list. I put such cases in a group of their own.
- The areas drawn on OpenStreetMap are whatever volunteers chose to draw, so the shares by status say nothing about the schemes that aren't drawn.

## What's next

First, a bigger spot check with a second reader, several hundred places, with extra ones where only one map sees change. That would turn the range into a proper estimate. Then the scheme outlines. Both authorities hold layout plans for approved schemes, and tracing even the largest listed ones would do more for the legal question than any better satellite map.

*Code, data and notes: [github.com/localghost-127/concrete-frontier](https://github.com/localghost-127/concrete-frontier) (`notes/method.md`).*
