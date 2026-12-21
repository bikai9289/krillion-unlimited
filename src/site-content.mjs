import { promptHint } from './prompt-hints.mjs';
import { sportsGuide } from './sports-guide.mjs';
import { categoryGuide } from './category-guides.mjs';
import { PRACTICE_BANK } from './practice.mjs';
import { SITE } from './config.mjs';
import { TIERS } from '../public/rules.mjs';

export const ORIGIN = 'https://krillion-unlimited.app';
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const TIER_SPRITES = {
  plankton: '/assets/plankton.svg',
  tooclever: '/assets/tooclever.svg',
  schooler: '/assets/schooler.svg',
  rare: '/assets/rare.svg',
  deepcut: '/assets/deepcut.svg',
  krillion: '/assets/krill-gold.svg',
};
const categoryDefinitions = [
  {slug:'calendar',name:'Calendar',ids:[],tip:'Calendar prompts cover weekdays, month lengths in the Gregorian calendar. Pay attention to a specified calendar or hemisphere. These are distinct question types rather than date copies of one prompt.'},
  {slug:'more',name:'More subjects',ids:['p1','p2','p5','p7','practice-4','practice-5'],tip:'These starter prompts sit outside the larger subject collections: food preparation, animals, entertainment, art, mathematics and general knowledge. Read every condition in the wording; a familiar safe answer still scores, and a less automatic prepared entry may score higher.'},
  {slug:'music',name:'Music',ids:['practice-21'],tip:'Music includes theory, instruments, choir voices, tempo and notation. For example, the guitar prompt covers the note letters of standard guitar tuning: E, A, D, G, B, E. There are six strings but only five distinct note letters. Octave numbers and alternative tunings are outside this prompt.'},
  {slug:'language',name:'Language',ids:['practice-13','practice-20'],tip:'Language spans alphabets, pronouns, parts of speech, punctuation, language families and literary genres. Some prompts cover Greek letter names and Roman numeral symbols. Use the English letter name for Greek alphabet questions, and the symbol itself for Roman numerals. A name and a written symbol are different answer formats.'},
  {slug:'games',name:'Games',ids:['practice-3','practice-10'],tip:'Games spans poker, Catan, Cluedo, Monopoly, Mahjong, Shogi, Yahtzee, Scrabble and chess. Starter prompts also cover the four French-suited playing-card suits. Think in piece types rather than named players, and use hearts, spades, diamonds or clubs for a suit rather than a card rank.'},
  {slug:'geography',name:'Geography',ids:['p6','practice-6','practice-8','practice-9','practice-15','practice-16','practice-17'],tip:'Read geographic qualifiers literally: a country, a continent and a US state are different answer types. For Great Lakes prompts, the bank accepts both “Ontario” and “Lake Ontario”.'},
  {slug:'sports',name:'Sports',ids:['p3'],tip:'Sports includes positions, events, apparatus, tournaments and NBA Most Valuable Player winners. Michael Jordan, LeBron James and Stephen Curry are accepted; the award is league MVP, not Finals MVP. Full names are safer than short surnames.'},
  {slug:'science',name:'Science',ids:['p4','practice-1','practice-11','practice-12','practice-14','practice-18'],tip:'Science prompts often specify symbols, units or membership in a particular group. A chemical element with a one-letter symbol is different from an element whose name starts with that letter. The bank recognizes the symbol as an alias for the single-letter element prompt.'},
];
export const categories = categoryDefinitions.map(c=>({...c,ids:[...new Set([...c.ids,...PRACTICE_BANK.filter(p=>p.category===c.slug).map(p=>p.id)])]}));
export const pages = [
  {path:'/answer-matching-guide/',slug:'answer-matching-guide',title:'Why Your Trivia Answer Was Rejected | Krillion Unlimited',h1:'Why a trivia answer can be rejected',description:'Learn how exact question scope, prepared aliases, spelling confirmation and saved answer reviews work in our independent trivia game.'},
  {path:'/prompts/',slug:'prompts',title:'Krillion Prompts — Question & Answer Guides',h1:'Krillion Prompts',description:'Browse the actual questions in our independent bank, with accepted answers, prepared tier distributions and score explanations.'},
  {path:'/krillion-game/',slug:'krillion-game',title:'Krillion Game — Rare-Answer Trivia Rules & Play',h1:'Krillion Game',description:'Learn the rare-answer trivia loop, compare Daily and Unlimited, and play an independent seven-question Krillion-style game.'},
  {path:'/krillion-endless/',slug:'krillion-endless',title:'Krillion Endless — Play Unlimited Rare-Answer Trivia Free',h1:'Krillion Endless Mode',description:'Play Krillion Endless (Unlimited) dives free in your browser with no daily cap. Learn how Endless scoring, six rarity tiers and Noillirk-style practice work.'},
  {path:'/blog/',slug:'blog',title:'Krillion Unlimited Blog — Trivia Strategy, Scoring & Guides',h1:'Krillion Unlimited Blog',description:'Original essays on rare-answer trivia strategy, observed-frequency scoring math, sports qualifiers, answer matching and Endless practice.'},
  {path:'/blog/rare-answer-trivia-strategy/',slug:'blog-rare-answer-trivia-strategy',title:'Rare Answer Trivia Strategy: Think Beyond Your First Answer',h1:'How to Think Beyond Your First Answer: A Practical Rare Answer Trivia Strategy',description:'A round-by-round rare answer trivia strategy for Krillion Unlimited: use the 3-second preview, lock a safe floor and reach 60–100 point answers.'},
  {path:'/blog/observed-rarity-scoring-math/',slug:'blog-observed-rarity-scoring-math',title:'How Observed Rarity Scoring Works: Smoothing & Tier Math',h1:'How Observed Rarity Scoring Works: Add-One Smoothing, Tier Thresholds and Frozen Snapshots',description:'Inside the server math behind Krillion Unlimited’s six tiers: 100-browser eligibility, add-one smoothing, share cutoffs and frozen run snapshots.'},
  {path:'/blog/sports-positions-and-qualifiers-guide/',slug:'blog-sports-positions-and-qualifiers-guide',title:'Sports Trivia Qualifiers: Baseball, Hockey, Football & More',h1:'Sports Trivia Qualifiers Explained: Baseball, Hockey, Football, Basketball and Olympic Rules',description:'Avoid the most common sports trivia rejections by reading exact qualifiers across baseball, ice hockey, association football, basketball, rugby and Olympic events.'},
  {path:'/blog/why-valid-trivia-answers-get-rejected/',slug:'blog-why-valid-trivia-answers-get-rejected',title:'Why Valid Trivia Answers Get Rejected: Editions & Aliases',h1:'Edition Traps, Aliases and Format Rules: Why Real-World Facts Get Rejected in Timed Trivia',description:'Learn the five reasons factually true answers miss in server-scored trivia—edition drift, symbol formats, formal definitions, slang and bank scope.'},
  {path:'/blog/daily-vs-endless-trivia-practice/',slug:'blog-daily-vs-endless-trivia-practice',title:'Daily vs. Endless Mode: How to Reach 7,000 Metres',h1:'Daily vs. Endless Mode: How to Build Category Fluency and Reach 7,000 Metres',description:'How to pair Daily benchmarks with Unlimited (Endless) practice, post-dive answer reviews and subject hubs to climb from 3,500m to 7,000m.'},
  {path:'/how-to-play/',slug:'how-to-play',title:'How to Play Krillion — Rules, Timer & Scoring',h1:'How to Play Krillion',description:'Seven prompts, 25 seconds, six scoring tiers. Learn accepted answers, typo corrections, scoring, saving and answer review.'},
  {path:'/answers/',slug:'answers',title:'Krillion Answers — Daily Help & Answer Strategy',h1:'Krillion Answers',description:'Find help for this site’s independent question bank, today’s own Daily prompts, accepted answers and answer-matching tips.'},
  {path:'/answers/today/',slug:'answers-today',title:'Krillion Answers Today — Our Independent Daily Dive',h1:'Krillion Answers Today',description:'Today’s prompts and spoiler-controlled answer lists for this site’s independent Daily dive. Not official krillion.io answers.'},
  {path:'/categories/',slug:'categories',title:'Krillion Categories — Geography, Sports, Science & More',h1:'Krillion Categories',description:'Explore music, language, games, geography, sports, science, calendar and more subject prompts from our prepared question bank, with examples and practical answer tips.'},
  ...categories.map(c=>({path:`/categories/${c.slug}/`,slug:`categories-${c.slug}`,title:`Krillion ${c.name} — Questions, Examples & Practice`,h1:`Krillion ${c.name}`,description:`Explore ${c.name.toLowerCase()} questions in our independent Krillion question bank, see prompt examples and start a seven-question dive.`})),
  {path:'/about/',slug:'about',title:'About Krillion Unlimited — Independent Trivia',h1:'About Krillion Unlimited',description:'An independent browser trivia game with its own curated question bank, free Daily and Unlimited dives, and server-checked scores.'},
  {path:'/terms/',slug:'terms',skipAds:true,isLegal:true,title:'Terms - Krillion Unlimited',h1:'Krillion Unlimited Terms',description:'Terms for free play, server-checked scores, our independent answer bank and acceptable use.'},
  {path:'/contact/',slug:'contact',skipAds:true,isLegal:true,title:'Contact - Krillion Unlimited',h1:'Contact Krillion Unlimited',description:'Contact us about game bugs, answer corrections, advertising, partnerships and privacy requests.'},
  {path:'/disclaimer/',slug:'disclaimer',skipAds:true,isLegal:true,title:'Disclaimer - Krillion Unlimited',h1:'Disclaimer',description:'Our independent status, answer accuracy limits and trademark information.'},
  {path:'/privacy/',slug:'privacy',skipAds:true,isLegal:true,title:'Privacy — Krillion Unlimited',h1:'Krillion Unlimited Privacy',description:'How browser storage, the essential player cookie, server-held scores and optional feedback are used by this trivia game.'},
];
export const sitemapPaths = ['/', ...pages.map(p=>p.path)];
export const siteNavigation = `<header class="nav"><a class="brand" href="/">krillion<span>✳</span><small>UNLIMITED</small></a><nav aria-label="Main navigation"><a href="/#game">Play</a><a href="/how-to-play/">How to play</a><a href="/answers/today/">Today’s answers</a><a href="/categories/">Categories</a><a href="/prompts/">Prompts</a><a href="/blog/">Blog</a></nav></header>`;
export const siteFooter = `<footer class="content-footer"><a class="brand" href="/">krillion<span>✳</span></a><nav aria-label="Footer"><a href="/krillion-game/">Game guide</a><a href="/krillion-endless/">Endless mode</a><a href="/how-to-play/">Rules</a><a href="/answers/">Answers</a><a href="/answer-matching-guide/">Answer matching</a><a href="/categories/">Categories</a><a href="/blog/">Blog</a><a href="/about/">About</a></nav><nav aria-label="Legal and contact"><a href="/terms/">Terms</a><a href="/contact/">Contact</a><a href="/disclaimer/">Disclaimer</a><a href="/privacy/">Privacy</a></nav><p>Independent trivia game. Not affiliated with krillion.io. Own curated question bank.</p></footer>`;
export const linkCards = `<section class="home-links" aria-label="Explore the game"><a href="/krillion-game/"><img class="card-thumb" src="/assets/visuals/round-loop.webp" width="1200" height="400" loading="lazy" alt="How a 25-second Krillion round works"><div class="card-copy"><span>THE GAME</span><h2>Get to know the dive ↗</h2><p>Daily or Unlimited? Start with the essentials.</p></div></a><a href="/krillion-endless/"><img class="card-thumb" src="/assets/visuals/endless-vs-daily.webp" width="1200" height="430" loading="lazy" alt="Krillion Endless unlimited mode compared with Daily dive"><div class="card-copy"><span>ENDLESS MODE</span><h2>Play without daily limits ↗</h2><p>How Krillion Endless dives, streaks and depth scoring work.</p></div></a><a href="/how-to-play/"><img class="card-thumb" src="/assets/visuals/ocean-depth-zones.webp" width="1200" height="480" loading="lazy" alt="Six ocean rarity tiers from 100m to 7,000m"><div class="card-copy"><span>THE RULES</span><h2>Make every answer count ↗</h2><p>Timer, six tiers and your route to 7,000m.</p></div></a><a href="/answers/today/"><img class="card-thumb" src="/assets/visuals/answers-archive.webp" width="1200" height="360" loading="lazy" alt="Spoiler-controlled daily hints and saved answer editions"><div class="card-copy"><span>DAILY HELP</span><h2>Today’s own answers ↗</h2><p>Hints first. Reveal spoilers when you’re ready.</p></div></a><a href="/categories/"><img class="card-thumb" src="/assets/visuals/categories-atlas.webp" width="1200" height="380" loading="lazy" alt="106 trivia prompts across eight subject collections"><div class="card-copy"><span>EXPLORE</span><h2>Find your strong subject ↗</h2><p>Browse subject collections and real question guides.</p></div></a><a href="/blog/"><img class="card-thumb" src="/assets/visuals/blog-journal.webp" width="1200" height="360" loading="lazy" alt="Krillion Unlimited trivia strategy and scoring journal"><div class="card-copy"><span>BLOG</span><h2>Strategy &amp; scoring deep dives ↗</h2><p>Read original essays on rare answers, qualifiers and scoring math.</p></div></a></section>`;

