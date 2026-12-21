import editorial from './prompt-editorial.json' with {type:'json'};
import { PROMPT_GUIDES } from './content/prompt-guides.mjs';
import published from './published-prompts.json' with {type:'json'};
import { PRACTICE_BANK } from './practice.mjs';
import { TIERS } from '../public/rules.mjs';
import { categories, ORIGIN, escapeHTML as esc, siteNavigation, siteFooter, documentHead, TIER_SPRITES, pageVisual, visualFigure } from './site-content.mjs';

export const promptSlug = p => p.text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const hasDeepGuide = id => Boolean(editorial[id] || PROMPT_GUIDES[id]);
const PROMPT_MODIFIED = {
  'practice-2': '2026-11-20',
  'practice-8': '2026-11-20',
  'practice-14': '2026-11-20',
  'games-expanded-09': '2026-11-22',
  'practice-20': '2026-11-22',
  'language-expanded-02': '2026-11-22',
  'sports-expanded-09': '2026-11-22',
  'practice-1': '2026-11-22',
  'practice-15': '2026-11-22',
  'practice-21': '2026-11-22',
  'p4': '2026-11-22',
  'games-expanded-03': '2026-11-22',
  'games-expanded-04': '2026-11-22',
  'geography-expanded-08': '2026-11-22',
  'sports-expanded-04': '2026-11-23',
  'sports-expanded-06': '2026-11-23',
  'sports-expanded-12': '2026-11-23',
  'sports-expanded-05': '2026-11-23',
  'sports-expanded-01': '2026-11-23',
  'sports-expanded-10': '2026-11-23',
  'p3': '2026-11-23',
  'practice-10': '2026-11-23',
  'geography-expanded-11': '2026-11-27',
  'geography-expanded-07': '2026-11-27',
  'language-expanded-04': '2026-11-27',
  'sports-expanded-07': '2026-11-27',
  'games-expanded-08': '2026-11-27',
  'practice-9': '2026-11-27',
};
function promptTitle(prompt){
  if(prompt.id==='practice-6')return 'Name an Ocean — Five Accepted Answers & Practice';
  const base=prompt.text.trim();
  if((base+' — Answer Guide').length<=60)return base+' — Answer Guide';
  if((base+' | Krillion').length<=60)return base+' | Krillion';
  if(base.length<=60)return base;
  return base.slice(0,57).replace(/\s+\S*$/,'')+'…';
}
export const promptPages = PRACTICE_BANK.filter(p=>published.includes(p.id)).map(prompt=>({prompt,inSitemap:hasDeepGuide(prompt.id),skipAds:!hasDeepGuide(prompt.id),noindex:!hasDeepGuide(prompt.id),modified:PROMPT_MODIFIED[prompt.id]||'2026-11-18',path:`/prompts/${promptSlug(prompt)}/`,h1:prompt.text,title:promptTitle(prompt),description:`Accepted answer scope, prepared rarity tiers and examples for “${prompt.text}” in our independent question bank.`}));
export const indexablePromptPages = promptPages.filter(p=>p.inSitemap);
export function categoryRecord(prompt){
 return categories.find(c=>c.ids.includes(prompt.id))||null;
}
export function categoryFor(prompt){
 const category=categoryRecord(prompt);
 if(category)return category.name;
 return ({p1:'Food',p2:'Animals',p5:'General knowledge',p7:'Entertainment','practice-2':'Calendar','practice-3':'Games','practice-4':'Art','practice-5':'Mathematics','practice-7':'Calendar','practice-10':'Games','practice-13':'Language','practice-19':'Calendar','practice-20':'Language','practice-21':'Music'})[prompt.id]||'General knowledge';
}
export function siblingPrompts(prompt,count=2){
 const category=categoryRecord(prompt);
 if(!category)return [];
 const members=PRACTICE_BANK.filter(p=>category.ids.includes(p.id)&&published.includes(p.id))
  .sort((a,b)=>promptSlug(a).localeCompare(promptSlug(b))||a.id.localeCompare(b.id));
 const index=members.findIndex(p=>p.id===prompt.id);
 if(index<0||members.length<2)return [];
 const out=[];
 for(let step=1;out.length<count&&out.length<members.length-1;step++){
  out.push(members[(index+step)%members.length]);
 }
 return out;
}
export function relatedPromptsMarkup(prompt){
 const category=categoryRecord(prompt);
 const siblings=siblingPrompts(prompt,2);
 if(!category||siblings.length<2)return '';
 return `<h2>Related to “${esc(prompt.text)}”</h2><ul>${siblings.map(p=>`<li><a href="/prompts/${promptSlug(p)}/">${esc(p.text)}</a></li>`).join('')}</ul>`;
}
export const faqs = [
 ['Is Krillion Unlimited free to play?','Yes. Daily and Unlimited dives are free in the browser, with no account or download required.'],
 ['How are answers scored?','The server matches an accepted answer list. Tiers award 10, 15, 30, 60, 85 or 100 points. After 100 accepted browser choices per prompt, new runs use recent observed frequency; smaller samples use a labelled editorial fallback. Scores are frozen per run.'],
 ['Are these the official daily questions?','No. The Daily prompts and answer guide on this site use our independent question bank and are not the daily puzzle from krillion.io.'],
 ['What is the difference between Daily and Unlimited?','Daily saves one shared seven-question challenge per browser per New York day. Unlimited draws a mixed set for every new dive without a daily play cap.'],
 ['How does Krillion Unlimited compare to Krillion Endless or 1v1?','Our Unlimited mode gives you continuous, replayable seven-question dives with no daily play cap—similar to what players look for under Krillion Endless. This site currently focuses on solo Daily and Unlimited runs and does not host live 1v1 multiplayer matches.'],
 ['What is Noillirk and is it related to Krillion?','Noillirk is “Krillion” spelled backward, a nickname players often search when looking for rare-answer trivia games inspired by Krillion. Krillion Unlimited is an independent browser game with its own question bank where you can play free Daily and Unlimited dives right away.'],
];
const jsonLd = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g,'\\u003c')}</script>`;
export function breadcrumbs(items){return jsonLd({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:ORIGIN+path}))});}
export function homepageEvidence(puzzle){
 return `<section class="daily-evidence" aria-labelledby="daily-heading"><p class="eyebrow">OUR DAILY DIVE · ${esc(puzzle.date)} · AMERICA/NEW_YORK</p><h2 id="daily-heading">Today’s seven prompts</h2><p>These are our own Daily questions, rendered by the server. Unlimited uses a different random mix. <a data-cta="home-daily" href="/?mode=daily&play=1#game">Play this Daily dive</a>.</p><ol class="daily-prompt-grid">${puzzle.prompts.map((p,i)=>`<li><span class="prompt-category"><b class="round-badge">0${i+1}</b> ${esc(categoryFor(p))}</span><a href="/prompts/${promptSlug(p)}/">${esc(p.text)}</a></li>`).join('')}</ol><h2>Six tiers. One ocean.</h2><p>Each accepted answer earns its prepared points × 10 metres. A pass or empty timeout scores zero; seven 100-point answers reach 7,000m. You have 25 seconds per question after the preview.</p>${visualFigure({src:'/assets/visuals/ocean-depth-zones.webp',width:1200,height:480,alt:'Krillion Unlimited ocean depth cross-section showing all six rarity tiers from Plankton at 100m down to One in a Krillion at 1,000m'})}<div class="score-tiers">${Object.entries(TIERS).map(([key,t])=>`<p data-tier="${key}"><img class="tier-sprite" src="${TIER_SPRITES[key]}" width="40" height="40" loading="lazy" decoding="async" alt="${esc(t.name)} ocean creature"><strong>${esc(t.name)}</strong><span>${t.score} points · ${t.score*10}m</span></p>`).join('')}</div><p>Editorial tiers are the fallback; prompts with 100 accepted browser choices use observed frequency for new runs. <a href="/how-to-play/">Read the full rules</a> · <a href="/answers/today/">Today’s own answers</a> · <a href="/prompts/">Browse all prompt guides</a> · <a href="/categories/">Browse categories</a>.</p><h2>Questions before you dive</h2><div class="faq-grid">${faqs.map(([q,a])=>`<details open class="home-faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div><noscript><p>JavaScript is needed to play the timed game. The questions, scoring guide, answer help and category pages remain readable without it.</p></noscript></section>`;
}
export function hydrateHomepage(html,puzzle){
 const evidence=homepageEvidence(puzzle);
 html=html.replace(/<h2 id="question">[\s\S]*?<\/h2>/,`<h2 id="question">${esc(puzzle.prompts[0].text)}</h2>`);
 html=html.replace('<section class="home-links"',evidence+'<section class="home-links"');
 html=html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'');
 const schema=[{'@context':'https://schema.org','@type':'VideoGame',name:'Krillion Unlimited',url:ORIGIN+'/',description:'Free independent seven-question rare-answer trivia with Daily and Unlimited modes.',gamePlatform:'Web browser',isAccessibleForFree:true}, {'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqs.map(([name,text])=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))}];
 return html.replace('</head>',schema.map(jsonLd).join('')+breadcrumbs([['Home','/']])+'</head>');
}
function joinNames(items){
 if(!items.length)return '';
 if(items.length===1)return items[0];
 if(items.length===2)return `${items[0]} and ${items[1]}`;
 return `${items.slice(0,-1).join(', ')}, and ${items.at(-1)}`;
}
function promptStrategyBlock(prompt,guide,catName,modeLabel){
 if(!guide||editorial[prompt.id])return '';
 const sorted=[...prompt.answers].sort((a,b)=>(TIERS[b.tier]?.score||0)-(TIERS[a.tier]?.score||0)||a.answer.localeCompare(b.answer));
 const maxScore=TIERS[sorted[0].tier].score;
 const minScore=TIERS[sorted.at(-1).tier].score;
 const highEntries=sorted.filter(a=>TIERS[a.tier].score>=85).slice(0,3);
 const midEntries=sorted.filter(a=>TIERS[a.tier].score>=30&&TIERS[a.tier].score<=60).slice(0,3);
 const lowEntries=sorted.filter(a=>TIERS[a.tier].score<=30).slice(-3);
 const aliasPairs=prompt.answers.flatMap(a=>(a.aliases||[]).map(al=>`“${esc(al)}” → ${esc(a.answer)}`));
 const sampleNames=sorted.slice(0,3).map(a=>esc(a.answer));
 const excludedNames=(guide.examples||[]).map(([ex])=>`“${esc(ex)}”`);
 const highText=highEntries.length
  ?`${joinNames(highEntries.map(a=>`${esc(a.answer)} (${TIERS[a.tier].score} pts / ${TIERS[a.tier].score*10}m)`))} sit at the top of the current ${modeLabel} table for “${esc(prompt.text)}”.`
  :`The highest-scoring entry for “${esc(prompt.text)}” reaches ${maxScore} points (${maxScore*10}m).`;
 const lowText=lowEntries.length
  ?`Lower-tier floor choices such as ${joinNames(lowEntries.map(a=>`${esc(a.answer)} (${TIERS[a.tier].score} pts)`))} still keep your dive moving if the clock drops below five seconds, while upgrading from ${minScore} points to ${maxScore} points adds ${(maxScore-minScore)*10} metres of depth on this single round.`
  :`Even a floor entry secures ${minScore} points (${minScore*10}m) instead of a zero-point pass or timeout.`;
 const midText=midEntries.length
  ?`Mid-range options like ${joinNames(midEntries.map(a=>`${esc(a.answer)} (${TIERS[a.tier].score} pts)`))} offer a practical compromise when you want better depth than a surface pick without risking a spelling mistake on an unfamiliar entry.`
  :`Because this ${esc(catName.toLowerCase())} prompt has only ${prompt.answers.length} prepared entries, knowing every valid member lets you choose deliberately between speed and maximum depth.`;
 const aliasText=aliasPairs.length
  ?`For “${esc(prompt.text)}”, the server currently recognizes ${aliasPairs.length} stored alias${aliasPairs.length===1?'':'es'} (including ${joinNames(aliasPairs.slice(0,4))}). Capitalization and accents are normalized automatically, but abbreviations or nicknames outside those configured aliases will be rejected unless they trigger a close-spelling confirmation.`
  :`None of the ${prompt.answers.length} entries for “${esc(prompt.text)}” use shorthand aliases—enter the full canonical label such as ${joinNames(sampleNames.slice(0,2))} without extra commentary, punctuation, or multiple guesses in one line.`;
 const trapText=excludedNames.length
  ?`During the 3-second preview before the 25-second timer opens for “${esc(prompt.text)}”, mentally filter out tempting near-misses like ${joinNames(excludedNames)} first so you do not burn attempts on rejected inputs.`
  :`Use the 3-second preview for “${esc(prompt.text)}” to confirm the exact category boundary before typing your first guess.`;
 const modeText=`In ${esc(catName)} dives, “${esc(prompt.text)}” currently uses ${modeLabel} tiers; once 100 distinct browsers log accepted answers over a rolling 30-day window, newly started dives shift automatically to observed frequency while older saved snapshots keep their original points intact.`;
 return `<h2>Scoring tiers and timed strategy for “${esc(prompt.text)}”</h2><p>${highText} ${lowText}</p><p>${midText} ${aliasText}</p><p>${trapText} ${modeText}</p>`;
}
export function promptContent(prompt,stats=null){
 if(stats&&stats.reduce((n,r)=>n+Number(r.attempts),0)<100)stats=null;
 const grouped=Object.entries(TIERS).map(([key,t])=>({key,t,answers:prompt.answers.filter(a=>a.tier===key)}));
 const guide=PROMPT_GUIDES[prompt.id];
 const matches=stats?.reduce((n,r)=>n+Number(r.attempts),0)||0;
 const category=categoryRecord(prompt);
 const catName=categoryFor(prompt);
 const aliasCount=prompt.answers.reduce((n,a)=>n+(a.aliases?.length||0),0);
 const modeLabel=prompt.rarity?.method==='observed'?'observed':'editorial';
 const tierItems=grouped.filter(g=>g.answers.length).map(({t,answers})=>answers.map(a=>`<li title="${esc(t.name)}"><strong>${esc(a.answer)}</strong> · ${t.score}pt${a.aliases?.length?` (${a.aliases.map(esc).join(', ')})`:''}</li>`).join('')).join('');
 const tierChart=`<div class="prompt-tier-viz" aria-label="Score depth breakdown for ${esc(prompt.text)}">${grouped.filter(g=>g.answers.length).map(({key,t,answers})=>`<div class="tier-bar-row" data-tier="${key}"><img class="tier-sprite" src="${TIER_SPRITES[key]}" width="30" height="30" loading="lazy" decoding="async" alt="${esc(t.name)}"><div class="tier-bar-track"><span class="tier-bar-fill" style="width:${t.score}%"></span></div><span class="tier-bar-meta">${esc(answers.slice(0,2).map(a=>a.answer).join(', '))}${answers.length>2?` +${answers.length-2}`:''} · ${t.score}pt (${t.score*10}m)</span></div>`).join('')}</div>`;
 const scopeBlock=guide
  ?`<p>${esc(guide.scope)}</p><h2>${esc(guide.heading)}</h2>${guide.paragraphs.map(text=>`<p>${esc(text)}</p>`).join('')}<h2>Common exclusions: ${esc(prompt.text)}</h2><dl>${guide.examples.map(([answer,reason])=>`<dt><strong>${esc(answer)}</strong></dt><dd>${esc(reason)}</dd>`).join('')}</dl>`
  :`<p>Accepted entries for <strong>${esc(prompt.text)}</strong> (${prompt.answers.length} items in ${esc(catName.toLowerCase())}).</p>`;
 const strategyBlock=promptStrategyBlock(prompt,guide,catName,modeLabel);
 const observedBlock=stats===null?'':matches?`<h2>${esc(prompt.text)} — ${matches} observed choices</h2><ul>${stats.map(r=>`<li>${r.tier?esc(TIERS[r.tier]?.name||r.tier):'Miss / pass'}: ${Number(r.attempts)} (${Math.round(Number(r.attempts)/matches*100)}%)</li>`).join('')}</ul>`:'';
 return `${editorial[prompt.id]||''}<p class="scope-note">${category?`<a href="/categories/${category.slug}/">${esc(catName)}</a>`:esc(catName)} · <a href="/answer-matching-guide/">Matching rules</a></p>${scopeBlock}<h2>${esc(prompt.text)} — ${prompt.answers.length} accepted entries</h2><p>${prompt.answers.length} ${esc(catName.toLowerCase())} entries${aliasCount?`, ${aliasCount} aliases`:''} · <a href="/how-to-play/">${prompt.answers.length} ${modeLabel} scores</a></p>${tierChart}<details open class="home-faq"><summary>${esc(prompt.text)} (${modeLabel} list)</summary><ul>${tierItems}</ul></details>${strategyBlock}${observedBlock}${relatedPromptsMarkup(prompt)}<p><a class="primary content-play" data-cta="prompt-bottom" href="/?play=1#game">Play ${esc(catName)} &amp; mixed <span>↘</span></a></p>`;
}
export function promptIndex(){const featured=indexablePromptPages,other=promptPages.filter(p=>!p.inSitemap);return `<p>Explore ${PRACTICE_BANK.length} practice prompts across our independent question bank. Start with the ${featured.length} featured in-depth guides below—each explains exact answer scope, commonly rejected entries, accepted aliases and prepared score tiers—or browse the full practice directory underneath.</p><p>These questions are mixed into Unlimited dives. No subject-only or specific-prompt selection is promised.</p><h2>Featured in-depth prompt guides (${featured.length})</h2><ul class="prompt-dir-grid">${featured.map(p=>`<li><span class="prompt-category">${esc(categoryFor(p.prompt))}</span> <a href="${p.path}">${esc(p.h1)}</a></li>`).join('')}</ul><h2>More practice prompts (${other.length})</h2><p>Quick reference lists for additional questions in our bank. For broader subject strategy, visit the <a href="/categories/">category guides</a>.</p><ul class="prompt-dir-grid">${other.map(p=>`<li><span class="prompt-category">${esc(categoryFor(p.prompt))}</span> <a href="${p.path}">${esc(p.h1)}</a></li>`).join('')}</ul><p><a data-cta="prompts-index-play" href="/?play=1#game">Play now</a> · <a href="/answers/today/">Today’s Daily questions and answers</a></p>`;}
export function renderPromptPage(page,stats,env={}){const category=categoryRecord(page.prompt);const crumb=category?[['Home','/'],['Categories','/categories/'],[category.name,`/categories/${category.slug}/`],[page.h1,page.path]]:[['Home','/'],['Prompts','/prompts/'],[page.h1,page.path]];const visible=category?`<a href="/">Home</a> / <a href="/categories/">Categories</a> / <a href="/categories/${category.slug}/">${esc(category.name)}</a>`:`<a href="/">Home</a> / <a href="/prompts/">Prompts</a>`;const topCta=`<p class="prompt-top-cta"><a class="primary content-play content-play-top" data-cta="prompt-top" href="/?play=1#game">Play ${esc(category?category.name:'Unlimited')} &amp; mixed <span>↘</span></a></p>`;const banner=visualFigure(pageVisual(page.path,category?.slug||'more'));return `<!doctype html><html lang="en"><head>${documentHead(page,env)}${breadcrumbs(crumb)}</head><body>${siteNavigation}<main class="content-page"><nav class="breadcrumbs">${visible}</nav><h1>${esc(page.h1)}</h1>${topCta}${banner}<div class="article-body">${promptContent(page.prompt,stats)}</div></main>${siteFooter}</body></html>`;}
