// Exercise the actual browser downloads, including the HTML-only fallback.
const assert = require('node:assert/strict');
const {mkdir, readFile} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:4000/';
const shots = process.argv[3];

async function download(page, link, filename) {
  const [item] = await Promise.all([page.waitForEvent('download'),link.click()]);
  assert.equal(item.suggestedFilename(),filename);
  return readFile(await item.path());
}

async function checkRecords(page, bib, ris) {
  const profile = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  const person = profile.mainEntity;
  assert.equal(profile['@type'],'ProfilePage');
  assert.equal(profile.url,await page.locator('link[rel="canonical"]').getAttribute('href'));
  assert.equal(person.name,await page.locator('h1').textContent());
  assert.equal(person.image,await page.locator('[property="og:image"]').getAttribute('content'));
  assert.ok(person.sameAs.includes('https://orcid.org/0009-0006-0161-4639'));
  const papers = await page.locator('.paper[id]').evaluateAll(rows=>rows.map(row=>({
    title:row.querySelector('h4').innerText,
    url:row.querySelector('h4 a').href,
    entry:row.querySelector('template.bib-entry').content.textContent.trim()
  })));
  const records = ris.split(/\n{2,}/);
  assert.ok(papers.length>=3);
  assert.equal(records.length,papers.length);
  assert.equal(profile.hasPart.length,papers.length);
  assert.deepEqual(bib.split(/\n{2,}/).sort(),papers.map(p=>p.entry).sort());
  for (const {title,url} of papers) {
    const work = profile.hasPart.find(w=>w.url===url);
    assert.equal(work.name,title);
    const lines = records.find(s=>s.includes('UR  - '+url+'\n')).split('\n');
    assert.equal(lines[0],'TY  - JOUR');
    assert.equal(lines.at(-1),'ER  -');
    assert.ok(lines.includes('TI  - '+title));
    assert.ok(lines.includes('DO  - '+url.split('doi.org/')[1]));
    const authors = lines.filter(l=>l.startsWith('AU  - ')).map(l=>l.slice(6).split(', ').reverse().join(' '));
    assert.deepEqual(authors,work.author.map(a=>a.name));
    assert.equal(work.author.find(a=>a.name===person.name)['@id'],person['@id']);
    if (url.endsWith('10.1016/j.envsoft.2026.107291')) {
      assert.ok(['PY  - 2027','VL  - 209','SP  - 107291'].every(line=>lines.includes(line)));
      assert.equal(work.isPartOf.datePublished,'2027');
      assert.match(await page.locator('#paper-10-1016-j-envsoft-2026-107291 .online-date').innerText(), /December 2026/);
    }
  }
  for (const title of await page.locator('.review-list h4').allTextContents()) {
    assert.ok(![bib,ris,JSON.stringify(profile)].some(value=>value.includes(title)));
  }
}

(async()=>{
  if (shots) await mkdir(shots,{recursive:true});
  const browser = await chromium.launch({channel:process.env.QA_BROWSER || 'msedge'});
  try {
    for (const [width,javaScriptEnabled] of [[1440,true],[390,true],[320,false]]) {
      const page = await browser.newPage({viewport:{width,height:850},javaScriptEnabled,reducedMotion:'reduce'});
      const errors = [];
      page.on('pageerror',err=>errors.push(err.message));
      await page.route('https://*.workers.dev/**',route=>route.abort());
      await page.route('**/gs_data.json',route=>route.abort());
      await page.goto(base);
      const menu = page.locator('.citation-export'), summary = menu.locator('summary');
      const values = {};
      for (const type of ['bib','ris']) {
        if (await menu.getAttribute('open') === null) await summary.click();
        const box = await menu.locator('div').boundingBox();
        assert.ok(box.x>=0 && box.x+box.width<=width+1);
        for (const link of await menu.locator('a').all()) {
          assert.ok((await link.boundingBox()).height<=45,'download must fit on one row');
        }
        if (shots && type==='bib') await page.screenshot({path:join(shots,width+'-exports.jpg'),quality:87});
        const data = await download(page,menu.locator('a[href$=".'+type+'"]'),'qianyi-liu.'+type);
        values[type] = data.toString('utf8').trim().replaceAll('\r\n','\n');
      }
      if (javaScriptEnabled) {
        await summary.focus();
        await summary.press('Enter');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Escape');
        assert.equal(await menu.getAttribute('open'),null);
        assert.ok(await summary.evaluate(e=>document.activeElement===e));
      }
      await checkRecords(page,values.bib,values.ris);
      const cv = await download(page,page.locator('.nav-cv'),'Qianyi_Liu_CV.pdf');
      assert.ok(cv.equals(await readFile('assets/pdf/Qianyi_Liu_CV.pdf')),'published and local CV differ');
      const index = await (await page.request.get(new URL('/assets/data/research-index.json',base).href)).json();
      assert.match(index.publications,/\(2027\), 209, 107291\. Online December 2026/);
      for (const [number,paper] of [['NH43F-VR9085','2068954'],['NH23F-VR9579','2068876']]) {
        const poster = page.locator('#agu26-'+number.toLowerCase());
        const url = 'https://studio.m-anage.com/agu/agu26/meetingapp.cgi/Paper/'+paper;
        const authors = 'Qianyi Liu, Te Pei, Xiaolu Liu, Naresh Devineni, and Yingli Tian';
        assert.equal(await poster.locator('.authors').innerText(),authors);
        assert.equal(await poster.locator('.authors strong').textContent(),'Qianyi Liu');
        assert.equal(await poster.getByRole('link',{name:'Conference abstract for '+number}).getAttribute('href'),url);
        const listing = index['awards-news'].split('\n').find(s=>s.includes(number));
        assert.ok(listing.includes(authors) && listing.includes(url));
      }
      assert.equal(await page.locator('#agu26-nh23f-vr9579').getByRole('link',{name:'ESS Open Archive'}).getAttribute('href'),
        'https://doi.org/10.22541/essoar.15014270/v1');
      assert.match(index.teaching,/CIV 330: Introduction to Geotechnical Engineering/);
      assert.doesNotMatch(JSON.stringify(index),/TODO|TBD|file:\/\/|[A-Z]:\\/);
      const ids = await page.locator('[id]').evaluateAll(nodes=>nodes.map(n=>n.id));
      assert.equal(new Set(ids).size,ids.length,'duplicate ids');
      const targets = await page.locator('a[href^="#"],[aria-controls]').evaluateAll(nodes=>
        nodes.flatMap(n=>n.hasAttribute('aria-controls') ? n.getAttribute('aria-controls').split(' ') : [n.hash.slice(1)]));
      assert.deepEqual(targets.filter(id=>!ids.includes(id)),[]);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS citation downloads, profile schema, public index, CV and fragments',width,{javaScriptEnabled});
    }
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