const PAGE_VISUALS = {
  '/krillion-game/': { src: '/assets/visuals/round-loop.webp', width: 1200, height: 400, alt: 'Four-step diagram of a 25-second Krillion Unlimited round from 3-second preview to ocean depth descent' },
  '/krillion-endless/': { src: '/assets/visuals/endless-vs-daily.webp', width: 1200, height: 430, alt: 'Comparison diagram of Krillion Endless (Unlimited) mode versus Daily Dive mode' },
  '/how-to-play/': { src: '/assets/visuals/ocean-depth-zones.webp', width: 1200, height: 480, alt: 'Six ocean rarity tiers from Plankton at 100 metres down to One in a Krillion at 1,000 metres' },
  '/answer-matching-guide/': { src: '/assets/visuals/matching-pipeline.webp', width: 1200, height: 410, alt: 'Four-stage server answer matching pipeline: normalize, exact and alias lookup, typo guard, and frozen tier score' },
  '/blog/': { src: '/assets/visuals/blog-journal.webp', width: 1200, height: 360, alt: 'Krillion Unlimited strategy and scoring journal banner with deep-sea sonar curve' },
  '/blog/rare-answer-trivia-strategy/': { src: '/assets/visuals/round-loop.webp', width: 1200, height: 400, alt: 'Three-second preview and 25-second pacing loop for rare-answer trivia strategy' },
  '/blog/observed-rarity-scoring-math/': { src: '/assets/visuals/rarity-math.webp', width: 1200, height: 440, alt: 'Observed rarity chart showing the 100-browser eligibility gate, add-one smoothing formula, and six tier thresholds' },
  '/blog/sports-positions-and-qualifiers-guide/': { src: '/assets/visuals/cat-sports.webp', width: 1200, height: 340, alt: 'Sports trivia positions, apparatus, and qualifier guide illustration' },
  '/blog/why-valid-trivia-answers-get-rejected/': { src: '/assets/visuals/matching-pipeline.webp', width: 1200, height: 410, alt: 'How server answer normalization, aliases, and edition qualifiers validate trivia entries' },
  '/blog/daily-vs-endless-trivia-practice/': { src: '/assets/visuals/endless-vs-daily.webp', width: 1200, height: 430, alt: 'Side-by-side comparison of Daily benchmarks and Endless practice dives' },
  '/categories/': { src: '/assets/visuals/categories-atlas.webp', width: 1200, height: 380, alt: 'Krillion Unlimited question bank atlas covering 106 prompts across eight subject collections' },
  '/prompts/': { src: '/assets/visuals/categories-atlas.webp', width: 1200, height: 380, alt: 'Directory of 106 Krillion Unlimited prompts across geography, music, games, language, science, and sports' },
  '/about/': { src: '/assets/visuals/about-ocean.webp', width: 1200, height: 360, alt: 'Krillion Unlimited independent open-ocean trivia architecture with server-checked scores' },
  '/answers/': { src: '/assets/visuals/answers-archive.webp', width: 1200, height: 360, alt: 'Daily dive logbook with seven spoiler-controlled answer capsules' },
  '/answers/today/': { src: '/assets/visuals/answers-archive.webp', width: 1200, height: 360, alt: 'Today’s independent Daily dive hints and spoiler-controlled answer archive' },
};

