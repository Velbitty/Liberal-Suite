import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
const read=p=>readFileSync(p,'utf8');
const html=read('index.html'), worker=read('sw.js');
const files=JSON.parse(worker.match(/^const hashes=(.*);$/m)[1]);
for(const [p,sha] of Object.entries(files)){
 const local=!p||p.endsWith('/')?p+'index.html':p;
 const data=readFileSync(local);
 assert.equal(createHash('sha256').update(data).digest('hex'),sha,local);
}
new Script(worker);
new Script(html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>')));
const catalog=JSON.parse(read('yeon-release.json'));
assert.deepEqual(Object.keys(catalog),['yacktail','pansamurai']);
assert(html.includes('const catalog='+JSON.stringify(catalog)+';'));
assert(!/Yacktail-dev|Pansamurai-dev|YEONY_SAVE_AND_APPLY/.test(html));
assert.doesNotMatch(html,/\.get\(['"]open['"]\)|location\.(?:replace|assign)\(|[?]open=|launch-screen|launching/);
for(const [id,app] of Object.entries(catalog)){
 assert.equal(app.origin,'https://'+id+'.mytyl.app/');
 assert.match(app.release,/^[a-f0-9]{16}$/);
 assert.equal(app.repo.toLowerCase(),id);
 for(const file of readdirSync(id)){
  assert.match(file,/^(?:information\.html|pro-icon\.svg|pwa-icon-192\.png|[\w-]+\.txt)$/,id+'/'+file);
 }
 assert.ok(files[id+'/information.html']);
 assert.ok(files[id+'/pwa-icon-192.png']);
 assert(!app.preview&&!app.development);
}
assert.equal(JSON.parse(read('manifest.webmanifest')).scope,'./');
console.log('Verified both public routes and', Object.keys(files).length,'offline assets');
assert.equal(read('CNAME').trim(),'mytyl.app');
assert.equal(files['assets/mytyl.webp'],'5a46d82dc33b23b949734da31adf4d443ab590caea2e9b1fef774cf05331b0c1');
assert(html.includes('class="intro-mark" src="./assets/mytyl.webp"'));
assert(html.includes("const registryEnabled=true && location.origin==='https://mytyl.app'"));
assert(!html.includes('assets/yeony'));
for(const path of ['assets/medical.webp','assets/law.webp'])assert(files[path] && html.includes(path));
console.log('PASS custom domain, shared registration client, first launch logo and both cover images');
const intro=read('use/index.html'),refund=read('refund.html');
for(const path of ['./use/','./refund.html'])assert(html.includes('href="'+path+'"'),'Missing Suite link '+path);
const hero=files['use/desk.webp'].slice(0,8);
assert(intro.includes('src="desk.webp?v='+hero+'"')&&intro.includes('href="../refund.html"'));
assert.equal(readFileSync('use/desk.webp').toString('ascii',8,12),'WEBP');
for(const [id,app] of Object.entries(catalog)){
 assert(intro.includes('id="tab-'+id+'"'),'Missing /use/ tab for '+id);
 const panel=intro.match(new RegExp('<article\\b[^>]* id="'+id+'"[^>]*>([\\s\\S]*?)</article>'))?.[1];
 assert(panel,'Missing /use/ panel for '+id);
 for(const cls of ['nameLink','inline']){
  const link=panel.match(new RegExp('<a class="'+cls+'" href="([^"]+)"'));
  assert.equal(link?.[1],app.origin,'Wrong /use/ '+cls+' destination for '+id);
 }
 assert(refund.includes(app.repo),'Missing refund policy for '+id);
}
assert(refund.includes('href="https://mytyl.app/refund.html"')&&refund.includes('id="due"'));
for(const page of [intro,refund]){
 assert(!/Yacktail-dev|Pansamurai-dev|Creative Suite/.test(page));
 for(const [,code] of page.matchAll(/<script>([\s\S]*?)<\/script>/gi))new Script(code);
}
console.log('PASS Suite navigation, app demos, hero image and refund calculator page');
