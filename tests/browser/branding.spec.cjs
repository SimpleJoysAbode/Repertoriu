const {test,expect}=require('@playwright/test');
test('Laudă branding remains legible on both themes without changing the image',async({page})=>{
 await page.goto('/');
 await expect(page).toHaveTitle('Laudă');
 await page.locator('#nav').getByRole('button',{name:'Setări',exact:true}).click();
 const logo=page.locator('.brand img');
 await expect(logo).toBeVisible();
 await expect(logo).toHaveAttribute('src','./icon-192.png?v=101');
 const light=await logo.evaluate(e=>({src:e.currentSrc,loaded:e.complete&&e.naturalWidth===192,ring:getComputedStyle(e).outlineColor,filter:getComputedStyle(e).filter}));
 await page.getByRole('button',{name:'Întunecat',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 const dark=await logo.evaluate(e=>({src:e.currentSrc,loaded:e.complete&&e.naturalWidth===192,ring:getComputedStyle(e).outlineColor,filter:getComputedStyle(e).filter}));
 expect(light.loaded&&dark.loaded).toBe(true);expect(light.src).toBe(dark.src);expect(light.ring).not.toBe(dark.ring);expect(light.filter).toBe('none');expect(dark.filter).toBe('none');
 await page.getByRole('button',{name:'Luminos',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await expect(page.getByText('Laudă · 0.9.11',{exact:true})).toBeVisible();
});
