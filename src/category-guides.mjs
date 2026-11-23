const CATEGORY_EDITORIAL = {
  calendar: {
    heading: 'How to read calendar and time-unit prompts',
    intro: [
      'Calendar prompts look deceptively simple under a 25-second timer because almost everyone uses days, months and seasons daily. Yet most rejections come from ignoring an exact boundary condition—such as “exactly 30 days”, a specified calendar system, or a hemisphere qualifier.',
      'Before typing, check whether the question asks for a day of the week, a month name, or a specific count condition. In our bank, full English names are always safer than abbreviations: type September rather than Sep, and Wednesday rather than Wed.',
    ],
    pitfalls: [
      ['Full names vs. abbreviations', 'Short three-letter labels (Jan, Feb, Tue, Thu) are generally not configured as aliases unless a prompt explicitly asks for an abbreviation.'],
      ['Exact length vs. “contains”', 'A month with 31 days contains a 30th date, but it does not answer “a month with exactly 30 days”. Check the exact qualifier first.'],
      ['Leap-year edge cases', 'February’s length changes in leap years, while April, June, September and November always have 30 days. Read whether leap years are excluded or required.'],
    ],
    strategy: 'When a calendar set has only four to seven members, pick one unambiguous full name you can spell cleanly on the first attempt. Use the post-dive review to check how editorial fallback tiers or observed frequencies ranked the set in that run.',
  },
  more: {
    heading: 'Handling broad general-knowledge and starter prompts',
    intro: [
      'This collection gathers starter prompts that sit outside the six larger subject hubs—spanning food preparation, animals, entertainment, art, mathematics and everyday compound categories. Because the domains vary widely, the single most important habit is identifying the exact noun type requested before searching for an unusual answer.',
      'A prompt asking for a type of station wants a category such as Train station or Weather station rather than a proper landmark name. Likewise, a question about potato dishes or animal species expects a canonical entry from that specific set rather than a brand name or broad ingredient.',
    ],
    pitfalls: [
      ['Proper nouns vs. category types', 'Do not substitute a famous named example (such as Grand Central Terminal) when the prompt asks for a type or class.'],
      ['Over-specific qualifiers', 'Adding extra adjectives or full sentences (“a yellow banana”, “you can mash potatoes”) can prevent a clean match. Submit the core canonical phrase.'],
      ['Bank coverage limits', 'Starter prompts have curated answer lists rather than an exhaustive dictionary. If a real-world answer is rejected, pivot quickly to another valid member while the clock is still running.'],
    ],
    strategy: 'Secure a valid mental backup during the three-second preview, then spend five seconds considering a less automatic member of the same exact class. Never let the 25-second bar expire with an empty box.',
  },
  music: {
    heading: 'Instruments, notation, voices and tuning rules',
    intro: [
      'Music prompts in our bank span instrument families, vocal ranges, tempo markings, clefs, note letters and standard tunings. Each question locks onto one musical dimension: a plucked string instrument is not a playing technique, and a guitar string note letter is not a chord or octave label.',
      'Pay close attention to format cues. When a prompt asks for a note letter in standard guitar tuning, enter a single letter (E, A, D, G or B). When a prompt asks for an instrument, choir voice or Italian tempo marking, enter the standard English or musical term cleanly.',
    ],
    pitfalls: [
      ['Playing method vs. instrument family', 'A violin can be plucked with pizzicato, yet it belongs to bowed strings rather than the plucked-string set. Match the primary classification.'],
      ['Letter names vs. octave notation', 'Adding octave numbers (E2, A2) or labels like “low E” can cause a miss when the prompt specifies note letters alone.'],
      ['Italian spelling and accents', 'Standard musical terms such as soprano, alto, allegro or adagio are normalized for case and accents, but spelling swaps can trigger a confirmation prompt—always read it before confirming.'],
    ],
    strategy: 'Sort musical knowledge into clear buckets—woodwinds, brass, plucked strings, bowed strings, voice types, and tempo markings—so you can pull a valid entry immediately and then reach for a deeper cut if time allows.',
  },
  language: {
    heading: 'Alphabets, grammar classes and punctuation formats',
    intro: [
      'Language prompts test precision with written systems, grammar categories, conjunctions, punctuation marks, language families and literary genres. Because English grammar and writing systems distinguish sharply between names and symbols, reading the requested format is half the score.',
      'For example, Greek alphabet prompts expect the English letter name (Alpha, Lambda, Omega) rather than a Unicode glyph, whereas Roman numeral prompts specify whether they want the symbol itself. Likewise, FANBOYS restricts you strictly to the seven coordinating conjunctions.',
    ],
    pitfalls: [
      ['Letter names vs. typed symbols', 'Never paste a Greek character (π, Ω) when the prompt expects an English name, and do not spell out a symbol when the prompt asks for the character itself.'],
      ['Coordinating vs. subordinating words', 'Words like “because”, “although” and “however” connect clauses, but they are not part of the seven FANBOYS coordinating conjunctions.'],
      ['Exact spelling on classical terms', 'Watch silent or double letters in terms like Lambda, Omicron, Upsilon, apostrophe or semicolon. Confirm any suggested typo correction carefully.'],
    ],
    strategy: 'When a grammar or alphabet set is finite (such as the 24 Greek letters or 7 FANBOYS words), scan past the first two items in the sequence—those are usually the most obvious answers—and pick a clean, accurately spelled entry from the middle or end.',
  },
  games: {
    heading: 'Board-game editions, card rankings and piece types',
    intro: [
      'Games prompts cover classic tabletop and card rules across chess, poker, Catan, Monopoly, Cluedo, Mahjong, Shogi, Yahtzee and Scrabble. Almost every rejection in this category comes from either an edition mismatch or using informal table slang that is not stored as an alias.',
      'Check edition qualifiers word for word. “Classic US Monopoly board” excludes London stations from the UK edition and renewable utilities from World Edition. “Base game of Catan” excludes expansion resources such as gold. “Standard five-card poker” excludes wild-card hands like five of a kind.',
    ],
    pitfalls: [
      ['Edition and variant drift', 'Always answer for the exact edition named in the prompt (classic US Monopoly, base Catan, standard chess) rather than a regional or themed spin-off.'],
      ['Informal nicknames vs. official names', 'Some common aliases are supported (like clay/wood/sheep/wheat in Catan, or pair/trips/quads in poker), but slang like “castle” for rook or “boat” for full house will not match.'],
      ['Category confusion', 'In Monopoly, railroads and utilities are separate space types; in chess, castling is a move rather than a piece; in playing cards, hearts and spades are suits rather than ranks.'],
    ],
    strategy: 'Anchor yourself on the official rulebook terminology of the specified game. When an answer has a short official name (such as Short Line, Ore, Knight or Straight flush), enter that exact name without extra commentary.',
  },
  geography: {
    heading: 'Borders, regions and exact geographic qualifiers',
    intro: [
      'Geography prompts reward literal reading. A country, a continent, an ocean, a US state and a capital city are completely separate entity types, and qualifiers like “land border”, “seven-continent model” or “Great Lakes” tightly define the valid set.',
      'When a prompt specifies a named group—such as the five Great Lakes or the four US states bordering Mexico—resist the urge to submit a nearby place that feels regionally connected. A nearby sea is not an ocean, and a neighbouring southwestern state does not automatically touch the border.',
    ],
    pitfalls: [
      ['Postal codes and shorthand', 'Use full English state and country names (Texas, California, New Mexico) rather than two-letter abbreviations (TX, CA, NM) or compass initials (N, S, E, W).'],
      ['Model and naming conventions', 'In the seven-continent model, this bank stores Australia (not Oceania) and requires North America or South America rather than a combined America label.'],
      ['Land borders vs. proximity', 'Sharing a continent, sea route or historical tie does not create a land border. Trace the actual boundary in your head before submitting.'],
    ],
    strategy: 'Picture the map boundary first, filter out near-misses, and type the canonical English name. Where full-name aliases are supported—such as Lake Ontario or Pacific Ocean—either the short or full official form works cleanly.',
  },
  science: {
    heading: 'Elements, symbols, units and classification boundaries',
    intro: [
      'Science prompts cover the periodic table, SI base units, planets, biological classifications and physical constants. The two rules that save the most rounds are distinguishing names from symbols and separating base definitions from derived or colloquial terms.',
      'Check whether the prompt accepts symbols as aliases. Our single-letter chemical symbol prompt accepts both full names and one-letter symbols (such as Tungsten or W), whereas the group 18 noble-gas prompt and the SI base-unit prompt require full names (Helium, Kilogram, Kelvin) rather than He, kg or K.',
    ],
    pitfalls: [
      ['Base units vs. derived units', 'Kilogram, metre and kelvin are SI base units; gram, newton, joule and Celsius are not. Always verify whether the prompt asks for a base unit or any unit.'],
      ['One-letter vs. two-letter element symbols', 'Only 14 elements have one-letter symbols. Famous elements like Helium (He), Sodium (Na) and Iron (Fe) have two-letter symbols and will miss a single-letter prompt.'],
      ['Updated scientific classifications', 'Pluto is a dwarf planet under the 2006 IAU definition and is excluded from the eight-planet solar-system prompt.'],
    ],
    strategy: 'Verify the exact unit or classification rule during the three-second preview. When you know a valid deeper entry—like Tungsten, Yttrium, Candela or Oganesson—take one extra second to check its spelling before pressing Enter.',
  },
};

