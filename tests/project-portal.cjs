// Run from the repository root. No network or customer data.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const src=fs.readFileSync('portal.js','utf8');
const root={}, form={};
const ctx={document:{querySelector:s=>s==='#portal'?root:form},window:{},location:{search:''},URLSearchParams};
vm.runInNewContext(src.slice(0,src.indexOf('const ptoken ='))+'window.preview=d=>{data=d;renderProject()};})();',ctx);
const sample={company:{name:'Demo'},customer:{name:'Example'},project:{title:'<unsafe>',division:'solar',stage:'design'},
  visits:[{start:'2020-01-01',title:'Old visit'},{start:'2099-01-01',title:'Cancelled visit',status:'cancelled'}],
  appointments:[{start:'2098-12-10',title:'Site review'}],
  invoices:[{number:'A',total:400,paid:125,token:'sample'},{number:'Hidden',total:900,status:'void'},{number:'Draft',total:700,status:'draft'}]};
ctx.window.preview(sample);
assert.match(root.innerHTML,/Up next · <b>Permits &amp; utility approval/);
assert.match(root.innerHTML,/Site review/);
assert.match(root.innerHTML,/Balance due: \$275.00/);
assert.doesNotMatch(root.innerHTML,/Old visit|Cancelled visit|Hidden|Draft|<unsafe>/);
for(const id of ['progress','visits','invoices','documents','service']) assert.ok(root.innerHTML.includes('id="'+id+'"'));
sample.project.stage='unmapped';
ctx.window.preview(sample);
assert.doesNotMatch(root.innerHTML,/aria-current|Step 1 of/);
sample.project.status='completed';
ctx.window.preview(sample);
assert.match(root.innerHTML,/Your project is complete/);
sample.project.status='cancelled';
sample.project.closed=true;
ctx.window.preview(sample);
assert.doesNotMatch(root.innerHTML,/Your project is complete|Site review/);
console.log('Project portal OK');
