import {savedArchive,readArchiveMirror,mirrorSavedArchives} from './archive-store.mjs';
import {scoreFromObservations,loadObservations,observedPrompt,refreshObservationCache} from './rarity.mjs';
import {computeSitemapPromptMtimes as computeSitemapFromStore,recordCompletedRun} from './observations-store.mjs';
import {SITEMAP_PROMPT_MTIME_KEY,STATS_CACHE_TTL_MS,loadOrRefreshStatsCache,useStatsCache,writeStatsCache} from './stats-cache.mjs';
import {lastModified} from './content-updates.mjs';
import {archivePage,todayHub,archiveIndex,validDate} from './answer-archives.mjs';
import {promptPages,indexablePromptPages,renderPromptPage,hydrateHomepage,breadcrumbs,categoryFor} from './prompt-pages.mjs';
import {pages,sitemapPaths,siteNavigation,siteFooter,analyticsBootstrap} from './site-content.mjs';
import { SITE } from './config.mjs';
import { documents } from './docs.mjs';
import { homePage } from './html.mjs';
import { DEMO } from './demo.mjs';
import { practicePuzzle, dailyPuzzle } from './practice.mjs';
import { TIERS, normalize, matchAnswer, etDate, resetAt, ROUND_MS, PREVIEW_MS } from '../public/rules.mjs';