export function pageVisual(path, categorySlug = null) {
  if (PAGE_VISUALS[path]) return PAGE_VISUALS[path];
  if (path?.startsWith('/answers/')) return PAGE_VISUALS['/answers/'];
  const catMatch = path?.match(/^\/categories\/([^/]+)\/$/);
  const slug = categorySlug || catMatch?.[1];
  if (slug && categories.some(c => c.slug === slug)) {
    const cat = categories.find(c => c.slug === slug);
    return {
      src: `/assets/visuals/cat-${slug}.webp`,
      width: 1200,
      height: 340,
      alt: `Krillion Unlimited ${cat.name} trivia collection illustration`,
    };
  }
  return null;
}

export function visualFigure(visual, eager = false) {
  if (!visual) return '';
  return `<figure class="page-visual"><img src="${escapeHTML(visual.src)}" width="${visual.width}" height="${visual.height}"${eager ? '' : ' loading="lazy"'} decoding="async" alt="${escapeHTML(visual.alt)}"></figure>`;
}

export function categoryCardsMarkup() {
  return `<section class="visual-cards" aria-label="Subject collections">${categories.map(c => {
    const count = PRACTICE_BANK.filter(p => c.ids.includes(p.id)).length;
    return `<a class="visual-card" href="/categories/${c.slug}/"><img class="card-thumb" src="/assets/visuals/cat-${c.slug}.webp" width="1200" height="340" loading="lazy" decoding="async" alt="Krillion ${escapeHTML(c.name)} trivia prompts"><div class="card-copy"><span>${count} PROMPTS</span><h3>${escapeHTML(c.name)} ↗</h3><p>${escapeHTML(c.tip.slice(0, 108).replace(/\s+\S*$/, ''))}…</p></div></a>`;
  }).join('')}</section>`;
}

