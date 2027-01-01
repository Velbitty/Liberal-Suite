import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
const read=p=>readFileSync(p,'utf8');
const html=read('index.html'), worker=read('sw.js');
const files=JSON.parse(worker.match(/^const hashes=(.*);$/m)[1]);
for(const [p,sha] of Object.entries(files)){
 const data=readFileSync(p||'index.html');
 assert.equal(createHash('sha256').update(data).digest('hex'),sha,p||'index.html');
}
new Script(worker);
new Script(html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>')));
const catalog=JSON.parse(read('yeon-release.json'));
assert.deepEqual(Object.keys(catalog),['yacktail','pansamurai']);
assert(html.includes('const catalog='+JSON.stringify(catalog)+';'));
assert(!/Yacktail-dev|Pansamurai-dev|YEONY_SAVE_AND_APPLY/.test(html));
for(const [id,app] of Object.entries(catalog)){
 assert.equal(app.origin,'https://'+id+'.mytyl.app/');
 assert.match(app.release,/^[a-f0-9]{16}$/);
 assert.equal(app.repo.toLowerCase(),id);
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
