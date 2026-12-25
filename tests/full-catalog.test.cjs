'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
require('../web/text.js');require('../web/model.js');require('../web/catalog-shared.js');require('../web/library.js');
const {RText:T,RModel:M,RSharedCatalog:C,RLibrary:L}=globalThis;
const m=JSON.parse(fs.readFileSync('web/catalog/manifest.json','utf8')),bytes=fs.readFileSync(process.argv[2]||'catalog-fixture/repertoriu-cantari.json.gz');
assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),m.packed.sha256);
const records=C.validatePack(JSON.parse(zlib.gunzipSync(bytes)),m.packed);
const stats={count:records.length,titleChanges:0,lyricsChanges:0,authorChanges:0,romanian:0,remainingLegacy:0,foreignRecords:0};
const fixed=records.map(r=>{const ro=T.romanian(r.title+'\n'+r.lyrics),s=T.cleanRecord(r);assert.equal(r.id,s.id);assert.equal(r.sourceId,s.sourceId);assert.equal(r.presentation,s.presentation);assert.ok(s.title.trim()&&s.lyrics.trim());assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(s.lyrics));if(ro){stats.romanian++;assert.ok(!/[şţŞŢ]/.test(s.lyrics));}else stats.foreignRecords++;if(r.title!==s.title)stats.titleChanges++;if(r.lyrics!==s.lyrics)stats.lyricsChanges++;if(r.author!==s.author)stats.authorChanges++;if(/[şţŞŢ]/.test(s.lyrics))stats.remainingLegacy++;return s});
const idx=C.buildPackedIndex(fixed),rows=L.rows(M.empty(),idx,{sort:'az'});assert.equal(rows.length,25944);assert.equal(new Set(rows.map(r=>r.ref)).size,rows.length);assert.equal(new Set(rows.map(r=>r.numberLabel)).size,rows.length);assert.equal(rows.filter(r=>r.key).length,0);
for(const r of fixed){const b=M.lyricBlocks(r.lyrics);assert.ok(b.length,'No rendered lyrics '+r.sourceId);for(const section of b)assert.ok(T.repeatDisplay(section.lines,section.label).lines.join('').trim(),'Empty repeat '+r.sourceId)}
console.log(JSON.stringify(stats,null,2));console.log('PASS complete archive integrity, text, markers, rendered lyric blocks and list validation');