export function categoryGuide(slug, prompts, esc) {
  const data = CATEGORY_EDITORIAL[slug];
  if (!data) return '';
  const samplePrompts = prompts.slice(0, 6);
  return `<section aria-labelledby="cat-guide-${esc(slug)}">
    <h2 id="cat-guide-${esc(slug)}">${esc(data.heading)}</h2>
    ${data.intro.map(p => `<p>${esc(p)}</p>`).join('')}
    <h3>Common rejection traps in this subject</h3>
    <dl>${data.pitfalls.map(([title, body]) => `<dt><strong>${esc(title)}</strong></dt><dd>${esc(body)}</dd>`).join('')}</dl>
    <h3>Worked examples from our bank</h3>
    <p>These sample entries show the exact formatting and answer types accepted across this collection. They are examples rather than complete answer sheets—open any individual prompt guide below to inspect its full accepted list and aliases.</p>
    <ul>${samplePrompts.map(p => `<li><strong>${esc(p.text)}:</strong> ${p.answers.slice(0, 3).map(a => esc(a.answer)).join(', ')}${p.answers.length > 3 ? ` (${p.answers.length} accepted entries)` : ''}.</li>`).join('')}</ul>
    <h3>Timed-dive strategy</h3>
    <p>${esc(data.strategy)}</p>
  </section>`;
}
