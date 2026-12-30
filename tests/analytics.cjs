const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const base = path.resolve(__dirname,'..');
const source = fs.readFileSync(path.join(base,'analytics.js'),'utf8');
// Test-only ID, never a real property or network request.
const testId = 'G-TESTONLY1';
const active = source.replace(/const MEASUREMENT_ID = '[^']*';/,"const MEASUREMENT_ID = '"+testId+"';");
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,headless:true,args:['--no-sandbox']});
  let passes=0;
  async function setup({gpc=false,width=390,script=active,host='tovesign.com'}={}) {
    const c=await browser.newContext({viewport:{width,height:844}});
    if (gpc) await c.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}));
    const traffic=[];
    await c.route('**/*', async route=>{
      const url=new URL(route.request().url());
      if (url.hostname==='www.googletagmanager.com') {
        traffic.push(url.href); return route.fulfill({contentType:'application/javascript',body:'// Mocked Google tag; no external delivery.'});
      }
      if (url.hostname !== host) return route.abort();
      const pathname=url.pathname==='/'?'index.html':url.pathname.endsWith('/')?url.pathname.slice(1)+'index.html':url.pathname.slice(1);
      if (pathname==='analytics.js') return route.fulfill({contentType:'application/javascript',body:script});
      const file=path.resolve(base,pathname);
      if (!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
      const type=pathname.endsWith('.html')?'text/html':pathname.endsWith('.css')?'text/css':pathname.endsWith('.js')?'application/javascript':'application/octet-stream';
      return route.fulfill({contentType:type,body:fs.readFileSync(file)});
    });
    const p=await c.newPage();
    await p.goto('https://'+host+'/los-angeles/?email=private%40example.invalid#private-token');
    return {c,p,traffic};
  }
  const eventQueue=async p=>p.evaluate(()=>(window.toveMeasurementLayer||[]).map(x=>Array.from(x)));
  const events=async p=>(await eventQueue(p)).filter(e=>e[0]==='event');
  for(const width of [390,1440]) {
    const {c,p,traffic}=await setup({width});
    assert.equal(traffic.length,0);
    assert.equal((await events(p)).length,0);
    const notice=p.getByRole('complementary',{name:'Website analytics preferences'});
    assert(await notice.isVisible());
    const bounds=await notice.boundingBox(); assert(bounds.x>=0 && bounds.x+bounds.width<=width+1);
    assert(await notice.getByRole('link',{name:'Privacy policy'}).isVisible());
    await p.getByRole('button',{name:'Allow analytics'}).focus();
    assert(await p.getByRole('button',{name:'Allow analytics'}).evaluate(el=>el===document.activeElement));
    const heroProject=p.locator('.hero [data-project]');
    await heroProject.click();
    assert.equal((await events(p)).length,0);
    await p.getByRole('button',{name:'Allow analytics'}).focus();
    await p.keyboard.press('Enter');
    assert(await p.locator('h1').first().evaluate(el=>el===document.activeElement));
    await p.waitForFunction(()=>window.toveMeasurementLayer?.length>=5);
    await p.waitForLoadState('networkidle');
    assert.equal(traffic.length,1);
    const q=await eventQueue(p);
    assert.deepEqual(q[0],[ 'consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'}]);
    assert.equal(q[1][2].analytics_storage,'granted');
    assert.equal(q.find(x=>x[0]==='config')[2].send_page_view,false);
    assert.equal((await events(p)).filter(x=>x[1]==='page_view').length,1);
    await heroProject.click();
    // The desktop estimate button is intentionally hidden at mobile widths.
    const standardEstimate=p.locator(width<=950?'.hero .mobileBid a[href="#quote"]':'.hero .requestPrice');
    assert(await standardEstimate.isVisible());
    await standardEstimate.click();
    const track=(await events(p)).filter(x=>x[1]==='tove_inquiry');
    assert.equal(track.length,2); assert.equal(track[0][2].estimate_entry,'project'); assert.equal(track[1][2].estimate_entry,'standard');
    assert.equal(track[0][2].viewport,width===390?'mobile':'desktop');
    for (const [key,value] of [['business','Private Business'],['city','Private City'],['timing','Flexible'],['contact','private@example.invalid']]) await p.locator('#estimate [name="'+key+'"]').fill(value);
    // Exercise real validation, blur/change and submit ordering. A synthetic submit
    // left the contact input focused, so the later blur could hide the preview.
    await p.getByRole('button',{name:'Preview my request'}).click();
    assert(await p.locator('#preview').isVisible());
    assert(await p.locator('#textDraft').isVisible());
    assert(await p.locator('#mail').isVisible());
    const draft=await p.locator('#draft').inputValue(); assert(draft.includes('Private Business'));
    const all=await eventQueue(p);
    assert.equal(all.at(-1)[2].inquiry_action,'draft_prepared');
    assert(!JSON.stringify(all).match(/Private Business|Private City|private(?:%40|@)example|private-token|Pizza Twist/));
    // Simulated clicks never open a mail/text/call app; default is cancelled.
    await p.evaluate(()=>document.addEventListener('click',e=>{if(e.target.closest('a[href^="sms:"],a[href^="tel:"],a[href^="mailto:"]')) e.preventDefault();},true));
    await p.locator('#textDraft').click(); await p.locator('#mail').click();
    assert.deepEqual((await events(p)).slice(-2).map(x=>x[2].inquiry_action),['text','email']);
    await p.goto('https://tovesign.com/orange-county/');
    await p.waitForLoadState('networkidle');
    assert.equal(traffic.length,2);
    assert.equal((await events(p))[0][2].page_location,'https://tovesign.com/orange-county/');
    await p.getByRole('button',{name:'Analytics preferences'}).click();
    await Promise.all([p.waitForNavigation(),p.getByRole('button',{name:'No thanks'}).click()]);
    await p.waitForFunction(()=>localStorage.getItem('toveAnalyticsConsent-v1')==='denied');
    await p.waitForLoadState('networkidle');
    assert.equal(traffic.length,2); assert.equal((await events(p)).length,0);
    await c.close(); console.log('PASS consent gating, CTA attribution, privacy, navigation, withdrawal',width);passes++;
  }
  {
    const {c,p,traffic}=await setup();
    await p.getByRole('button',{name:'No thanks'}).click();
    await p.reload(); assert.equal(traffic.length,0);
    assert.equal(await p.getByRole('button',{name:'Allow analytics'}).isVisible(),false);
    await c.close(); console.log('PASS decline persists');passes++;
  }
  {
    const {c,p,traffic}=await setup({gpc:true});
    await p.getByRole('button',{name:'Analytics preferences'}).click();
    assert.equal(await p.getByRole('button',{name:'Allow analytics'}).isVisible(),false);
    assert.equal(traffic.length,0);
    await c.close(); console.log('PASS GPC');passes++;
  }
  for (const variant of [{script:source.replace(/const MEASUREMENT_ID = '[^']*';/,"const MEASUREMENT_ID = '';")},{host:'preview.example.invalid'}]) {
    const {c,p,traffic}=await setup(variant);
    assert.equal(traffic.length,0);
    assert.equal(await p.getByRole('button',{name:'Analytics preferences'}).count(),0);
    assert.equal(await p.locator('#estimate').isVisible(),true);
    await c.close(); console.log('PASS disabled when unconfigured or nonproduction host');passes++;
  }
  await browser.close();assert.equal(passes,6);
})().catch(e=>{console.error(e);process.exit(1);});
