// Run against a built Jekyll site; these checks never send a question.
const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:4000/';
const output = process.argv[3];

async function checkMap(p, region) {
  const ny = region==='terrain';
  await p.locator('.estuary[data-view="'+region+'"]').waitFor();
  const img = p.locator(ny ? '.estuary picture:not(.satellite-cover) img' : '.satellite-image');
  await img.evaluate(el=>el.decode());
  const geometry = await img.evaluate(async el=>{
    const source=new Image();source.src=el.currentSrc;await source.decode();
    return [source.naturalWidth,source.naturalHeight];
  });
  assert.ok([1120,1680,2400].includes(geometry[0]));
  assert.equal(geometry[0]*9,geometry[1]*16,'all responsive images retain the full geographic extent');
  const active = p.locator('button[data-view][aria-pressed=true]');
  assert.equal(await active.innerText(),ny ? 'Landslides' : 'Floods');
  const caption = p.locator('[data-credit]:visible');
  assert.equal(await caption.count(),1);
  assert.match(await caption.innerText(),ny ? /Hudson Highlands/ : /Pearl River/);
  assert.equal(await caption.locator('.study-link').getAttribute('href'),
    ny ? '#project-landslide-mapping' : '#paper-10-1016-j-gsf-2026-102355');
  const scale=p.locator('.view-scale'), label=await scale.locator('[data-distance]').innerText();
  const [n,unit]=label.split(' '), metres=Number(n)*(unit==='km'?1000:1);
  assert.ok([1,2,5].includes(metres/10**Math.floor(Math.log10(metres))));
  const bar=await scale.locator('.scale-bar').boundingBox(), box=await img.boundingBox();
  const step=ny ? 12 : 36;
  assert.ok(Math.abs(bar.width-metres/step*Math.max(box.width/2400,box.height/1350))<1,'regional scale at map centre');
  assert.ok(bar.width<=93 && bar.width>=27);
  assert.ok((await scale.getAttribute('aria-label')).includes(label));
  const key=await scale.boundingBox();
  for(const el of await p.locator('.cover-actions a,.cover-actions button:visible,[data-credit]:visible a,.view-switch:visible').all()){
    const b=await el.boundingBox();
    assert.ok(key.x>=b.x+b.width || key.x+key.width<=b.x || key.y>=b.y+b.height || key.y+key.height<=b.y,'key overlaps '+await el.innerText());
  }
  assert.ok(await p.locator('.view-row').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  const labelText=await p.locator('[data-coordinate]').textContent();
  assert.match(labelText,ny ? /41\.344.*N.*74\.044.*W/ : /22\.337.*N.*113\.521.*E/);
}

(async()=>{
  if(output) await mkdir(output,{recursive:true});
  const browser=await chromium.launch({channel:process.env.QA_BROWSER||'msedge'});
  try {
    for (const [width,height] of [[1440,900],[390,844],[320,640],[740,360]]) {
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<800,
        deviceScaleFactor:width===390 ? 3 : width===1440 ? 2 : 1});
      p.setDefaultTimeout(5200);
      const errors=[]; let loads=0;
      p.on('pageerror',e=>errors.push(e.message));
      p.on('request',r=>{if(r.url().includes('pearl-delta-2022')) loads++});
      await p.goto(base);
      await p.evaluate(()=>document.fonts.ready);
      assert.doesNotMatch(await p.locator('body').innerText(),/Barry Arm|Gauge 1/);
      const play=p.locator('.view-play'), terrain=p.getByRole('button',{name:'Landslides',exact:true});
      const satellite=p.getByRole('button',{name:'Floods',exact:true});
      await play.click(); await checkMap(p,'terrain');
      assert.equal(loads,0,'secondary map stays lazy');
      if(output) await p.screenshot({path:join(output,width+'-terrain.jpg'),quality:86});
      await satellite.click(); await checkMap(p,'satellite');
      if (width===390 || width===1440) {
        const urls=await p.locator('.estuary picture img').evaluateAll(images=>images.map(img=>img.currentSrc));
        const suffix=width===390 ? '-1680.webp' : '.webp';
        assert.ok(urls[0].endsWith('hudson-relief'+suffix));
        assert.ok(urls[1].endsWith('pearl-delta-2022'+suffix));
      }
      await p.waitForFunction(()=>getComputedStyle(document.querySelector('.satellite-image')).opacity==='1');
      assert.match(await play.getAttribute('aria-label'),/Play region/);
      if(output) await p.screenshot({path:join(output,width+'-satellite.jpg'),quality:86,scale:'css'});
      if(width>=800) {
        const area=await p.locator('.estuary').boundingBox();
        await p.mouse.move(area.width*.84,area.y+area.height*.3);
        await p.locator('.survey-lens:not([hidden])').waitFor();
        assert.match(await p.locator('.survey-lens__surface').evaluate(el=>el.style.backgroundImage),/pearl-delta/);
        assert.match(await p.locator('[data-coordinate]').textContent(),/113\..+ E$/);
        await p.locator('.study-link:visible').hover();
        await p.locator('.survey-lens').waitFor({state:'hidden'});
        await p.locator('.ask-launch').hover();
        assert.ok(await p.locator('.survey-lens').isHidden());
      } else assert.ok(await p.locator('.survey-toggle').isHidden());
      await terrain.click(); await checkMap(p,'terrain');
      await p.waitForFunction(()=>getComputedStyle(document.querySelector('.satellite-image')).opacity==='0');
      await p.evaluate(()=>scrollTo(0,210)); await p.waitForTimeout(100);
      assert.equal(await p.locator('.estuary').getAttribute('data-view'),'terrain','manual view persists on scroll');
      await p.evaluate(()=>scrollTo(0,0));
      await p.setViewportSize({width:width===1440?320:1440,height:780});
      await p.waitForTimeout(100); await checkMap(p,'terrain');
      await p.locator('.study-link:visible').click();
      assert.equal(new URL(p.url()).hash,'#project-landslide-mapping');
      assert.deepEqual(errors,[]); await p.close();
      console.log('PASS study links, direction, calibrated scale, lens, resize',width);
    }
    const p=await browser.newPage();
    await p.route('**/pearl-delta-2022*.webp',r=>r.abort());
    await p.goto(base);await p.locator('button[data-view=satellite]').click();
    await p.locator('[data-view-status]').filter({hasText:/imagery unavailable/}).waitFor({state:'attached'});
    await checkMap(p,'terrain');await p.close();
    const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base);
    assert.ok(await plain.locator('.view-switch').isHidden());
    assert.ok(await plain.locator('[data-credit=terrain]').isVisible());
    assert.ok(await plain.locator('.view-scale').isHidden());await plain.close();
    const reduced=await browser.newPage({reducedMotion:'reduce'});await reduced.goto(base);
    assert.ok(await reduced.locator('.view-play').isHidden());
    await reduced.locator('button[data-view=satellite]').click();
    await checkMap(reduced,'satellite');
    assert.equal(await reduced.locator('.satellite-image').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
    await reduced.locator('.study-link:visible').click();
    assert.equal(new URL(reduced.url()).hash,'#paper-10-1016-j-gsf-2026-102355');await reduced.close();
    for (const width of [320,1440]) {
      const s=await browser.newPage({viewport:{width,height:840}});
      await s.goto(base);await s.waitForTimeout(120);
      await s.evaluate(()=>scrollTo(0,200));await checkMap(s,'satellite');
      await s.evaluate(()=>scrollTo(0,0));await checkMap(s,'terrain');
      await s.close();
    }
    const auto=await browser.newPage();await auto.clock.install();await auto.goto(base);
    await auto.getByRole('button',{name:'Pause region slideshow'}).waitFor();
    await auto.clock.runFor(8800);await auto.locator('.estuary[data-view=satellite]').waitFor();
    await auto.clock.runFor(8800);await auto.locator('.estuary[data-view=terrain]').waitFor();
    await auto.locator('.view-play').click();
    await auto.clock.runFor(9000);
    assert.equal(await auto.locator('.estuary').getAttribute('data-view'),'terrain');
    await auto.locator('.view-play').click();await auto.clock.runFor(8800);
    await auto.locator('.estuary[data-view=satellite]').waitFor({timeout:3000});await auto.close();
    console.log('PASS image failure, no JS, reduced motion, scroll, auto-cycle, pause');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
