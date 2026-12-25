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
