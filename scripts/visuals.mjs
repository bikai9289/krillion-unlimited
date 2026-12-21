import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { shrimp, fish, squid, angler } from './pixel-art.mjs';

const OUT_DIR = 'public/assets/visuals';

function esc(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function wrapTwoLines(text, max = 56) {
  if (text.length <= max) return [text, ''];
  const cut = text.lastIndexOf(' ', max);
  const idx = cut > 20 ? cut : max;
  return [text.slice(0, idx).trim(), text.slice(idx).trim()];
}

function bubbleField(seed = 1, w = 1200, h = 440, count = 26) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const t = Math.sin((i + 1) * 19.7 + seed * 7.3) * 10000;
    const u = Math.sin((i + 1) * 43.1 + seed * 13.9) * 10000;
    const rx = (t - Math.floor(t)) * w;
    const ry = (u - Math.floor(u)) * h;
    const r = 1.6 + ((i * 7) % 6) * 0.9;
    const op = (0.08 + ((i * 11) % 5) * 0.045).toFixed(2);
    out += `<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="${r.toFixed(1)}" fill="#a7ffe8" fill-opacity="${op}"/>`;
  }
  return out;
}

function oceanBackdrop(w, h, accent = '#67dbca', accent2 = '#d5f77b', seed = 1) {
  return `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f3943"/>
      <stop offset="48%" stop-color="#08222c"/>
      <stop offset="100%" stop-color="#041019"/>
    </linearGradient>
    <radialGradient id="glowA" cx="22%" cy="18%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="82%" cy="76%" r="52%">
      <stop offset="0%" stop-color="${accent2}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="${accent2}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ray" x1="0" y1="0" x2="0.25" y2="1">
      <stop offset="0%" stop-color="#b6fff0" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#b6fff0" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="cardFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#133d46" stop-opacity="0.88"/>
      <stop offset="100%" stop-color="#09212a" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <rect width="${w}" height="${h}" fill="url(#glowA)"/>
  <rect width="${w}" height="${h}" fill="url(#glowB)"/>
  <g opacity="0.75">
    <polygon points="${Math.round(w * 0.08)},0 ${Math.round(w * 0.22)},0 ${Math.round(w * 0.34)},${h} ${Math.round(w * 0.16)},${h}" fill="url(#ray)"/>
    <polygon points="${Math.round(w * 0.48)},0 ${Math.round(w * 0.62)},0 ${Math.round(w * 0.78)},${h} ${Math.round(w * 0.58)},${h}" fill="url(#ray)"/>
  </g>
  <g stroke="#96d6c3" stroke-opacity="0.09" stroke-width="1">
    ${Array.from({ length: 5 }, (_, i) => {
      const y = Math.round((h / 6) * (i + 1));
      return `<line x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
    }).join('')}
  </g>
  ${bubbleField(seed, w, h, 28)}
  <path d="M0 ${h - 34} Q ${Math.round(w * 0.2)} ${h - 54} ${Math.round(w * 0.42)} ${h - 32} T ${Math.round(w * 0.82)} ${h - 36} T ${w} ${h - 24} L ${w} ${h} L 0 ${h} Z" fill="#030b12" fill-opacity="0.65"/>
  `;
}

async function spritePng(svgString, size) {
  return sharp(Buffer.from(svgString))
    .resize(size, size, { kernel: 'nearest' })
    .png()
    .toBuffer();
}

async function renderWebp(filename, svg, composites = []) {
  let pipeline = sharp(Buffer.from(svg));
  if (composites.length) pipeline = pipeline.composite(composites);
  await pipeline.webp({ quality: 86, effort: 5 }).toFile(`${OUT_DIR}/${filename}`);
}

export async function buildVisuals() {
  await mkdir(OUT_DIR, { recursive: true });
  const planktonSvg = await readFile('public/assets/plankton.svg', 'utf8');
  const sprites = {
    plankton: planktonSvg,
    tooclever: fish(true),
    schooler: fish(false),
    rare: squid(),
    deepcut: angler(),
    krillion: shrimp('gold'),
    krill: shrimp('red'),
  };

  // 1. Six Rarity Tiers & 0m-7,000m Ocean Depth Cross-Section (1200x480)
  {
    const w = 1200, h = 480;
    const tiers = [
      { key: 'plankton', name: 'PLANKTON', pts: '10 PTS', depth: '100m', zone: 'SUNLIT SURFACE', color: '#7ee6b2', x: 54, y: 120 },
      { key: 'tooclever', name: 'TOO CLEVER', pts: '15 PTS', depth: '150m', zone: 'UPPER REEF', color: '#f8d26b', x: 236, y: 152 },
      { key: 'schooler', name: 'SCHOOLER', pts: '30 PTS', depth: '300m', zone: 'OPEN SHOAL', color: '#5be2ff', x: 418, y: 184 },
      { key: 'rare', name: 'RARE', pts: '60 PTS', depth: '600m', zone: 'TWILIGHT ZONE', color: '#c48bff', x: 600, y: 216 },
      { key: 'deepcut', name: 'DEEP CUT', pts: '85 PTS', depth: '850m', zone: 'MIDNIGHT SHELF', color: '#ff9c57', x: 782, y: 248 },
      { key: 'krillion', name: 'ONE IN A KRILLION', pts: '100 PTS', depth: '1,000m', zone: 'ABYSSAL TRENCH', color: '#d5f77b', x: 964, y: 280 },
    ];
    const cards = tiers.map((t, idx) => `
      <g>
        <line x1="${t.x + 82}" y1="${t.y + 136}" x2="${t.x + 82}" y2="${h - 24}" stroke="${t.color}" stroke-opacity="0.24" stroke-dasharray="4 4"/>
        <rect x="${t.x}" y="${t.y}" width="164" height="148" rx="14" fill="url(#cardFill)" stroke="${t.color}" stroke-opacity="0.55" stroke-width="1.5"/>
        <rect x="${t.x + 12}" y="${t.y + 12}" width="140" height="22" rx="11" fill="${t.color}" fill-opacity="0.14"/>
        <text x="${t.x + 82}" y="${t.y + 27}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" letter-spacing="1.2" fill="${t.color}">${esc(t.pts)} · ${esc(t.depth)}</text>
        <text x="${t.x + 82}" y="${t.y + 116}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${idx === 5 ? 11.5 : 13}" font-weight="700" fill="#eff3dc">${esc(t.name)}</text>
        <text x="${t.x + 82}" y="${t.y + 134}" text-anchor="middle" font-family="Courier New, monospace" font-size="10" fill="#8fb5aa">${esc(t.zone)}</text>
      </g>
    `).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${oceanBackdrop(w, h, '#54d9c4', '#d5f77b', 11)}
      <path d="M54 114 C 310 142, 620 202, 1128 274" fill="none" stroke="#d5f77b" stroke-opacity="0.45" stroke-width="2.5" stroke-dasharray="7 6"/>
      <text x="54" y="48" font-family="Courier New, monospace" font-size="13" letter-spacing="2.4" fill="#d5f77b">OCEAN DEPTH SCORING CROSS-SECTION · 7 ROUNDS = 7,000m MAX</text>
      <text x="54" y="84" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#eff3dc">Familiar answers float. Rare answers sink deeper.</text>
      <rect x="936" y="34" width="210" height="40" rx="20" fill="#0d2f38" stroke="#67dbca" stroke-opacity="0.45"/>
      <text x="1041" y="59" text-anchor="middle" font-family="Courier New, monospace" font-size="13" font-weight="700" fill="#d5f77b">1 POINT = 10 METRES</text>
      ${cards}
      <text x="54" y="458" font-family="Courier New, monospace" font-size="12" fill="#87aaa0">SURFACE 0m</text>
      <text x="560" y="458" text-anchor="middle" font-family="Courier New, monospace" font-size="12" fill="#87aaa0">TWILIGHT 3,000m</text>
      <text x="1146" y="458" text-anchor="end" font-family="Courier New, monospace" font-size="12" fill="#d5f77b">HADAL TRENCH 7,000m ▼</text>
    </svg>`;
    const comps = await Promise.all(tiers.map(async t => ({
      input: await spritePng(sprites[t.key], 58),
      left: t.x + 53,
      top: t.y + 42,
    })));
    await renderWebp('ocean-depth-zones.webp', svg, comps);
  }

  // 2. Round Loop & 25-Second Timer Diagram (1200x400)
  {
    const w = 1200, h = 400;
    const steps = [
      { n: 'STEP 01', title: '3s Preview', line1: 'Read exact qualifiers', line2: 'Lock a safe floor pick', badge: '3 SEC', accent: '#67dbca', x: 54 },
      { n: 'STEP 02', title: '25s Answer Clock', line1: 'Type one valid entry', line2: 'Rejected? Retry fast', badge: '25 SEC', accent: '#d5f77b', x: 334 },
      { n: 'STEP 03', title: 'Server Matching', line1: 'Accents & aliases', line2: 'Confirm typo hints', badge: 'VERIFIED', accent: '#80c8ff', x: 614 },
      { n: 'STEP 04', title: 'Dive Deeper', line1: 'Earn 10–100 pts', line2: 'Sink 100–1,000m', badge: '7 ROUNDS', accent: '#ffb266', x: 894 },
    ];
    const arrows = [302, 582, 862].map(ax => `<path d="M${ax} 234 L${ax + 24} 234 M${ax + 16} 226 L${ax + 24} 234 L${ax + 16} 242" fill="none" stroke="#d5f77b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${oceanBackdrop(w, h, '#67dbca', '#d5f77b', 23)}
      <text x="54" y="48" font-family="Courier New, monospace" font-size="13" letter-spacing="2.4" fill="#d5f77b">ROUND-BY-ROUND GAMEPLAY LOOP · NO MULTIPLE CHOICE</text>
      <text x="54" y="84" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#eff3dc">How every 25-second Krillion round unfolds</text>
      ${arrows}
      ${steps.map(s => `
        <g>
          <rect x="${s.x}" y="122" width="242" height="224" rx="16" fill="url(#cardFill)" stroke="${s.accent}" stroke-opacity="0.5" stroke-width="1.5"/>
          <text x="${s.x + 22}" y="154" font-family="Courier New, monospace" font-size="12" letter-spacing="1.6" fill="${s.accent}">${s.n}</text>
          <rect x="${s.x + 146}" y="136" width="76" height="24" rx="12" fill="${s.accent}" fill-opacity="0.16"/>
          <text x="${s.x + 184}" y="152" text-anchor="middle" font-family="Courier New, monospace" font-size="11" font-weight="700" fill="${s.accent}">${s.badge}</text>
          <circle cx="${s.x + 50}" cy="208" r="24" fill="${s.accent}" fill-opacity="0.14" stroke="${s.accent}" stroke-opacity="0.6" stroke-width="1.5"/>
          <text x="${s.x + 50}" y="214" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${s.accent}">${s.n.slice(-2)}</text>
          <text x="${s.x + 22}" y="266" font-family="Arial, sans-serif" font-size="21" font-weight="700" fill="#eff3dc">${esc(s.title)}</text>
          <text x="${s.x + 22}" y="298" font-family="Arial, sans-serif" font-size="14" fill="#b4cec0">${esc(s.line1)}</text>
          <text x="${s.x + 22}" y="322" font-family="Arial, sans-serif" font-size="14" fill="#8cb0a5">${esc(s.line2)}</text>
        </g>
      `).join('')}
    </svg>`;
    const comps = [
      { input: await spritePng(sprites.krillion, 54), left: 1094, top: 32 },
    ];
    await renderWebp('round-loop.webp', svg, comps);
  }

  // 3. Endless (Unlimited) vs Daily Dive Comparison (1200x430)
  {
    const w = 1200, h = 430;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${oceanBackdrop(w, h, '#67dbca', '#d5f77b', 37)}
      <text x="54" y="48" font-family="Courier New, monospace" font-size="13" letter-spacing="2.4" fill="#d5f77b">TWO FREE MODES · SAME SERVER SCORING ENGINE</text>
      <text x="54" y="84" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#eff3dc">Krillion Endless (Unlimited) vs. Daily Dive</text>
      <rect x="54" y="114" width="526" height="270" rx="18" fill="url(#cardFill)" stroke="#d5f77b" stroke-opacity="0.65" stroke-width="2"/>
      <rect x="78" y="138" width="186" height="28" rx="14" fill="#d5f77b"/>
      <text x="171" y="157" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#102724">∞ UNLIMITED / ENDLESS</text>
      <text x="78" y="206" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="#eff3dc">Play Back-to-Back With No Cap</text>
      <text x="78" y="244" font-family="Arial, sans-serif" font-size="15" fill="#bdd6c6">• Fresh 7-prompt mix from 106 curated bank entries</text>
      <text x="78" y="274" font-family="Arial, sans-serif" font-size="15" fill="#bdd6c6">• Never overwrites your Daily score or Daily streak</text>
      <text x="78" y="304" font-family="Arial, sans-serif" font-size="15" fill="#bdd6c6">• Full post-dive answer review after round seven</text>
      <text x="78" y="334" font-family="Arial, sans-serif" font-size="15" fill="#d5f77b">• Best for chasing 7,000m &amp; learning rare aliases</text>

      <rect x="620" y="114" width="526" height="270" rx="18" fill="url(#cardFill)" stroke="#67dbca" stroke-opacity="0.55" stroke-width="2"/>
      <rect x="644" y="138" width="150" height="28" rx="14" fill="#67dbca" fill-opacity="0.22" stroke="#67dbca" stroke-opacity="0.6"/>
      <text x="719" y="157" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#9cf7e7">◷ DAILY DIVE</text>
      <text x="644" y="206" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="#eff3dc">One Shared Benchmark Per Day</text>
      <text x="644" y="244" font-family="Arial, sans-serif" font-size="15" fill="#bdd6c6">• Resets at 00:00 America/New_York (ET midnight)</text>
      <text x="644" y="274" font-family="Arial, sans-serif" font-size="15" fill="#bdd6c6">• Immutable dated snapshot preserved in /answers/</text>
      <text x="644" y="304" font-family="Arial, sans-serif" font-size="15" fill="#bdd6c6">• Spoiler-free emoji depth grid ready to share</text>
      <text x="644" y="334" font-family="Arial, sans-serif" font-size="15" fill="#8df2e2">• Same 7 questions for every player on that date</text>
    </svg>`;
    const comps = [
      { input: await spritePng(sprites.rare, 66), left: 492, top: 132 },
      { input: await spritePng(sprites.krillion, 66), left: 1058, top: 132 },
    ];
    await renderWebp('endless-vs-daily.webp', svg, comps);
  }

  // 4. Server Answer Matching & Normalization Pipeline (1200x410)
  {
    const w = 1200, h = 410;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${oceanBackdrop(w, h, '#67dbca', '#d5f77b', 41)}
      <text x="54" y="48" font-family="Courier New, monospace" font-size="13" letter-spacing="2.4" fill="#d5f77b">SERVER MATCHING ENGINE · WHY ANSWERS SCORE OR REJECT</text>
      <text x="54" y="84" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#eff3dc">From typed guess to verified rarity tier</text>

      <rect x="54" y="126" width="246" height="196" rx="14" fill="url(#cardFill)" stroke="#67dbca" stroke-opacity="0.5"/>
      <text x="76" y="158" font-family="Courier New, monospace" font-size="12" fill="#67dbca">1. NORMALIZE</text>
      <text x="76" y="192" font-family="Arial, sans-serif" font-size="19" font-weight="700" fill="#eff3dc">Case &amp; Accents</text>
      <rect x="76" y="214" width="202" height="36" rx="8" fill="#061922" stroke="#67dbca" stroke-opacity="0.35"/>
      <text x="177" y="237" text-anchor="middle" font-family="Courier New, monospace" font-size="14" fill="#d5f77b">"Électric" → electric</text>
      <text x="76" y="280" font-family="Arial, sans-serif" font-size="13.5" fill="#9fbdb2">Strips punctuation, case</text>
      <text x="76" y="300" font-family="Arial, sans-serif" font-size="13.5" fill="#9fbdb2">&amp; diacritics safely</text>

      <path d="M312 224 L340 224 M332 216 L340 224 L332 232" fill="none" stroke="#d5f77b" stroke-width="2.5" stroke-linecap="round"/>

      <rect x="352" y="126" width="256" height="196" rx="14" fill="url(#cardFill)" stroke="#d5f77b" stroke-opacity="0.55"/>
      <text x="374" y="158" font-family="Courier New, monospace" font-size="12" fill="#d5f77b">2. EXACT &amp; ALIAS</text>
      <text x="374" y="192" font-family="Arial, sans-serif" font-size="19" font-weight="700" fill="#eff3dc">Prepared Bank Scope</text>
      <rect x="374" y="214" width="212" height="36" rx="8" fill="#061922" stroke="#d5f77b" stroke-opacity="0.35"/>
      <text x="480" y="237" text-anchor="middle" font-family="Courier New, monospace" font-size="13.5" fill="#eff3dc">electric → Electric Co.</text>
      <text x="374" y="280" font-family="Arial, sans-serif" font-size="13.5" fill="#9fbdb2">Matches canonical entry</text>
      <text x="374" y="300" font-family="Arial, sans-serif" font-size="13.5" fill="#9fbdb2">or explicit stored alias</text>

      <path d="M620 224 L648 224 M640 216 L648 224 L640 232" fill="none" stroke="#d5f77b" stroke-width="2.5" stroke-linecap="round"/>

      <rect x="660" y="126" width="232" height="196" rx="14" fill="url(#cardFill)" stroke="#8ec8ff" stroke-opacity="0.5"/>
      <text x="682" y="158" font-family="Courier New, monospace" font-size="12" fill="#8ec8ff">3. TYPO GUARD</text>
      <text x="682" y="192" font-family="Arial, sans-serif" font-size="19" font-weight="700" fill="#eff3dc">Confirm First</text>
      <rect x="682" y="214" width="188" height="36" rx="8" fill="#061922" stroke="#8ec8ff" stroke-opacity="0.35"/>
      <text x="776" y="237" text-anchor="middle" font-family="Courier New, monospace" font-size="13" fill="#b4dcff">"Did you mean…?"</text>
      <text x="682" y="280" font-family="Arial, sans-serif" font-size="13.5" fill="#9fbdb2">Submit again to lock;</text>
      <text x="682" y="300" font-family="Arial, sans-serif" font-size="13.5" fill="#9fbdb2">short words stay strict</text>

      <path d="M904 224 L932 224 M924 216 L932 224 L924 232" fill="none" stroke="#d5f77b" stroke-width="2.5" stroke-linecap="round"/>

      <rect x="944" y="126" width="202" height="196" rx="14" fill="url(#cardFill)" stroke="#7ee6b2" stroke-opacity="0.55"/>
      <text x="966" y="158" font-family="Courier New, monospace" font-size="12" fill="#7ee6b2">4. FROZEN TIER</text>
      <text x="966" y="192" font-family="Arial, sans-serif" font-size="19" font-weight="700" fill="#eff3dc">Score &amp; Depth</text>
      <text x="966" y="236" font-family="Arial, sans-serif" font-size="26" font-weight="700" fill="#d5f77b">+100 pts</text>
      <text x="966" y="262" font-family="Courier New, monospace" font-size="13" fill="#eff3dc">1,000m DEEPER</text>
      <text x="966" y="298" font-family="Arial, sans-serif" font-size="13" fill="#9fbdb2">Miss? Retry while</text>
      <text x="966" y="316" font-family="Arial, sans-serif" font-size="13" fill="#9fbdb2">25s timer runs</text>

      <text x="54" y="366" font-family="Courier New, monospace" font-size="12.5" fill="#8cb0a5">TIP: Check edition &amp; format qualifiers ("classic US board", "SI base unit", "full English name") before hitting DIVE.</text>
    </svg>`;
    const comps = [
      { input: await spritePng(sprites.schooler, 56), left: 1090, top: 28 },
    ];
    await renderWebp('matching-pipeline.webp', svg, comps);
  }

  // 5. Observed Rarity Math & Thresholds Chart (1200x440)
  {
    const w = 1200, h = 440;
    const bars = [
      { name: 'Plankton', share: '≥ 25% share', pts: '10 pts · 100m', width: 350, color: '#7ee6b2', sprite: 'plankton' },
      { name: 'Too Clever', share: '15% – 25%', pts: '15 pts · 150m', width: 290, color: '#f8d26b', sprite: 'tooclever' },
      { name: 'Schooler', share: '8% – 15%', pts: '30 pts · 300m', width: 230, color: '#5be2ff', sprite: 'schooler' },
      { name: 'Rare', share: '3% – 8%', pts: '60 pts · 600m', width: 175, color: '#c48bff', sprite: 'rare' },
      { name: 'Deep Cut', share: '1% – 3%', pts: '85 pts · 850m', width: 132, color: '#ff9c57', sprite: 'deepcut' },
      { name: 'One in a Krillion', share: '< 1% share', pts: '100 pts · 1,000m', width: 102, color: '#d5f77b', sprite: 'krillion' },
    ];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${oceanBackdrop(w, h, '#8ec8ff', '#d5f77b', 53)}
      <text x="54" y="48" font-family="Courier New, monospace" font-size="13" letter-spacing="2.4" fill="#d5f77b">OBSERVED RARITY MATH · ADD-ONE SMOOTHING &amp; TIER CUTOFFS</text>
      <text x="54" y="84" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#eff3dc">How 30-day browser choices map to six ocean tiers</text>

      <rect x="54" y="114" width="320" height="278" rx="16" fill="url(#cardFill)" stroke="#67dbca" stroke-opacity="0.5"/>
      <text x="80" y="150" font-family="Courier New, monospace" font-size="12" fill="#67dbca">ELIGIBILITY GATE</text>
      <text x="80" y="204" font-family="Arial, sans-serif" font-size="48" font-weight="700" fill="#d5f77b">100+</text>
      <text x="80" y="232" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#eff3dc">Distinct Browser Choices</text>
      <text x="80" y="256" font-family="Arial, sans-serif" font-size="13.5" fill="#9fbdb2">Rolling 30-day completed dives.</text>
      <text x="80" y="276" font-family="Arial, sans-serif" font-size="13.5" fill="#9fbdb2">Below 100: labelled editorial tiers.</text>
      <rect x="80" y="302" width="268" height="66" rx="10" fill="#061922" stroke="#d5f77b" stroke-opacity="0.35"/>
      <text x="214" y="328" text-anchor="middle" font-family="Courier New, monospace" font-size="12" fill="#d5f77b">ADD-ONE SMOOTHING</text>
      <text x="214" y="352" text-anchor="middle" font-family="Courier New, monospace" font-size="13" fill="#eff3dc">share = (count + 1) / (N + K)</text>

      <rect x="400" y="114" width="746" height="278" rx="16" fill="url(#cardFill)" stroke="#96d6c3" stroke-opacity="0.3"/>
      ${bars.map((b, i) => {
        const y = 136 + i * 41;
        return `
          <g>
            <text x="458" y="${y + 22}" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#eff3dc">${esc(b.name)}</text>
            <rect x="606" y="${y + 4}" width="${b.width}" height="24" rx="12" fill="${b.color}" fill-opacity="0.22" stroke="${b.color}" stroke-opacity="0.75" stroke-width="1.2"/>
            <text x="${618}" y="${y + 21}" font-family="Courier New, monospace" font-size="12" font-weight="700" fill="${b.color}">${esc(b.share)}</text>
            <text x="1126" y="${y + 21}" text-anchor="end" font-family="Courier New, monospace" font-size="12.5" fill="#bfd7c7">${esc(b.pts)}</text>
          </g>
        `;
      }).join('')}
    </svg>`;
    const comps = await Promise.all(bars.map(async (b, i) => ({
      input: await spritePng(sprites[b.sprite], 28),
      left: 420,
      top: 138 + i * 41,
    })));
    await renderWebp('rarity-math.webp', svg, comps);
  }

  // 6. Daily Answers Archive & Spoiler-Free Hints Banner (1200x360)
  {
    const w = 1200, h = 360;
    const capsules = Array.from({ length: 7 }, (_, i) => {
      const x = 68 + i * 154;
      return `
        <rect x="${x}" y="196" width="136" height="106" rx="14" fill="url(#cardFill)" stroke="${i === 6 ? '#d5f77b' : '#67dbca'}" stroke-opacity="${i === 6 ? 0.8 : 0.45}" stroke-width="1.5"/>
        <text x="${x + 68}" y="226" text-anchor="middle" font-family="Courier New, monospace" font-size="12" fill="${i === 6 ? '#d5f77b' : '#67dbca'}">ROUND 0${i + 1}</text>
        <text x="${x + 68}" y="256" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#eff3dc">Hint First</text>
        <rect x="${x + 22}" y="270" width="92" height="20" rx="10" fill="#071d26" stroke="#8fb5aa" stroke-opacity="0.35"/>
        <text x="${x + 68}" y="284" text-anchor="middle" font-family="Courier New, monospace" font-size="10.5" fill="#b4cec0">TAP TO REVEAL</text>
      `;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${oceanBackdrop(w, h, '#67dbca', '#d5f77b', 67)}
      <text x="68" y="54" font-family="Courier New, monospace" font-size="13" letter-spacing="2.4" fill="#d5f77b">INDEPENDENT DAILY LOGBOOK · AMERICA/NEW_YORK RESET</text>
      <text x="68" y="94" font-family="Arial, sans-serif" font-size="32" font-weight="700" fill="#eff3dc">Spoiler-Controlled Daily Hints &amp; Saved Editions</text>
      <text x="68" y="130" font-family="Arial, sans-serif" font-size="16" fill="#adc9bc">Every daily edition freezes its seven prompts, aliases, and point values in a permanent archive.</text>
      ${capsules}
    </svg>`;
    const comps = [{ input: await spritePng(sprites.krillion, 74), left: 1068, top: 44 }];
    await renderWebp('answers-archive.webp', svg, comps);
  }

  // 7. Blog Journal Hero Banner (1200x360)
  {
    const w = 1200, h = 360;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${oceanBackdrop(w, h, '#54d9c4', '#d5f77b', 71)}
      <g opacity="0.22" stroke="#9cf7e7" fill="none">
        <circle cx="960" cy="180" r="130" stroke-width="1.5"/>
        <circle cx="960" cy="180" r="88" stroke-dasharray="6 6" stroke-width="1.5"/>
        <circle cx="960" cy="180" r="46" stroke-width="1.5"/>
        <line x1="810" y1="180" x2="1110" y2="180"/>
        <line x1="960" y1="30" x2="960" y2="330"/>
      </g>
      <path d="M840 250 Q 900 190 960 170 T 1090 100" fill="none" stroke="#d5f77b" stroke-width="3" stroke-linecap="round"/>
      <circle cx="960" cy="170" r="6" fill="#d5f77b"/>
      <circle cx="1090" cy="100" r="6" fill="#67dbca"/>
      <text x="68" y="64" font-family="Courier New, monospace" font-size="13" letter-spacing="2.4" fill="#d5f77b">DEEP-SEA FIELD NOTES · STRATEGY &amp; SCORING ESSAYS</text>
      <text x="68" y="114" font-family="Arial, sans-serif" font-size="38" font-weight="700" fill="#eff3dc">Krillion Unlimited Journal</text>
      <text x="68" y="156" font-family="Arial, sans-serif" font-size="17" fill="#b4cec0">Practical rare-answer tactics, add-one smoothing math, sports qualifiers,</text>
      <text x="68" y="184" font-family="Arial, sans-serif" font-size="17" fill="#b4cec0">and server answer-matching deep dives built directly around our bank.</text>
      <g>
        <rect x="68" y="226" width="150" height="34" rx="17" fill="#103640" stroke="#d5f77b" stroke-opacity="0.55"/>
        <text x="143" y="248" text-anchor="middle" font-family="Courier New, monospace" font-size="12" fill="#d5f77b">STRATEGY &amp; PACING</text>
        <rect x="234" y="226" width="144" height="34" rx="17" fill="#103640" stroke="#67dbca" stroke-opacity="0.55"/>
        <text x="306" y="248" text-anchor="middle" font-family="Courier New, monospace" font-size="12" fill="#8df2e2">SCORING MATH</text>
        <rect x="394" y="226" width="158" height="34" rx="17" fill="#103640" stroke="#8ec8ff" stroke-opacity="0.55"/>
        <text x="473" y="248" text-anchor="middle" font-family="Courier New, monospace" font-size="12" fill="#b4dcff">EDITION &amp; ALIASES</text>
      </g>
    </svg>`;
    const comps = [
      { input: await spritePng(sprites.deepcut, 86), left: 917, top: 137 },
      { input: await spritePng(sprites.krillion, 54), left: 1054, top: 68 },
    ];
    await renderWebp('blog-journal.webp', svg, comps);
  }

  // 8. About / Architecture Banner (1200x360)
  {
    const w = 1200, h = 360;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${oceanBackdrop(w, h, '#67dbca', '#d5f77b', 79)}
      <text x="68" y="58" font-family="Courier New, monospace" font-size="13" letter-spacing="2.4" fill="#d5f77b">INDEPENDENT BROWSER TRIVIA · FREE TO PLAY</text>
      <text x="68" y="102" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="#eff3dc">Open Ocean. Server-Checked Scores.</text>
      <text x="68" y="140" font-family="Arial, sans-serif" font-size="16" fill="#b4cec0">No account walls, no pay-to-play credits, and an independently curated 106-prompt bank.</text>
      ${[
        ['106 PROMPTS', 'Curated question bank across 8 subjects', 68],
        ['SERVER CLOCK', 'Authoritative 25s deadlines &amp; snapshots', 436],
        ['FREE FOREVER', 'Unlimited practice + Daily dives in browser', 804],
      ].map(([title, sub, x]) => `
        <rect x="${x}" y="188" width="328" height="122" rx="16" fill="url(#cardFill)" stroke="#67dbca" stroke-opacity="0.45"/>
        <text x="${x + 24}" y="232" font-family="Courier New, monospace" font-size="15" font-weight="700" fill="#d5f77b">${title}</text>
        <text x="${x + 24}" y="266" font-family="Arial, sans-serif" font-size="14.5" fill="#bdd6c6">${sub}</text>
      `).join('')}
    </svg>`;
    const comps = [
      { input: await spritePng(sprites.krill, 68), left: 1062, top: 44 },
    ];
    await renderWebp('about-ocean.webp', svg, comps);
  }

  // 9. Categories Atlas Banner (1200x380)
  {
    const w = 1200, h = 380;
    const pills = [
      { label: 'GEOGRAPHY · 19', color: '#67dbca', x: 68, y: 186 },
      { label: 'MUSIC · 17', color: '#c48bff', x: 298, y: 186 },
      { label: 'GAMES · 16', color: '#d5f77b', x: 486, y: 186 },
      { label: 'LANGUAGE · 16', color: '#8ec8ff', x: 678, y: 186 },
      { label: 'SCIENCE · 16', color: '#7ee6b2', x: 68, y: 248 },
      { label: 'SPORTS · 13', color: '#ff9c57', x: 274, y: 248 },
      { label: 'CALENDAR', color: '#f8d26b', x: 472, y: 248 },
      { label: 'MORE SUBJECTS', color: '#a8e2cf', x: 644, y: 248 },
    ];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${oceanBackdrop(w, h, '#67dbca', '#d5f77b', 83)}
      <text x="68" y="58" font-family="Courier New, monospace" font-size="13" letter-spacing="2.4" fill="#d5f77b">QUESTION BANK ATLAS · 106 CURATED PROMPTS</text>
      <text x="68" y="104" font-family="Arial, sans-serif" font-size="35" font-weight="700" fill="#eff3dc">Find Your Strongest Subject</text>
      <text x="68" y="142" font-family="Arial, sans-serif" font-size="16" fill="#b4cec0">Study answer scopes, accepted aliases, and common rejection traps across every category.</text>
      ${pills.map(p => `
        <rect x="${p.x}" y="${p.y}" width="${p.label.length * 10 + 44}" height="44" rx="22" fill="url(#cardFill)" stroke="${p.color}" stroke-opacity="0.65" stroke-width="1.5"/>
        <circle cx="${p.x + 22}" cy="${p.y + 22}" r="5" fill="${p.color}"/>
        <text x="${p.x + 36}" y="${p.y + 27}" font-family="Courier New, monospace" font-size="13.5" font-weight="700" fill="#eff3dc">${p.label}</text>
      `).join('')}
      <circle cx="1010" cy="210" r="108" fill="#0d313b" fill-opacity="0.55" stroke="#67dbca" stroke-opacity="0.35" stroke-dasharray="6 5"/>
      <text x="1010" y="294" text-anchor="middle" font-family="Courier New, monospace" font-size="12" fill="#d5f77b">MIXED IN UNLIMITED</text>
    </svg>`;
    const comps = [
      { input: await spritePng(sprites.schooler, 64), left: 938, top: 148 },
      { input: await spritePng(sprites.krillion, 64), left: 1018, top: 176 },
    ];
    await renderWebp('categories-atlas.webp', svg, comps);
  }

  // 10. Eight Subject-Specific Category Banners (1200x340)
  const categorySpecs = [
    {
      slug: 'music',
      tag: 'MUSIC COLLECTION · 17 PROMPTS',
      title: 'Theory, Instruments & Notation',
      sub: 'Standard tuning note letters, plucked & orchestral instruments, tempo markings, and choir parts.',
      accent: '#c48bff',
      sprite: 'rare',
      art: `<g stroke="#c48bff" fill="none" opacity="0.65">
        ${[0, 1, 2, 3, 4].map(i => `<line x1="780" y1="${106 + i * 24}" x2="1140" y2="${106 + i * 24}" stroke-opacity="0.35" stroke-width="1.5"/>`).join('')}
        <path d="M790 166 Q 850 96 910 156 T 1030 144 T 1130 160" stroke="#d5f77b" stroke-width="3"/>
        <circle cx="885" cy="140" r="14" fill="#c48bff" fill-opacity="0.28" stroke-width="2"/>
        <line x1="899" y1="140" x2="899" y2="74" stroke-width="2.5"/>
        <circle cx="1018" cy="154" r="14" fill="#d5f77b" fill-opacity="0.28" stroke="#d5f77b" stroke-width="2"/>
        <line x1="1032" y1="154" x2="1032" y2="88" stroke="#d5f77b" stroke-width="2.5"/>
      </g>`,
    },
    {
      slug: 'games',
      tag: 'GAMES COLLECTION · 16 PROMPTS',
      title: 'Board Classics, Chess & Cards',
      sub: 'Classic US Monopoly spaces, standard chess promotions, poker hands, Catan resources, Cluedo & Shogi.',
      accent: '#d5f77b',
      sprite: 'krillion',
      art: `<g opacity="0.72">
        ${Array.from({ length: 16 }, (_, i) => {
          const r = Math.floor(i / 4), c = i % 4;
          const x = 830 + c * 46, y = 78 + r * 46;
          return `<rect x="${x}" y="${y}" width="44" height="44" rx="6" fill="${(r + c) % 2 === 0 ? '#18444b' : '#0b242e'}" stroke="#d5f77b" stroke-opacity="0.35"/>`;
        }).join('')}
        <polygon points="1078,120 1114,170 1078,220 1042,170" fill="#d5f77b" fill-opacity="0.2" stroke="#d5f77b" stroke-width="2"/>
      </g>`,
    },
    {
      slug: 'language',
      tag: 'LANGUAGE COLLECTION · 16 PROMPTS',
      title: 'Alphabets, Grammar & Scripts',
      sub: 'Greek letter names, Roman numerals, FANBOYS conjunctions, UN official languages, and literary genres.',
      accent: '#8ec8ff',
      sprite: 'schooler',
      art: `<g opacity="0.78">
        <rect x="812" y="74" width="110" height="110" rx="18" fill="#103344" stroke="#8ec8ff" stroke-opacity="0.6" stroke-width="1.5"/>
        <text x="867" y="148" text-anchor="middle" font-family="Georgia, serif" font-size="62" fill="#8ec8ff">Ω</text>
        <rect x="944" y="114" width="110" height="110" rx="18" fill="#123a42" stroke="#d5f77b" stroke-opacity="0.6" stroke-width="1.5"/>
        <text x="999" y="188" text-anchor="middle" font-family="Georgia, serif" font-size="56" fill="#d5f77b">Aa</text>
        <rect x="1072" y="78" width="76" height="76" rx="14" fill="#0d2a38" stroke="#67dbca" stroke-opacity="0.5"/>
        <text x="1110" y="128" text-anchor="middle" font-family="Georgia, serif" font-size="36" fill="#67dbca">IV</text>
      </g>`,
    },
    {
      slug: 'geography',
      tag: 'GEOGRAPHY COLLECTION · 19 PROMPTS',
      title: 'Borders, Oceans & Continents',
      sub: 'Land-border neighbours, US Pacific & Mexico states, Great Lakes, Canadian provinces, and cardinal points.',
      accent: '#67dbca',
      sprite: 'schooler',
      art: `<g stroke="#67dbca" fill="none" opacity="0.7">
        <circle cx="964" cy="170" r="102" fill="#0d323d" fill-opacity="0.6" stroke-width="2"/>
        <ellipse cx="964" cy="170" rx="48" ry="102" stroke-opacity="0.45" stroke-width="1.5"/>
        <line x1="862" y1="170" x2="1066" y2="170" stroke-opacity="0.45"/>
        <path d="M880 124 Q 964 146 1048 124 M880 216 Q 964 194 1048 216" stroke-opacity="0.45"/>
        <polygon points="964,54 972,74 956,74" fill="#d5f77b" stroke="none"/>
        <circle cx="1012" cy="144" r="6" fill="#d5f77b" stroke="none"/>
      </g>`,
    },
    {
      slug: 'sports',
      tag: 'SPORTS COLLECTION · 13 PROMPTS',
      title: 'Positions, Apparatus & Grand Slams',
      sub: 'Exact qualifiers across baseball, hockey, football, basketball, rugby, fencing, gymnastics & NBA MVPs.',
      accent: '#ff9c57',
      sprite: 'deepcut',
      art: `<g stroke="#ff9c57" fill="none" opacity="0.72">
        <rect x="816" y="76" width="292" height="188" rx="14" fill="#132e38" fill-opacity="0.65" stroke-width="2"/>
        <line x1="962" y1="76" x2="962" y2="264" stroke-opacity="0.5" stroke-width="1.5"/>
        <circle cx="962" cy="170" r="38" stroke-opacity="0.65" stroke-width="2"/>
        <rect x="816" y="122" width="44" height="96" stroke-opacity="0.5"/>
        <rect x="1064" y="122" width="44" height="96" stroke-opacity="0.5"/>
        <circle cx="962" cy="170" r="6" fill="#d5f77b" stroke="none"/>
      </g>`,
    },
    {
      slug: 'science',
      tag: 'SCIENCE COLLECTION · 16 PROMPTS',
      title: 'Elements, SI Units & Space',
      sub: 'Single-letter chemical symbols, noble gases, SI base units, planets, atmospheric layers & physics.',
      accent: '#7ee6b2',
      sprite: 'rare',
      art: `<g stroke="#7ee6b2" fill="none" opacity="0.75">
        <ellipse cx="968" cy="170" rx="108" ry="40" transform="rotate(-24 968 170)" stroke-width="2"/>
        <ellipse cx="968" cy="170" rx="108" ry="40" transform="rotate(24 968 170)" stroke-width="2"/>
        <ellipse cx="968" cy="170" rx="108" ry="40" transform="rotate(90 968 170)" stroke-opacity="0.45" stroke-width="1.5"/>
        <circle cx="968" cy="170" r="16" fill="#d5f77b" fill-opacity="0.3" stroke="#d5f77b" stroke-width="2"/>
        <circle cx="1058" cy="134" r="6" fill="#7ee6b2" stroke="none"/>
        <circle cx="888" cy="212" r="6" fill="#d5f77b" stroke="none"/>
      </g>`,
    },
    {
      slug: 'calendar',
      tag: 'CALENDAR COLLECTION',
      title: 'Days, Months & Gregorian Cycles',
      sub: 'Exact 30-day and 31-day months, weekdays, and seasonal boundaries without guesswork.',
      accent: '#f8d26b',
      sprite: 'tooclever',
      art: `<g opacity="0.76">
        <rect x="836" y="78" width="256" height="190" rx="16" fill="#12313b" stroke="#f8d26b" stroke-opacity="0.65" stroke-width="2"/>
        <rect x="836" y="78" width="256" height="44" rx="16" fill="#f8d26b" fill-opacity="0.18"/>
        <text x="964" y="106" text-anchor="middle" font-family="Courier New, monospace" font-size="14" font-weight="700" fill="#f8d26b">30 DAYS · GREGORIAN</text>
        ${Array.from({ length: 12 }, (_, i) => {
          const r = Math.floor(i / 4), c = i % 4;
          const x = 860 + c * 54, y = 140 + r * 38;
          const hi = [3, 5, 8, 10].includes(i);
          return `<rect x="${x}" y="${y}" width="42" height="26" rx="6" fill="${hi ? '#d5f77b' : '#0b222c'}" fill-opacity="${hi ? 0.25 : 0.9}" stroke="${hi ? '#d5f77b' : '#67dbca'}" stroke-opacity="${hi ? 0.8 : 0.25}"/>`;
        }).join('')}
      </g>`,
    },
    {
      slug: 'more',
      tag: 'MORE SUBJECTS COLLECTION',
      title: 'Food, Animals, Art & General Knowledge',
      sub: 'Broad open-ended prompts where reading every qualifier unlocks deep 60–100 point discoveries.',
      accent: '#a8e2cf',
      sprite: 'krill',
      art: `<g stroke="#a8e2cf" fill="none" opacity="0.72">
        <circle cx="964" cy="170" r="96" stroke-dasharray="5 6" stroke-width="2"/>
        <circle cx="964" cy="170" r="54" fill="#113640" fill-opacity="0.7" stroke="#d5f77b" stroke-width="2"/>
        <line x1="964" y1="60" x2="964" y2="280" stroke-opacity="0.35"/>
        <line x1="854" y1="170" x2="1074" y2="170" stroke-opacity="0.35"/>
      </g>`,
    },
  ];

  for (let idx = 0; idx < categorySpecs.length; idx++) {
    const c = categorySpecs[idx];
    const [sub1, sub2] = wrapTwoLines(c.sub, 58);
    const w = 1200, h = 340;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${oceanBackdrop(w, h, c.accent, '#d5f77b', 100 + idx * 17)}
      ${c.art}
      <rect x="64" y="54" width="${Math.min(360, c.tag.length * 10 + 34)}" height="30" rx="15" fill="${c.accent}" fill-opacity="0.16" stroke="${c.accent}" stroke-opacity="0.55"/>
      <text x="82" y="74" font-family="Courier New, monospace" font-size="12.5" font-weight="700" letter-spacing="1.6" fill="${c.accent}">${esc(c.tag)}</text>
      <text x="64" y="138" font-family="Arial, sans-serif" font-size="36" font-weight="700" fill="#eff3dc">${esc(c.title)}</text>
      <text x="64" y="182" font-family="Arial, sans-serif" font-size="16" fill="#b4cec0">${esc(sub1)}</text>
      <text x="64" y="208" font-family="Arial, sans-serif" font-size="16" fill="#95b7ac">${esc(sub2)}</text>
      <rect x="64" y="246" width="224" height="36" rx="18" fill="#0b2832" stroke="#d5f77b" stroke-opacity="0.45"/>
      <text x="176" y="269" text-anchor="middle" font-family="Courier New, monospace" font-size="12.5" fill="#d5f77b">10–100 PTS · 100–1,000m</text>
    </svg>`;
    const comps = [{ input: await spritePng(sprites[c.sprite], 74), left: 1084, top: 226 }];
    await renderWebp(`cat-${c.slug}.webp`, svg, comps);
  }
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('visuals.mjs')) {
  await buildVisuals();
  console.log('Generated deep-ocean WebP visual illustrations in public/assets/visuals/');
}
