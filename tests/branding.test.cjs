'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const web=path.join(__dirname,'../web'),read=n=>fs.readFileSync(path.join(web,n),'utf8');
const manifest=JSON.parse(read('manifest.webmanifest')),html=read('index.html'),sw=read('sw.js'),css=read('style.css'),app=read('app.js');
assert.equal(manifest.name,'Laudă');assert.equal(manifest.short_name,'Laudă');
assert.equal(manifest.id,'./');assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');
assert.match(html,/<title>Laudă<\/title>/);assert.match(html,/apple-mobile-web-app-title" content="Laudă"/);
assert.match(html,/application-name" content="Laudă"/);assert.match(html,/<h1>Laudă<\/h1>/);
assert.match(html,/apple-touch-icon" sizes="180x180" href="\.\/lauda-home-180\.png"/);assert.match(html,/icon-32\.png\?v=102/);
assert.equal((html.match(/src="\.\/icon-192\.png\?v=102"/g)||[]).length,2);
assert.match(app,/Laudă · 0\.9\.12/);assert.match(app,/repertoriu-preferences/);assert.match(app,/repertoriu-backup-2/);
assert.match(css,/--brand-ring:rgba\(14,42,73,\.16\)/);assert.match(css,/\[data-theme=dark\]\{--brand-ring:rgba\(179,207,237,\.28\)/);assert.match(css,/\.brand img,\.startup-brand img\{[^}]*filter:none/);
for(const [file,size] of [['icon-32.png',32],['icon-180.png',180],['icon-192.png',192],['icon-512.png',512],['icon-maskable.png',512]]){
 const bytes=fs.readFileSync(path.join(web,file));assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);assert.ok(sw.includes(file+'?v=102'));
}
for(const icon of manifest.icons){assert.ok(fs.existsSync(path.join(web,icon.src.split('?')[0])));assert.ok(sw.includes(icon.src))}
for(const [file,original,size] of [['lauda-home-180.png','icon-180.png',180],['lauda-home-192.png','icon-192.png',192],['lauda-home-512.png','icon-512.png',512],['lauda-home-maskable.png','icon-maskable.png',512],['apple-touch-icon.png','icon-180.png',180],['apple-touch-icon-precomposed.png','icon-180.png',180]]){
 const bytes=fs.readFileSync(path.join(web,file));assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);assert.deepEqual(bytes,fs.readFileSync(path.join(web,original)));assert.ok(sw.includes(file));
}
assert.equal(manifest.icons.filter(i=>i.purpose==='maskable').length,1);assert.match(sw,/manifest\.webmanifest\?v=102/);
assert.doesNotMatch(fs.readFileSync(path.join(__dirname,'../scripts/build.cjs'),'utf8'),/function icon\(/);
console.log('Branding, icon dimensions, theme styling, PWA identity and offline assets verified.');
