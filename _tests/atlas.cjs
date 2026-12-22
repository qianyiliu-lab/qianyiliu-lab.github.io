// Run against the local Jekyll build. No requests to Scholar or to the AI backend.
const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:4000/';
const shots = process.argv[3];

(async () => {
  if (shots) await mkdir(shots, {recursive:true});
  const browser = await chromium.launch({channel:process.env.QA_BROWSER || 'msedge'});
  try {
    for (const [width,height] of [[1440,900],[390,844],[320,640],[740,360]]) {
      const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      await page.route('https://*.workers.dev/**', route => route.abort());
      const stamp = new Date().toISOString();
      const stats = {schema_version:2,source:'google_scholar',scholar_id:'UmPI1h0AAAAJ',checked_at:stamp,
        citedby:50,updated:stamp,hindex:2,hindex_updated:stamp,cites_per_year:{2024:14,2025:9,2026:5},years_updated:stamp};
      await page.route('**/gs_data.json', route => route.fulfill({json:stats,headers:{'access-control-allow-origin':'*'}}));
      await page.addInitScript(deny => Object.defineProperty(navigator, 'clipboard', {value:{
        async writeText(value) { if (deny) throw Error('Permission denied'); window.copied = value; }
      }}),width<800);
      await page.goto(base);
      const shot = async name => { if (shots) await page.screenshot({path:join(shots,width+'-'+name+'.jpg'),quality:87}); };
      await page.locator('#scholar-trend summary').click();
      assert.match(await page.locator('#scholar-h').innerText(),/h-index: 2/);
      assert.equal(await page.locator('#scholar-trend li').count(),3);
      await page.evaluate(() => document.querySelector('#publications').scrollIntoView());
      await shot('papers');
      const buttons = page.locator('.copy-bib');
      assert.equal(await buttons.count(),await page.locator('.paper[id]').count());
      assert.equal(await page.locator('#paper-10-1016-j-envsoft-2026-107291 .copy-bib').count(),1);
      for (const button of await buttons.all()) {
        await button.click();
        const entry = width<800 ? await button.locator('..').locator('textarea').inputValue() : await page.evaluate(()=>window.copied);
        assert.match(entry,/^@article\{\w+,/);
        const url = await button.locator('..').locator('a').first().getAttribute('href');
        assert.ok(entry.includes('doi = {' + url.slice('https://doi.org/'.length) + '}'));
        if (url.endsWith('10.1016/j.envsoft.2026.107291')) {
          assert.ok(entry.includes('journal = {Environmental Modelling \\& Software}'));
          assert.ok(entry.includes('pages = {107291}'));
          assert.doesNotMatch(entry, /(?:number|volume) = \{\s*\}/);
        }
      }
      for (const id of ['nh43f-vr9085','nh23f-vr9579']) {
        const anchor = '#agu26-' + id;
        assert.equal(await page.locator('#projects a[href="'+anchor+'"]').count(),1);
        assert.ok((await page.locator('#presentations '+anchor+' .meta').innerText()).includes(id.toUpperCase()));
      }
      assert.equal(await page.locator('#agu26-nh23f-vr9579 a').getAttribute('href'),'https://doi.org/10.22541/essoar.15014270/v1');
      assert.equal(await page.locator('script[src*="leaflet.js"]').count(),0);
      await page.locator('.atlas-open').click();
      const dialog = page.locator('#research-atlas');
      const image = dialog.locator('img.leaflet-image-layer');
      const loaded = name => page.waitForFunction(src => {
        const img = document.querySelector('#research-atlas img.leaflet-image-layer');
        const width = src === 'hudson-highlands' ? 960 : 2400;
        return img?.src.includes(src) && img.complete && img.naturalWidth===width && img.naturalHeight===width*9/16;
      },name);
      await dialog.locator('[data-area=terrain]').click();
      await loaded('hudson-relief');
      const first = await image.boundingBox();
      await dialog.locator('.leaflet-control-zoom-in').click();
      const second = await image.boundingBox();
      assert.ok(second.width > first.width);
      await dialog.locator('select').selectOption('slope');
      await loaded('hudson-slope');
      assert.equal((await image.boundingBox()).width,second.width);
      assert.equal(await dialog.locator('.atlas-key span:visible').count(),5);
      assert.match(await dialog.locator('[data-position]').textContent(),/° W/);
      await shot('slope');
      await dialog.locator('[data-reset]').click();
      assert.equal((await image.boundingBox()).width,first.width);
      await dialog.locator('select').selectOption('optical');
      await loaded('hudson-highlands');
      assert.equal((await image.boundingBox()).width,first.width);
      await dialog.locator('[data-area=satellite]').click();
      await loaded('pearl-delta');
      assert.match(await dialog.locator('[data-position]').textContent(),/° E/);
      assert.equal(await dialog.locator('.atlas-key').isVisible(),false);
      assert.ok(await dialog.evaluate(el => el.scrollWidth<=el.clientWidth+1));
      await shot('delta');
      await dialog.locator('[data-study]').click();
      assert.equal(new URL(page.url()).hash,'#paper-10-1016-j-gsf-2026-102355');
      assert.ok(!await dialog.isVisible());
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS citations, BibTeX, map layers, scale, study links',width);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
