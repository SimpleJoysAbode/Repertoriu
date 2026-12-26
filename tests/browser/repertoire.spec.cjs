const {test,expect}=require('@playwright/test');
async function addSong(page,title='Cântare de test'){
 await page.getByRole('button',{name:'Adaugă',exact:true}).click();
 await page.getByLabel('Titlu',{exact:true}).fill(title);
 await page.locator('input[name=key]').fill('Sol major');
 await page.locator('input[name=categories]').fill('Crăciun, Laudă');
 await page.locator('textarea[name=lyrics]').fill('[Strofa 1]\\n{G}Text de test\\n\\n[Refren ×2]\\nRând de refren'.replace(/\\n/g,'\n'));
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await expect(page.getByRole('heading',{name:title})).toBeVisible();
}
test('create, search without accents, lyrics, worship safety and history',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await addSong(page);
 await expect(page.locator('.chorus')).toBeVisible();
 await expect(page.locator('.chord')).toHaveCount(0);
 await page.getByLabel('Acorduri',{exact:true}).check();
 await expect(page.locator('.chord')).toHaveText('G');
 await page.getByRole('button',{name:'Mod slujbă',exact:true}).click();
 await expect(page.getByRole('button',{name:'Audio',exact:true})).toHaveCount(0);
 await expect(page.locator('#audio-status')).toBeHidden();
 await page.getByRole('button',{name:'Ieși din mod slujbă'}).click();
 await page.getByRole('button',{name:'Marchează ca interpretată'}).click();
 await page.getByLabel('Biserica / locația').fill('Biserica Test');
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await expect(page.getByText('Ultima interpretare:',{exact:false})).toContainText('Biserica Test');
 await page.getByRole('button',{name:'Înapoi',exact:true}).click();
 await page.getByRole('searchbox',{name:'Caută cântări'}).fill('cantare');
 await expect(page.locator('.row-title')).toContainText('Cântare de test');
 await page.reload();await expect(page.locator('.row-title')).toContainText('Cântare de test');
 expect(errors).toEqual([]);
});
test('program planning does not create performances',async({page})=>{
 await page.goto('/');await addSong(page);
 await page.locator('#nav').getByRole('button',{name:'Programe'}).click();
 await page.getByRole('button',{name:'Program nou'}).click();
 await page.getByLabel('Denumire').fill('Duminică');
 await page.getByLabel('Biserica / locația').fill('Biserica Test');
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await page.getByRole('button',{name:'Adaugă cântare',exact:true}).click();
 await page.getByLabel('Cântare',{exact:true}).selectOption({label:'Cântare de test'});
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await expect(page.getByText('0 / 1 cântări marcate ca interpretate')).toBeVisible();
 await page.locator('#nav').getByRole('button',{name:'Istoric'}).click();
 await expect(page.getByText('Nu există interpretări pentru filtrele alese.')).toBeVisible();
});

