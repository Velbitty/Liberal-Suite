'use strict';
const SCOPE=self.registration.scope;
const usePath=new URL('use',SCOPE).pathname;
const prefix='liberal-suite:'+encodeURIComponent(SCOPE)+':';
const SHELL=prefix+'724d38fefa277d1c';
const hashes={"":"769a5fa8a199513df6e25d5de418ac042adf9cdb100b6e2fad3a46a7140d3047","manifest.webmanifest":"c5c9f323bad51b93792e94c57c9cc30693588e31bf7eb5a617cd05fecccf8e71","yeon-release.json":"233a3ac157ef1711ce699d8c0660348b64210854a832cecb265bd859b539739d","assets/medical.webp":"bf276b871fcdb4b0719c56948a09a7a7905e16aec8652ca7cf9c408b3267e973","assets/law.webp":"26e16475486e7087d31c488b5131ddc21a58c0e78a7b2e10a0362b7fc352ed25","assets/mytyl.webp":"5a46d82dc33b23b949734da31adf4d443ab590caea2e9b1fef774cf05331b0c1","assets/icon-180.png":"13fc75e5a341d803ab572c676e42fc861e69764f941bcd3d60a029d767731129","assets/icon-192.png":"4efe15295a41c9b7a94a4b784160bfb914ca83219a2755f66d32b15aa782d99e","assets/icon-512.png":"1254eb02e324fdc6af4aa4fcc891f0a727d08fbee569e39eaf2aff39daa3b792","assets/maskable-512.png":"ed81bf17b0291dde243a2288c42e6a527b3dd223f27d8b9656b5e25554d7a36d","use/index.html":"5c42eaa3845a141832a73ac2e535a9ab06bbb75d7b35eedecf0760899d99f22e","use/desk.webp":"15886021701dfb3e3c5e614e1c49b57baecdbe33bd26a634eafa465cfc4590f6","refund.html":"6d3c1bcac1cddb8f75b137409032ad96fe2afc2a7af300b5419d5d83f5cb5528","yacktail/information.html":"9f15115d1b1da122aa699d203cf66200aa1542ab798bd618e632b8cf062c1cce","yacktail/pwa-icon-192.png":"36954f5cb338e2bada35469e691de10135076a695a4c699198f12c5a8e49831a","yacktail/pro-icon.svg":"b718ea0804feb40e9bec0c4245708c58f32388074d8873144569e8ea7a2ac1c7","pansamurai/information.html":"9224caeafb2a82dbecda1a8964796ac47086054e6e8d64e0c41a8ec3bffcd47d","pansamurai/pwa-icon-192.png":"1c4dd9e255e90e979fd763b3eda55a952ccec551af9e0bd7730c4eb436305f32","pansamurai/pro-icon.svg":"e0e5eebce15de724af6491aacd1ff8ae534afd0a79b0e138d6bcb5e6535e680a","yacktail/OFL.txt":"d31ddd9f2bed32fd7e302a205cf2380ba0de6529152d239ef99cfb6f261bfc04","yacktail/E5-MIT.txt":"854f5ba9b89cdc595e8c88103d2797b2983bb42af328fa5c4c768099f93679f9","yacktail/dictation-NOTICES.txt":"ae9c8aea4753012c180ea590d6eb5c275fe60d714108ab9fe61d5382054ea78f","yacktail/voice-NOTICES.txt":"04e50386eaa1bc9e42b72bdcfdceb4cf78050706f193e85998aad24449732db6"};
const shellURLs=Object.keys(hashes).map(key=>new URL(key,SCOPE).href);
function root(url){
 return url===SCOPE||url===SCOPE+'index.html';
}
// Embedded at build time. Only cache the declared static URLs for this scope.
const ESTIMATES = {"":258094,"manifest.webmanifest":1020,"yeon-release.json":423,"assets/medical.webp":135844,"assets/law.webp":565820,"assets/mytyl.webp":89158,"assets/icon-180.png":21489,"assets/icon-192.png":23686,"assets/icon-512.png":106636,"assets/maskable-512.png":78186,"use/index.html":198395,"use/desk.webp":219154,"refund.html":21654,"yacktail/information.html":811836,"yacktail/pwa-icon-192.png":6860,"yacktail/pro-icon.svg":779,"pansamurai/information.html":12332,"pansamurai/pwa-icon-192.png":11718,"pansamurai/pro-icon.svg":957,"yacktail/OFL.txt":4418,"yacktail/E5-MIT.txt":1609,"yacktail/dictation-NOTICES.txt":10086,"yacktail/voice-NOTICES.txt":14587};
const MiB = 1024 * 1024;
const isFull = e => e?.name === 'QuotaExceededError' || e?.code === 'space';
function spaceError(required, free) {
  const mb = n => Math.ceil(n / MiB);
  const detail = Number.isFinite(free) ? ' (필요 약 '+mb(required)+' MiB, 사용 가능 약 '+Math.floor(free/MiB)+' MiB)' : '';
  return Object.assign(Error('브라우저 저장 공간이 부족합니다'+detail+'. 공간을 확보한 뒤 다시 열어 주세요.'), {code:'space'});
}
async function checkSpace(bytes, entries) {
  if (!bytes) return;
  let info;
  try { info = await self.navigator?.storage?.estimate() } catch {}
  if (!Number.isFinite(info?.quota) || !Number.isFinite(info.usage)) return;
  const free = Math.max(0, info.quota - info.usage);
  // The active version cannot be counted as reclaimable during installation.
  const required = Math.ceil(bytes * 1.03) + entries * 8192;
  if (free < required) throw spaceError(required, free);
}
function failure(e) {
  if (isFull(e)) return {code:'space', reason:e.code === 'space' ? e.message : spaceError().message};
  return {code:e?.code === 'storage' ? 'storage' : 'download',
    reason:(e?.message || '오프라인 저장에 실패했습니다.').slice(0,160)};
}
async function retry(task, attempts = 3) {
  for (let n = 0; ; n++) {
    try { return await task(n) }
    catch (e) {
      if (isFull(e) || n+1 >= attempts || self.navigator?.onLine === false) throw e;
      await new Promise(resolve => setTimeout(resolve, 600 * 2 ** n));
    }
  }
}
async function timed(task) {
  const controller = new AbortController();
  let timer;
  const reset = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), 45000);
  };
  reset();
  try { return await task(controller.signal, reset) }
  finally { clearTimeout(timer) }
}
async function saveAsset(cache, url) {
  await retry(() => timed(async signal => {
    const path = new URL(url).pathname;
    const r = await fetch(url, {cache:'reload', credentials:'same-origin', signal});
    if (r.status !== 200 || r.headers.get('cf-mitigated') === 'challenge') throw Error(path+' · HTTP '+r.status);
    if (r.redirected) {
      const end = new URL(r.url);
      if (end.origin !== self.location.origin || end.search ||
          end.pathname !== path.replace(/(?:index)?\.html$/,''))
        throw Error(path+' · 예상하지 못한 이동');
    }
    const type = r.headers.get('Content-Type') || '';
    if (/\.html$|\/$/.test(path) && type && !/text\/html|application\/(?:octet-stream|xhtml\+xml)/i.test(type)) throw Error(path+' · HTML 형식 오류');
    if (!/\.html$|\/$/.test(path) && /text\/html/i.test(type)) throw Error(path+' · 파일 형식 오류');
    const data = await r.blob();
    if (!data.size) throw Error(path+' · 빈 응답');
    const digest = await crypto.subtle.digest('SHA-256', await data.arrayBuffer());
    const hex = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,'0')).join('');
    if (hex !== hashes[url.slice(SCOPE.length)]) throw Error(path+' · 배포 파일이 일치하지 않습니다.');
    // Normalise clean-URL redirects and decoded bodies. Preserve the MIME and CSP.
    const headers = new Headers(r.headers);
    for (const key of ['content-encoding','content-length','transfer-encoding','vary','set-cookie']) headers.delete(key);
    await cache.put(url, new Response(data, {headers}));
    if (!await cache.match(url)) throw Error(path+' · 저장 확인 실패');
  }));
}
let filling;
function bundle() {
  if (!filling) filling = (async () => {
    const cache = await caches.open(SHELL);
    const missing = [];
    for (const url of shellURLs) if (!await cache.match(url)) missing.push(url);
    const bytes = missing.reduce((sum,url) => sum + (ESTIMATES[url.slice(SCOPE.length)] || 65536), 0);
    await checkSpace(bytes, missing.length);
    // Settle all in-flight writes before rejecting an install.
    for (let i=0; i<missing.length; i+=3) {
      const group = await Promise.allSettled(missing.slice(i,i+3).map(url => saveAsset(cache,url)));
      const error = group.find(result => result.status === 'rejected');
      if (error) throw error.reason;
    }
  })().finally(() => { filling = null });
  return filling;
}
async function installShell() {
  const fresh = !(await caches.keys()).includes(SHELL);
  try { await bundle() }
  catch (error) {
    // Roll back only a newly created candidate, never a working release.
    if (fresh) try { await caches.delete(SHELL) } catch {}
    try {
      const windows = await self.clients.matchAll({includeUncontrolled:true,type:'window'});
      for (const client of windows) {
        if (client.url.startsWith(SCOPE))
          client.postMessage({type:'YEONY_STORAGE_ERROR',scope:SCOPE,...failure(error)});
      }
    } catch {}
    throw error;
  }
}
async function removeOld(owned) {
  // Only the newly activated worker can prune earlier releases.
  try {
    for (const key of await caches.keys())
      if (key !== SHELL && owned(key)) await caches.delete(key).catch(() => {});
  } catch {}
}
self.addEventListener('install', event => event.waitUntil(installShell()));