const json = (data, status = 200, extra = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...extra } });
const fail = (message, status = 400) => json({ error: message }, status);
const playerId = request => request.headers.get('Cookie')?.match(/(?:^|;\s*)ok_player=([a-f0-9-]{36})/)?.[1];
function headers(response, additional = {}, isHttps = false) {
  const h = new Headers(response.headers);
  for (const [k, v] of Object.entries({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'X-Frame-Options': 'SAMEORIGIN', ...(isHttps ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : {}), ...additional })) h.set(k, v);
  return new Response(response.body, { status: response.status, headers: h });
}
function notFoundPage(request, message = 'That dive coordinate does not exist on Krillion Unlimited. Use one of the links below to get back to the game or browse our guides.') {
  const html404 = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page Not Found — Krillion Unlimited</title><meta name="robots" content="noindex, nofollow"><link rel="icon" href="/assets/favicon.png"><link rel="stylesheet" href="/game.css"><link rel="stylesheet" href="/content.css"></head><body>${siteNavigation}<main class="content-page"><h1>Page not found</h1><div class="article-body"><p>${message}</p><ul><li><a href="/">Play Krillion Unlimited (Home)</a></li><li><a href="/krillion-endless/">Krillion Endless Mode</a></li><li><a href="/categories/">Browse Categories</a></li><li><a href="/blog/">Read the Strategy Blog</a></li><li><a href="/answers/today/">Today’s Daily Answers</a></li><li><a href="/answers/">Saved Daily Editions</a></li></ul></div></main>${siteFooter}</body></html>`;
  return new Response(request.method === 'HEAD' ? null : html404, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

async function computeSitemapPromptMtimes(env,options){
  return computeSitemapFromStore(env,options);
}
export async function refreshSitemapPromptMtimes(env){
  const entries=await computeSitemapPromptMtimes(env,{allowSourceScan:true});
  await writeStatsCache(env,SITEMAP_PROMPT_MTIME_KEY,entries);
  return entries;
}
async function sitemapPromptMtimes(env){
  try{
    return new Map(await loadOrRefreshStatsCache(env,SITEMAP_PROMPT_MTIME_KEY,()=>computeSitemapPromptMtimes(env,{allowSourceScan:!useStatsCache(env)}),STATS_CACHE_TTL_MS));
  }catch(error){
    console.error('sitemap prompt mtimes failed:',error.message);
    return new Map();
  }
}
export function validateReference(today, reveal, date) {
  if (today?.date !== date || reveal?.date !== date || today.prompts?.length !== 7 || reveal.prompts?.length !== 7) throw new Error('Reference puzzle date or round count mismatch');
  return { date, dayNumber: today.dayNumber, source: 'Reference snapshot from krillion.io', prompts: today.prompts.map(p => {
    const source = reveal.prompts.find(r => r.id === p.id && r.text === p.text);
    if (!source?.answers?.length) throw new Error('Missing reference answer set');
    return { id: p.id, text: p.text, answers: source.answers.filter(a => typeof a.answer === 'string' && TIERS[a.tier]).map(a => ({ answer: a.answer, tier: a.tier, ...(a.quip ? { quip: a.quip } : {}), ...(Array.isArray(a.aliases) ? { aliases: a.aliases.filter(x => typeof x === 'string') } : {}) })) };
  }) };
}
export async function syncPuzzle(){throw new Error('Official reference synchronization is disabled. This service uses its own question bank.');}
function generatedDaily(date){
  return dailyPuzzle({ ...DEMO, date, dayNumber: Math.floor((Date.parse(date) - Date.parse('2026-07-16')) / 86400000) + 1 });
}
async function puzzleFor(env, date) {
  try{
    const archived=await savedArchive(env,date);
    if(archived)return archived;
  }catch(error){
    console.error('daily archive read failed:',error.message);
    return generatedDaily(date);
  }
  let puzzle;
  try{
    const row = await env.DB.prepare('SELECT content FROM puzzles WHERE date=?').bind(date).first();
    const stored=row?JSON.parse(row.content):null;
    puzzle=stored&&/Independent (starter bank|question bank)|OpenKrillion sample bank/.test(stored.source||'')?stored:generatedDaily(date);
  }catch(error){
    console.error('stored puzzle read failed:',error.message);
    puzzle=generatedDaily(date);
  }
  if(date===etDate()){
    try{
      puzzle=await scoreFromObservations(env,puzzle);
    }catch(error){console.error('today observation scoring failed:',error.message);}
    try{
      await env.DB.prepare('INSERT OR IGNORE INTO daily_archives(date,content) VALUES(?,?)').bind(date,JSON.stringify(puzzle)).run();
      const saved=await env.DB.prepare('SELECT content FROM daily_archives WHERE date=?').bind(date).first();
      if(saved){
        try{await mirrorSavedArchives(env);}catch(error){console.error('archive mirror write failed:',error.message);}
        return JSON.parse(saved.content);
      }
    }catch(error){
      console.error('today archive persistence failed:',error.message);
    }
  }
  return puzzle;
}
async function archivedDates(env){
  const mirror=await readArchiveMirror(env);
  if(mirror)return Object.keys(mirror).filter(date=>date<=etDate()).sort().reverse();
  try{
    return (await env.DB.prepare('SELECT date FROM daily_archives WHERE date<=? ORDER BY date DESC').bind(etDate()).all()).results.map(r=>r.date);
  }catch(error){
    console.error('archivedDates failed:',error.message);
    return [];
  }
}
async function saveSample(env, puzzle) {
  if (puzzle.sample) await env.DB.prepare('INSERT OR IGNORE INTO puzzles(date,day_number,source,content) VALUES(?,?,?,?)').bind(puzzle.date, puzzle.dayNumber, puzzle.source, JSON.stringify(puzzle)).run();
}
function promptDTO(puzzle) {
  return { date: puzzle.date, dayNumber: puzzle.dayNumber, sample: !!puzzle.sample, source: puzzle.source, resetsAt: resetAt(puzzle.date), prompts: puzzle.prompts.map(p => ({ id: p.id, text: p.text, category: categoryFor(p), ...(p.rarity?{rarity:p.rarity}:{}) })) };
}
async function puzzleForRun(env, run) {
  const row = await env.DB.prepare('SELECT content FROM run_puzzles WHERE run_id=?').bind(run.id).first();
  return row ? JSON.parse(row.content) : puzzleFor(env, run.date);
}
async function state(env, run) {
  const results = (await env.DB.prepare('SELECT round,raw_answer AS rawAnswer,answer,tier,score FROM answers WHERE run_id=? ORDER BY round').bind(run.id).all()).results;
  const puzzle = await puzzleForRun(env, run);
  return { ...promptDTO(puzzle), runId: run.id, mode: run.mode, round: run.next_round, roundStart: run.round_start, pausedAt: run.paused_at || null, serverNow: Date.now(), completed: !!run.completed, results, score: results.reduce((s, r) => s + r.score, 0) };
}
async function ownRun(env, id, player) {
  if (!/^[a-f0-9-]{36}$/.test(id || '')) return null;
  return env.DB.prepare('SELECT * FROM runs WHERE id=? AND player=?').bind(id, player || '').first();
}
async function limit(env, request, player) {
  const window = Math.floor(Date.now() / 60000);
  const raw = `${player || ''}|${request.headers.get('CF-Connecting-IP') || 'local'}|${window}`;
  const key = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)))].map(x => x.toString(16).padStart(2, '0')).join('');
  const count = await env.DB.prepare('INSERT INTO rate_limits(key,window,count) VALUES(?,?,1) ON CONFLICT(key,window) DO UPDATE SET count=count+1 RETURNING count').bind(key, window).first();
  if (count.count === 1) await env.DB.prepare('DELETE FROM rate_limits WHERE window<?').bind(window - 5).run();
  return count.count <= 100;
}
async function api(request, env, url) {
  const date = etDate(), path = url.pathname, player = playerId(request);
  if (request.method === 'GET' && path === '/api/leaderboard') {
    const period = url.searchParams.get('period') || 'daily';
    if (!['daily', 'weekly'].includes(period)) return fail('Choose daily or weekly rankings.', 400);
    const start = new Date(); start.setUTCHours(0, 0, 0, 0);
    if (period === 'weekly') start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
    const end = start.getTime() + (period === 'weekly' ? 7 : 1) * 86400000;
    const rows = (await env.DB.prepare(`WITH scored AS (
      SELECT r.id, r.player, r.created_at, SUM(a.score) AS score
      FROM runs r JOIN answers a ON a.run_id=r.id
      WHERE r.completed=1 AND r.created_at>=? AND r.created_at<?
      GROUP BY r.id HAVING COUNT(a.round)=7
    ), ranked AS (
      SELECT *, ROW_NUMBER() OVER (PARTITION BY player ORDER BY score DESC, created_at ASC, id ASC) AS best
      FROM scored
    ) SELECT id, score FROM ranked WHERE best=1 ORDER BY score DESC, created_at ASC, id ASC LIMIT 50`).bind(start.getTime(), end).all()).results;
    return json({ period, startsAt: start.toISOString(), resetsAt: new Date(end).toISOString(), entries: rows.map(r => ({ name: `Diver ${r.id.slice(0, 6).toUpperCase()}`, score: r.score, depth: r.score * 10 })) });
  }
  if (request.method === 'GET' && path === '/api/today') return json(promptDTO(await puzzleFor(env, date)));
  if (request.method === 'GET' && path === '/api/health') return json({ ok: true, name: SITE.name, database: !!(await env.DB.prepare('SELECT 1 AS ok').first()), storage: !!env.BUCKET });
  if (request.method === 'GET' && path === '/api/state') {
    const run = await ownRun(env, url.searchParams.get('run'), player);
    return run ? json(await state(env, run)) : fail('Dive not found on this browser.', 404);
  }
  if (request.method === 'GET' && path === '/api/review') {
    const run = await ownRun(env, url.searchParams.get('run'), player);
    if (!run?.completed) return fail('Finish your dive before opening the answer sheet.', 403);
    const puzzle = await puzzleForRun(env, run);
    const population = (await env.DB.prepare("SELECT r.id,SUM(a.score) AS score FROM runs r JOIN answers a ON a.run_id=r.id WHERE r.date=? AND r.mode='daily' AND r.completed=1 GROUP BY r.id").bind(run.date).all()).results;
    const own = await state(env, run);
    const others = population.filter(p => p.id !== run.id);
    const dist = Array.from({ length: 71 }, () => 0);
    others.forEach(p => dist[Math.min(70, Math.floor(p.score / 10))]++);
    return json({ prompts: puzzle.prompts.map(p => ({ ...p, answers: p.answers.map(a => ({ ...a, score: TIERS[a.tier].score })).sort((a,b) => b.score - a.score || a.answer.localeCompare(b.answer)) })), population: others.length, betterThan: others.length >= 5 ? Math.round(others.filter(p => p.score < own.score).length / others.length * 100) : null, dist });
  }
  if (request.method !== 'POST') return fail('Unknown endpoint.', 404);
  if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return fail('Cross-origin requests are not accepted.', 403);
  if (Number(request.headers.get('Content-Length') || 0) > 8000) return fail('Request is too large.', 413);
  if (!await limit(env, request, player)) return fail('Too many requests. Take a breath and try again.', 429);
  let data; try { const raw = await request.text(); if (raw.length > 8000) return fail('Request is too large.', 413); data = JSON.parse(raw); } catch { return fail('Invalid request.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail('Invalid request.');
  if (path === '/api/start') {
    const id = player || crypto.randomUUID(), mode = data.practice === true ? 'practice' : 'daily';
    const puzzle = await puzzleFor(env, date); await saveSample(env, puzzle);
    let run = mode === 'daily' ? await env.DB.prepare("SELECT * FROM runs WHERE player=? AND date=? AND mode='daily'").bind(id, date).first() : null;
    if (!run) {
      const rid = crypto.randomUUID();
      {
        let selected = puzzle;
        if (mode === 'practice') {
          try { selected = await scoreFromObservations(env,practicePuzzle(puzzle)); }
          catch (error) { console.error('practice observation scoring failed:',error.message); selected = practicePuzzle(puzzle); }
        }
        await env.DB.prepare('INSERT INTO run_puzzles(run_id,content) VALUES(?,?)').bind(rid, JSON.stringify(selected)).run();
      }
      await env.DB.prepare('INSERT OR IGNORE INTO runs(id,player,date,mode,round_start,created_at) VALUES(?,?,?,?,?,?)').bind(rid, id, date, mode, data.ready === true ? null : Date.now() + PREVIEW_MS, Date.now()).run();
      run = mode === 'daily' ? await env.DB.prepare("SELECT * FROM runs WHERE player=? AND date=? AND mode='daily'").bind(id,date).first() : await ownRun(env,rid,id);
    }
    return json(await state(env, run), 200, { 'Set-Cookie': `ok_player=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${url.protocol === 'https:' ? '; Secure' : ''}` });
  }
  if (path === '/api/pause') {
    const run = await ownRun(env,data.runId,player);
    if (!run) return fail('Dive not found.',404);
    if (data.paused === true && !run.completed && run.round_start !== null && !run.paused_at && Date.now() <= run.round_start + ROUND_MS) {
      await env.DB.prepare('UPDATE runs SET paused_at=? WHERE id=? AND paused_at IS NULL').bind(Date.now(),run.id).run();
    } else if (data.paused === false && run.paused_at) {
      await env.DB.prepare('UPDATE runs SET round_start=round_start+?-paused_at,paused_at=NULL WHERE id=? AND paused_at IS NOT NULL').bind(Date.now(),run.id).run();
    }
    return json(await state(env,await ownRun(env,run.id,player)));
  }
  if (path === '/api/next') {
    const run = await ownRun(env, data.runId, player);
    if (!run) return fail('Dive not found.',404);
    if (run.paused_at) return fail('Close the menu to resume your dive.',409);
    if (!run.completed && run.round_start === null) await env.DB.prepare('UPDATE runs SET round_start=? WHERE id=? AND round_start IS NULL AND completed=0').bind(Date.now()+PREVIEW_MS,run.id).run();
    return json(await state(env, await ownRun(env,run.id,player)));
  }
  if (path === '/api/answer') {
    const run = await ownRun(env,data.runId,player);
    if (!run) return fail('Dive not found.',404);
    if (run.paused_at) return fail('Close the menu to resume your dive.',409);
    if (run.completed || run.round_start === null || data.round !== run.next_round) return json({ state: await state(env, run), alreadyScored: true });
    if (Date.now() < run.round_start && env.LOCAL_DEVELOPMENT !== 'true') return fail('The answer window has not opened yet.',409);
    const puzzle = await puzzleForRun(env,run), prompt = puzzle.prompts[run.next_round];
    const raw = typeof data.answer === 'string' ? data.answer.trim().slice(0,256) : '';
    const late = Date.now() > run.round_start + ROUND_MS;
    // A small network grace period applies only to the client's timed submission.
    // A late manual request cannot revive an expired answer window.
    const timely = !late || (data.timeout === true && Date.now() <= run.round_start + ROUND_MS + 1500);
    const match = raw && timely ? matchAnswer(raw,prompt.answers) : null;
    if (!match && raw && !late && !data.timeout) return json({ rejected: true, message: `“${raw}”: no echo. try again` });
    if (match?.correction && data.confirm !== true && !late && !data.timeout && data.previewCorrection !== false) return json({ correction: match.answer, original: raw });
    const result = { round: run.next_round, rawAnswer: raw || null, answer: match?.answer || null, tier: match?.tier || null, score: match ? TIERS[match.tier].score : 0, quip: match?.quip || null, promptText: prompt.text };
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare('INSERT OR IGNORE INTO answers(run_id,round,raw_answer,answer,tier,score,created_at) SELECT id,?,?,?,?,?,? FROM runs WHERE id=? AND next_round=? AND round_start IS NOT NULL AND completed=0').bind(result.round,result.rawAnswer,result.answer,result.tier,result.score,now,run.id,result.round),
      env.DB.prepare('UPDATE runs SET next_round=?,round_start=NULL,completed=? WHERE id=? AND next_round=? AND EXISTS(SELECT 1 FROM answers WHERE run_id=? AND round=?)').bind(result.round+1,result.round===6?1:0,run.id,result.round,run.id,result.round),
    ]);
    const fresh = await state(env, await ownRun(env,run.id,player));
    if(fresh.completed){
      try{await recordCompletedRun(env,{player:run.player,puzzle,results:fresh.results,createdAt:now});}
      catch(error){console.error('observation record failed:',error.message);}
    }
    const accepted = fresh.results.find(r => r.round === result.round);
    return json({ result: { ...result, ...accepted }, state: fresh });
  }
  if (path === '/api/feedback') {
    if (!player) return fail('Play a dive first.',403);
    const text = String(data.text || '').trim().slice(0,1000), kind = data.kind === 'suggestion' ? 'suggestion' : 'rating';
    if (!text) return fail('Please enter a message.');
    const existing = await env.DB.prepare('SELECT COUNT(*) AS n FROM feedback WHERE player=? AND date=?').bind(player,date).first();
    if (existing.n >= 3) return fail('Thanks — enough feedback for today.',429);
    await env.DB.prepare('INSERT INTO feedback(player,date,kind,text,created_at) VALUES(?,?,?,?,?)').bind(player,date,kind,text,Date.now()).run();
    return json({ ok:true });
  }
  if (path === '/api/admin/sync') return fail('Not found.',404);
  return fail('Unknown endpoint.',404);
}
export default {
  async fetch(request,env,ctx) {
    const url = new URL(request.url);
    const send = (response, additional = {}) => headers(response, additional, url.protocol === 'https:');
    try {
      if (url.hostname === 'www.krillion-unlimited.app') { url.hostname='krillion-unlimited.app'; return send(Response.redirect(url.href,301)); }
      if (url.pathname.startsWith('/api/')) return send(await api(request,env,url));
      if (!['GET','HEAD'].includes(request.method)) return send(fail('Method not allowed.',405));
      const docs = documents();
      if (docs[url.pathname]) return send(new Response(request.method==='HEAD'?null:docs[url.pathname],{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-cache'}}));
      const requested=url.pathname;
      if(requested==='/sitemap.xml'||requested.startsWith('/answers/'))await puzzleFor(env,etDate());
      const dates=requested==='/sitemap.xml'||requested.startsWith('/answers/')?await archivedDates(env):[];
      const allPaths=[...sitemapPaths,...promptPages.map(p=>p.path),...dates.map(d=>`/answers/${d}/`)];
      const known=allPaths.find(p=>p.replace(/\/$/,'')===requested.replace(/\/$/,''));
      if(known && requested!==known){url.pathname=known;return send(Response.redirect(url.href,301));}
      if(requested==='/'){
        const puzzle=await puzzleFor(env,etDate());
        const html=hydrateHomepage(homePage('en',env),puzzle);
        return send(new Response(request.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}));
      }
      const promptPage=promptPages.find(p=>p.path===requested);
      if(promptPage){
        let rows=[];
        try{rows=await loadObservations(env);}catch(error){console.error('prompt observation load failed:',error.message);}
        const scored=observedPrompt(promptPage.prompt,rows);
        const totals=new Map();
        if(scored.rarity.method==='observed')for(const row of rows.filter(r=>r.promptId===scored.id&&r.promptText===scored.text)){
          const answer=scored.answers.find(a=>normalize(a.answer)===normalize(row.answer));
          if(answer)totals.set(answer.tier,(totals.get(answer.tier)||0)+Number(row.count));
        }
        const stats=[...totals].map(([tier,attempts])=>({tier,attempts}));
        return send(new Response(request.method==='HEAD'?null:renderPromptPage({...promptPage,prompt:scored},stats,env),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}));
      }
      if(requested==='/answers/'||requested==='/answers/today/'){
        const html=requested==='/answers/'?archiveIndex(dates,env):todayHub(await puzzleFor(env,etDate()),env);
        return send(new Response(request.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}));
      }
      const dated=requested.match(/^\/answers\/([^/]+)\/?$/);
      if(dated&&dated[1]!=='today'){
        const archiveMissing='Saved answer edition not found. Only recorded Daily editions up to today’s New York date are published here.';
        if(!validDate(dated[1])||dated[1]>etDate())return send(notFoundPage(request,archiveMissing));
        const puzzle=await savedArchive(env,dated[1]);
        if(!puzzle)return send(notFoundPage(request,archiveMissing));
        return send(new Response(request.method==='HEAD'?null:archivePage(puzzle,dates,env),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}));
      }
      if(known){
        const assetPath='/site'+(known==='/'?'/':known.replace(/\/$/,'')+'/')+'index.html';
        const exported=await env.ASSETS.fetch(new Request(new URL(assetPath,url),{method:request.method}));
        if(exported.ok){let html=request.method==='HEAD'?null:await exported.text();
          if(html){
            const pageMeta=pages.find(p=>p.path===known);
            if(pageMeta?.skipAds||pageMeta?.noindex){
              html=html
                .replace(/<meta[^>]*name="google-adsense-account"[^>]*\/?>/gi,'')
                .replace(/<script[^>]*pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^>]*><\/script>/gi,'');
            }else if(!html.includes('adsbygoogle.js')){
              html=html.replace('</head>','<meta name="google-adsense-account" content="ca-pub-9075788664903083"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9075788664903083" crossorigin="anonymous"></script></head>');
            }
            const inject=(env.GSC_VERIFY?'<meta name="google-site-verification" content="'+String(env.GSC_VERIFY).replace(/[&<>"']/g,'')+'">':'')+analyticsBootstrap(env);
            html=html.replace('</head>',inject+'</head>');
          }
          return send(new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}}));}
        if(known==='/')return send(new Response(request.method==='HEAD'?null:homePage('en',env),{headers:{'Content-Type':'text/html; charset=utf-8'}}));
      }
      if (url.pathname === '/robots.txt') return send(new Response('User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: https://krillion-unlimited.app/sitemap.xml\n',{headers:{'Content-Type':'text/plain; charset=utf-8'}}));
      if(url.pathname==='/sitemap.xml'){
        const sitemapUrlPaths=[...sitemapPaths,...indexablePromptPages.map(p=>p.path)];
        const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+sitemapUrlPaths.map(p=>`<url><loc>${SITE.origin}${p}</loc><lastmod>${lastModified(p,etDate(),promptPages)}</lastmod></url>`).join('')+'</urlset>';
        return send(new Response(request.method==='HEAD'?null:xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-store'}}));
      }
      if (url.pathname === '/BingSiteAuth.xml' && env.BING_VERIFY) return send(new Response(`<?xml version="1.0"?><users><user>${env.BING_VERIFY.replace(/[^a-zA-Z0-9]/g,'')}</user></users>`,{headers:{'Content-Type':'application/xml'}}));
      // R2 is private: expose only deliberately public, versioned assets.
      if (url.pathname.startsWith('/media/')) {
        const key=url.pathname.slice(7);
        if (!/^assets\/[a-zA-Z0-9/_.-]+$/.test(key)||key.includes('..')) return send(fail('Not found.',404));
        const object=await env.BUCKET?.get(key);
        if(!object)return send(fail('Not found.',404));
        const h=new Headers({'Cache-Control':'public, max-age=86400'});object.writeHttpMetadata(h);h.set('ETag',object.httpEtag);
        return send(new Response(request.method==='HEAD'?null:object.body,{headers:h}));
      }
      const asset = await env.ASSETS.fetch(request);
      if (asset.status === 404 && !/\.[a-z0-9]{1,6}$/i.test(url.pathname)) {
        return send(notFoundPage(request));
      }
      return send(asset, asset.ok ? { 'Cache-Control': url.pathname.endsWith('.woff2') ? 'public, max-age=31536000, immutable' : 'public, max-age=300' } : {});
    } catch (e) { console.error('Request failed:',e.message); return send(fail('The signal is temporarily lost. Please retry.',503)); }
  },
  async scheduled(event,env,ctx) {ctx.waitUntil((async()=>{
    await puzzleFor(env,etDate());
    const results=await Promise.allSettled([mirrorSavedArchives(env),refreshObservationCache(env),refreshSitemapPromptMtimes(env)]);
    for(const result of results)if(result.status==='rejected')console.error('scheduled maintenance failed:',result.reason?.message);
  })());},
};
