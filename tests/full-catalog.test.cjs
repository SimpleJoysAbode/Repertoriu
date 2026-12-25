'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
require('../web/text.js');require('../web/model.js');require('../web/catalog-shared.js');require('../web/library.js');
const {RText:T,RModel:M,RSharedCatalog:C,RLibrary:L}=globalThis;
const m=JSON.parse(fs.readFileSync('web/catalog/manifest.json','utf8')),bytes=fs.readFileSync(process.argv[2]||'catalog-fixture/repertoriu-cantari.json.gz');
assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),m.packed.sha256);
const records=C.validatePack(JSON.parse(zlib.gunzipSync(bytes)),m.packed);
const stats={count:records.length,titleChanges:0,lyricsChanges:0,authorChanges:0,romanian:0,remainingLegacy:0,foreignRecords:0};
const fixed=records.map(r=>{const ro=T.romanian(r.title+'\n'+r.lyrics),s=T.cleanRecord(r);assert.equal(r.id,s.id);assert.equal(r.sourceId,s.sourceId);assert.equal(r.presentation,s.presentation);assert.ok(s.title.trim()&&s.lyrics.trim());assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(s.lyrics));if(ro){stats.romanian++;assert.ok(!/[şţŞŢ]/.test(s.lyrics));}else stats.foreignRecords++;if(r.title!==s.title)stats.titleChanges++;if(r.lyrics!==s.lyrics)stats.lyricsChanges++;if(r.author!==s.author)stats.authorChanges++;if(/[şţŞŢ]/.test(s.lyrics))stats.remainingLegacy++;return s});
const idx=C.buildPackedIndex(records),rows=L.rows(M.empty(),idx,{sort:'az'});assert.equal(idx.filter(r=>T.isPlaceholderTitle(r.title)).length,0,'Raw catalog index must not expose placeholders');assert.equal(rows.filter(r=>T.isPlaceholderTitle(r.title)).length,0);for(let i=0;i<records.length;i++){if(T.isPlaceholderTitle(records[i].title)){assert.ok(idx[i].title!=='Cântare fără titlu','Missing opening lyric '+records[i].sourceId);assert.equal(idx[i].title,fixed[i].title)}}assert.equal(records.filter(r=>/^\[unnamed\]$/i.test(r.title)).length,14);assert.equal(rows.length,25944);assert.equal(new Set(rows.map(r=>r.ref)).size,rows.length);assert.equal(new Set(rows.map(r=>r.numberLabel)).size,rows.length);assert.equal(rows.filter(r=>r.key).length,0);
for(const r of fixed){const b=M.lyricBlocks(r.lyrics);assert.ok(b.length,'No rendered lyrics '+r.sourceId);for(const section of b)assert.ok(T.repeatDisplay(section.lines,section.label).lines.join('').trim(),'Empty repeat '+r.sourceId)}
const flattenParts=parts=>parts.flatMap(p=>typeof p==='string'?[p]:flattenParts(p.parts));
let blocksChecked=0,repeatGroups=0,uncertainGroups=0;
function audit(parts){for(const p of parts){if(typeof p==='string')continue;repeatGroups++;if(p.uncertain)uncertainGroups++;assert.ok(p.count===null||p.count>=2&&p.count<=100);assert.ok(flattenParts(p.parts).join('').trim());audit(p.parts)}}
for(const r of fixed)for(const b of M.lyricBlocks(r.lyrics)){const plan=T.repeatPlan(b.lines,b.label);audit(plan);blocksChecked++;if(/\p{L}/u.test(b.lines.join(''))){assert.ok(/\p{L}/u.test(flattenParts(plan).join('')),'Missing rendered words '+r.sourceId)}}
const sample=fixed.find(r=>r.sourceId==='250065');assert.ok(sample);assert.match(sample.lyrics,/toți copiii/);
const st=M.lyricBlocks(sample.lyrics)[1];const groups=T.repeatPlan(st.lines,st.label);assert.ok(groups.some(p=>typeof p==='object'&&p.count===2&&flattenParts(p.parts).join(' ').includes('săracii')&&flattenParts(p.parts).join(' ').includes('bogății')));
console.log(JSON.stringify({...stats,blocksChecked,repeatGroups,uncertainGroups},null,2));console.log('PASS complete archive integrity, text, markers, rendered lyric blocks and list validation');