test('audio is never started by navigation or cancelling; explicit confirmation is required',async({page})=>{
 await page.addInitScript(()=>{
  window.__playCalls=0;
  Object.defineProperty(HTMLMediaElement.prototype,'play',{configurable:true,value:function(){window.__playCalls++;return Promise.resolve()}});
 });
 await page.goto('/');await addSong(page);
 const count=()=>page.evaluate(()=>window.__playCalls);
 expect(await count()).toBe(0);
 await page.getByRole('button',{name:'Audio',exact:true}).click();
 await page.getByRole('button',{name:'Importă fișier'}).click();
 const wav=Buffer.alloc(44+1600);wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(1600,40);
 await page.getByLabel('Tip',{exact:true}).selectOption('backing');
 await page.getByLabel('Fișier',{exact:false}).first().setInputFiles({name:'test-silence.wav',mimeType:'audio/wav',buffer:wav});
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await expect(page.getByText('test-silence',{exact:true})).toBeVisible();
 expect(await count()).toBe(0);
 await page.getByRole('button',{name:'Deschide audio',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await page.getByRole('button',{name:'Anulează',exact:true}).click();
 expect(await count()).toBe(0);
 await page.getByRole('button',{name:'Deschide audio',exact:true}).click();
 await page.getByRole('button',{name:'Pornește audio',exact:true}).click();
 await expect.poll(count).toBe(1);
 await page.getByRole('button',{name:'Mod slujbă',exact:true}).click();
 await expect(page.locator('#audio-status')).toBeHidden();
 await expect(page.getByRole('button',{name:'Audio',exact:true})).toHaveCount(0);
 expect(await count()).toBe(1);
});
test('explicit program confirmation creates one history entry',async({page})=>{
 await page.goto('/');await addSong(page);
 await page.locator('#nav').getByRole('button',{name:'Programe'}).click();
 await page.getByRole('button',{name:'Program nou'}).click();
 await page.getByLabel('Denumire').fill('Program test');
 await page.getByLabel('Biserica / locația').fill('Biserica Test');
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await page.getByRole('button',{name:'Adaugă cântare',exact:true}).click();
 await page.getByLabel('Cântare',{exact:true}).selectOption({label:'Cântare de test'});
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await page.getByRole('button',{name:'Marchează',exact:true}).click();
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await expect(page.getByText('1 / 1 cântări marcate ca interpretate')).toBeVisible();
 await page.locator('#nav').getByRole('button',{name:'Istoric'}).click();
 await expect(page.getByText('1 interpretări · 1 cântări')).toBeVisible();
});
test('local library remains available after going offline',async({page,context})=>{
 await page.goto('/');await addSong(page);
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});
 await page.reload();
 await expect(page.locator('.row-title')).toContainText('Cântare de test');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);
 await page.reload();
 await expect(page.locator('.row-title')).toContainText('Cântare de test');
 await context.setOffline(false);
});