self.addEventListener('message',event=>{
 if(event.source?.type!=='window'||!event.source.url)return;
 const page=new URL(event.source.url);
 page.search='';page.hash='';
 if(!root(page.href))return;
 if(event.data?.type==='REPAIR'){
  event.waitUntil(bundle().catch(e=>event.source.postMessage({type:'YEONY_STORAGE_ERROR',scope:SCOPE,...failure(e)})));
 }else if(event.data?.type==='PREPARE'&&event.ports?.[0]){
  const report=(state,extra={})=>event.ports[0].postMessage({state,count:0,total:0,version:SHELL,...extra});
  report('saving');
  event.waitUntil(bundle().then(()=>report('ready'),e=>report('incomplete',failure(e))));
 }else if(event.data?.type==='YEONY_SUITE_APPLY'){
  event.waitUntil(bundle().then(()=>self.skipWaiting()));
 }
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await removeOld(k=>k.startsWith(prefix)&&/^[a-f0-9]{16}$/.test(k.slice(prefix.length)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||request.headers.has('authorization')||request.headers.has('range'))return;
 const url=new URL(request.url);
 if(!url.href.startsWith(SCOPE))return;
 // Keep relative asset URLs and deep links working even without a server redirect.
 if(url.pathname===usePath){
  url.pathname+='/';
  event.respondWith(Response.redirect(url.href,301));
  return;
 }
 if(url.pathname===usePath+'/')url.pathname+='index.html';
 url.search='';url.hash='';
 const key=root(url.href)?SCOPE:url.href;
 if(!shellURLs.includes(key))return;
 event.respondWith((async()=>{
  const cache=await caches.open(SHELL);
  return await cache.match(key)||fetch(request);
 })());
});
