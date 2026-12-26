const {test,expect}=require('@playwright/test');
async function assertFits(page,selector){
 const fields=page.locator(selector);
 await expect(fields.first()).toBeVisible();
 const result=await fields.evaluateAll(inputs=>inputs.map(el=>{
  const b=el.getBoundingClientRect(),p=el.closest('label').getBoundingClientRect();
  return {left:b.left>=p.left-1,right:b.right<=p.right+1,viewport:b.right<=document.documentElement.clientWidth+1,width:b.width>=44};
 }));
 expect(result.every(r=>r.left&&r.right&&r.viewport&&r.width)).toBe(true);
}
test('native date fields stay inside their columns in both themes and at narrow widths',async({page})=>{
 await page.goto('/');
 await page.locator('#nav').getByRole('button',{name:'Istoric',exact:true}).click();
 const dates=page.locator('.history-filters input[type=date]');
 await expect(dates).toHaveCount(2);
 await expect(page.locator('.history-filters .date-placeholder').first()).toBeVisible();
 for(const width of [320,375,390,768,1024]){
  await page.setViewportSize({width,height:900});
  for(const theme of ['light','dark']){
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   await assertFits(page,'.history-filters input[type=date]');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
  }
 }
 await dates.nth(0).fill('2026-12-01');await dates.nth(1).fill('2026-12-26');await dates.nth(1).blur();
 await expect(dates.nth(0)).toHaveValue('2026-12-01');
 await expect(dates.nth(1)).toHaveValue('2026-12-26');
 await expect(page.locator('.history-filters .date-placeholder').first()).toBeHidden();
 await dates.nth(0).fill('');await dates.nth(0).blur();
 await expect(page.locator('.history-filters .date-placeholder').first()).toBeVisible();
 await page.setViewportSize({width:320,height:700});
 await page.locator('#nav').getByRole('button',{name:'Programe',exact:true}).click();
 await page.getByRole('button',{name:'Program nou',exact:true}).click();
 await assertFits(page,'dialog input[type=date]');
 await expect(page.locator('dialog input[type=date]')).not.toHaveValue('');
});