test('OpenSong catalog imports XML, preserves chorus and source, avoids duplicate',async({page})=>{
 await page.goto('/');
 await page.locator('#nav').getByRole('button',{name:'Setări',exact:true}).click();
 await page.getByRole('button',{name:'Administrare colecție',exact:true}).click();
 await page.getByText('Import local opțional',{exact:true}).click();
 const xml='<song><title>Cântare demonstrativă</title><author>Autor Test</author><key>G</key><theme>Crăciun</theme><lyrics>[V1]&#10; Text original de test&#10;[C]&#10; Refren original de test</lyrics></song>';
 await page.getByLabel('Alege arhiva ZIP sau fișierele OpenSong').setInputFiles({name:'demo.xml',mimeType:'application/xml',buffer:Buffer.from(xml)});
 await page.getByRole('button',{name:'Importă arhiva',exact:true}).click();
 await expect(page.getByText('1 rezultate · 1 în catalog')).toBeVisible();
 await page.getByRole('searchbox',{name:'Caută catalogul'}).fill('cantare demonstrativa');
 await page.getByRole('button',{name:/Cântare demonstrativă/}).click();
 await expect(page.getByRole('dialog').locator('.chorus')).toBeVisible();
 await page.getByRole('button',{name:'Adaugă în repertoriu',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Cântare demonstrativă'})).toBeVisible();
 await expect(page.getByText('Resurse Creștine – OpenSong · Autor Test')).toBeVisible();
 await expect(page.locator('.chorus')).toBeVisible();
});

test('shared collection is visible in the main library and opens as an editable song without an import',async({page})=>{
 const crypto=require('node:crypto'),hash=s=>crypto.createHash('sha256').update(s).digest('hex'),version='c'.repeat(16),id='d'.repeat(64);
 const row={id,title:'Cântare comună de test',author:'Autor Test',key:'G',number:'13',categories:['Crăciun'],shard:0};
 const index=JSON.stringify([row]),part=JSON.stringify([{...row,lyrics:'[Strofa 1]\\nText original de test\\n\\n[Refren]\\nRefren test'.replace(/\\n/g,'\n'),copyright:'',presentation:'',ccli:'',filename:'test.xml'}]);
 const prefix='catalog/'+version+'/',manifest={schema:1,state:'ready',version,count:1,index:{path:prefix+'index.json',sha256:hash(index)},shards:[{path:prefix+'part-0000.json',sha256:hash(part),count:1}]};
 await page.route('**/catalog/manifest.json',r=>r.fulfill({json:manifest}));
 await page.route('**/'+prefix+'index.json',r=>r.fulfill({body:index,contentType:'application/json'}));
 await page.route('**/'+prefix+'part-0000.json',r=>r.fulfill({body:part,contentType:'application/json'}));
 await page.goto('/');
 await expect(page.locator('.row-title')).toContainText(row.title);
 await page.getByRole('button',{name:/Cântare comună de test/}).click();
 await expect(page.getByRole('heading',{name:row.title})).toBeVisible();
 await page.getByRole('button',{name:'Editează',exact:true}).click();
 await page.getByLabel('Titlu',{exact:true}).fill('Cântare modificată de test');
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Cântare modificată de test'})).toBeVisible();
 await page.getByRole('button',{name:'Înapoi',exact:true}).click();
 await expect(page.locator('.row-title')).toHaveCount(1);
 await expect(page.locator('.row-title')).toContainText('Cântare modificată de test');
 await addSong(page,'Cântare proprie de test');
 await page.getByRole('button',{name:'Înapoi',exact:true}).click();
 await expect(page.locator('.row-title')).toHaveCount(2);
});

test('compressed GitHub collection loads in unified list, including full lyrics search',async({page})=>{
 const crypto=require('node:crypto'),zlib=require('node:zlib');
 const row={id:'e'.repeat(64),title:'Cântare comprimată',author:'Autor Test',key:'',number:'',categories:[],lyrics:'[Strofa 1]\\nText unic demonstrativ'.replace(/\\n/g,'\n'),copyright:'',presentation:'V1',ccli:'',filename:'test - 123',sourceId:'123'};
 const gz=zlib.gzipSync(JSON.stringify({schema:1,songs:[row]})),hash=crypto.createHash('sha256').update(gz).digest('hex');
 await page.route('**/catalog/manifest.json',r=>r.fulfill({json:{schema:1,state:'awaiting-source',count:0,index:null,shards:[],packed:{path:'repertoriu-cantari.json.gz',sha256:hash,count:1}}}));
 await page.route('https://raw.githubusercontent.com/SimpleJoysAbode/Repertoriu/catalog-data/repertoriu-cantari.json.gz?**',r=>r.fulfill({body:gz,contentType:'application/gzip',headers:{'Access-Control-Allow-Origin':'*'}}));
 await page.goto('/');await expect(page.locator('.row-title')).toContainText(row.title);
 await expect(page.locator('.row')).not.toContainText('null');
 await expect(page.locator('.row .key')).toHaveCount(0);
 await page.getByRole('searchbox',{name:'Caută cântări'}).fill('unic demonstrativ');
 await expect(page.locator('.row-title')).toContainText(row.title);
 await page.getByRole('button',{name:/Cântare comprimată/}).click();
 await expect(page.getByRole('heading',{name:row.title})).toBeVisible();
 await expect(page.getByRole('button',{name:'Editează',exact:true})).toBeVisible();
});

test('worship lyrics center and repeated A+ taps change font not viewport',async({page})=>{
 await page.goto('/');await addSong(page);
 await page.getByRole('button',{name:'Mod slujbă',exact:true}).click();
 const before=await page.locator('.lyrics').evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
 for(let i=0;i<4;i++)await page.getByRole('button',{name:'A+',exact:true}).click();
 const after=await page.locator('.lyrics').evaluate(e=>({font:parseFloat(getComputedStyle(e).fontSize),align:getComputedStyle(e).textAlign,scale:visualViewport?.scale||1}));
 expect(after.font).toBe(before+8);expect(after.align).toBe('center');expect(after.scale).toBe(1);
 await expect(page.getByRole('button',{name:'A+',exact:true})).toHaveCSS('touch-action','manipulation');
});
test('song numbers are hidden by default and can be enabled',async({page})=>{
 await page.goto('/');await addSong(page);await expect(page.locator('.songhead .caption')).toHaveCount(0);await page.getByRole('button',{name:'Înapoi',exact:true}).click();await expect(page.locator('.list-pane .num')).toHaveCount(0);
 await page.locator('#nav').getByRole('button',{name:'Setări',exact:true}).click();await page.getByLabel('Afișează numerele cântărilor').check();await page.locator('#nav').getByRole('button',{name:'Cântări',exact:true}).click();await expect(page.locator('.list-pane .num')).toHaveText('P001');
});
test('startup indicates loading and transitions to library',async({page})=>{
 let release;const hold=new Promise(resolve=>{release=resolve});
 await page.route('**/catalog/manifest.json',async r=>{await hold;await r.fulfill({json:{schema:1,state:'awaiting-source',count:0,index:null,shards:[]}})});
 await page.goto('/');try{await expect(page.locator('#startup')).toBeVisible();await expect(page.locator('#startup-progress')).toBeVisible()}finally{release()}
 await expect(page.locator('#startup')).toHaveCount(0);await expect(page.getByRole('heading',{name:'Cântări',exact:true})).toBeVisible();
});

test('search filters survive song and tab navigation',async({page})=>{
 await page.goto('/');await addSong(page);
 await page.getByRole('button',{name:'Înapoi',exact:true}).click();
 const q=page.getByRole('searchbox',{name:'Caută cântări'});
 await q.fill('cantare de test');
 await expect(page.locator('.row-title')).toContainText('Cântare de test');
 await page.getByRole('button',{name:/Cântare de test/}).click();
 await page.getByRole('button',{name:'Înapoi',exact:true}).click();
 await expect(q).toHaveValue('cantare de test');
 await expect(page.locator('.row-title')).toContainText('Cântare de test');
 await page.locator('#nav').getByRole('button',{name:'Setări',exact:true}).click();
 await expect(page.getByText('Instalare și utilizare',{exact:true})).toHaveCount(0);
 await page.locator('#nav').getByRole('button',{name:'Cântări',exact:true}).click();
 await expect(q).toHaveValue('cantare de test');
 await expect(page.locator('.row-title')).toContainText('Cântare de test');
 await page.getByRole('button',{name:'Filtre',exact:true}).click();
 await page.getByRole('button',{name:'Categorie: Toate categoriile',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await page.getByRole('dialog').getByRole('button',{name:'Toate categoriile',exact:true}).click();
 await expect(page.locator('.row-title')).toContainText('Cântare de test');
});
test('wake button toggles, including unsupported screen lock',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{throw Error('not supported')}}}));
 await page.goto('/');await addSong(page);
 const b=page.locator('.lyrics-tools [data-awake]');
 await b.click();await expect(b).toHaveAttribute('aria-pressed','true');await expect(b).toHaveAttribute('data-locked','false');
 await b.click();await expect(b).toHaveAttribute('aria-pressed','false');
});