const BLOG_CARD_META = [
  { path: '/blog/rare-answer-trivia-strategy/', tag: 'STRATEGY & PACING', img: '/assets/visuals/round-loop.webp', w: 1200, h: 400, title: 'Think Beyond Your First Answer', summary: 'Use the 3-second preview, hold a safe floor, and pivot to 60–100pt deep cuts.' },
  { path: '/blog/observed-rarity-scoring-math/', tag: 'SCORING & MATH', img: '/assets/visuals/rarity-math.webp', w: 1200, h: 440, title: 'Observed Rarity & Add-One Smoothing', summary: 'How 100 distinct browser choices, smoothing math, and frozen snapshots set tiers.' },
  { path: '/blog/sports-positions-and-qualifiers-guide/', tag: 'SPORTS DEEP DIVE', img: '/assets/visuals/cat-sports.webp', w: 1200, h: 340, title: 'Sports Positions & Qualifiers Explained', summary: 'Avoid common baseball, hockey, football, rugby, and Olympic rejections.' },
  { path: '/blog/why-valid-trivia-answers-get-rejected/', tag: 'MATCHING & ALIASES', img: '/assets/visuals/matching-pipeline.webp', w: 1200, h: 410, title: 'Why Real Facts Get Rejected in Timed Trivia', summary: 'Edition traps, alias rules, and format checks inside the server matcher.' },
  { path: '/blog/daily-vs-endless-trivia-practice/', tag: 'PRACTICE & MASTERY', img: '/assets/visuals/endless-vs-daily.webp', w: 1200, h: 430, title: 'Daily vs. Endless Mode: Reaching 7,000m', summary: 'Pair Daily benchmarks with Unlimited practice and post-dive answer reviews.' },
];

