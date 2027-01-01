'use strict';
const SCOPE=self.registration.scope;
const prefix='liberal-suite:'+encodeURIComponent(SCOPE)+':';
const SHELL=prefix+'1895466163db4ecf';
const hashes={"":"a005b954b3967ef855b8e958002864095641fe9b6492840cdd7a274f4d5c30ae","manifest.webmanifest":"c84d447afa0051a6ca53899afc2f7dbf0f4b2a572221b0f009aa99aef9b3595f","yeony.svg":"92fe326842dcc9685a625a62aab91fb86ad133f996fa2f8a031b462ab423ad37","yeon-release.json":"233a3ac157ef1711ce699d8c0660348b64210854a832cecb265bd859b539739d","assets/gallery.webp":"0af6d13ed7086c12e0f1171823e8de790b3f1659366a66025d5a44ddbeb18f76","assets/yeony-073e7a66.webp":"073e7a6697a2aad6d146529b4aeff12689200cdd016d6080ab97bdf7a6a3baa9","assets/icon-180.png":"99859644d9af7d21b23dc1015b84c90143257b265e2d8cff8cfa812b741b6be9","assets/icon-192.png":"d8c38d2096786beb7ef06f56097979ee29a96123a6b927909a24966832fb7ec5","assets/icon-512.png":"5755da005033fdfaa6514593aab2408b5bd37bc0909f637397574c737af43eb7","assets/yeony-192.png":"4b9003008cdde9ec7d10f3c9a9af8f0059b5ea5296de47d58cbca6abcb87ddba","assets/yeony-512.png":"807fab148f5c23c92c80b42a97c224e54949a69818f4e861f04a0bbd960bfa0c","yacktail/information.html":"9f15115d1b1da122aa699d203cf66200aa1542ab798bd618e632b8cf062c1cce","yacktail/pwa-icon-192.png":"36954f5cb338e2bada35469e691de10135076a695a4c699198f12c5a8e49831a","yacktail/pro-icon.svg":"44c1622d8395358dc73eb201a1dd6aad9303aa48a0e1c1b5ca8c979e12e04285","pansamurai/information.html":"9224caeafb2a82dbecda1a8964796ac47086054e6e8d64e0c41a8ec3bffcd47d","pansamurai/pwa-icon-192.png":"1c4dd9e255e90e979fd763b3eda55a952ccec551af9e0bd7730c4eb436305f32","pansamurai/pro-icon.svg":"0693c573e0aff03c5b725f4f3abc2208773af762bce35e210dbcde30d57a9b93","yacktail/OFL.txt":"d31ddd9f2bed32fd7e302a205cf2380ba0de6529152d239ef99cfb6f261bfc04","yacktail/E5-MIT.txt":"854f5ba9b89cdc595e8c88103d2797b2983bb42af328fa5c4c768099f93679f9","yacktail/dictation-NOTICES.txt":"ae9c8aea4753012c180ea590d6eb5c275fe60d714108ab9fe61d5382054ea78f","yacktail/voice-NOTICES.txt":"04e50386eaa1bc9e42b72bdcfdceb4cf78050706f193e85998aad24449732db6"};
const shellURLs=Object.keys(hashes).map(key=>new URL(key,SCOPE).href);
function root(url){
 return url===SCOPE||url===SCOPE+'index.html';
}
// Embedded at build time. Only cache the declared static URLs for this scope.
const ESTIMATES = {"":257486,"manifest.webmanifest":984,"yeony.svg":143737,"yeon-release.json":423,"assets/gallery.webp":189878,"assets/yeony-073e7a66.webp":107638,"assets/icon-180.png":21091,"assets/icon-192.png":39895,"assets/icon-512.png":168689,"assets/yeony-192.png":17008,"assets/yeony-512.png":74777,"yacktail/information.html":811836,"yacktail/pwa-icon-192.png":6860,"yacktail/pro-icon.svg":419,"pansamurai/information.html":12332,"pansamurai/pwa-icon-192.png":11718,"pansamurai/pro-icon.svg":419,"yacktail/OFL.txt":4418,"yacktail/E5-MIT.txt":1609,"yacktail/dictation-NOTICES.txt":10086,"yacktail/voice-NOTICES.txt":14587};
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
 url.search='';url.hash='';
 const key=root(url.href)?SCOPE:url.href;
 if(!shellURLs.includes(key))return;
 event.respondWith((async()=>{
  const cache=await caches.open(SHELL);
  return await cache.match(key)||fetch(request);
 })());
});