test('compact reading layout has one toolbar and subtle repetition markers',async({page})=>{
 await page.goto('/');await addSong(page);
 await page.getByRole('button',{name:'Editează',exact:true}).click();
 await page.locator('textarea[name=lyrics]').fill('[Strofa 1]\n/: Text demonstrativ :/\n/: Prima linie\nA doua linie :/\n\n[Refren]\nRefren de test');
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await page.getByRole('button',{name:'Mod slujbă',exact:true}).click();
 await expect(page.locator('.worship-toolbar')).toHaveCount(1);
 await expect(page.locator('.worship-toolbar')).toBeVisible();
 await expect(page.locator('.repeat-literal')).toHaveText(['/:',':/','/:',':/']);
 expect(await page.locator('.lyricline').allTextContents()).toEqual(['/: Text demonstrativ :/','/: Prima linie','A doua linie :/','Refren de test']);
 await expect(page.locator('.repeat-tag')).toHaveCount(0);
 await expect(page.locator('.lyrics')).toHaveCSS('text-align','center');
 await expect(page.locator('.worship-toolbar [data-awake]')).toBeVisible();
 await expect(page.getByRole('button',{name:'Ieși din mod slujbă',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Ieși din mod slujbă',exact:true}).click();
 await page.getByRole('button',{name:'Înapoi',exact:true}).click();
 await expect(page.locator('#library-filter-panel')).toBeHidden();
 await page.getByRole('button',{name:'Filtre',exact:true}).click();
 await expect(page.locator('#library-filter-panel')).toBeVisible();
});
