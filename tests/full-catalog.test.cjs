'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
require('../web/text.js');require('../web/model.js');require('../web/catalog-shared.js');require('../web/library.js');
const {RText:T,RModel:M,RSharedCatalog:C,RLibrary:L}=globalThis;
const m=JSON.parse(fs.readFileSync('web/catalog/manifest.json','utf8')),bytes=fs.readFileSync(process.argv[2]||'catalog-fixture/repertoriu-cantari.json.gz');
assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),m.packed.sha256);
const records=C.validatePack(JSON.parse(zlib.gunzipSync(bytes)),m.packed);
let blocksChecked=0,legacyChanged=0;
const marker=/^\[(strofa|refren|pre-refren|punte|bridge|intro|final|secțiune)(?:\s[^\]]*)?\]$/i;
const fixed=records.map(r=>{
 const s=T.cleanRecord(r);assert.equal(s.id,r.id);assert.equal(s.sourceId,r.sourceId);assert.equal(s.presentation,r.presentation);
 assert.equal(s.lyrics,r.lyrics,'Source lyrics changed: '+r.sourceId);
 assert.equal(T.sourceLyrics(s.lyrics,s.sourceId),r.lyrics);
 assert.ok(s.title.trim()&&s.lyrics.trim());
 if(T.legacyVariants(r).some(v=>v!==r.lyrics))legacyChanged++;
 const blocks=M.lyricBlocks(s.lyrics),lines=r.lyrics.replace(/\r/g,'').split('\n');
 assert.deepEqual(blocks.map(b=>b.label),lines.filter(l=>marker.test(l.trim())).map(l=>l.trim().slice(1,-1)),'Section order changed: '+r.sourceId);
 assert.deepEqual(blocks.flatMap(b=>b.lines).filter(l=>l.trim()),lines.filter(l=>l.trim()&&!marker.test(l.trim())),'Lyric lines changed: '+r.sourceId);
 blocksChecked+=blocks.length;return s
});
const idx=C.buildPackedIndex(records),rows=L.rows(M.empty(),idx,{sort:'az'});
assert.equal(idx.filter(r=>T.isPlaceholderTitle(r.title)).length,0);
for(let i=0;i<records.length;i++)if(T.isPlaceholderTitle(records[i].title)){assert.ok(idx[i].title!=='Cântare fără titlu');assert.equal(idx[i].title,fixed[i].title)}
assert.equal(records.filter(r=>/^\[unnamed\]$/i.test(r.title)).length,14);
assert.equal(rows.length,25944);assert.equal(new Set(rows.map(r=>r.ref)).size,rows.length);assert.equal(new Set(rows.map(r=>r.numberLabel)).size,rows.length);assert.equal(rows.filter(r=>r.key).length,0);
assert.equal(blocksChecked,115315);
console.log(JSON.stringify({songs:records.length,blocksChecked,lyricsChanges:0,previousAutomaticRulesWouldChange:legacyChanged},null,2));
console.log('PASS original catalog integrity and exact lyric lines, wording, markers and section order');
