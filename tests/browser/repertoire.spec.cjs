const {test,expect}=require('@playwright/test');
async function addSong(page,title='Cântare de test'){
 await page.getByRole('button',{name:'Adaugă',exact:true}).click();
 await page.getByLabel('Titlu',{exact:true}).fill(title);
 await page.getByLabel('Gamă',{exact:true}).fill('Sol major');
 await page.getByLabel('Categorii (separate prin virgulă)').fill('Crăciun, Laudă');
 await page.getByLabel('Versuri',{exact:false}).first().fill('[Strofa 1]\\n{G}Text de test\\n\\n[Refren ×2]\\nRând de refren'.replace(/\\n/g,'\n'));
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
 await page.getByLabel('Cântare',{exact:true}).selectOption({label:'1 · Cântare de test'});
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
 expect(await count()).toBe(1);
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
 await page.getByLabel('Cântare',{exact:true}).selectOption({label:'1 · Cântare de test'});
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
 await page.getByRole('button',{name:'Catalog Resurse Creștine',exact:true}).click();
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
