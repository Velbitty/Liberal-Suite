// No credentials, guest identities or tag allocations in deployment checks.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setTimeout as pause} from 'node:timers/promises';
const site = 'https://mytyl.app';
const hero='use/'+readFileSync('use/index.html','utf8').match(/src="(desk\.webp\?v=[a-f0-9]+)"/)[1];
const get=(url,options={})=>fetch(url,{redirect:'manual',signal:AbortSignal.timeout(12000),...options});
async function staticFile(file){
 const r=await get(site+'/'+file);
 assert.equal(r.status,200,(file||'/')+' HTTP '+r.status);
 const bytes=Buffer.from(await r.arrayBuffer());
 const clean=file.split('?')[0],local=!clean||clean.endsWith('/')?clean+'index.html':clean;
 if(!bytes.equals(readFileSync(local))&&bytes.includes('/cdn-cgi/l/email-protection'))throw Error('Email rewriting on /'+file);
 assert(bytes.equals(readFileSync(local)),'stale response for /'+file);
}
async function verify(){
 const link='/manifest.webmanifest?from=pages';
 const redirect=await get('http://mytyl.app'+link);
 assert([301,308].includes(redirect.status),'HTTP status '+redirect.status);
 assert.equal(redirect.headers.get('location'),site+link);
 await staticFile('sw.js');
 const entry=await get(site+'/use');
 assert([301,302,307,308].includes(entry.status),'/use HTTP '+entry.status);
 assert.equal(new URL(entry.headers.get('location'),entry.url).href,site+'/use/');
 await Promise.all(['','assets/mytyl.webp','assets/medical.webp','assets/law.webp','yacktail/pro-icon.svg','pansamurai/pro-icon.svg','manifest.webmanifest',
  'use/','use/index.html','use/desk.webp',hero,'refund.html'].map(staticFile));
 console.log('PASS /use redirect and live bytes of /use/, /use/desk.webp and /refund.html');
 console.log('PASS HTTPS redirect with path and query, live Suite, SW, icon chooser, medical and legal images');
 for(const path of ['/api/guest-number','/api/team-number']){
  const res=await get(site+path);
  assert.equal(res.status,200,path);
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.equal((await res.json()).ok,true);
  const denied=await get(site+path,{method:'POST',headers:{Origin:site,'Content-Type':'application/json'},body:'{}'});
  assert.equal(denied.status,401,path);
  console.log('PASS '+path+' online, no cache, unsigned requests rejected');
 }
}
for(let attempt=1;;attempt++){
 try{await verify();break}
 catch(e){
  console.log('Check',attempt,e.message,e.cause?.code||'');
  if(attempt>=16)throw e;
  await pause(10000);
 }
}
