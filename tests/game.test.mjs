import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import worker, { validateReference } from '../src/worker.mjs';
import { DEMO } from '../src/demo.mjs';
import { PRACTICE_BANK, dailyPuzzle } from '../src/practice.mjs';
import { SITE } from '../src/config.mjs';
import { documents, aiLinks } from '../src/docs.mjs';
import { etDate, resetAt, normalize, matchAnswer, TIERS } from '../public/rules.mjs';
import { homePage } from '../src/html.mjs';
import { sitemapPaths } from '../src/site-content.mjs';

function database(){
  const db=new DatabaseSync(':memory:');
  const dir=new URL('../migrations/',import.meta.url);
  for(const file of readdirSync(dir).filter(name=>name.endsWith('.sql')).sort())db.exec(readFileSync(new URL(file,dir),'utf8'));
  const prepare=sql=>({
    bind(...args){
      const s=db.prepare(sql);
      return {
        async first(){return s.get(...args)||null},
        async all(){return {results:s.all(...args)}},
        async run(){const r=s.run(...args);return {success:true,meta:{changes:Number(r.changes)}}},
      };
    },
    async first(){return db.prepare(sql).get()||null},
    async all(){return {results:db.prepare(sql).all()}},
    async run(){const r=db.prepare(sql).run();return {success:true,meta:{changes:Number(r.changes)}}},
  });
  return{prepare,async batch(statements){db.exec('BEGIN');try{const r=[];for(const s of statements)r.push(await s.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}},close:()=>db.close()};
}
function memoryBucket(){
  const objects=new Map();
  return {
    async put(key,value){
      const text=typeof value==='string'?value:await new Response(value).text();
      objects.set(key,{text});
    },
    async get(key){
      const object=objects.get(key);
      if(!object)return null;
      return {async json(){return JSON.parse(object.text)},async text(){return object.text}};
    },
    async delete(key){objects.delete(key);},
  };
}
function service(){const env={DB:database(),BUCKET:memoryBucket(),LOCAL_DEVELOPMENT:'true',REFERENCE_SYNC:'false',ASSETS:{fetch:async()=>new Response('not found',{status:404})}};let cookie='';return{env,async call(path,data,extra={}){const r=await worker.fetch(new Request('http://localhost:3051'+path,{...(data===undefined?{}:{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json','Cookie':cookie,...extra}}),...(data===undefined?{headers:{Cookie:cookie,...extra}}:{})}),env,{});if(r.headers.get('Set-Cookie'))cookie=r.headers.get('Set-Cookie').split(';')[0];return{status:r.status,body:await r.json()}},cookie:()=>cookie};}

test('first archive write failure preserves playable snapshots, logs and recovers',async()=>{
 const app=service(),db=app.env.DB,errors=[];
 const originalError=console.error;console.error=(...args)=>errors.push(args.join(' '));
 app.env.DB={...db,prepare(sql){if(sql.startsWith('INSERT OR IGNORE INTO daily_archives'))throw new Error('injected archive write failure');return db.prepare(sql);}};
 try{
  const today=await app.call('/api/today');assert.equal(today.status,200);assert.equal(today.body.prompts.length,7);
  const started=await app.call('/api/start',{});assert.equal(started.status,200);
  const state=await app.call('/api/state?run='+started.body.runId);
  assert.equal(state.status,200);assert.equal(state.body.results.length,0);assert.equal(state.body.prompts.length,7);
  const saved=await db.prepare('SELECT content FROM run_puzzles WHERE run_id=?').bind(started.body.runId).first();
  assert.equal(JSON.parse(saved.content).prompts.length,7);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM daily_archives').first()).n,0);
  assert.ok(errors.some(e=>e.includes('today archive persistence failed: injected archive write failure')));
  for(let round=0;round<7;round++){
   const answer=PRACTICE_BANK.find(p=>p.id===started.body.prompts[round].id).answers[0].answer;
   const scored=await app.call('/api/answer',{runId:started.body.runId,round,answer,confirm:true});
   assert.equal(scored.status,200);assert.equal(scored.body.state.results.length,round+1);
   if(round<6)assert.equal((await app.call('/api/next',{runId:started.body.runId})).status,200);
  }
  const completed=await app.call('/api/state?run='+started.body.runId);
  assert.equal(completed.body.completed,true);
  assert.equal((await app.call('/api/review?run='+started.body.runId)).status,200);
  assert.equal((await app.call('/api/review?run='+started.body.runId,undefined,{Cookie:'ok_player='+crypto.randomUUID()})).status,403);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM daily_archives').first()).n,0);
  app.env.DB=db;
  assert.equal((await app.call('/api/today')).status,200);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM daily_archives').first()).n,1);
  const restored=await app.call('/api/state?run='+started.body.runId);
  assert.deepEqual(restored.body.prompts,state.body.prompts);
  assert.deepEqual(restored.body.results,completed.body.results);
  assert.equal(restored.body.score,completed.body.score);
 }finally{console.error=originalError;db.close();}
});

test('review enforces ownership in the same database with a successful owner control',async()=>{
 const app=service();
 try{
  const {body:game}=await app.call('/api/start',{});const owner=app.cookie();
  assert.equal((await app.call('/api/review?run='+game.runId)).status,403);
  await app.env.DB.prepare('UPDATE runs SET completed=1 WHERE id=?').bind(game.runId).run();
  assert.equal((await app.call('/api/review?run='+game.runId)).status,200);
  for(const cookie of ['', 'ok_player='+crypto.randomUUID(), 'ok_player=invalid']){
   assert.equal((await app.call('/api/review?run='+game.runId,undefined,{Cookie:cookie})).status,403);
  }
  assert.equal((await app.call('/api/review?run='+game.runId,undefined,{Cookie:owner,'User-Agent':'Mobile'})).status,200);
 }finally{app.env.DB.close();}
});

test('New York reset follows DST rather than device midnight',()=>{
  assert.equal(etDate(Date.parse('2026-10-17T03:59:59Z')),'2026-10-16');
  assert.equal(etDate(Date.parse('2026-10-17T04:00:00Z')),'2026-10-17');
  assert.equal(new Date(resetAt('2026-10-17')).toISOString(),'2026-10-18T04:00:00.000Z');
  assert.equal(new Date(resetAt('2026-12-17')).toISOString(),'2026-12-18T05:00:00.000Z');
});
test('answer matching normalizes accents, uses known aliases and avoids short fuzzy guesses',()=>{
  assert.equal(normalize('São Tomé & Príncipe'),'saotomeandprincipe');
  assert.equal(matchAnswer('mashed',DEMO.prompts[0].answers).answer,'Mashed potatoes');
  assert.equal(matchAnswer('Yttrum',DEMO.prompts[3].answers).correction,true);
  assert.equal(matchAnswer('xyz',DEMO.prompts[3].answers),null);
  assert.equal(matchAnswer('zzzzzzzzzz',DEMO.prompts[0].answers),null);
});
test('reference import validates date, question identity and tier whitelist',()=>{
  const date='2026-10-17';const today={date,dayNumber:94,prompts:DEMO.prompts.map(({id,text})=>({id,text}))},reveal={date,prompts:structuredClone(DEMO.prompts)};
  assert.equal(validateReference(today,reveal,date).prompts.length,7);
  assert.throws(()=>validateReference(today,{...reveal,date:'2026-10-18'},date));
  reveal.prompts[0].text='Different question';assert.throws(()=>validateReference(today,reveal,date));
});
test('seven rounds are scored on server; retries cannot duplicate points; other browsers cannot read the run',async()=>{
  const s=service();let{body:game}=await s.call('/api/start',{});const id=game.runId;
  const first=PRACTICE_BANK.find(p=>p.id===game.prompts[0].id);
  const preview=await s.call('/api/answer',{runId:id,round:0,answer:'zzzzzzzzzz'});assert.equal(preview.body.rejected,true);
  const rejected=await s.call('/api/answer',{runId:id,round:0,answer:'zzzzzzzzzz'});assert.equal(rejected.body.rejected,true);
  for(let i=0;i<7;i++){
    const answer=PRACTICE_BANK.find(p=>p.id===game.prompts[i].id).answers.find(a=>a.tier==='krillion').answer;
    const result=await s.call('/api/answer',{runId:id,round:i,answer,confirm:true,score:99999});assert.equal(result.status,200);assert.equal(result.body.result.score,TIERS.krillion.score);game=result.body.state;
    const duplicate=await s.call('/api/answer',{runId:id,round:i,answer});assert.equal(duplicate.body.alreadyScored,true);assert.equal(duplicate.body.state.results.length,i+1);
    if(i<6){const n=await s.call('/api/next',{runId:id});assert.equal(n.body.round,i+1);}
  }
  assert.equal(game.score,700);assert.equal(game.completed,true);
  const same=await s.call('/api/start',{});assert.equal(same.body.runId,id);
  const review=await s.call('/api/review?run='+id);assert.equal(review.status,200);assert.equal(review.body.betterThan,null);assert.equal(review.body.population,0);
  const other=service();const missing=await other.call('/api/state?run='+id);assert.equal(missing.status,404);
  const csrf=await s.call('/api/start',{}, {Origin:'https://evil.example'});assert.equal(csrf.status,403);
  s.env.DB.close();other.env.DB.close();
});
test('review stays locked, pause is server-side and practice is separate',async()=>{
  const s=service();const{body:g}=await s.call('/api/start',{});
  assert.equal((await s.call('/api/review?run='+g.runId)).status,403);
  const paused=await s.call('/api/pause',{runId:g.runId,paused:true});assert.ok(paused.body.pausedAt);
  const resumed=await s.call('/api/pause',{runId:g.runId,paused:false});assert.equal(resumed.body.pausedAt,null);assert.ok(resumed.body.roundStart>=g.roundStart);
  const practice=await s.call('/api/start',{practice:true});assert.notEqual(practice.body.runId,g.runId);assert.equal(practice.body.mode,'practice');
  s.env.DB.close();
});
test('expired server windows cannot score late answers or be revived by pausing',async()=>{
  const s=service();const{body:g}=await s.call('/api/start',{});
  s.env.LOCAL_DEVELOPMENT='false';
  await s.env.DB.prepare('UPDATE runs SET round_start=? WHERE id=?').bind(Date.now()-30000,g.runId).run();
  const paused=await s.call('/api/pause',{runId:g.runId,paused:true});assert.equal(paused.body.pausedAt,null);
  const late=await s.call('/api/answer',{runId:g.runId,round:0,answer:'Pommes soufflées',confirm:true,timeout:true});
  assert.equal(late.body.result.score,0);assert.equal(late.body.state.round,1);s.env.DB.close();
});
test('four docs share product facts, full composes all three, config mutations propagate without private keys',()=>{
  const a=documents();assert.equal(Object.keys(a).length,4);
  for(const key of ['/llms.txt','/pricing.md','/models.md'])assert.ok(a['/llms-full.txt'].includes(a[key]));
  const changed=structuredClone(SITE);changed.price.amount=7;changed.price.label='Test pricing';changed.features.push('Isolated capability test');changed.secret='DO_NOT_LEAK';
  const b=documents(changed);assert.ok(b['/pricing.md'].includes('7 USD'));assert.ok(b['/models.md'].includes('Isolated capability test'));assert.ok(b['/llms-full.txt'].includes('Test pricing'));assert.ok(!JSON.stringify(b).includes('DO_NOT_LEAK'));
});
test('five AI destinations share one localized prompt, canonical docs and native link safety',()=>{
  for(const lang of SITE.languages){const links=aiLinks(lang);assert.equal(links.length,5);const q=links.map(a=>new URL(a.href).searchParams.get('q'));assert.equal(new Set(q).size,1);assert.ok(q[0].includes(SITE.origin+'/llms-full.txt'));assert.ok(q[0].includes(lang==='zh'?'用中文回答':'answer in English'));assert.equal(new URL(links.find(a=>a.name==='Google AI Mode').href).searchParams.get('udm'),'50');const html=homePage(lang);assert.ok(html.includes('id="play-now"'));assert.ok(!html.includes('github.com'));}
});
test('SSR homepage has a visible keyword heading, playable entry and a short guide-link structure',()=>{
  const html=homePage();assert.ok(html.includes('<h1>Krillion Unlimited</h1>'));assert.ok(!html.includes('id="guide"'));assert.ok(html.includes('href="/how-to-play/"'));assert.ok(html.includes('id="play-now"'));assert.ok(html.includes('https://krillion-unlimited.app/assets/og.png'));
  const text=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<[^>]+>/g,' '),words=text.match(/[A-Za-z]+(?:[’'-][A-Za-z]+)*/g),density=words.filter(w=>w.toLowerCase()==='krillion').length/words.length;
  assert.ok(words.length<1500);assert.equal((html.match(/<h1[ >]/g)||[]).length,1);assert.ok(!html.includes('googlebot'));
});
test('public docs GET and HEAD are readable UTF-8 and not SPA HTML',async()=>{
  const s=service();for(const path of Object.keys(documents()))for(const method of ['GET','HEAD']){const r=await worker.fetch(new Request('http://localhost:3051'+path,{method}),s.env,{});assert.equal(r.status,200);assert.match(r.headers.get('Content-Type'),/text\/plain; charset=utf-8/);const body=await r.text();if(method==='HEAD')assert.equal(body,'');else{assert.ok(body.startsWith('# '+SITE.name));assert.ok(!body.includes('<!doctype html>'));}}s.env.DB.close();
});


test('unlimited runs persist their unique prompts and hide answers', async()=>{
  const app=service();
  const a=await app.call('/api/start',{practice:true});
  const b=await app.call('/api/start',{practice:true});
  assert.equal(a.status,200);
  assert.equal(b.status,200);
  assert.notEqual(a.body.runId,b.body.runId);
  assert.equal(a.body.prompts.length,7);
  assert.equal(new Set(a.body.prompts.map(p=>p.id)).size,7);
  assert.ok(a.body.prompts.every(p=>!('answers' in p)));
  const restored=await app.call('/api/state?run='+a.body.runId);
  assert.deepEqual(restored.body.prompts,a.body.prompts);
  app.env.DB.close();
});

test('randomized practice scores and reviews the saved puzzle; boards exclude unfinished dives and keep one best per browser', async()=>{
  const app=service();
  const started=await app.call('/api/start',{practice:true});
  const id=started.body.runId;
  let game=started.body;
  assert.equal((await app.call('/api/leaderboard')).body.entries.length,0);
  for(let i=0;i<7;i++){
    const prompt=PRACTICE_BANK.find(p=>p.id===game.prompts[i].id);
    const answer=prompt.answers.find(a=>a.tier==='krillion').answer;
    const response=await app.call('/api/answer',{runId:id,round:i,answer,confirm:true});
    assert.equal(response.body.result.score,100);
    game=response.body.state;
    if(i<6)await app.call('/api/next',{runId:id});
  }
  assert.equal(game.score,700);
  const review=await app.call('/api/review?run='+id);
  assert.deepEqual(review.body.prompts.map(p=>p.id),game.prompts.map(p=>p.id));
  const daily=(await app.call('/api/leaderboard?period=daily')).body;
  assert.equal(daily.entries.length,1);
  assert.equal(daily.entries[0].depth,7000);
  assert.ok(!JSON.stringify(daily).includes(app.cookie().split('=')[1]));
  assert.equal((await app.call('/api/leaderboard?period=monthly')).status,400);
  assert.equal((await app.call('/api/leaderboard?period=weekly')).body.entries.length,1);
  const second=await app.call('/api/start',{practice:true});
  for(let i=0;i<7;i++){
    const p=PRACTICE_BANK.find(p=>p.id===second.body.prompts[i].id);
    await app.call('/api/answer',{runId:second.body.runId,round:i,answer:p.answers[0].answer,confirm:true});
    if(i<6)await app.call('/api/next',{runId:second.body.runId});
  }
  const after=(await app.call('/api/leaderboard')).body;
  assert.equal(after.entries.length,1);
  assert.equal(after.entries[0].score,700);
  app.env.DB.close();
});

test('daily starter puzzles are stable across isolates and vary with the date',()=>{
  const a=dailyPuzzle({date:'2026-11-01'}), b=dailyPuzzle({date:'2026-11-01'}), c=dailyPuzzle({date:'2026-11-02'});
  assert.deepEqual(a.prompts,b.prompts);
  assert.notDeepEqual(a.prompts.map(p=>p.id),c.prompts.map(p=>p.id));
});

test('ready dives do not expire before explicit next; daily puzzles remain pinned to the run',async()=>{
 const app=service();
 const {body:g}=await app.call('/api/start',{ready:true});
 assert.equal(g.roundStart,null);
 const before=await app.call('/api/answer',{runId:g.runId,round:0,answer:'Earth'});
 assert.equal(before.body.alreadyScored,true);
 assert.equal(before.body.state.results.length,0);
 const stored=await app.env.DB.prepare('SELECT content FROM run_puzzles WHERE run_id=?').bind(g.runId).first();
 assert.equal(JSON.parse(stored.content).prompts[0].text,g.prompts[0].text);
 await app.env.DB.prepare('UPDATE puzzles SET content=? WHERE date=?').bind(JSON.stringify({...DEMO,date:g.date}),g.date).run();
 const restored=await app.call('/api/state?run='+g.runId);
 assert.deepEqual(restored.body.prompts,g.prompts);
 const next=await app.call('/api/next',{runId:g.runId});
 assert.ok(next.body.roundStart>Date.now());
 app.env.DB.close();
});

test('sitemap covers dedicated canonical landing pages and redirects slash variants',async()=>{
 const app=service();
 const response=await worker.fetch(new Request('https://krillion-unlimited.app/sitemap.xml'),app.env,{});
 const xml=await response.text();
 assert.equal(sitemapPaths.length,28);
 assert.ok(sitemapPaths.includes('/answer-matching-guide/'));
 assert.ok(sitemapPaths.includes('/krillion-endless/'));
 assert.ok(sitemapPaths.includes('/blog/'));
 assert.ok(sitemapPaths.includes('/blog/rare-answer-trivia-strategy/'));
 assert.equal(new Set(sitemapPaths).size,28);
 for(const path of sitemapPaths)assert.ok(xml.includes(`<loc>https://krillion-unlimited.app${path}</loc>`));
 const redirect=await worker.fetch(new Request('https://krillion-unlimited.app/how-to-play'),app.env,{});
 assert.equal(redirect.status,301);
 assert.equal(redirect.headers.get('Location'),'https://krillion-unlimited.app/how-to-play/');
 app.env.DB.close();
});

test('today answer HTML uses this service daily puzzle without altering locked run review',async()=>{
 const app=service();
 const today=(await app.call('/api/today')).body;
 const response=await worker.fetch(new Request('http://localhost:3051/answers/today/'),app.env,{});
 const html=await response.text();
 assert.equal(response.status,200);
 assert.equal(response.headers.get('Cache-Control'),'no-store');
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
 assert.ok(html.includes(today.date));
 for(const prompt of today.prompts)assert.ok(html.includes(prompt.text));
 const head=await worker.fetch(new Request('http://localhost:3051/answers/today/',{method:'HEAD'}),app.env,{});
 assert.equal(await head.text(),'');
 const started=(await app.call('/api/start',{ready:true})).body;
 assert.equal((await app.call('/api/review?run='+started.runId)).status,403);
 app.env.DB.close();
});

test('homepage SSR contains actual seven daily prompts, categories, all tiers and matching FAQ schema',async()=>{
 const app=service();const today=(await app.call('/api/today')).body;
 const r=await worker.fetch(new Request('https://krillion-unlimited.app/'),app.env,{});const html=await r.text();
 assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');
 assert.ok(!html.includes('Loading your first question'));
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
 for(const q of today.prompts)assert.ok(html.includes(q.text));
 assert.equal((html.match(/class="prompt-category"/g)||[]).length,7);
 for(const tier of Object.values(TIERS))assert.ok(html.includes(tier.name));
 const schema=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
 assert.ok(schema.some(s=>s['@type']==='VideoGame'&&s.url==='https://krillion-unlimited.app/'));
 assert.ok(schema.some(s=>s['@type']==='BreadcrumbList'));
 const faq=schema.find(s=>s['@type']==='FAQPage');assert.equal(faq.mainEntity.length,6);
 for(const q of faq.mainEntity){assert.ok(html.includes(q.name));assert.ok(html.includes(q.acceptedAnswer.text));}
 assert.equal((html.match(/<details open class="home-faq">/g)||[]).length,6);
 app.env.DB.close();
});

test('sitemap converges to featured deep prompt guides under 100 URLs, compresses boilerplate and excludes dated archives',async()=>{
 const app=service();
 try{
  const {promptPages,indexablePromptPages,promptContent}=await import('../src/prompt-pages.mjs');
  const {categoryContent,categories}=await import('../src/site-content.mjs');
  assert.ok(indexablePromptPages.length>=35&&indexablePromptPages.length<=45);
  for(const rescued of ['sports-expanded-04','sports-expanded-06','sports-expanded-12']){
   const found=indexablePromptPages.find(p=>p.prompt.id===rescued);
   assert.ok(found,rescued+' must be indexable in sitemap');
   assert.equal(found.modified,'2026-11-23');
  }
  for(const thickened of ['geography-expanded-11','geography-expanded-07','language-expanded-04','sports-expanded-07','games-expanded-08','practice-9']){
   const found=indexablePromptPages.find(p=>p.prompt.id===thickened);
   assert.ok(found,thickened+' must be thickened and in sitemap');
   assert.equal(found.modified,'2026-11-27');
  }
  assert.equal(indexablePromptPages.find(p=>p.prompt.id==='practice-17').modified,'2026-11-18');
  assert.equal(indexablePromptPages.find(p=>p.prompt.id==='practice-2').modified,'2026-11-20');
  const sitemapRes=await worker.fetch(new Request('https://krillion-unlimited.app/sitemap.xml'),app.env,{});
  const xml=await sitemapRes.text();
  const sitemapUrls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
  assert.ok(sitemapUrls.length<100,`sitemap has ${sitemapUrls.length} URLs, expected < 100`);
  const editorialUrls=sitemapUrls.filter(p=>p==='/'||p.startsWith('/blog/')||['/answer-matching-guide/','/how-to-play/','/krillion-game/','/krillion-endless/','/about/','/terms/','/contact/','/disclaimer/','/privacy/'].includes(p));
  assert.ok(editorialUrls.length/sitemapUrls.length>=0.2,`editorial share ${(editorialUrls.length/sitemapUrls.length*100).toFixed(1)}% < 20%`);
  assert.ok(!sitemapUrls.some(p=>/^\/answers\/\d{4}-\d{2}-\d{2}\/$/.test(p)),'dated archives must not be in sitemap');
  for(const page of indexablePromptPages){
   assert.ok(xml.includes(`<loc>https://krillion-unlimited.app${page.path}</loc>`),page.path+' missing from sitemap');
  }
  // Sample 10 featured prompt pages across categories: verbatim identical lines < 300 chars and unique text >= 800 chars.
  const sample10=['geography-expanded-11','geography-expanded-07','language-expanded-04','sports-expanded-04','practice-3','practice-11','sports-expanded-08','practice-6','music-expanded-12','games-expanded-08']
   .map(id=>indexablePromptPages.find(p=>p.prompt.id===id));
  const splitBlocks=html=>html.replace(/<[^>]+>/g,'\n').split('\n').map(s=>s.trim()).filter(Boolean);
  const blockLists=sample10.map(p=>({id:p.prompt.id,blocks:splitBlocks(promptContent(p.prompt))}));
  const freq=new Map();
  for(const item of blockLists)for(const b of new Set(item.blocks))freq.set(b,(freq.get(b)||0)+1);
  const sharedBlocks=[...freq.entries()].filter(([,c])=>c>=2).map(([b])=>b);
  const sharedChars=sharedBlocks.reduce((n,b)=>n+b.length,0);
  assert.ok(sharedChars<300,`10-page shared verbatim blocks too large: ${sharedChars} chars (${sharedBlocks.join(' | ')})`);
  const sharedSet=new Set(sharedBlocks);
  for(const item of blockLists){
   const uniqueChars=item.blocks.filter(b=>!sharedSet.has(b)).join(' ').length;
   assert.ok(uniqueChars>=800,`${item.id} unique body too short: ${uniqueChars} chars`);
  }
  const nonSitemap=promptPages.filter(p=>!p.inSitemap);
  assert.ok(nonSitemap.length>=60,'expected non-sitemap prompt pages to be omitted from sitemap');
  for(const page of nonSitemap){
   assert.equal(page.noindex,true,page.path+' must be marked noindex');
   assert.ok(!xml.includes(`<loc>https://krillion-unlimited.app${page.path}</loc>`),page.path+' should not be in sitemap');
  }
  const thin=nonSitemap[0];
  const thinRes=await worker.fetch(new Request('https://krillion-unlimited.app'+thin.path),app.env,{});
  assert.equal(thinRes.status,200);
  const thinHtml=await thinRes.text();
  assert.ok(thinHtml.includes('<meta name="robots" content="noindex, follow">'),'non-sitemap prompt page must include noindex, follow');
  assert.ok(!thinHtml.includes('adsbygoogle.js'),'unthickened prompt page should not load adsbygoogle.js');
  const featuredRes=await worker.fetch(new Request('https://krillion-unlimited.app'+indexablePromptPages[0].path),app.env,{});
  assert.equal(featuredRes.status,200);
  const featuredHtml=await featuredRes.text();
  assert.ok(!featuredHtml.includes('noindex'),'sitemap prompt page must remain indexable');
  for(const c of categories){
   const catWords=categoryContent(c.slug).replace(/<[^>]+>/g,' ').trim().split(/\s+/).length;
   assert.ok(catWords>=450,`category ${c.slug} only has ${catWords} words`);
  }
  for(const page of promptPages)assert.ok(page.title.length<=60,`prompt title too long (${page.title.length}): ${page.title}`);
  const notFound=await worker.fetch(new Request('https://krillion-unlimited.app/non-existent-test-page/'),app.env,{});
  assert.equal(notFound.status,404);
  const notFoundHtml=await notFound.text();
  assert.ok(notFoundHtml.includes('Page not found'));
  assert.ok(notFoundHtml.includes('noindex, nofollow'));
  assert.ok(!notFoundHtml.includes('adsbygoogle.js'));
 }finally{app.env.DB.close();}
});

test('prompt detail pages use bank scope and real completed-run aggregates',async()=>{
 const app=service();const prompt=PRACTICE_BANK[0];
 const path='/prompts/'+prompt.text.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'/';
 const empty=await worker.fetch(new Request('https://krillion-unlimited.app'+path),app.env,{});
 assert.equal(empty.status,200);assert.ok(!(await empty.text()).includes('Observed browser choices'));
 const run=(await app.call('/api/start',{practice:true,ready:true})).body;
 const snapshot={date:run.date,prompts:Array.from({length:7},()=>prompt)};
 await app.env.DB.prepare('UPDATE run_puzzles SET content=? WHERE run_id=?').bind(JSON.stringify(snapshot),run.runId).run();
 for(let i=0;i<7;i++){await app.call('/api/next',{runId:run.runId});await app.call('/api/answer',{runId:run.runId,round:i,answer:prompt.answers[0].answer,confirm:true});}
 const populated=await worker.fetch(new Request('https://krillion-unlimited.app'+path),app.env,{});const html=await populated.text();
 assert.ok(!html.includes('Observed browser choices'));
 assert.ok(!html.includes('7 browser choices'));
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
 app.env.DB.close();
});

test('category collections include real music language and games prompts',async()=>{
 const {categories,categoryContent}=await import('../src/site-content.mjs');
 assert.equal(categories.length,8);
 for(const slug of ['music','language','games','more']){
   const c=categories.find(c=>c.slug===slug);assert.ok(c.ids.length);
   const html=categoryContent(slug);
   for(const id of c.ids)assert.ok(html.includes(PRACTICE_BANK.find(p=>p.id===id).text));
 }
});

test('three day rollover preserves dated snapshots, self canonicals and archive discovery',async(t)=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-11-01T05:01:00Z')});
 const app=service();const saved=[];
 try{
  for(const stamp of ['2026-11-01T05:01:00Z','2026-11-02T05:01:00Z','2026-11-03T05:01:00Z']){
   t.mock.timers.setTime(Date.parse(stamp));
   const pending=[];await worker.scheduled({},app.env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);
   const today=(await app.call('/api/today')).body;
   const date=today.date;
   const res=await worker.fetch(new Request('https://krillion-unlimited.app/answers/'+date+'/'),app.env,{});const html=await res.text();
   assert.equal(res.status,200);assert.ok(html.includes('rel="canonical" href="https://krillion-unlimited.app/answers/'+date+'/"'));
   assert.ok(html.includes('<meta name="robots" content="noindex, follow">'),'dated archive must have noindex');
   assert.ok(!html.includes('adsbygoogle.js'),'noindex dated archive should not load adsbygoogle.js');
   for(const p of today.prompts)assert.ok(html.includes(p.text));
   saved.push({date,html,prompts:today.prompts});
  }
  const index=await worker.fetch(new Request('https://krillion-unlimited.app/answers/'),app.env,{});const text=await index.text();
  const map=await worker.fetch(new Request('https://krillion-unlimited.app/sitemap.xml'),app.env,{});const xml=await map.text();
  for(const entry of saved){assert.ok(text.includes('/answers/'+entry.date+'/'));assert.ok(!xml.includes('/answers/'+entry.date+'/'),'dated archive must be omitted from sitemap');}
  await app.env.DB.prepare('UPDATE puzzles SET content=? WHERE date=?').bind(JSON.stringify({...DEMO,date:saved[0].date}),saved[0].date).run();
  const old=await worker.fetch(new Request('https://krillion-unlimited.app/answers/'+saved[0].date+'/'),app.env,{});const oldHtml=await old.text();
  for(const p of saved[0].prompts)assert.ok(oldHtml.includes(p.text));
  const hub=await worker.fetch(new Request('https://krillion-unlimited.app/answers/today/'),app.env,{});assert.ok((await hub.text()).includes('/answers/2026-11-03/'));
  for(const date of ['2026-11-04','2026-02-30','2026-10-01','not-a-date'])assert.equal((await worker.fetch(new Request('https://krillion-unlimited.app/answers/'+date+'/'),app.env,{})).status,404);
  const redirect=await worker.fetch(new Request('https://krillion-unlimited.app/answers/2026-11-01'),app.env,{});assert.equal(redirect.status,301);
  const head=await worker.fetch(new Request('https://krillion-unlimited.app/answers/2026-11-01/',{method:'HEAD'}),app.env,{});assert.equal(await head.text(),'');
 }finally{app.env.DB.close();t.mock.timers.reset()}
});

test('bank has unique prompts and core categories have ten entries with a three-prompt Calendar',async()=>{
 const {categories}=await import('../src/site-content.mjs');
 const {promptPages}=await import('../src/prompt-pages.mjs');
 assert.ok(PRACTICE_BANK.length>=100);
 assert.equal(new Set(PRACTICE_BANK.map(p=>p.id)).size,PRACTICE_BANK.length);
 assert.equal(new Set(PRACTICE_BANK.map(p=>normalize(p.text))).size,PRACTICE_BANK.length);
 assert.equal(new Set(promptPages.map(p=>p.path)).size,PRACTICE_BANK.length);
 for(const c of categories){assert.ok(c.ids.length>=(c.slug==='calendar'?3:c.slug==='more'?6:10),c.slug);for(const id of c.ids)assert.ok(PRACTICE_BANK.some(p=>p.id===id));}
 for(const p of PRACTICE_BANK){
  assert.ok(p.answers.length>=2,p.id);assert.ok(p.answers.some(a=>a.tier==='krillion'),p.id);
  const seen=new Map();
  for(const answer of p.answers){assert.ok(TIERS[answer.tier]);for(const raw of [answer.answer,...answer.aliases||[]]){
   const key=normalize(raw);assert.ok(key);assert.ok(!seen.has(key)||seen.get(key)===answer.answer,p.id+' alias collision');seen.set(key,answer.answer);
   assert.equal(matchAnswer(raw,p.answers)?.answer,answer.answer,p.id+' / '+raw);
  }}
 }
 const pitch=PRACTICE_BANK.find(p=>p.id==='music-expanded-16');
 assert.equal(matchAnswer('C#',pitch.answers).answer,'C sharp');
 assert.equal(matchAnswer('C',pitch.answers).answer,'C');
});

test('about/privacy use slash canonical policy and sitemap lastmod reflects daily versus editorial changes',async()=>{
 const app=service();
 for(const slug of ['about','privacy','terms','contact','disclaimer']){
  const r=await worker.fetch(new Request('https://krillion-unlimited.app/'+slug),app.env,{});
  assert.equal(r.status,301);assert.equal(r.headers.get('Location'),'https://krillion-unlimited.app/'+slug+'/');
  assert.ok(sitemapPaths.includes('/'+slug+'/'));assert.ok(!sitemapPaths.includes('/'+slug));
 }
 const date=etDate();const response=await worker.fetch(new Request('https://krillion-unlimited.app/sitemap.xml'),app.env,{});const xml=await response.text();
 const entries=[...xml.matchAll(/<url>(.*?)<\/url>/g)].map(m=>m[1]);
 for(const entry of entries){assert.equal((entry.match(/<lastmod>/g)||[]).length,1);const value=entry.match(/<lastmod>(.*?)<\/lastmod>/)[1];assert.ok(Number.isFinite(Date.parse(value)));}
 for(const path of ['/','/answers/','/answers/today/'])assert.ok(xml.includes('<loc>https://krillion-unlimited.app'+path+'</loc><lastmod>'+date+'</lastmod>'));
 assert.ok(!xml.includes('<loc>https://krillion-unlimited.app/answers/'+date+'/</loc>'));
 const {lastModified,PAGE_DATES}=await import('../src/content-updates.mjs');assert.equal(lastModified('/about/','2026-11-09',[]),'2026-11-10');
 assert.equal(lastModified('/categories/','2026-11-02',[]),PAGE_DATES['/categories/']);
 assert.equal(lastModified('/prompts/','2026-11-02',[]),PAGE_DATES['/prompts/']);
 assert.notEqual(lastModified('/how-to-play/','2026-11-02',[]),'2026-11-02');
 const {indexablePromptPages}=await import('../src/prompt-pages.mjs');
 for(const sample of indexablePromptPages.slice(0,5)){
  assert.equal(lastModified(sample.path,date,indexablePromptPages,new Map([[sample.prompt.id,date+'T12:00:00Z']])),sample.modified,'prompt lastmod must stay on editorial date');
  assert.ok(xml.includes(`<loc>https://krillion-unlimited.app${sample.path}</loc><lastmod>${sample.modified}</lastmod>`),sample.path+' sitemap lastmod must match editorial date');
 }
 app.env.DB.close();
});

test('today FAQ schema exactly matches six visible expanded answers and retains the dated hub',async()=>{
 const app=service();const response=await worker.fetch(new Request('https://krillion-unlimited.app/answers/today/'),app.env,{});const html=await response.text();
 const schema=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));const faq=schema.find(s=>s['@type']==='FAQPage');
 assert.equal(faq.mainEntity.length,6);assert.equal((html.match(/<details open class="home-faq">/g)||[]).length,6);
 for(const item of faq.mainEntity){assert.ok(html.includes(item.name));assert.ok(html.includes(item.acceptedAnswer.text));}
 assert.ok(html.includes('/answers/'+etDate()+'/'));
 assert.ok(html.replace(/<[^>]*>/g,' ').length>1500);
 app.env.DB.close();
});

test('observed rarity waits for 100 independent choices, gives tied frequencies equal tiers and handles rare answers',async()=>{
 const {observedPrompt}=await import('../src/rarity.mjs');
 const p=PRACTICE_BANK.find(p=>p.id==='practice-7');
 const row=(answer,count)=>({promptId:p.id,promptText:p.text,answer,count});
 assert.equal(observedPrompt(p,[row('Monday',99)]).rarity.method,'editorial');
 const equal=observedPrompt(p,p.answers.map(a=>row(a.answer,20)));
 assert.equal(equal.rarity.method,'observed');assert.equal(new Set(equal.answers.map(a=>a.tier)).size,1);
 const uneven=observedPrompt(p,[row('Monday',1000),row('Sunday',1)]);
 assert.equal(uneven.answers.find(a=>a.answer==='Monday').tier,'plankton');
 assert.equal(uneven.answers.find(a=>a.answer==='Sunday').tier,'krillion');
 assert.ok(uneven.answers.every(a=>TIERS[a.tier]));
 assert.equal(p.answers.find(a=>a.answer==='Sunday').tier,'krillion'); // source is unmodified
});

test('observation query counts each browser only once, excludes abandoned runs and does not rescore snapshots',async()=>{
 const {loadObservations,scoreFromObservations}=await import('../src/rarity.mjs');
 const app=service();const p=PRACTICE_BANK[0];let firstId;
 for(let k=0;k<2;k++){
  const run=(await app.call('/api/start',{practice:true,ready:true})).body;if(k===0)firstId=run.runId;
  await app.env.DB.prepare('UPDATE run_puzzles SET content=? WHERE run_id=?').bind(JSON.stringify({date:run.date,prompts:Array.from({length:7},()=>p)}),run.runId).run();
  for(let i=0;i<7;i++){await app.call('/api/next',{runId:run.runId});await app.call('/api/answer',{runId:run.runId,round:i,answer:p.answers[0].answer,confirm:true});}
 }
 const rows=await loadObservations(app.env);assert.equal(rows.filter(r=>r.promptId===p.id).reduce((n,r)=>n+r.count,0),1);
 const before=(await app.env.DB.prepare('SELECT content FROM run_puzzles WHERE run_id=?').bind(firstId).first()).content;
 await scoreFromObservations(app.env,{prompts:[p]});
 assert.equal((await app.env.DB.prepare('SELECT content FROM run_puzzles WHERE run_id=?').bind(firstId).first()).content,before);
 app.env.DB.close();
});

test('sufficient recorded browser choices actually feed snapshot scoring without altering archived daily tiers',async()=>{
 const {scoreFromObservations}=await import('../src/rarity.mjs');const app=service();const p=PRACTICE_BANK.find(p=>p.id==='practice-7');
 for(let i=0;i<100;i++){
  const id=crypto.randomUUID(),player=crypto.randomUUID();
  await app.env.DB.prepare('INSERT INTO runs(id,player,date,mode,round_start,created_at) VALUES(?,?,?,?,?,?)').bind(id,player,etDate(),'practice',null,Date.now()).run();
  await app.env.DB.prepare('INSERT INTO run_puzzles(run_id,content) VALUES(?,?)').bind(id,JSON.stringify({prompts:Array.from({length:7},()=>p)})).run();
  for(let round=0;round<7;round++)await app.env.DB.prepare('INSERT INTO answers(run_id,round,raw_answer,answer,tier,score,created_at) VALUES(?,?,?,?,?,?,?)').bind(id,round,'Sunday','Sunday','krillion',100,Date.now()).run();
  await app.env.DB.prepare('UPDATE runs SET completed=1 WHERE id=?').bind(id).run();
 }
 const scored=await scoreFromObservations(app.env,{prompts:[p]});assert.equal(scored.prompts[0].rarity.sampleSize,100);assert.equal(scored.prompts[0].answers.find(a=>a.answer==='Sunday').tier,'plankton');
 assert.equal(p.answers.find(a=>a.answer==='Sunday').tier,'krillion');
 app.env.DB.close();
});

test('every published prompt has category, sibling and prompts-index inbound paths',async()=>{
 const {categories}=await import('../src/site-content.mjs');
 const {promptPages,promptContent,promptIndex,siblingPrompts,categoryRecord,promptSlug}=await import('../src/prompt-pages.mjs');
 const indexHtml=promptIndex();
 const inbound=new Map(promptPages.map(p=>[p.prompt.id,new Set()]));
 for(const page of promptPages){
  assert.ok(indexHtml.includes(page.path),page.path+' missing from /prompts/');
  inbound.get(page.prompt.id).add('prompts-index');
  const category=categoryRecord(page.prompt);
  assert.ok(category,page.prompt.id+' missing category page');
  const siblings=siblingPrompts(page.prompt,2);
  assert.ok(siblings.length>=2,page.prompt.id+' needs ≥2 siblings');
  const html=promptContent(page.prompt);
  assert.ok(html.includes(`/categories/${category.slug}/`),page.prompt.id+' missing category link');
  for(const sib of siblings){
   assert.ok(html.includes(`/prompts/${promptSlug(sib)}/`),page.prompt.id+' missing sibling '+sib.id);
   inbound.get(sib.id).add(page.prompt.id);
  }
 }
 for(const c of categories){
  const {categoryContent}=await import('../src/site-content.mjs');
  const html=categoryContent(c.slug);
  for(const id of c.ids){
   const page=promptPages.find(p=>p.prompt.id===id);
   assert.ok(page,id+' not published');
   assert.ok(html.includes(page.path),page.path+' missing from /categories/'+c.slug+'/');
   inbound.get(id).add('category:'+c.slug);
  }
 }
 for(const page of promptPages){
  const sources=inbound.get(page.prompt.id);
  assert.ok(sources.has('prompts-index'));
  assert.ok([...sources].some(s=>s.startsWith('category:')));
  assert.ok([...sources].filter(s=>!s.startsWith('category:')&&s!=='prompts-index').length>=2,page.prompt.id+' inbound='+[...sources]);
  assert.ok(sources.size>=3,page.prompt.id+' sources='+[...sources]);
 }
});


test('production caches keep observation and sitemap aggregates across source-table deletes',async()=>{
 const {loadObservations,refreshObservationCache}=await import('../src/rarity.mjs');
 const {refreshSitemapPromptMtimes}=await import('../src/worker.mjs');
 const app=service();
 app.env.LOCAL_DEVELOPMENT='false';
 const p=PRACTICE_BANK[0];
 const id=crypto.randomUUID(),player=crypto.randomUUID();
 await app.env.DB.prepare('INSERT INTO runs(id,player,date,mode,round_start,created_at,completed) VALUES(?,?,?,?,?,?,?)').bind(id,player,etDate(),'practice',null,Date.now(),1).run();
 await app.env.DB.prepare('INSERT INTO run_puzzles(run_id,content) VALUES(?,?)').bind(id,JSON.stringify({prompts:Array.from({length:7},()=>p)})).run();
 await app.env.DB.prepare('INSERT INTO answers(run_id,round,raw_answer,answer,tier,score,created_at) VALUES(?,?,?,?,?,?,?)').bind(id,0,p.answers[0].answer,p.answers[0].answer,p.answers[0].tier,TIERS[p.answers[0].tier].score,Date.now()).run();
 await refreshObservationCache(app.env);
 await refreshSitemapPromptMtimes(app.env);
 const first=await loadObservations(app.env);
 assert.equal(first.filter(r=>r.promptId===p.id).reduce((n,r)=>n+Number(r.count),0),1);
 const sitemap=await worker.fetch(new Request('https://krillion-unlimited.app/sitemap.xml'),app.env,{});
 assert.equal(sitemap.status,200);
 const xml=await sitemap.text();
 assert.ok(xml.includes('<urlset'));
 await app.env.DB.prepare('DELETE FROM answers').bind().run();
 await app.env.DB.prepare('DELETE FROM run_puzzles').bind().run();
 await app.env.DB.prepare('DELETE FROM runs').bind().run();
 await app.env.DB.prepare('DELETE FROM prompt_observations').bind().run();
 await app.env.DB.prepare('DELETE FROM prompt_mtimes').bind().run();
 const cached=await loadObservations(app.env);
 assert.equal(cached.filter(r=>r.promptId===p.id).reduce((n,r)=>n+Number(r.count),0),1);
 const cachedMap=await worker.fetch(new Request('https://krillion-unlimited.app/sitemap.xml'),app.env,{});
 assert.equal(cachedMap.status,200);
 assert.equal(await cachedMap.text(),xml);
 const dev=service();
 const empty=await loadObservations(dev.env);
 assert.equal(empty.length,0);
 dev.env.DB.close();
 app.env.DB.close();
});

test('completed dives materialize observations so later loads skip JSON table scans',async()=>{
 const {loadObservations}=await import('../src/rarity.mjs');
 const app=service();
 const started=await app.call('/api/start',{practice:true,ready:true});
 const prompt=PRACTICE_BANK.find(p=>p.id===started.body.prompts[0].id);
 await app.env.DB.prepare('UPDATE run_puzzles SET content=? WHERE run_id=?').bind(JSON.stringify({date:started.body.date,prompts:Array.from({length:7},()=>prompt)}),started.body.runId).run();
 for(let i=0;i<7;i++){
  await app.call('/api/next',{runId:started.body.runId});
  await app.call('/api/answer',{runId:started.body.runId,round:i,answer:prompt.answers[0].answer,confirm:true});
 }
 const player=(await app.env.DB.prepare('SELECT player FROM runs WHERE id=?').bind(started.body.runId).first()).player;
 const stored=await app.env.DB.prepare('SELECT COUNT(*) AS n FROM prompt_observations WHERE player=? AND prompt_id=?').bind(player,prompt.id).first();
 assert.equal(stored.n,1);
 app.env.LOCAL_DEVELOPMENT='false';
 const db=app.env.DB;let scans=0;
 app.env.DB={...db,prepare(sql){if(/json_each|WITH candidates/i.test(sql))scans++;return db.prepare(sql);}};
 const rows=await loadObservations(app.env);
 assert.equal(rows.filter(r=>r.promptId===prompt.id).reduce((n,r)=>n+Number(r.count),0),1);
 await loadObservations(app.env);
 const sitemap=await worker.fetch(new Request('http://localhost:3051/sitemap.xml'),app.env,{});
 assert.equal(sitemap.status,200);
 assert.equal(scans,0);
 app.env.DB=db;db.close();
});

test('saved answer editions survive total D1 outage without fabricating missing history',async()=>{
 const {mirrorSavedArchives}=await import('../src/archive-store.mjs');
 const app=service();const date=etDate();
 const puzzle={...dailyPuzzle({...DEMO,date}),date};
 await app.env.DB.prepare('INSERT INTO daily_archives(date,content) VALUES(?,?)').bind(date,JSON.stringify(puzzle)).run();
 await mirrorSavedArchives(app.env);
 const database=app.env.DB;let queries=0;
 app.env.DB={prepare(){queries++;throw new Error('D1 daily read limit exceeded');}};
 try{
  for(const path of ['/answers/','/answers/today/','/answers/'+date+'/','/sitemap.xml']){
   const response=await worker.fetch(new Request('https://krillion-unlimited.app'+path),app.env,{});
   assert.equal(response.status,200,path);const html=await response.text();
   if(path==='/sitemap.xml')assert.ok(!html.includes('/answers/'+date+'/'),path);
   else assert.ok(html.includes('/answers/'+date+'/'),path);
   if(path==='/answers/'+date+'/'){
    assert.equal((html.match(/class="daily-prompt"/g)||[]).length,7);
    for(const p of puzzle.prompts)for(const a of p.answers)assert.ok(html.includes(a.answer.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')));
   }
  }
  // Sitemap aggregates can attempt D1 once; archive reads themselves cannot.
  const before=queries;
  for(const path of ['/answers/2026-02-30/','/answers/2020-01-01/'])assert.equal((await worker.fetch(new Request('https://krillion-unlimited.app'+path),app.env,{})).status,404);
  assert.equal(queries,before);
  const head=await worker.fetch(new Request('https://krillion-unlimited.app/answers/'+date+'/',{method:'HEAD'}),app.env,{});
  assert.equal(head.status,200);assert.equal(await head.text(),'');
 }finally{database.close();}
});

test('cron archives today even when statistics refresh fails',async()=>{
 const app=service();const database=app.env.DB;
 app.env.DB={...database,prepare(sql){if(sql.includes('WITH candidates')||sql.includes('MAX(a.created_at)'))throw new Error('statistics unavailable');return database.prepare(sql);}};
 const pending=[];await worker.scheduled({},app.env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);
 const {readArchiveMirror}=await import('../src/archive-store.mjs');
 assert.ok((await readArchiveMirror(app.env))[etDate()]);database.close();
});


test('published matching examples remain consistent with configured aliases',()=>{
 const utilities=PRACTICE_BANK.find(p=>p.id==='games-expanded-10').answers;
 assert.equal(matchAnswer('electric',utilities)?.answer,'Electric Company');
 assert.equal(matchAnswer('Water Works',utilities)?.answer,'Water Works');
 assert.equal(matchAnswer('water',utilities),null);
 const directions=PRACTICE_BANK.find(p=>p.id==='practice-17').answers;
 for(const abbreviation of ['N','S','E','W'])assert.equal(matchAnswer(abbreviation,directions),null);
 for(const answer of directions)assert.equal(matchAnswer(answer.answer,directions)?.answer,answer.answer);
});

test('analytics config, cover mode picker, top prompt CTA and legal AdSense isolation work consistently',async()=>{
 const app=service();
 app.env.GA4_ID='G-TEST12345';
 app.env.CLARITY_ID='claritytest';
 try{
  const homeRes=await worker.fetch(new Request('https://krillion-unlimited.app/'),app.env,{});
  const homeHtml=await homeRes.text();
  assert.ok(homeHtml.includes('id="runtime-config"'),'homepage must include runtime-config');
  assert.ok(homeHtml.includes('G-TEST12345')&&homeHtml.includes('claritytest'),'runtime-config must pass GA4 and Clarity IDs');
  assert.ok(homeHtml.includes('data-cover-mode="daily"')&&homeHtml.includes('data-cover-mode="unlimited"'),'homepage cover must offer mode switch');
  assert.ok(homeHtml.includes('<a href="/" class="brand">'),'homepage brand link must point to /');
  assert.ok(homeHtml.includes('<title>Krillion Unlimited — Free Trivia, No Daily Limit</title>'),'homepage title must stay unchanged');
  const promptRes=await worker.fetch(new Request('https://krillion-unlimited.app/prompts/name-a-position-in-the-standard-baseball-defensive-lineup/'),app.env,{});
  const promptHtml=await promptRes.text();
  assert.ok(promptHtml.includes('content-play-top'),'prompt page must include top Play CTA');
  assert.ok(promptHtml.includes('/analytics.mjs'),'prompt page must include analytics module');
  const fakeStatic='<!doctype html><html><head><meta name="google-adsense-account" content="ca-pub-9075788664903083"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9075788664903083" crossorigin="anonymous"></script></head><body><h1>Legal</h1></body></html>';
  app.env.ASSETS={fetch:async()=>new Response(fakeStatic,{status:200,headers:{'Content-Type':'text/html; charset=utf-8'}})};
  for(const legalPath of ['/terms/','/contact/','/disclaimer/','/privacy/']){
   const r=await worker.fetch(new Request('https://krillion-unlimited.app'+legalPath),app.env,{});
   const html=await r.text();
   assert.equal(r.status,200,legalPath);
   assert.ok(!html.includes('adsbygoogle.js'),legalPath+' must not load AdSense');
   assert.ok(!html.includes('google-adsense-account'),legalPath+' must not include AdSense meta');
   assert.ok(html.includes('/analytics.mjs')&&html.includes('G-TEST12345'),legalPath+' must include analytics bootstrap');
  }
  const endlessRes=await worker.fetch(new Request('https://krillion-unlimited.app/krillion-endless/'),app.env,{});
  const endlessHtml=await endlessRes.text();
  assert.ok(endlessHtml.includes('adsbygoogle.js'),'content page must keep AdSense');
  assert.ok(endlessHtml.includes('/analytics.mjs'),'content page must include analytics bootstrap');
 }finally{app.env.DB.close();}
});

test('CTA tags cover dynamic hubs, archive 404 returns HTML, HSTS applies only on HTTPS and Tier-1 guides meet depth target',async()=>{
 const app=service();
 try{
  const {indexablePromptPages,renderPromptPage}=await import('../src/prompt-pages.mjs');
  const {categoryContent}=await import('../src/site-content.mjs');
  const homeHttps=await worker.fetch(new Request('https://krillion-unlimited.app/'),app.env,{});
  assert.equal(homeHttps.headers.get('Strict-Transport-Security'),'max-age=31536000; includeSubDomains');
  const homeHtml=await homeHttps.text();
  assert.ok(homeHtml.includes('data-cta="home-daily"'));
  const homeHttp=await worker.fetch(new Request('http://localhost:3051/'),app.env,{});
  assert.equal(homeHttp.headers.get('Strict-Transport-Security'),null);
  const wwwRes=await worker.fetch(new Request('https://www.krillion-unlimited.app/'),app.env,{});
  assert.equal(wwwRes.status,301);
  assert.equal(wwwRes.headers.get('Strict-Transport-Security'),'max-age=31536000; includeSubDomains');
  const todayRes=await worker.fetch(new Request('https://krillion-unlimited.app/answers/today/'),app.env,{});
  const todayHtml=await todayRes.text();
  assert.ok(todayHtml.includes('data-cta="answers-today-open"'));
  assert.ok(todayHtml.includes('data-cta="answers-today-daily"'));
  const archiveRes=await worker.fetch(new Request('https://krillion-unlimited.app/answers/'+etDate()+'/'),app.env,{});
  const archiveHtml=await archiveRes.text();
  assert.ok(archiveHtml.includes('data-cta="archive-daily"'));
  assert.ok(categoryContent('sports').includes('data-cta="category-bottom"'));
  const pHtml=renderPromptPage(indexablePromptPages[0],null,app.env);
  assert.ok(pHtml.includes('data-cta="prompt-top"')&&pHtml.includes('data-cta="prompt-bottom"'));
  for(const bad of ['/answers/2099-01-01/','/answers/2020-01-01/','/answers/not-a-date/']){
   const r=await worker.fetch(new Request('https://krillion-unlimited.app'+bad),app.env,{});
   assert.equal(r.status,404,bad);
   assert.ok((r.headers.get('Content-Type')||'').includes('text/html'),bad+' should return HTML 404');
   const body=await r.text();
   assert.ok(body.includes('Page not found')&&body.includes('noindex, nofollow')&&!body.includes('adsbygoogle.js'),bad);
   const h=await worker.fetch(new Request('https://krillion-unlimited.app'+bad,{method:'HEAD'}),app.env,{});
   assert.equal(h.status,404,bad+' HEAD');
   assert.equal(await h.text(),'',bad+' HEAD body');
  }
  const counts=indexablePromptPages.map(p=>{
   const html=renderPromptPage(p,null,{});
   const main=(html.match(/<main[\s\S]*?<\/main>/)?.[0]||'').replace(/<[^>]+>/g,' ').trim();
   return main.split(/\s+/).filter(Boolean).length;
  }).sort((a,b)=>a-b);
  assert.ok(counts[0]>=480,`shortest Tier-1 prompt page only has ${counts[0]} words`);
  assert.ok(counts[Math.floor(counts.length/2)]>=530,`median Tier-1 prompt page only has ${counts[Math.floor(counts.length/2)]} words`);
  assert.ok(homeHtml.includes('/assets/visuals/ocean-depth-zones.webp')&&homeHtml.includes('/assets/krill-gold.svg'),'homepage must include depth chart and creature sprites');
  assert.ok(pHtml.includes('/assets/visuals/cat-')&&pHtml.includes('class="prompt-tier-viz"'),'prompt pages must include category illustration and tier chart');
  assert.ok(todayHtml.includes('/assets/visuals/answers-archive.webp'),'answers hub must include visual banner');
 }finally{app.env.DB.close();}
});
