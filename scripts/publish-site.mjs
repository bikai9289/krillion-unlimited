import {indexablePromptPages,promptPages} from '../src/prompt-pages.mjs';
import {cp,mkdir,rm,readFile,writeFile} from 'node:fs/promises';
import {pages,sitemapPaths} from '../src/site-content.mjs';
await rm('public/site',{recursive:true,force:true});
await rm('public/_next',{recursive:true,force:true});
await mkdir('public/site',{recursive:true});
await cp('website/out','public/site',{recursive:true});
await cp('website/out/_next','public/_next',{recursive:true});
const ADSENSE_TAGS='<meta name="google-adsense-account" content="ca-pub-9075788664903083"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9075788664903083" crossorigin="anonymous"></script>';
for(const p of [...pages,...promptPages]){
  const file='public/site'+p.path.replace(/\/$/,'')+'/index.html';
  try{
    let html=await readFile(file,'utf8');
    if(!p.skipAds&&!p.noindex&&!html.includes('adsbygoogle.js')){
      html=html.replace('</head>',ADSENSE_TAGS+'</head>');
      await writeFile(file,html);
    }
  }catch{}
}
// Static export links for /about/ and /privacy/ retain the site's existing canonical URLs.
const report=JSON.parse(await readFile('docs/build-report.json','utf8'));
report.framework='GitBase-derived Next.js App Router';report.pages=[...sitemapPaths,...indexablePromptPages.map(p=>p.path)];report.indexablePages=report.pages.length;
await writeFile('docs/build-report.json',JSON.stringify(report,null,2)+'\n');
console.log(`Published ${report.indexablePages} indexable canonical pages (today answers rendered live by Worker).`);
