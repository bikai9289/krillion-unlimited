const HOST = 'krillion-unlimited.app';
const KEY = '9b7c4e2a8f1d4063a5c2e9b8d1f4702a';
const SITEMAP_URL = `https://${HOST}/sitemap.xml`;
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

const keyRes = await fetch(KEY_LOCATION);
if (!keyRes.ok || (await keyRes.text()).trim() !== KEY) {
  throw new Error(`IndexNow key verification failed at ${KEY_LOCATION} (status ${keyRes.status})`);
}

const mapRes = await fetch(SITEMAP_URL);
if (!mapRes.ok) throw new Error(`Failed to fetch sitemap: ${mapRes.status}`);
const xml = await mapRes.text();
const urlList = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
if (!urlList.length) throw new Error('Sitemap returned 0 URLs');

const payload = { host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList };
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

const body = await res.text();
console.log(JSON.stringify({ ok: res.ok, status: res.status, submitted: urlList.length, keyLocation: KEY_LOCATION, response: body.slice(0, 300) }, null, 2));
if (!res.ok) process.exit(1);
