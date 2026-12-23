import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {fresh} from '../src/model.ts';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-gpu']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const save={...fresh(),gold:10000};
 await page.addInitScript(s=>localStorage.setItem('abyss-fishing-v2',JSON.stringify(s)),save);
 await page.goto(process.env.ABYSS_URL||'http://127.0.0.1:5173');
 await page.waitForSelector('#game canvas');
 const tap=async id=>{console.log(id);await page.locator('#'+id).tap({timeout:8000})};
 const close=async()=>{await tap('close-modal');await page.waitForSelector('#modal',{state:'hidden'})};
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('abyss-fishing-v2')));
 await tap('toggle');await tap('shop');
 for(const id of ['line','reel','rod-up','boat-up'])await tap(id);
 await close();
 const after=await read();
 assert.ok(after.line[0]&&after.reel[0]);
 assert.equal(after.rod,1);assert.equal(after.boat,1);
 await tap('depth');await tap('deep');assert.equal((await read()).layer,'deep');
 await tap('depth');await tap('shallow');assert.equal((await read()).layer,'shallow');
 await tap('sound');assert.notEqual((await read()).sound,save.sound);
 await tap('aim-kelp');await tap('cast-aim');await tap('bait-cancel');
 await tap('aim-shoal');await tap('cast');await tap('escape');
 await tap('toggle');await tap('book');await page.selectOption('#rarity','4');
 assert.ok(await page.locator('.fish-card').count()>0);
 assert.equal(await page.locator('.fish-card:not([data-tier="4"])').count(),0);
 await close();
 for(const [width,height] of [[390,844],[844,390],[1280,720],[1366,768],[1440,900],[1920,1080]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(400);
  const issues=await page.evaluate(()=>[...document.querySelectorAll('#deck button')].filter(b=>{
   const r=b.getBoundingClientRect();
   return r.width&&(r.left<0||r.bottom>innerHeight+1||r.right>innerWidth+1||r.top<0||r.height<44||b.scrollWidth>b.clientWidth+2);
  }).map(b=>b.id));
  console.log(width,issues);
  if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+'/'+width+'.png'});
  if(issues.length)errors.push({width,issues});
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
