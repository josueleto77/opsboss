// Run from the repo root with Node 24. No live credentials or requests.
import assert from 'node:assert/strict';
globalThis.Deno = {env:{get:()=>undefined}};
globalThis.fetch = async () => {throw Error('Network disabled')};
const {Engine} = await import('../supabase/functions/opsboss-workflows/engine.ts');
function setup(active=true) {
  const e = new Engine('test');
  const action = title => [{type:'action',action:{type:'task',title}}];
  e.db = {invoices:[],customers:[{id:'c'}],workflows:[{id:'w',active,trigger:{type:'unused'},steps:[
    {type:'wait_reply',branch:{yes:action('yes'),no:action('no')}}]}],
    enrollments:[{id:'n',wfId:'w',kind:'customer',recId:'c',path:[0],status:'waiting',
    waitKey:'0#r',replyAfter:'2024-01-01T10:00:00Z',waitUntil:'2024-01-01T11:00:00Z'}]};
  e.load=e.flush=async()=>{};
  e.lock=async()=>true;
  e.criteria=e.created=e.timers=()=>[];
  e.out=[];
  e.action=a=>e.out.push(a.title);
  return e;
}
const msg=ts=>({type:'customer.replied',id:'msg',kind:'customer',recId:'c',ts});
for(const [ts,result] of [
  ['2024-01-01T10:30:00Z','yes'],['2024-01-01T06:00:00-05:00','yes'],
  ['2024-01-01T11:00:01Z','no'],['2024-01-01T09:00:00Z','no'],[null,'no']
]){
  const e=setup();
  e.events=ts?[msg(ts),{...msg(ts),id:'second'}]:[];
  await e.run();
  assert.deepEqual(e.out,[result]);
}
const paused=setup(false);
paused.events=[msg('2024-01-01T10:30:00Z')];
await paused.run();
assert.deepEqual(paused.out,[]);
paused.events=[];
paused.db.workflows[0].active=true;
await paused.run();
assert.deepEqual(paused.out,['yes']);
const backlog=setup();
backlog.events=Array.from({length:500},(_,i)=>({...msg('2024-01-01T09:00:00Z'),id:String(i)}));
await backlog.run();
assert.deepEqual(backlog.out,[]);
const concurrent=setup();
concurrent.lock=async key=>!key.startsWith('wfev:');
concurrent.events=[msg('2024-01-01T10:30:00Z')];
await concurrent.run();
assert.deepEqual(concurrent.out,[]);
const other=setup();
other.events=[{...msg('2024-01-01T10:30:00Z'),recId:'different'}];
await other.run();
assert.deepEqual(other.out,['no']);
console.log('Reply tests OK');
{
  const e=setup();
  delete e.timers;
  e.now=new Date('2024-01-05T12:00:00Z');
  const sent={id:'p',status:'sent',customerId:'c',sentAt:'2024-01-01T10:00:00Z'};
  e.db.estimates=[sent];
  e.events=[];
  assert.equal(e.estimateTimers(0).length,1);
  e.events=[msg('2024-01-01T09:00:00Z')];
  assert.equal(e.estimateTimers(0).length,1);
  e.events=[msg('2024-01-01T05:00:00-05:00')];
  assert.equal(e.estimateTimers(0).length,0);
  e.db.enrollments=[];
  await e.processEvents();
  e.events=[];
  assert.equal(e.estimateTimers(0).length,0);
  sent.emails=[{at:'2024-01-04T12:00:00Z'}];
  assert.equal(e.estimateTimers(86400000)[0][1],e.now.getTime());
  sent.validUntil='2024-01-04';
  assert.equal(e.estimateTimers(0).length,0);
  sent.validUntil='2024-01-05';
  assert.equal(e.estimateTimers(0).length,1);
  sent.pendingEmail={};
  assert.equal(e.estimateTimers(0).length,0);
  delete sent.pendingEmail;
  e.events=Array(500).fill({});
  assert.equal(e.estimateTimers(0).length,0);
}
console.log('Estimate timers OK');
