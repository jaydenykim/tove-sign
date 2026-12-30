const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const base = path.resolve(__dirname,'..');
const script = fs.readFileSync(path.join(base,'analytics.js'),'utf8');
const input = script.replace(/const MEASUREMENT_ID = '[^']*';/, "const MEASUREMENT_ID = 'G-TESTONLY1';");
function testEnv({choice=null,gpc=false,host='tovesign.com',source=input,service='los-angeles',referrer='https://www.google.com/search?q=private%40example.invalid'}={}) {
  const nodes=[], cookies=[], data = new Map(choice?[['toveAnalyticsConsent-v1',choice]]:[]);
  function element(tag) {
    const el = {tag,children:[],events:{},attrs:{},hidden:false,style:{},dataset:{},textContent:'',
      append(...els){this.children.push(...els)}, after(...els){this.append(...els)},
      prepend(...els){this.children.unshift(...els)},setAttribute(k,v){this.attrs[k]=v},
      addEventListener(k,v){this.events[k]=v}, focus(){}, click(){this.events.click?.()}};
    nodes.push(el);return el;
  }
  const head=element('head'), body=element('body'),header=element('header'),footer=element('footer');
  body.dataset.service=service;
  const document={head,body,referrer,createElement:element,querySelector:sel=>({header,footer})[sel]||null,
    get cookie(){return '_ga=one; _ga_TEST=two; session=unchanged'},set cookie(value){cookies.push(value)}};
  const window={};
  let reloaded=0;
  const location={protocol:'https:',hostname:host,reload(){reloaded++}};
  vm.runInNewContext(source,{window,document,location,URL,navigator:{globalPrivacyControl:gpc},localStorage:{
    getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},Date});
  return {nodes,head,body,window,data,cookies,find:t=>nodes.find(n=>n.textContent===t),
    get tags(){return head.children.filter(n=>n.tag==='script')},get reloaded(){return reloaded},
    get queue(){return JSON.parse(JSON.stringify((window.toveMeasurementLayer||[]).map(x=>Array.from(x))))},
    get events(){return this.queue.filter(x=>x[0]==='event')}};
}
{
  const e=testEnv();assert.equal(e.tags.length,0);assert.equal(e.events.length,0);
  e.window.toveAnalytics.track({action:'call'});assert.equal(e.events.length,0);
  e.find('Allow analytics').click();assert.equal(e.tags.length,1);
  assert.equal(e.data.get('toveAnalyticsConsent-v1'),'granted');
  assert.equal(e.queue[0][2].analytics_storage,'denied'); assert.equal(e.queue[1][2].analytics_storage,'granted');
  for(const k of ['ad_storage','ad_user_data','ad_personalization'])assert.equal(e.queue[1][2][k],'denied');
  assert.equal(e.queue[3][2].send_page_view,false);
  assert.equal(e.events[0][1],'page_view');assert.equal(e.events[0][2].page_referrer,'https://www.google.com/');
  const extra={email:'private@example.invalid',city:'Synthetic Test City',reference:'Secret project',channel:'private@example.invalid',width:'mobile'};
  for(const entry of ['project','standard']) e.window.toveAnalytics.track({...extra,action:'estimate_start',estimate_entry:entry});
  for(const action of ['draft_prepared','text','email','call','bid_email']) e.window.toveAnalytics.track({...extra,action,estimate_entry:'project'});
  assert.deepEqual(e.events.slice(1,3).map(x=>x[2].estimate_entry),['project','standard']);
  assert(e.events.slice(3).every(x=>!Object.hasOwn(x[2],'estimate_entry')));
  assert.equal(e.events[1][2].reported_channel,'unknown');
  e.window.toveAnalytics.track({action:'private@example.invalid'});assert.equal(e.events.length,8);
  assert(!JSON.stringify(e.queue).match(/private|Synthetic Test City|Secret project/));
  e.find('Allow analytics').click();assert.equal(e.tags.length,1);
  e.find('No thanks').click();assert.equal(e.window['ga-disable-G-TESTONLY1'],true);
  assert.equal(e.data.get('toveAnalyticsConsent-v1'),'denied');assert.equal(e.reloaded,1);assert(e.cookies.length===4&&e.cookies.every(x=>x.startsWith('_ga')));
  e.window.toveAnalytics.track({action:'call'});assert.equal(e.events.length,8);
  console.log('PASS opt-in, ad storage denied, six CTA kinds, source sanitization, no PII, no duplicate load, withdrawal');
}
for(const [config,label,expected] of [
  [{choice:'denied'},'persisted denial',0],
  [{choice:'granted'},'persisted grant',1],
  [{choice:'granted',gpc:true},'GPC overrides grant',0],
  [{source:script.replace(/const MEASUREMENT_ID = '[^']*';/, "const MEASUREMENT_ID = '';")},'unconfigured fails closed',0],
  [{host:'preview.example.invalid'},'preview host fails closed',0],
  [{service:'secret-page'},'unknown page fails closed',0],
]) {
  const e=testEnv(config);assert.equal(e.tags.length,expected);console.log('PASS '+label);
}
// Verify the registered production ID is used by the actual source in an isolated mock.
{
  const e=testEnv({source:script});
  assert.equal(e.tags.length,0);
  const notice=e.nodes.find(n=>n.tag==='p' && n.textContent.includes('analytics cookies'));
  assert(notice && notice.textContent.includes('Your choice does not affect estimates'));
  e.find('Allow analytics').click();
  assert.equal(e.tags.length,1);
  assert.equal(e.tags[0].src,'https://www.googletagmanager.com/gtag/js?id=G-MX5CD0QMQR&l=toveMeasurementLayer');
  assert.equal(e.queue[3][1],'G-MX5CD0QMQR');
  assert.equal(e.events[0][2].send_to,'G-MX5CD0QMQR');
  console.log('PASS verified destination in mocked tag, cookie notice, explicit consent');
}
const files=fs.readdirSync(base,{withFileTypes:true}).filter(f=>f.isDirectory()&&f.name!=='privacy-policy'&&fs.existsSync(path.join(base,f.name,'index.html'))).map(f=>path.join(f.name,'index.html')).concat('index.html');
assert.equal(files.length,22);
for(const file of files) {
 const html=fs.readFileSync(path.join(base,file),'utf8');
 assert.equal((html.match(/<script src="\/analytics\.js\?v=1" defer>/g)||[]).length,1,file);
 assert.equal((html.match(/<script src="\/pricing\.js\?v=3" defer>/g)||[]).length,1,file);
 assert(html.indexOf('/analytics.js?v=1')<html.indexOf('/pricing.js?v=3'),file);
 assert.equal((html.match(/href="\/privacy-policy\/"/g)||[]).length,1,file);
}
console.log('PASS 22 canonical routes include analytics once before pricing');

const policy=fs.readFileSync(path.join(base,'privacy-policy','index.html'),'utf8');
assert(policy.includes('Google Analytics only after you choose to allow analytics'));
assert(policy.includes('We do not share inquiry details with service providers or other parties, sell them, or retain them after those purposes are complete.'));
assert(!policy.includes('analytics.js'));
console.log('PASS static policy links, no analytics on policy page');
