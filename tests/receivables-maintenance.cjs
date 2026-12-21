const fs=require('node:fs'), vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('app.js','utf8');
const mock=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:mock, apply:()=>mock,set:()=>true});
// Demo invoices depend on the day of the month.
class DemoDate extends Date {
  static now() { return new Date(2026, 11, 21, 12).getTime(); }
  constructor(...args) { super(...(args.length ? args : [DemoDate.now()])); }
}
const ctx={Date:DemoDate,console,document:mock,window:mock,navigator:mock,localStorage:{getItem:()=>null},location:{hash:''},setInterval:()=>{},setTimeout:()=>{},addEventListener:()=>{},URLSearchParams,crypto:globalThis.crypto,assert};
const check=`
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
console.log('OK');
`;
vm.runInNewContext(src.slice(0,src.lastIndexOf('boot();'))+check+'})();',ctx,{timeout:5000});
