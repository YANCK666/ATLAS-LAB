const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.AtlasTerrain&&window.AtlasHydrology&&window.AtlasLayers,{},{timeout:90000});
 await page.locator('#mapSearchButton').evaluate(e=>e.click());
 assert.equal(await page.locator('#universalSearch').evaluate(e=>e.hidden),false);
 await page.locator('#closeAtlasSearch').evaluate(e=>e.click());
 await page.locator('#mapSearchButton').evaluate(e=>e.click());
 assert.equal(await page.locator('#universalSearch').evaluate(e=>e.hidden),false);
 for(const id of ['atlas-weather-wind','atlas-weather-cloud','atlas-weather-rain','atlas-weather-snow','atlas-hydro-rivers','atlas-hydro-lakes'])assert.equal(await page.locator('#'+id).count(),1,id);
 const marine=await page.request.get('https://marine-api.open-meteo.com/v1/marine?latitude=-24&longitude=-46&hourly=ocean_current_velocity,ocean_current_direction&forecast_days=1');
 assert.ok(marine.ok(),'Marine HTTP '+marine.status());
 const data=await marine.json();assert.ok(data.hourly?.time?.length);
 assert.deepEqual(errors,[]);
 console.log('Browser smoke and marine source checks passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
