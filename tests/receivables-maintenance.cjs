const fs=require('node:fs'), vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('app.js','utf8');
const mock=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:mock, apply:()=>mock,set:()=>true});
// Demo invoices depend on the day of the month.
class DemoDate extends Date {
  static now() { return new Date(2026, 11, 21, 12).getTime(); }
  constructor(...args) { super(...(args.length ? args : [DemoDate.now()])); }
}
const ctx={Date:DemoDate,console,document:mock,window:mock,navigator:mock,localStorage:{getItem:()=>null},location:{hash:''},setInterval:()=>{},setTimeout:()=>{},addEventListener:()=>{},URLSearchParams,crypto:globalThis.crypto,assert};
const renderer={window:{},document:{getElementById:()=>true}};
vm.runInNewContext(fs.readFileSync('proposal-view.js','utf8'),renderer);
ctx.proposalHTML=renderer.window.NexisProposal.html;
const check=String.raw`
db=seed();
const ac=db.jobs[2];
assert.equal(flowOf(ac).length,3);
assert.equal(photoStatus(ac).missing.length,0);
assert.equal(ac.checklist.length,4);
assert.equal(photoPacksFor(db.jobs[0]).join(','),'roofing');
assert.equal(photoPacksFor({division:'roofing',reqPhotos:[{pack:'solar'}]}).join(','),'solar,roofing');
const mixed={division:'hvac',jobTypes:['Heat pump maintenance','Central AC install']};
setVisitTemplate(mixed);
assert.equal(flowOf(mixed).length,7);
assert.ok(photoStatus(mixed).missing.length>0);
const html=ROUTES.finance(); 
assert.ok(html.split('Balance due (A/R)')[1].slice(0,100).includes('$28,326.00'));
assert.ok(ROUTES.invoices().includes('$28,326'));
db.settings.taxRate=0;
const inv=(status,price,paid=0)=>({status,items:[{qty:1,price}],payments:[{amount:paid}],due:'2030-01-01'});
const list=[inv('sent',50.01),inv('sent',100,20),inv('void',90),inv('draft',70),inv('sent',40,40)];
const project={F:{invs:[list[0]]}};
const result=receivableSummary(list,[project,project]);
assert.equal(result.total,130.01);
assert.equal(result.inside,50.01);
assert.equal(result.outside,80);
db=seed();
const draft=qbNew();
assert.ok(qbReview(draft,qbCalc(draft)).includes('Select a customer.'));
draft.customerId=db.customers[0].id;
assert.equal(qbReview(draft,qbCalc(draft)).length,0);
const original=qbCalc(draft);
qbComparisons.set(draft,{customer:draft.customerId,net:original.net,label:'PRIVATE-COMPARISON-123'});
draft.discount=120;
const offered=qbPub(draft,qbCalc(draft));
assert.equal(offered.priceLayout,2);
assert.equal(offered.services[0].glance[2][1],money2(original.total-120));
const preview=proposalHTML(offered,{company:{name:'Demo'}});
assert.ok(preview.includes('First payment'));
assert.ok(!preview.includes('Your commission'));
assert.ok(!preview.includes('PRIVATE-COMPARISON-123'));
assert.ok(proposalHTML({...offered,net:0,rebate:offered.total},{}).includes('<b>$0.00</b>'));
assert.ok(proposalHTML({...offered,priceLayout:undefined},{}).includes('Your price'));
assert.match(qbNums(draft,qbCalc(draft)),/Change in net <b>-\$120/);
assert.match(qbNums(draft,qbCalc(draft)),/<details class="qb-int">/);
assert.ok(!JSON.stringify(qbPub(draft,qbCalc(draft))).includes('PRIVATE-COMPARISON-123'));
draft.customerId=db.customers[1].id;
assert.ok(!qbCompare(draft,qbCalc(draft)).includes('PRIVATE-COMPARISON-123'));
draft.discount=-1;
assert.ok(qbReview(draft,qbCalc(draft)).length);
assert.ok(qbNeedsCopy({id:db.estimates[0].id}));
assert.match(ROUTES.quote(),/Price review/);
assert.match(ROUTES.quote(),/qb-search/);
QB.svc.hvac=true;
assert.match(ROUTES.quote(),/Duplicate zone/);
const before=QB.hvac.rows.length;
const savedRender=render;
render=()=>{};
ACT.qbDuplicate({dataset:{i:'0'}});
render=savedRender;
assert.equal(QB.hvac.rows.length,before+1);
assert.notEqual(QB.hvac.rows[0], QB.hvac.rows[1]);
assert.equal(forecastWeek(new Date(2026,2,2),new Date(2026,2,9)),1);
assert.equal(forecastWeek(new Date(2026,9,26),new Date(2026,10,2)),1);
assert.equal(forecastWeek(new Date(2026,2,2),new Date(2026,2,8)),0);
assert.match(dailyPriorities(),/Cash & collections/);
cloud.on=true;
cloud.role='sales';
assert.ok(!dailyPriorities().includes('Overdue'));
assert.match(dailyPriorities(),/Sales desk/);
cloud.role='tech';
assert.equal(dailyPriorities(),'');
cloud.on=false;
db.jobs=[]; db.invoices=[]; db.bills=[]; db.pos=[];
db.settings.cashPlan={opening:1000,reserve:800,entries:[
 {date:'2026-12-28',dir:'out',amount:250},
 {date:'2026-12-29',dir:'out',amount:200,done:true}
]};
const forecast=cash13(false);
assert.equal(forecast.W.length,13);
assert.equal(forecast.W[1].bal,750);
assert.equal(forecast.breach,forecast.W[1]);
assert.equal(forecast.neg,undefined);
console.log('OK');
`;
vm.runInNewContext(src.slice(0,src.lastIndexOf('boot();'))+check+'})();',ctx,{timeout:5000});
