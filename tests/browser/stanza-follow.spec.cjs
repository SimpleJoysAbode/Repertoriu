const {test,expect}=require('@playwright/test');
test('follow highlights a whole stanza, stays still within it and releases microphone on exit',async({page})=>{
 await page.addInitScript(()=>{
  window.SpeechRecognition=class {
   start(){window.testRecognition=this;this.onstart?.()}
   abort(){window.recognitionAborted=true}
  };
  window.webkitSpeechRecognition=window.SpeechRecognition;
  window.sayTestWords=text=>{const r=window.testRecognition;if(r){const result=[{transcript:text}];result.isFinal=true;r.onresult?.({results:[result],resultIndex:0})}};
 });
 await page.goto('/');
 await page.getByRole('button',{name:'Adaugă',exact:true}).click();
 await page.getByLabel('Titlu',{exact:true}).fill('Cântare de test vocal');
 await page.locator('textarea[name=lyrics]').fill('[Strofa 1]\nÎn zori lumina blândă răsare peste munte\nPe cărarea veche pășesc cu nădejde\n\n[Refren]\nRidicăm glasuri pline de bucurie veșnică\nÎn pacea sfântă inimile noastre cântă\n\n[Strofa 2]\nPrin furtuni puternice găsim mereu adăpost');
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await page.getByRole('button',{name:'Mod slujbă',exact:true}).click();
 await expect(page.locator('.current-stanza')).toHaveCount(0);
 await page.getByRole('button',{name:/Motor vocal: local|Alege motorul vocal/}).click();
 await page.getByRole('button',{name:'Motor browser',exact:true}).click();
 await expect(page.locator('.follow-mic')).toHaveAttribute('data-phase','listening');
 await page.evaluate(()=>window.sayTestWords('in zori lumina blanda rasare peste munte'));
 await expect(page.locator('.current-stanza')).toHaveAttribute('data-follow-section','0');
 await expect(page.locator('[data-follow-section="1"]')).toBeHidden();
 await page.getByRole('button',{name:'Verificare',exact:true}).click();
 await expect(page.locator('.follow-diagnostic-text')).toContainText('in zori lumina blanda rasare peste munte');
 await page.getByRole('button',{name:'Verificare',exact:true}).click();
 await page.getByRole('button',{name:'Toate strofele',exact:true}).click();
 await expect(page.locator('[data-follow-section="1"]')).toBeVisible();
 await page.getByRole('button',{name:'Doar strofa',exact:true}).click();
 await page.evaluate(()=>window.sayTestWords('pe cararea veche pasesc cu nadejde'));
 await expect(page.locator('.current-stanza')).toHaveAttribute('data-follow-section','0');
 await page.evaluate(()=>window.sayTestWords('ridicam glasuri pline de bucurie vesnica'));
 await expect(page.locator('.current-stanza')).toHaveAttribute('data-follow-section','1');
 await expect(page.locator('.current-stanza .lyricline')).toHaveCount(2);
 await expect(page.locator('[data-follow-section="0"]')).toBeHidden();
 await expect(page.locator('[data-follow-section="1"]')).toBeVisible();
 await page.getByRole('button',{name:'Strofa următoare',exact:true}).click();
 await expect(page.locator('.current-stanza')).toHaveAttribute('data-follow-section','2');
 await page.evaluate(()=>window.sayTestWords('ridicam glasuri pline de bucurie vesnica'));
 await expect(page.locator('.current-stanza')).toHaveAttribute('data-follow-section','2');
 await page.getByRole('button',{name:'Ieși din mod slujbă',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.recognitionAborted)).toBe(true);
 await expect(page.locator('.stanza-follow')).toHaveCount(0);
});

test('worship lyrics scroll inside their own viewport in landscape without entering toolbar',async({page})=>{
 await page.setViewportSize({width:1024,height:768});
 await page.goto('/');
 await page.getByRole('button',{name:'Adaugă',exact:true}).click();
 await page.getByLabel('Titlu',{exact:true}).fill('Test zonă de derulare');
 await page.locator('textarea[name=lyrics]').fill(Array.from({length:14},(_,i)=>'[Strofa '+(i+1)+']\nCuvinte distincte pentru strofa '+(i+1)+'\nUn vers suficient de lung pentru afișare\nAl treilea vers pentru verificare').join('\n\n'));
 await page.getByRole('button',{name:'Salvează',exact:true}).click();
 await page.getByRole('button',{name:'Mod slujbă',exact:true}).click();
 const reader=page.locator('.worship-scroll');
 await expect(reader).toBeVisible();
 await expect(page.locator('html')).toHaveClass(/worship-active/);
 const before=await page.locator('.worship-toolbar').boundingBox();
 const range=await reader.evaluate(e=>e.scrollHeight-e.clientHeight);expect(range).toBeGreaterThan(100);
 await reader.evaluate(e=>e.scrollTop=500);
 await expect.poll(()=>reader.evaluate(e=>e.scrollTop)).toBeGreaterThan(100);
 const after=await page.locator('.worship-toolbar').boundingBox();
 expect(Math.abs(after.y-before.y)).toBeLessThan(2);
 expect(await page.evaluate(()=>window.scrollY)).toBe(0);
 const b=await reader.boundingBox();expect(b.y).toBeGreaterThanOrEqual(after.y+after.height-1);
 await page.getByRole('button',{name:'Ieși din mod slujbă',exact:true}).click();
 await expect(page.locator('html')).not.toHaveClass(/worship-active/);
});