export function blogCardsMarkup() {
  return `<section class="visual-cards" aria-label="Featured strategy articles">${BLOG_CARD_META.map(b => `<a class="visual-card" href="${b.path}"><img class="card-thumb" src="${b.img}" width="${b.w}" height="${b.h}" loading="lazy" decoding="async" alt="${escapeHTML(b.title)}"><div class="card-copy"><span>${b.tag}</span><h3>${escapeHTML(b.title)} ↗</h3><p>${escapeHTML(b.summary)}</p></div></a>`).join('')}</section>`;
}

export function categoryContent(slug) {
  const c=categories.find(c=>c.slug===slug);if(!c)return '';
  const prompts=PRACTICE_BANK.filter(p=>c.ids.includes(p.id));
  const blogLinks={
    sports:'<p>Further reading: <a href="/blog/sports-positions-and-qualifiers-guide/">Sports Trivia Qualifiers Explained</a> · <a href="/blog/rare-answer-trivia-strategy/">Rare-Answer Trivia Strategy</a>.</p>',
    games:'<p>Further reading: <a href="/blog/why-valid-trivia-answers-get-rejected/">Edition Traps, Aliases and Format Rules</a> · <a href="/blog/daily-vs-endless-trivia-practice/">Daily vs. Endless Practice</a>.</p>',
    science:'<p>Further reading: <a href="/blog/why-valid-trivia-answers-get-rejected/">Why Valid Trivia Answers Get Rejected</a> · <a href="/blog/observed-rarity-scoring-math/">Observed Rarity Scoring Math</a>.</p>',
    geography:'<p>Further reading: <a href="/blog/rare-answer-trivia-strategy/">Rare-Answer Trivia Strategy</a> · <a href="/blog/daily-vs-endless-trivia-practice/">Daily vs. Endless Practice</a>.</p>',
  };
  return `<p>${c.tip}</p>${slug==='sports'?sportsGuide(prompts,escapeHTML):categoryGuide(slug,prompts,escapeHTML)}<h2>Questions in this collection</h2><p>These ${prompts.length} prompts are drawn from our own current bank. Unlimited mixes subjects; the button below starts a mixed dive, not a subject-only game.</p><ul class="prompt-dir-grid">${prompts.map(p=>`<li><a href="/prompts/${p.text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}/">${escapeHTML(p.text)}</a></li>`).join('')}</ul><h2>Before you answer</h2><p>Use the whole condition in the prompt. A familiar correct answer scores safely; a more unusual prepared answer may score higher. New runs use observed frequencies after 100 accepted browser choices for a prompt; below that threshold, tiers remain labelled editorial settings.</p><p>After a completed seven-question dive, the review shows all accepted entries for the prompts you played. If a real answer is missing, a mismatch does not prove it is factually wrong: our starter answer lists are limited.</p>${blogLinks[slug]||'<p>Further reading: <a href="/blog/">Explore our strategy and scoring blog</a>.</p>'}<a class="primary content-play" data-cta="category-bottom" href="/?play=1#game">Play a mixed dive <span>↘</span></a><p><a href="/categories/">All categories</a> · <a href="/answers/">Answer help</a> · <a href="/how-to-play/">Scoring rules</a></p>`;
}
export function todayContent(puzzle) {
  return `<p class="scope-note">For <strong>krillion-unlimited.app</strong> only. These are our independently assembled Daily prompts and accepted entries, not answers for krillion.io or another site.</p><p>Daily date: <time datetime="${escapeHTML(puzzle.date)}">${escapeHTML(puzzle.date)}</time>. The puzzle resets at midnight in America/New_York. Unlimited draws a different mix, so these answers may not match an Unlimited dive.</p><a class="primary content-play" data-cta="answers-daily" href="/?mode=daily&play=1#game">Play today’s Daily dive <span>↘</span></a><h2>Hints first, spoilers second</h2><p>Read the prompt, choose a safe answer, then consider something less obvious. Each answer panel starts closed. Opening it reveals the prepared answer list and point values.</p>${puzzle.prompts.map((p,i)=>`<section class="daily-prompt"><h2>${i+1}. ${escapeHTML(p.text)}</h2><p>Hint: ${escapeHTML(promptHint(p))}</p><details><summary>Reveal accepted answers for question ${i+1}</summary><ul>${p.answers.map(a=>`<li>${escapeHTML(a.answer)} <strong>${TIERS[a.tier].score} pts · ${TIERS[a.tier].score*10}m</strong></li>`).join('')}</ul></details></section>`).join('')}<p>Scores use the saved tiers for this edition: observed after the 100-browser threshold, otherwise editorial fallback. <a href="/how-to-play/">Read the scoring rules</a> or <a href="/answers/">see general answer help</a>.</p>`;
}
export function analyticsBootstrap(env={}) {
  const cfg=JSON.stringify({plausible:SITE.analytics.plausible,ga4:env.GA4_ID||'',clarity:env.CLARITY_ID||'',origin:ORIGIN,local:env.LOCAL_DEVELOPMENT==='true'}).replace(/</g,'\\u003c');
  return `<script id="runtime-config" type="application/json">${cfg}</script><script type="module" src="/analytics.mjs"></script>`;
}
export function documentHead(page,env={}) {
  const verification=env.GSC_VERIFY?`<meta name="google-site-verification" content="${escapeHTML(env.GSC_VERIFY)}">`:'';
  const robots=page.noindex?'<meta name="robots" content="noindex, follow">':'';
  const adsense=(page.noindex||page.skipAds)?'':'<meta name="google-adsense-account" content="ca-pub-9075788664903083"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9075788664903083" crossorigin="anonymous"></script>';
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHTML(page.title)}</title><meta name="description" content="${escapeHTML(page.description)}">${robots}<link rel="canonical" href="${ORIGIN}${page.path}"><meta property="og:title" content="${escapeHTML(page.title)}"><meta property="og:description" content="${escapeHTML(page.description)}"><meta property="og:url" content="${ORIGIN}${page.path}"><meta property="og:image" content="${ORIGIN}/assets/og.png"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/favicon.png"><link rel="stylesheet" href="/game.css"><link rel="stylesheet" href="/content.css">${verification}${adsense}${analyticsBootstrap(env)}`;
}
export function dynamicTodayPage(puzzle,env={}) {
  const base=pages.find(p=>p.slug==='answers-today');const page={...base,title:`Krillion Answers Today — ${puzzle.date} | Our Daily Dive`};
  return `<!doctype html><html lang="en"><head>${documentHead(page,env)}</head><body>${siteNavigation}<main class="content-page"><nav class="breadcrumbs"><a href="/">Home</a> / <a href="/answers/">Answers</a> / Today</nav><h1>${page.h1}</h1><div class="article-body">${todayContent(puzzle)}</div></main>${siteFooter}</body></html>`;
}
