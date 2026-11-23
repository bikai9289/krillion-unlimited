---
title: "blog-observed-rarity-scoring-math"
date: "2026-11-23"
---

## Why scoring transparency matters in rare-answer trivia

Anyone who has played rare-answer trivia has wondered the same thing after seeing a surprise score: *"How did the game decide that my answer was worth 60 points instead of 100—and are these numbers based on real players or pre-written tables?"*

Many browser trivia sites blur that line, presenting static scores as though they were live global percentages. In Krillion Unlimited, we publish the exact scoring rules in plain English and enforce them on the server. Every prompt operates in one of two explicitly labelled modes—**Editorial fallback** or **Observed frequency**—and every dive freezes its tier table the moment the run begins.

This guide walks through the exact thresholds, the 100-browser eligibility rule, the add-one smoothing formula, and why two dives on the same prompt can legitimately award different point values weeks apart.

## The six fixed point and depth tiers

Regardless of whether a prompt is using editorial fallback or observed frequency, the six scoring tiers and their ocean-depth conversions never change:

- **Plankton**: 10 points (100 metres)
- **Too Clever**: 15 points (150 metres)
- **Schooler**: 30 points (300 metres)
- **Rare**: 60 points (600 metres)
- **Deep Cut**: 85 points (850 metres)
- **One in a Krillion**: 100 points (1,000 metres)

Every point adds exactly 10 metres to your descent. A pass, an empty timeout or an unrecognized final submission scores zero points and adds zero metres. Seven 100-point rounds reach the maximum 700 points, or 7,000 metres.

## Mode 1: Labelled editorial fallback (under 100 browser choices)

When a prompt is new—or has fewer than 100 qualifying choices in the trailing 30 days—using raw player percentages would produce chaotic, noisy scores. If only five people have answered a question, a single answer represents 20% of the sample, making a "below 1%" tier mathematically impossible.

To prevent noisy small-sample swings, every prompt ships with a **prepared editorial fallback table** stored in our independent bank. Editorial tiers are game-design settings chosen to create an enjoyable spread across the six depths. They are explicitly labelled as editorial settings on every [prompt guide](/prompts/) and never misrepresented as worldwide popularity statistics.

## Mode 2: Observed frequency scoring (100+ distinct browser choices)

Once a prompt accumulates **at least 100 accepted choices from distinct browser identifiers in completed dives over the preceding 30 days**, new runs automatically transition from editorial fallback to observed-frequency scoring.

Several strict anti-gaming and data-hygiene rules protect the denominator:
1. **Completed dives only**: Abandoned runs where a player closes the tab after round one do not enter the observation pool.
2. **Accepted answers only**: Blanks, passes and rejected retries are excluded from the denominator so typos and timeouts cannot distort the share of valid answers.
3. **One choice per browser per prompt**: If the same browser plays Unlimited twenty times in one afternoon and types *Shortstop* twenty times, it counts as **one** independent browser choice—not twenty. This stops a single player from artificially inflating an answer’s frequency or tanking a tier.
4. **Rolling 30-day window**: Older choices age out automatically after 30 days so the rarity landscape stays fresh as player habits evolve.

Note that a random browser identifier (`ok_player` cookie) is not a verified unique human being—clearing cookies or switching devices generates a new identifier. We describe it accurately as "distinct browser identifiers" rather than claiming verified person counts.

## Add-one (Laplace) smoothing explained with real numbers

Even with 100 completed browser choices, raw division has an edge-case problem: an accepted answer that nobody picked in the last 30 days would have a 0% share, while an answer picked once in a 100-choice sample would jump immediately to 1.0%.

To smooth those edges cleanly, the server applies **add-one smoothing** (also known as Laplace smoothing):
- Every accepted entry in the prompt’s bank starts with **+1 pseudo-count**.
- The smoothed denominator equals `sampleSize + numberOfAcceptedEntries`.
- An answer’s smoothed share is `(observedCount + 1) / (sampleSize + numberOfAcceptedEntries)`.

Let’s walk through a concrete example. Suppose a prompt has **10 accepted answers** and **190 qualifying browser choices** over the last 30 days:
- The smoothed denominator is `190 + 10 = 200`.
- An answer chosen by **60 browsers** gets `(60 + 1) / 200 = 30.5%` → **Plankton (10 pts)**.
- An answer chosen by **35 browsers** gets `(35 + 1) / 200 = 18.0%` → **Too Clever (15 pts)**.
- An answer chosen by **20 browsers** gets `(20 + 1) / 200 = 10.5%` → **Schooler (30 pts)**.
- An answer chosen by **9 browsers** gets `(9 + 1) / 200 = 5.0%` → **Rare (60 pts)**.
- An answer chosen by **3 browsers** gets `(3 + 1) / 200 = 2.0%` → **Deep Cut (85 pts)**.
- An answer chosen by **0 browsers** gets `(0 + 1) / 200 = 0.5%` → **One in a Krillion (100 pts)**.

## Exact tier share thresholds

Once each accepted entry’s smoothed share is calculated, the server maps it directly to the six tiers using deterministic thresholds:

- **25% or higher**: Plankton (10 pts)
- **15% to <25%**: Too Clever (15 pts)
- **8% to <15%**: Schooler (30 pts)
- **3% to <8%**: Rare (60 pts)
- **1% to <3%**: Deep Cut (85 pts)
- **Below 1%**: One in a Krillion (100 pts)

Two important consequences follow directly from these rules:
1. **Equal shares always receive equal tiers**: There is no arbitrary tie-breaker that forces one answer down a tier when two answers have the exact same observed count.
2. **One in a Krillion is not artificially capped at one entry**: On a large 24-entry prompt like the [Greek alphabet](/prompts/name-a-letter-in-the-greek-alphabet/), several genuinely rare letters can all sit below 1% at the same time. Conversely, on a tiny 2-entry prompt like [classic US Monopoly utilities](/prompts/name-a-utility-on-the-classic-us-monopoly-board/), no entry can realistically fall below 1% under observed scoring once 100 choices split across two choices—the math reflects reality rather than forcing a fake 100-point label.

## Why saved runs and Daily archives freeze their snapshots

Imagine finishing a Daily dive at 9:00 AM New York time, earning 540 points, and coming back at 9:00 PM to find your score had changed to 495 points because other players shifted the 30-day frequencies. That would break both fairness and trust.

In Krillion Unlimited, **every run snapshots its prompt and tier table into the database when the run starts** (`run_puzzles`), and **every Daily edition snapshots its tier table into `daily_archives`**. Resuming an unfinished dive, opening your post-dive answer review, or browsing a dated [Daily answer archive](/answers/) always shows the exact frozen tiers that governed that run.

## Practical takeaway for players

Understanding the math gives you a real edge in [Daily and Endless dives](/krillion-endless/):
- On small sets (2 to 5 answers), prioritize accuracy over hunting for a mythical obscurity—every entry is easy to remember once you know the exact scope.
- On medium and large sets (7 to 24 answers), stepping past the top two obvious answers moves you rapidly across the 25% and 15% cliffs into 60-, 85- and 100-point territory.

Test the scoring engine yourself in a [free seven-question dive](/?play=1#game), or continue with our [complete rules and timer guide](/how-to-play/).
