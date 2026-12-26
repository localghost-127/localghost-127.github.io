---
layout: default
title: "Checked guarantees"
description: "Two of my projects rest on short proofs I had written out by hand. Here a computer checks both, step by step, in Lean 4."
permalink: /projects/checked-guarantees/
thumb: /assets/img/thumb_proofs.png
stats:
  - [theorems checked, "2"]
  - [flood maps, "coverage at least 1 − α"]
  - [hospital sites, "at least 1 − 1/e of the best"]
  - ["axioms used", "Lean's standard three"]
stack: Lean 4 · Mathlib · GitHub Actions
repo: https://github.com/localghost-127/checked-guarantees
next_title: "Can you map a flood through the clouds?"
next_url: /projects/sindh-floods-2022/
question: "Can a computer check my proofs?"
answer: "Yes, both of them, line by line. It also caught a real mistake in how I had described the flood result."
hero: "/assets/img/plates/proofs.jpg"
hero_alt: "The greedy bound written as a theorem in Lean"
hero_kind: crop
---

## In short

Two of my projects lean on a mathematical guarantee. I had proved both by hand in my notes, which means a mistake could hide in a line that looks obvious. So both are now written in Lean, a language where a small program checks that every step follows from the rules. Both hold. Checking them turned up a few gaps in my notes, and one real error in how I had described the flood result.

## The two guarantees

**1. Flood maps that say how sure they are.** In [flood uncertainty](/projects/flood-uncertainty/), each pixel gets a set of possible labels. If the calibration examples and the new one are exchangeable, meaning shuffling them changes nothing, the set contains the true label with probability at least 1 − α. The scoring rule has to be fixed in advance.

```lean
theorem conformal_coverage (μ : Measure Ω) [IsProbabilityMeasure μ]
    (Z : Fin (n + 1) → Ω → X × Y) (hZ : ∀ i, Measurable (Z i)) (hex : Exchangeable μ Z)
    (score : X × Y → ℝ) (hscore : Measurable score) (hα0 : 0 ≤ α) (hα1 : α < 1) :
    1 - α ≤ μ.real {ω | (Z (Fin.last n) ω).2 ∈
      predictionSet score (fun i : Fin n => Z i.castSucc ω) (conformalK n α) (Z (Fin.last n) ω).1}
```

**2. Picking hospital sites one at a time.** In [How far is help?](/projects/how-far-is-help/), always adding the best next site reaches at least 1 − 1/e, about 63%, of what the best possible set of sites would. That needs two things: another site never hurts, and each one helps less the more you already have.

```lean
theorem greedy_bound (hmono : Monotone f) (hsub : Submodular f) (h0 : f ∅ = 0)
    (hG : IsGreedyRun f G k) (hk : 1 ≤ k) (hO : #O ≤ k) :
    (1 - (1 - 1 / (k : ℝ)) ^ k) * f O ≤ f (G k)
```

Both are shortened here: the lines that declare variables are left out.

## What it caught

My notes said how much coverage would vary from one calibration set to the next, using a formula that needs the examples to be independent. Mine are a random split of a fixed pool, which is exchangeable but not independent. I've corrected the notes.

## What this doesn't prove

- **That the flood maps are right.** Neighbouring pixels in an image are not exchangeable, and a new flood isn't a draw from the old ones. The version that holds up treats whole image chips as the unit, and only covers chips from the same pool.
- **That the hospital data are right.** The proof says nothing about roads or hospitals missing from the map.
- **That my code is right.** The theorems are checked. The Python that uses them isn't.
- **Anything new.** Both theorems are old, and others had already proved them in Lean. The repository links to their work. What it adds is a version that follows my own notes and connects to these two projects.

*Proofs and a reading guide for people who have never seen Lean: [github.com/localghost-127/checked-guarantees](https://github.com/localghost-127/checked-guarantees).*
