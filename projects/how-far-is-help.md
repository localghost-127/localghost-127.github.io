---
layout: default
title: "How far is help?"
description: "Travel time to a hospital from every inhabited 100 m cell in Sindh, where new hospitals would reach the most people, and what the 2022 floods did to access."
permalink: /projects/how-far-is-help/
thumb: /assets/img/thumb_help.jpg
stats:
  - [within an hour by vehicle, "97–98%"]
  - ["same, in Tharparkar", "66%"]
  - [gained by five new hospitals, "365,000 people"]
  - ["Dadu hospitals, free map vs official", "0 vs 4"]
  - ["greedy vs exact best", "99.3%+"]
stack: Python · OpenStreetMap · WorldPop · rasterio · integer programming
repo: https://github.com/localghost-127/how-far-is-help
next_title: "Does a flood map know when it’s wrong?"
next_url: /projects/flood-uncertainty/
question: "Who in Sindh lives too far from a hospital?"
answer: "Mostly people in the Thar desert and the Indus delta. Five new hospitals, in the right places, would put 365,000 more people within an hour."
hero: "/assets/img/help/travel_time.jpg"
hero_alt: "Minutes to the nearest hospital across Sindh, with the free hospital map and with the missing hospitals added"
hero_kind: full
try_url: /hospital-map/
try_text: "Try the live map"
---

## In short

I mapped how long it takes to reach a hospital from every inhabited 100 m cell in Sindh. With a vehicle, nearly everyone is
within an hour. The people who aren't are mostly in the Thar desert and the Indus delta. The free hospital map
turned out to be missing whole districts, and that changes the answer to "where should the next hospital go?". Both ways I
filled the gaps, one area came out on top: eastern Tharparkar. In the 2022 flood, between a quarter and a third of people in the area I could check would have
lost access within an hour if every flooded road was cut.

## What I found

1. **With a vehicle, most people are within an hour.** 97.3% with OpenStreetMap's hospitals and
   98.1% once I add the hospitals that official counts say are missing from it. That still leaves 0.9 M to
   1.3 M people further away.
2. **The desert and the delta are the exceptions.** In Tharparkar about a third of people are more than an hour from a hospital, in
   Thatta 87% are within one. With the official hospitals added, no other district falls below 95%.

    ![Share of people far from a hospital, by district](/assets/img/help/districts.jpg)

3. **The hospital list is the weak point.** OpenStreetMap shows 1,231 hospitals in Sindh, but
   72% are in Karachi and Dadu and Kashmore have none. This barely moves the 60-minute share, but the share
   within 30 minutes in Dadu goes from 32% to 87% once the official hospitals are
   added.

    ![Best five sites for new hospitals](/assets/img/help/sites_k5.jpg)

4. **Trusting the map would send a hospital to the wrong place.** With OpenStreetMap alone, one of the best five sites is in Dadu, which
   already has hospitals the map doesn't show. With them added, that site drops out. To push further I assumed that every town in
   Sindh already has a hospital. The best single site stayed the same: eastern Tharparkar, near 25.0°N 70.5°E, which would bring
   130,000 people within an hour. When I varied the speeds, a site within 20 km of it was chosen in
   98% of runs. The Malaria Atlas Project's map also puts everyone it would reach more than
   an hour away today. It is still a place to check first, not a decision. The other four are areas to check, not places to build: the same exact five came
   back in only 7% of runs.
5. **Greedy was enough.** Adding the best site one at a time matched the exact answer up to eight sites, and for ten or fewer never fell
   below 99.3% of it on these two lists. The proof only promises 63%, and [a computer has checked that proof](/projects/checked-guarantees/).

    ![People reached by each extra hospital, greedy against exact](/assets/img/help/greedy_vs_exact.jpg)

6. **The flood would have cut people off as well as flooding them.** In the mapped area, 296,000 people lived
   in flooded cells. At least as many again, 330,000 to
   462,000, were on dry ground but would have lost their route to a hospital within an hour if
   flooded roads were closed. If people could
   still wade or take a boat, the total loss falls to 250,000 (official hospitals added); with my
   more generous flood map and OpenStreetMap's hospitals it rises to 1,708,000. I can't narrow that range
   without knowing which roads stayed open.

## How I did it

- Put every road in OpenStreetMap on a 100 m grid with a travel speed for its class. Off the road, people walk at 5 km/h. Water is
  a barrier unless a road crosses it.
- Computed the quickest route from every cell to its nearest hospital, and combined it with a population map.
- Compared OpenStreetMap's hospitals with the province's own count for each district, and found large gaps. So I ran everything
  twice: with OpenStreetMap as it is, and with 45 hospitals added in towns where the official count says there
  should be one. Their exact locations are my assumption.
- Chose sites for new hospitals as an integer program, which gives the provably best answer, and with a greedy method, and
  [wrote out the proof](https://github.com/localghost-127/how-far-is-help/blob/main/notes/derivation.md) of how far apart the two can be.
- Tested the sites again with a hospital assumed in every town.
- Overlaid my own radar flood map of the area around Dadu and ran the routes again.
- Varied every speed by up to ±30% in 200 runs, removed random hospitals, and compared the result with a published global map.

## Limits

- The times assume a vehicle is waiting at the nearest road, with no traffic. Many people in rural Sindh don't have one.
- A hospital on the map may have no doctor, no beds free, or a price people can't pay.
- OpenStreetMap is incomplete, and some of what it calls hospitals are small health units. My added hospitals are placed by a rule,
  not from addresses.
- Speeds are defaults from routing software, not measurements from Sindh. The ranges I give cover errors in speed only.
- The grid is 100 m, the population is modelled for 2020, and district borders are approximate.
- The flood comparison is one area of about 4,800 km² and one date window. Roads outside it are treated as dry.
- My map and the Malaria Atlas Project's agree on how many people are far from care, less well on which ones: only
  59% of the people I place beyond an hour are beyond it on theirs (correlation 0.73
  where people live).

## What's next

The most useful step isn't a better model but a better list: coordinates for the province's own hospitals, with whether they are
staffed. After that, walking and public transport times, since the vehicle is the assumption that flatters these numbers most.

*Code, data and notes: [github.com/localghost-127/how-far-is-help](https://github.com/localghost-127/how-far-is-help)
(`notes/methods.md`).*
