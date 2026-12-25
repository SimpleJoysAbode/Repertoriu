require('../web/model.js');
const result = (function testModel(M){
 const results=[];const test=(name,f)=>{f();results.push(name)};const assert=(x)=>{if(!x)throw Error('Assertion failed')};
 const s=(d,title)=>M.newSong(d,{title,lyrics:'[Strofa 1]\nText\n\n[Refren x2]\nRefren',categories:'Laudă, laudă, Crăciun',key:'G'});
 test('number stability and categories',()=>{let d=M.empty(),a=s(d,'Z'),b=s(d,'A');M.validate(d);assert(a.number===1&&b.number===2&&M.findSongs(d)[0].id===b.id&&a.categories.length===2)});
 test('diacritic insensitive search',()=>{let d=M.empty();s(d,'Cântare');assert(M.findSongs(d,{q:'cantare',category:'craciun'}).length===1)});
 test('lyrics chorus structure',()=>{let d=M.empty(),a=s(d,'A'),b=M.lyricBlocks(a.lyrics);assert(b.length===2&&b[1].type==='chorus'&&b[1].label==='Refren x2')});
 test('real calendar dates',()=>{assert(M.validDate('2024-02-29')&&!M.validDate('2026-02-29')&&!M.validDate('2026-13-01'))});
 test('planning does not mark, explicit mark and deduplication',()=>{let d=M.empty(),a=s(d,'A'),p={id:M.id(),title:'P',date:'2026-12-25',location:'B',notes:'',status:'planned',items:[{id:M.id(),songId:a.id,key:''}]};d.programs.push(p);assert(M.last(d,a.id)===null);let v={date:p.date,location:p.location,programId:p.id,itemId:p.items[0].id};M.mark(d,a.id,v);M.mark(d,a.id,v);assert(d.performances.length===1&&M.last(d,a.id).date===p.date);M.validate(d)});
 test('independent edits merge',()=>{let b=M.empty();s(b,'A');let l=M.clone(b),r=M.clone(b);l.songs[0].title='B';s(r,'C');let m=M.merge(b,l,r);assert(!m.conflicts.length&&m.data.songs.length===2&&m.data.songs[0].title==='B');M.validate(m.data)});
 test('same-record conflicts not silently discarded',()=>{let b=M.empty();s(b,'A');let l=M.clone(b),r=M.clone(b);l.songs[0].title='L';r.songs[0].title='R';let m=M.merge(b,l,r);assert(m.conflicts.length===1);assert(M.merge(b,l,r,{[m.conflicts[0].code]:'local'}).data.songs[0].title==='L')});
 test('concurrent number allocation reconciles',()=>{let b=M.empty(),l=M.clone(b),r=M.clone(b);s(l,'L');s(r,'R');let m=M.merge(b,l,r);assert(m.renumbered.length===1&&m.data.songs.length===2);M.validate(m.data)});
 test('invalid import rejected',()=>{let d=M.empty();s(d,'A');d.songs.push(M.clone(d.songs[0]));let threw=false;try{M.validate(d)}catch{threw=true}assert(threw)});
 test('archive retains history',()=>{let d=M.empty(),a=s(d,'A');M.mark(d,a.id,{date:'2026-12-25',location:'B'});a.archived=true;assert(M.findSongs(d).length===0&&M.findSongs(d,{archived:true}).length===1&&M.last(d,a.id));M.validate(d)});
 test('concurrent equivalent program marks deduplicated',()=>{let b=M.empty(),a=s(b,'A'),p={id:M.id(),title:'P',date:'2026-12-25',location:'B',notes:'',status:'planned',items:[{id:M.id(),songId:a.id,key:''}]};b.programs.push(p);let l=M.clone(b),r=M.clone(b),v={date:p.date,location:p.location,programId:p.id,itemId:p.items[0].id};M.mark(l,a.id,v);M.mark(r,a.id,v);let m=M.merge(b,l,r);assert(m.data.performances.length===1&&!m.conflicts.length);M.validate(m.data)});
 return results;
})(globalThis.RModel);
for (const name of result) console.log('PASS '+name);
console.log(result.length+' tests passed');
