// Run against the built Jekyll site. The map is local and these checks do not open GPT.
const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:4000/';
const output = process.argv[3];
// The left inset is the position of the boundary on the shared map viewport.
const inset = () => parseFloat(getComputedStyle(document.querySelector('.satellite-image')).clipPath.split(/\s+/).pop().replace('inset(',''));
async function checkScale(p){
  const scale=p.locator('.view-scale'), label=await scale.locator('[data-distance]').innerText();
  const [n,unit]=label.split(' '), metres=Number(n)*(unit==='km'?1000:1);
  assert.ok([1,2,5].includes(metres/10**Math.floor(Math.log10(metres))));
  const bar=await scale.locator('.scale-bar').boundingBox(), img=await p.locator('.estuary picture img').boundingBox();
  assert.ok(Math.abs(bar.width-metres/10*Math.max(img.width/1920,img.height/1080))<1,'correct distance in CSS pixels');
  assert.ok(bar.width<=93 && bar.width>=35);
  assert.ok((await scale.getAttribute('aria-label')).includes(label));
  const key=await scale.boundingBox();
  const station=p.locator('.map-station');
  if (p.viewportSize().width===1440) {
    const dot=await station.locator('.station-point').boundingBox();
    const bounds=JSON.parse(await p.locator('.satellite-image').getAttribute('data-bounds'));
    const k=Math.max(img.width/1920,img.height/1080);
    const lon=bounds.west+(.5+(dot.x+dot.width/2-img.x-img.width/2)/(1920*k))*(bounds.east-bounds.west);
    const lat=bounds.north-(.5+(dot.y+dot.height/2-img.y-img.height/2)/(1080*k))*(bounds.north-bounds.south);
    assert.ok(Math.abs(lat-61.1043)<.0001 && Math.abs(lon+148.1655)<.0001,'USGS virtual gauge 1 on the registered image');
  } else if (p.viewportSize().width<720) assert.ok(await station.isHidden());
  for(const el of await p.locator('.cover-actions a,.cover-actions button:visible,.view-source a:visible,.view-switch:visible,.station-label:visible').all()){
    const b=await el.boundingBox();
    assert.ok(key.x>=b.x+b.width || key.x+key.width<=b.x || key.y>=b.y+b.height || key.y+key.height<=b.y,'key does not overlap '+await el.innerText());
  }
}
(async()=>{
  if(output) await mkdir(output,{recursive:true});
  const browser=await chromium.launch({channel:process.env.QA_BROWSER||'msedge'});
  try {
    for(const [width,height] of [[1440,900],[390,844],[320,640],[740,360]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<800});
      const errors=[];let maps=0;
      p.on('pageerror',e=>errors.push(e.message));
      p.on('request',r=>{if(r.url().includes('barry-arm-satellite.webp')) maps++});
      await p.goto(base);
      const satellite=p.getByRole('button',{name:'Satellite',exact:true}), photo=p.getByRole('button',{name:'Terrain',exact:true});
      const map=p.locator('.satellite-image');
      await satellite.waitFor();assert.equal(maps,0,'map not downloaded on first paint');
      await p.getByRole('button',{name:'Pause layer comparison'}).click();
      const sat=p.locator('.estuary picture img');await sat.evaluate(el=>el.decode());
      if(output) await p.screenshot({path:join(output,width+'-terrain.jpg'),quality:83});
      await satellite.click();await map.waitFor();
      await p.locator('.estuary[data-view="satellite"]').waitFor();
      assert.equal(await satellite.getAttribute('aria-pressed'),'true');
      assert.ok(await p.locator('[data-credit="satellite"]').isVisible());
      assert.ok(!await p.locator('[data-credit="terrain"]').isVisible());
      await p.waitForFunction(()=>{const edge=parseFloat(getComputedStyle(document.querySelector('.satellite-image')).clipPath.split(/\s+/).pop());return edge>0&&edge<100});
      const crop=el=>[el.getBoundingClientRect().toJSON(),getComputedStyle(el).objectFit,getComputedStyle(el).objectPosition];
      assert.deepEqual(await map.evaluate(crop),await sat.evaluate(crop),'same map viewport and crop');
      await p.waitForFunction(()=>!document.querySelector('.satellite-image').getAnimations().length);
      assert.equal(await p.evaluate(inset),0);
      assert.ok(await map.evaluate(el=>el.complete&&el.naturalWidth===1920&&el.naturalHeight===1080));
      const parent=await p.locator('.estuary').boundingBox();
      if(width>=800){
        await p.mouse.move(parent.x+parent.width*.83,parent.y+parent.height*.37);
        await p.locator('.survey-lens:not([hidden])').waitFor({timeout:4000});
        assert.ok((await p.locator('.survey-lens__surface').evaluate(el=>el.style.backgroundImage)).includes('barry-arm-satellite'));
        assert.match(await p.locator('[data-coordinate]').innerText(),/^61\./);
      }
      assert.ok(await p.locator('.view-row').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await checkScale(p);
      if(output) await p.screenshot({path:join(output,width+'-satellite.jpg'),quality:83});
      if(width>=800){
        await p.locator('.station-label').hover();
        await p.locator('.survey-lens').waitFor({state:'hidden'});
        await p.locator('.ask-launch').hover();
        assert.ok(await p.locator('.survey-lens').isHidden());
      } else assert.ok(await p.locator('.survey-toggle').isHidden());
      await photo.click();await p.waitForFunction(()=>getComputedStyle(document.querySelector('.satellite-image')).clipPath.endsWith('100%)'));
      assert.equal(await photo.getAttribute('aria-pressed'),'true');
      assert.ok(await p.locator('[data-credit="terrain"]').isVisible());
      assert.ok(await p.getByRole('button',{name:'Play layer comparison'}).isVisible(),'manual selection stops playback');
      assert.deepEqual(errors,[]);await p.close();console.log('PASS landscape',width,height);
    }
    const p=await browser.newPage();await p.route('**/barry-arm-satellite.webp',r=>r.abort());
    await p.goto(base);await p.getByRole('button',{name:'Satellite',exact:true}).click();
    await p.locator('[data-view-status]').filter({hasText:'Satellite imagery unavailable'}).waitFor({state:'attached'});
    assert.ok(await p.locator('.estuary picture').isVisible());await p.close();
    const staticPage=await browser.newPage({javaScriptEnabled:false});await staticPage.goto(base);
    assert.ok(!await staticPage.locator('.view-switch').isVisible());assert.ok(await staticPage.locator('[data-credit="terrain"]').isVisible());
    assert.ok(!await staticPage.locator('.view-scale').isVisible()); await staticPage.close();
    const reduced=await browser.newPage({reducedMotion:'reduce'});await reduced.goto(base);
    assert.ok(!await reduced.locator('.view-play').isVisible());
    await reduced.getByRole('button',{name:'Satellite',exact:true}).click();await reduced.locator('.satellite-image').waitFor();
    assert.equal(await reduced.locator('.satellite-image').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
    await reduced.evaluate(()=>scrollTo(0,120)); await reduced.waitForTimeout(100);
    assert.equal(await reduced.locator('.estuary').getAttribute('data-view'),'satellite'); await reduced.close();
    for(const width of [320,1440]){
      const s=await browser.newPage({viewport:{width,height:840}});await s.goto(base);
      const hero=s.locator('.estuary');
      await s.evaluate(()=>scrollTo(0,80));await s.locator('.estuary[data-view="comparison"]').waitFor();
      const start=await s.evaluate(inset); assert.ok(start>0&&start<100);
      await s.evaluate(()=>scrollTo(0,190));
      await s.waitForFunction(v=>parseFloat(document.querySelector('.estuary').style.getPropertyValue('--edge'))<v,start);
      assert.equal(await s.locator('[data-credit]:visible').count(),2); await checkScale(s);
      if(output) await s.screenshot({path:join(output,width+'-scroll-compare.jpg'),quality:86});
      await s.getByRole('button',{name:'Pause layer comparison'}).click();
      const held=await s.evaluate(inset);
      await s.evaluate(()=>scrollTo(0,95));await s.waitForTimeout(100);
      assert.ok(Math.abs(await s.evaluate(inset)-held)<.1,'pause holds the inspected split');
      await s.getByRole('button',{name:'Play layer comparison'}).click();
      await s.evaluate(()=>scrollTo(0,0)); await s.locator('.estuary[data-view="terrain"]').waitFor();
      await s.getByRole('button',{name:'Satellite',exact:true}).click();await s.locator('.estuary[data-view="satellite"]').waitFor();
      await s.evaluate(()=>scrollTo(0,120));await s.waitForTimeout(80);
      assert.equal(await hero.getAttribute('data-view'),'satellite','manual view is locked on scroll');
      await s.setViewportSize({width:width===320?1440:320,height:780});await s.waitForTimeout(120);
      await checkScale(s);await s.close();console.log('PASS scroll curtain, reverse, manual lock, scale after resize',width);
    }
    const auto=await browser.newPage();await auto.clock.install();await auto.goto(base);
    await auto.getByRole('button',{name:'Pause layer comparison'}).waitFor();
    await auto.clock.runFor(7200);await auto.locator('.estuary[data-view="satellite"]').waitFor();
    await auto.clock.runFor(7200);await auto.locator('.estuary[data-view="terrain"]').waitFor();
    await auto.getByRole('button',{name:'Pause layer comparison'}).click();await auto.clock.runFor(40);
    const paused=await auto.locator('.estuary').getAttribute('data-view'), edge=await auto.evaluate(inset);
    await auto.clock.runFor(14400);
    assert.equal(await auto.locator('.estuary').getAttribute('data-view'),paused);assert.equal(await auto.evaluate(inset),edge);await auto.close();
    console.log('PASS image-failure, no JS, reduced motion, auto-cycle, pause');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
