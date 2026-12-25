require('../web/model.js');require('../web/library.js');
const result=(function testLibrary(M,L){
 const id='a'.repeat(64),id2='b'.repeat(64),r={id,title:'Cântare comună',author:'Autor Test',key:'G',number:'13',categories:['Crăciun'],lyrics:'[Strofa 1]\nText de test',copyright:'',presentation:'',ccli:''},r2={...r,id:id2,title:'Altă cântare',number:'2',categories:['Laudă']};
 const out=[];function check(name,condition){if(!condition)throw Error(name);out.push(name)}
 const d=M.empty();check('shared index appears with empty personal library',L.rows(d,[r,r2]).length===2);check('Romanian title, author and category search',L.rows(d,[r,r2],{q:'cantare autor',category:'craciun'}).length===1);
 const first=L.materialize(d,r,'https://example.invalid');check('opening creates one editable song without marking as sung',d.songs.length===1&&d.performances.length===0&&d.songs[0].lyrics===r.lyrics);check('reopening returns same ID',L.materialize(d,r,'https://example.invalid')===first&&d.songs.length===1);
 d.songs[0].title='Titlu modificat';d.songs[0].key='D';d.songs[0].favorite=true;check('edited record replaces original in unified list',L.rows(d,[r,r2]).length===2&&L.rows(d,[r,r2]).find(x=>x.localId===first).title==='Titlu modificat'&&!L.rows(d,[r,r2]).some(x=>x.title===r.title));check('favorites include edited local version',L.rows(d,[r,r2],{favorite:true}).length===1);check('filters use edited metadata',L.rows(d,[r,r2],{key:'D'}).length===1);
 d.songs[0].archived=true;check('archive hides original as well',L.rows(d,[r,r2]).length===1&&L.rows(d,[r,r2],{archived:true})[0].localId===first);M.validate(d);
 const personal=M.newSong(d,{title:'Cântare nouă',lyrics:'Text personal',categories:'Tineri',key:'F'});check('new songs appear beside shared songs',L.rows(d,[r,r2]).some(x=>x.localId===personal.id)&&L.rows(d,[r,r2]).length===2);check('combined facets',L.facets(d,[r,r2]).keys.includes('D')&&L.facets(d,[r,r2]).categories.includes('Laudă'));
 const d2=M.empty(),existing=M.newSong(d2,{title:r.title,lyrics:r.lyrics,categories:'Proprie',key:'A'});check('exact existing song gets source without overwrite',L.materialize(d2,r,'https://example.invalid')===existing.id&&d2.songs.length===1&&existing.key==='A');M.validate(d2);
 return out
})(globalThis.RModel,globalThis.RLibrary);for(const n of result)console.log('PASS '+n);console.log(result.length+' unified library tests passed');
