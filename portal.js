/* Tasquill — Portal del cliente: ver, firmar y pagar estimados y facturas.
   No requiere cuenta: el acceso es el token secreto del link. Toda validación ocurre en el servidor. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const money2 = n => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = n => '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
const fDate = d => d ? new Date(String(d).length === 10 ? d + 'T12:00' : d).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
const DIV = { solar: 'Solar', roofing: 'Roofing', hvac: 'HVAC' };
const root = $('#portal');
const params = new URLSearchParams(location.search);
const token = params.get('t') || '';
const CFG = window.OPSBOSS_CONFIG || {};
let sb, data, sel = 0;

const fail = (title, msg) => { root.innerHTML = `<div class="pcard done"><div class="ic" style="background:#fef2f2;color:#dc2626">!</div><h2>${title}</h2><p class="muted">${msg}</p></div>`; };
const subtotal = items => (items || []).reduce((s, i) => s + num(i.qty) * num(i.price), 0);
const total = items => subtotal(items) * (1 + num(data.company.taxRate) / 100);
const monthly = (P, apr, n) => { const r = apr / 1200; return n ? (r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n) : 0; };

function itemsTable(items) {
  const sub = subtotal(items), tax = sub * num(data.company.taxRate) / 100;
  return `<div class="table-wrap"><table><thead><tr><th>Item</th><th class="right hm">Qty</th><th class="right hm">Price</th><th class="right">Total</th></tr></thead><tbody>${items.map(i => `<tr><td>${esc(i.name)}<div class="small muted sm-only">${esc(i.qty)} × ${money2(i.price)}</div></td><td class="right hm">${esc(i.qty)}</td><td class="right hm">${money2(i.price)}</td><td class="right b" style="white-space:nowrap">${money2(num(i.qty) * num(i.price))}</td></tr>`).join('')}</tbody></table></div>
  <div style="display:flex;justify-content:flex-end;margin-top:10px"><table style="width:auto;min-width:240px"><tr><td class="muted">Subtotal</td><td class="right">${money2(sub)}</td></tr>${tax ? `<tr><td class="muted">Tax (${data.company.taxRate}%)</td><td class="right">${money2(tax)}</td></tr>` : ''}<tr><td class="b">Total</td><td class="right b" style="font-size:18px">${money2(sub + tax)}</td></tr></table></div>`;
}
function header() {
  const c = data.company, cu = data.customer;
  return `<div class="ptop"><div style="display:flex;gap:12px;align-items:center">${/^https:\/\/[^\s"'<>]+$/.test(c.logo || '') ? `<img src="${esc(c.logo)}" alt="${esc(c.name)}" style="max-height:48px;max-width:180px;display:block">` : `<div class="logo" style="width:44px;height:44px;font-size:22px${/^#[0-9a-f]{6}$/i.test(c.color || '') ? ';background:var(--brand)' : ''}">${esc(String(c.name || '').trim().charAt(0).toUpperCase())}</div>`}<div><div class="b" style="font-size:18px">${esc(c.name)}</div><div class="muted small">${esc(c.phone)} · ${esc(c.email)}</div></div></div><button class="btn sm noprint" onclick="window.print()">⎙ Print / PDF</button></div>
  <div class="pcard" style="padding:16px 24px"><div class="small muted">Prepared for</div><div class="b">${esc(cu.name)}</div><div class="small muted">${esc([cu.address, cu.city, cu.zip].filter(Boolean).join(', '))}</div></div>`;
}
function footer() { const c = data.company; return `<p class="small muted" style="text-align:center;margin-top:24px">${esc(c.name)} · ${esc(c.address || '')} · ${esc(c.license || '')}<br>${esc(c.terms || '')}</p>`; }

/* ───────── Estimado ───────── */
function renderEstimate() {
  const r = data.record, c = data.company, opts = r.options || [];
  const expired = r.validUntil && new Date(r.validUntil + 'T23:59') < new Date();
  if (r.status === 'approved') return renderApproved();
  if (r.status === 'declined') { root.innerHTML = header() + `<div class="pcard done"><h2>Estimate ${esc(r.number)} declined</h2><p class="muted">Thanks for letting us know. If you change your mind or would like another option, call us at ${esc(c.phone)}.</p></div>` + footer(); return; }
  sel = Math.min(sel, opts.length - 1);
  const opt = opts[sel], t = total(opt.items), dep = t * num(r.deposit) / 100;
  const best = opts.length > 1 ? opts.length - 1 : -1;
  const prop = propHTML();
  root.innerHTML = (prop ? `<div class="ptop noprint" style="justify-content:flex-end"><button class="btn sm" onclick="window.print()">⎙ Print / PDF</button></div>` + prop : header()) + `
  ${prop && opts.length === 1 ? '' : `<div class="pcard">
    <div class="small muted">Estimate ${esc(r.number)} · ${DIV[r.division] || ''} · ${fDate(r.createdAt)}</div>
    <h2>${esc(r.title)}</h2>
    ${r.validUntil ? `<div class="small ${expired ? '' : 'muted'}" style="${expired ? 'color:#dc2626;font-weight:600' : ''}">${expired ? 'This estimate expired on ' : 'Valid until '}${fDate(r.validUntil)}</div>` : ''}
    ${opts.length > 1 ? `<p class="muted" style="margin-bottom:0">Choose the option you prefer:</p>` : ''}
    <div class="opts">${opts.map((o, i) => { const ot = total(o.items); return `<button class="opt ${i === sel ? 'on' : ''}" data-opt="${i}">${i === best ? '<span class="badge">Recommended</span>' : ''}<div class="b">${esc(o.name)}</div><div class="pr">${money(ot)}</div><div class="small muted">${o.items.length} items</div></button>`; }).join('')}</div>
    ${prop ? '' : `<h3 style="margin:8px 0">Details — ${esc(opt.name)}</h3>
    ${itemsTable(opt.items)}`}
    ${r.notes ? `<p style="white-space:pre-wrap;background:#f8fafc;border-radius:10px;padding:12px">${esc(r.notes)}</p>` : ''}
    
  </div>`}
  ${prop && !expired ? `<div class="pcard noprint" style="text-align:center"><h2 style="margin-top:0">Ready to move forward?</h2><p class="muted">Review your agreement and sign it online — it takes about a minute.</p><button class="btn ok bigbtn" id="toAgree" style="max-width:380px;margin:0 auto">✍ Sign Agreement</button><div style="margin-top:14px"><button class="btn ghost sm" id="declineBtn">Not interested / decline</button></div></div>` : expired ? `<div class="pcard"><p>This estimate has expired. Call us at <b>${esc(c.phone)}</b> and we’ll be glad to update it.</p></div>` : `
  <div class="pcard noprint" id="approveCard">
    <h2>Approve "${esc(opt.name)}" — ${money2(t)}</h2>
    ${dep ? `<p class="muted">Approving creates a deposit of <b>${money2(dep)}</b>${r.proposal ? '' : ` (${num(r.deposit)}%)`} to reserve your project.</p>` : '<p class="muted">Sign below to approve this work.</p>'}
    <label class="f" style="margin-bottom:12px">Full name<input class="inp" id="sname" autocomplete="name" value="${esc(data.customer.name || '')}"></label>
    <div class="small muted" style="margin-bottom:6px">Sign with your finger or mouse:</div>
    <canvas class="sig" id="sig"></canvas>
    <div class="row2" style="justify-content:space-between;margin:6px 0 14px"><button class="btn sm ghost" id="sigClear">Clear signature</button><span class="small muted" id="sigHint">Signature required</span></div>
    <label class="check" style="align-items:flex-start"><input type="checkbox" id="agree"><span class="small">I accept this estimate and its terms and authorize ${esc(c.name)} to perform the work described. I understand my electronic signature is as valid as a handwritten one.</span></label>
    <button class="btn ok bigbtn mt" id="approveBtn">✓ Approve and sign</button>
    <div id="aerr"></div>
    <div style="text-align:center;margin-top:14px"><button class="btn ghost sm" id="declineBtn">Not interested / decline</button></div>
  </div>`}` + footer();
  root.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => { sel = +b.dataset.opt; renderEstimate(); document.querySelector('#approveCard')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
  if (prop && !expired) { $('#toAgree').onclick = () => { renderAgreement(); window.scrollTo(0, 0); }; wireDecline(); }
  else if (!expired) wireSignature();
}
function wireSignature() {
  const cv = $('#sig'), ctx = cv.getContext('2d');
  const fit = () => { const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; ctx.scale(d, d); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0f172a'; };
  fit();
  let drawing = false, has = false, last = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); $('#aerr').innerHTML = ''; });
  cv.addEventListener('pointermove', e => { if (!drawing) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke(); last = p; if (!has) { has = true; $('#sigHint').textContent = '✓ Signed'; } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => cv.addEventListener(ev, () => { drawing = false; }));
  $('#sigClear').onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); has = false; $('#sigHint').textContent = 'Signature required'; };
  $('#approveBtn').onclick = async () => {
    const name = $('#sname').value.trim(), err = $('#aerr');
    err.innerHTML = '';
    if (name.length < 2) { err.innerHTML = '<div class="err">Please enter your full name.</div>'; return; }
    if (!has) { err.innerHTML = '<div class="err">Please sign in the box.</div>'; return; }
    if (!$('#agree').checked) { err.innerHTML = '<div class="err">Check the box to accept the terms.</div>'; return; }
    // firma a PNG reducido
    const out = document.createElement('canvas'); out.width = 600; out.height = 200; const o = out.getContext('2d'); o.fillStyle = '#fff'; o.fillRect(0, 0, 600, 200); o.drawImage(cv, 0, 0, 600, 200);
    const btn = $('#approveBtn'); btn.disabled = true; btn.textContent = 'Processing…';
    if ($('#backProp')) $('#backProp').disabled=true;
    const { data: res, error } = await Promise.resolve().then(()=>sb.rpc('opsboss_portal_approve', { p_token: token, p_option: sel, p_name: name, p_signature: out.toDataURL('image/png') })).catch(error=>({error}));
    if ($('#backProp')) $('#backProp').disabled=false;
    if (error) {
      btn.textContent='Check approval status';
      btn.onclick=()=>load();
      btn.disabled=false;
      err.textContent='We could not confirm receipt. Check the status before signing again.';
      return;
    }
    if (error || res?.error) {
      btn.disabled = false; btn.textContent = btn.dataset.label || '✓ Approve and sign';
      const m = { expired: 'This estimate has expired.', already: 'This estimate was already approved.', closed: 'This estimate is no longer available.', invalid: 'This link is no longer valid.' }[res?.error] || 'Something went wrong. Please try again or call us.';
      err.innerHTML = `<div class="err">${m}</div>`; return;
    }
    await load();
  };
  wireDecline();
}
function wireDecline() {
  const b = $('#declineBtn'); if (!b) return;
  b.onclick = async () => {
    const reason = prompt('Would you tell us why? (optional)') ;
    if (reason === null) return;
    const { data: res, error } = await sb.rpc('opsboss_portal_decline', { p_token: token, p_reason: reason });
    if (error || res?.error) { alert('Could not save your answer. Please try again.'); return; }
    await load();
  };
}
// Contrato: se abre desde “Sign Agreement” al final de la propuesta.
function agrCtx(signed) { const r = data.record; return { company: data.company, customer: data.customer, number: r.number, date: new Date().toISOString(), validUntil: r.validUntil, signed }; }
function renderAgreement() {
  const r = data.record, c = data.company;
  const total = (r.proposal || {}).total, dep = (r.proposal || {}).deposit;
  root.innerHTML = `<div class="ptop noprint"><button class="btn sm" id="backProp">← Back to proposal</button><button class="btn sm" onclick="window.print()">⎙ Print / PDF</button></div>
  <div class="pcard" style="padding:0;overflow:hidden">${window.NexisProposal.agreement(r.proposal, agrCtx(null))}</div>
  <div class="pcard noprint" id="approveCard">
    <h2>Sign your agreement — ${money2(total)}</h2>
    <p>${(r.proposal.services||[]).map(s=>esc(s.title)+' · '+esc(s.headline)).join('<br>')}</p>
    ${r.proposal.credit || r.proposal.rebate ? `<p>${esc(r.proposal.rebateName||'Rebate')} · ${money2(r.proposal.credit||r.proposal.rebate)} ${r.proposal.credit?'already deducted from the contract price.':'claimed separately, subject to approval.'}</p>` : ''}
    <p>Balance after deposit <b>${money2(Math.max(0,num(total)-num(dep)))}</b></p>
    ${num(dep) ? `<p class="muted">After you sign, you’ll be able to pay the <b>${money2(dep)}</b> deposit to reserve your project.</p>` : ''}
    <label class="f" style="margin-bottom:12px">Full legal name<input class="inp" id="sname" autocomplete="name" value="${esc(data.customer.name || '')}"></label>
    <div class="small muted" style="margin-bottom:6px">Sign with your finger or mouse:</div>
    <canvas class="sig" id="sig"></canvas>
    <div class="row2" style="justify-content:space-between;margin:6px 0 14px"><button class="btn sm ghost" id="sigClear">Clear signature</button><span class="small muted" id="sigHint">Signature required</span></div>
    <label class="check" style="align-items:flex-start"><input type="checkbox" id="agree"><span class="small">I have read the Proposal and this Agreement, including my right to cancel within three business days, and I agree to its terms. I authorize ${esc(c.name)} to perform the work described and agree that my electronic signature is as valid as a handwritten one.</span></label>
    <button class="btn ok bigbtn mt" id="approveBtn" data-label="✍ Sign Agreement">✍ Sign Agreement</button>
    <div id="aerr"></div>
  </div>` + footer();
  $('#backProp').onclick = () => { renderEstimate(); window.scrollTo(0, 0); };
  wireSignature();
}
// Propuesta con la marca de Nexis Power (si el estimado se hizo con el Proposal builder).
function propHTML() {
  const r = data.record; if (!r.proposal || !window.NexisProposal) return '';
  return `<div style="margin-bottom:16px">${window.NexisProposal.html(r.proposal, { company: data.company, customer: data.customer, number: r.number, date: r.createdAt, validUntil: r.validUntil })}</div>`;
}
function renderApproved() {
  const r = data.record, c = data.company, opt = (r.options || [])[r.selected ?? 0];
  if (r.proposal && window.NexisProposal) {
    root.innerHTML = `<div class="ptop noprint" style="justify-content:flex-end"><button class="btn sm" onclick="window.print()">⎙ Print / PDF</button></div>
    <div class="pcard done noprint"><div class="ic">✓</div><h2>Agreement signed!</h2><p class="muted">Signed by ${esc(r.signedBy || '')} on ${fDate(r.signedAt)}. A copy of your signed agreement is below — print or save it as a PDF for your records.</p>
    ${data.depositToken ? `<a class="btn primary bigbtn" style="max-width:380px;margin:12px auto 0" href="?t=${esc(data.depositToken)}">Pay deposit to reserve your project →</a>` : `<p>We’ll be in touch soon to schedule. Questions? Call <b>${esc(c.phone)}</b>.</p>`}</div>
    <div class="pcard" style="padding:0;overflow:hidden">${window.NexisProposal.agreement(r.proposal, agrCtx({ name: r.signedBy, at: r.signedAt }))}</div>` + footer();
    return;
  }
  root.innerHTML = header() + `<div class="pcard done"><div class="ic">✓</div><h2>Project approved!</h2><p class="muted">${esc(r.title)}${opt ? ` — <b>${esc(opt.name)}</b> option, ${money2(total(opt.items))}` : ''}<br>Signed by ${esc(r.signedBy || '')} on ${fDate(r.signedAt)}.</p>
  ${data.depositToken ? `<a class="btn primary bigbtn" style="max-width:380px;margin:12px auto 0" href="?t=${esc(data.depositToken)}">View and pay deposit →</a>` : `<p>We’ll be in touch soon to schedule. Questions? Call <b>${esc(c.phone)}</b>.</p>`}</div>` + (opt ? `<div class="pcard"><h3 style="margin-top:0">Summary</h3>${itemsTable(opt.items)}</div>` : '') + footer();
}

/* ───────── Factura ───────── */
function renderInvoice() {
  const r = data.record, c = data.company;
  const t = total(r.items), paid = (r.payments || []).reduce((s, p) => s + num(p.amount), 0), bal = Math.max(0, t - paid);
  const justPaid = params.get('paid') === '1';
  const isDep = r.kind === 'deposit';
  root.innerHTML = header() + `
  ${justPaid ? `<div class="pcard done" style="padding:24px"><div class="ic">✓</div><h2>Thank you for your payment!</h2><p class="muted">${bal > 0.009 ? 'We’re confirming your payment; it may take a few minutes to show here.' : 'Your payment was received.'}</p></div>` : ''}
  <div class="pcard">
    <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><div class="small muted">${isDep ? 'Deposit' : 'Invoice'} ${esc(r.number)}</div><h2>${bal <= 0.009 ? 'Paid ✓' : 'Balance: ' + money2(bal)}</h2><div class="small muted">Issued ${fDate(r.createdAt)} · Due ${fDate(r.due)}</div></div>
    ${bal > 0.009 && r.status !== 'void' ? `<div style="min-width:240px" class="noprint">${c.paymentsEnabled ? `<button class="btn primary bigbtn" id="payBtn">Pay ${money2(bal)}</button><div class="small muted" style="text-align:center;margin-top:6px">Card or bank account · secure payment by Stripe</div>` : ''}<div id="perr"></div></div>` : ''}</div>
    <div class="mt">${itemsTable(r.items)}</div>
    ${(r.payments || []).length ? `<h3>Payments received</h3>${r.payments.map(p => `<div class="list-item"><div style="flex:1">${fDate(p.date)} · ${esc(p.method)}</div><b>${money2(p.amount)}</b></div>`).join('')}` : ''}
    ${r.notes ? `<p style="white-space:pre-wrap">${esc(r.notes)}</p>` : ''}
    ${bal > 0.009 && c.payInstructions ? `<div style="background:#f8fafc;border-radius:10px;padding:12px;margin-top:12px"><div class="b small">Other ways to pay</div><div class="small" style="white-space:pre-wrap">${esc(c.payInstructions)}</div></div>` : ''}
  </div>` + footer();
  const pb = $('#payBtn');
  if (pb) pb.onclick = async () => {
    pb.disabled = true; pb.textContent = 'Opening secure checkout…';
    try {
      const r2 = await fetch(`${CFG.url}/functions/v1/opsboss-pay`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.key }, body: JSON.stringify({ token }) });
      const out = await r2.json();
      if (out.url) { location.href = out.url; return; }
      throw new Error(out.error);
    } catch (e) {
      pb.disabled = false; pb.textContent = `Pay ${money2(bal)}`;
      $('#perr').innerHTML = `<div class="err">Online payment couldn’t be opened. ${c.payInstructions ? 'Please use another payment method or call us.' : 'Please call us at ' + esc(c.phone) + '.'}</div>`;
    }
  };
  if (justPaid && bal > 0.009) setTimeout(load, 4000);
}

async function load() {
  const { data: d, error } = await sb.rpc('opsboss_portal_get', { p_token: token });
  if (error) { fail('We couldn’t load your document', 'Check your connection and try again.'); return; }
  if (d?.error) { fail('Invalid link', 'This link expired or was replaced. Ask the company that sent it for a new one.'); return; }
  data = d;
  window.NexisProposal?.applyBrand?.(d.company.color || d.company.brandColor);
  document.title = `${d.kind === 'estimate' ? 'Estimate' : d.record.kind === 'deposit' ? 'Deposit' : 'Invoice'} ${d.record.number} — ${d.company.name || ''}`;
  if (d.kind === 'estimate') { if (d.record.selected != null) sel = d.record.selected; renderEstimate(); } else renderInvoice();
}

/* ───────── Proyecto (seguimiento, documentos, pagos, garantías, solicitudes de servicio) ───────── */
const STEPS = {
  solar: [['visit', 'Site visit', 'We visit your home to check the roof and your electricity use.'], ['design', 'Design', 'We design your system and confirm it with you.'], ['permits', 'Permits & utility approval', 'We file the permits and the utility interconnection application.'], ['procurement', 'Equipment', 'We order and receive your equipment.'], ['install', 'Installation', 'Our crew installs your system.'], ['inspection', 'Inspection', 'The city inspects the installation.'], ['pto', 'Permission to operate', 'The utility gives permission to turn the system on.'], ['handoff', 'System on', 'We activate monitoring and hand over your documents.']],
  hvac: [['assessment', 'Assessment', 'We review your current system and your home.'], ['design', 'Design', 'We select the right equipment for your home.'], ['program', 'Rebates & financing', 'We confirm rebates or HEAT Loan eligibility.'], ['permits', 'Permits & equipment', 'We pull the permit and order your equipment.'], ['install', 'Installation', 'Our crew installs the new system.'], ['commissioning', 'Start-up', 'We test and commission the system.'], ['docs', 'Paperwork & handoff', 'We submit rebate paperwork and walk you through the system.']],
  roofing: [['inspection', 'Inspection', 'We inspect your roof.'], ['measure', 'Measurements & scope', 'We measure and confirm the scope with you.'], ['schedule', 'Scheduling & materials', 'We order materials and book your install date.'], ['tearoff', 'Tear-off', 'We remove the old roof.'], ['decking', 'Decking review', 'We check and repair the roof deck.'], ['install', 'Installation', 'We install your new roof.'], ['cleanup', 'Cleanup & inspection', 'We clean up and inspect the work.'], ['handoff', 'Handoff', 'We register your warranty and hand over your documents.']],
};
const fDT = d => new Date(d).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const PERMIT_TXT = { todo: 'Preparing', submitted: 'Submitted', approved: 'Approved', inspection: 'Inspection scheduled', passed: 'Inspection passed', rejected: 'Corrections requested' };
const TK_TXT = { new: 'Received', scheduled: 'Visit scheduled', inprogress: 'In progress', resolved: 'Resolved', closed: 'Closed' };
const projectStepsES = {
  "solar": [
    [
      "visit",
      "Visita técnica",
      "Revisamos el techo y tu consumo eléctrico."
    ],
    [
      "design",
      "Diseño",
      "Diseñamos el sistema y lo revisamos contigo."
    ],
    [
      "permits",
      "Permisos y conexión",
      "Tramitamos los permisos y la solicitud de interconexión."
    ],
    [
      "procurement",
      "Equipos",
      "Pedimos y recibimos los equipos."
    ],
    [
      "install",
      "Instalación",
      "Instalamos el sistema solar."
    ],
    [
      "inspection",
      "Inspección",
      "El municipio inspecciona la instalación."
    ],
    [
      "pto",
      "Permiso de operación",
      "La compañía eléctrica autoriza la puesta en marcha."
    ],
    [
      "handoff",
      "Sistema activo",
      "Activamos el monitoreo y entregamos los documentos."
    ]
  ],
  "hvac": [
    [
      "assessment",
      "Evaluación",
      "Evaluamos tu vivienda y el sistema actual."
    ],
    [
      "design",
      "Diseño",
      "Seleccionamos los equipos adecuados para tu hogar."
    ],
    [
      "program",
      "Incentivos y financiación",
      "Verificamos los incentivos o la elegibilidad para HEAT Loan."
    ],
    [
      "permits",
      "Permisos y equipos",
      "Tramitamos el permiso y pedimos los equipos."
    ],
    [
      "install",
      "Instalación",
      "Instalamos el nuevo sistema."
    ],
    [
      "commissioning",
      "Puesta en marcha",
      "Probamos el sistema y lo ponemos en funcionamiento."
    ],
    [
      "docs",
      "Documentación y entrega",
      "Tramitamos los incentivos y te explicamos el funcionamiento."
    ]
  ],
  "roofing": [
    [
      "inspection",
      "Inspección",
      "Inspeccionamos el techo."
    ],
    [
      "measure",
      "Medidas y alcance",
      "Medimos y confirmamos contigo los trabajos."
    ],
    [
      "schedule",
      "Programación y materiales",
      "Pedimos los materiales y programamos la instalación."
    ],
    [
      "tearoff",
      "Retirada",
      "Retiramos la cubierta anterior."
    ],
    [
      "decking",
      "Revisión de la base",
      "Inspeccionamos y reparamos la base del techo."
    ],
    [
      "install",
      "Instalación",
      "Instalamos la cubierta nueva."
    ],
    [
      "cleanup",
      "Limpieza e inspección",
      "Limpiamos e inspeccionamos el trabajo."
    ],
    [
      "handoff",
      "Entrega",
      "Registramos la garantía y entregamos los documentos."
    ]
  ]
};
let spanish=params.get('lang')==='es' || (!params.has('lang') && globalThis.navigator?.language?.startsWith('es'));
const tr=(en,es)=>spanish?es:en;
function renderProject() {
  const locale=tr('en-US','es-US');
  if(document.documentElement) document.documentElement.lang=tr('en','es');
  const fDate=d=>d?new Date(String(d).length===10?d+'T12:00':d).toLocaleDateString(locale,{dateStyle:'medium'}):'—';
  const fDT=d=>new Date(d).toLocaleString(locale,{dateStyle:'medium',timeStyle:'short'});
  const permitNames=spanish?{todo:'En preparación',submitted:'Presentado',approved:'Aprobado',inspection:'Inspección programada',passed:'Inspección aprobada',rejected:'Correcciones solicitadas'}:PERMIT_TXT;
  const ticketNames=spanish?{new:'Recibida',scheduled:'Visita programada',inprogress:'En curso',resolved:'Resuelta',closed:'Cerrada'}:TK_TXT;

  const d = data, p = d.project, c = d.company, steps = (spanish?projectStepsES:STEPS)[p.division] || [];
  const cancelled = ['cancelled','canceled'].includes(p.status);
  const done = !cancelled && (p.status === 'completed' || p.closed);
  const cur = cancelled ? -1 : done ? steps.length : steps.findIndex(s => s[0] === p.stage);
  const curStep = steps[cur], next = curStep && steps[cur+1];
  const invs = (d.invoices || []).filter(i=>!['draft','void','cancelled','canceled'].includes(i.status));
  const balance = i => Math.max(0,Math.round((num(i.total)-num(i.paid))*100)/100);
  const due = invs.reduce((a,i)=>a+balance(i),0);
  const visits = cancelled ? [] : [...(d.visits||[]),...(d.appointments||[])]
    .filter(a=>!['cancelled','canceled','completed','no_show','noshow','no-show'].includes(a.status) && Date.parse(a.start)>=Date.now())
    .map(a=>({t:a.title,at:a.start})).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
  const sec = (t,b,id='') => `<section class="pcard"${id?' id="'+id+'"':''}><h2 style="font-size:17px;margin-bottom:12px">${t}</h2>${b}</section>`;
  const status=cancelled?tr("Cancelled","Cancelado"):done?tr("Complete","Completado"):curStep?curStep[1]:tr("Awaiting update","Pendiente de actualización");
  const brand=/^#[a-f0-9]{6}$/i.test(c.color||'')?c.color:'var(--brand)';
  const phone=String(c.phone||'').replace(/[^+0-9]/g,'');
  const email=String(c.email||'').trim();
  const top=spanish?header().replace('⎙ Print / PDF','⎙ Imprimir / PDF').replace('>Prepared for<','>Preparado para<'):header();
  root.innerHTML = `<div class="project-nav noprint" style="justify-content:flex-end;margin-bottom:12px">
    <button class="btn" id="projectLang" lang="${tr('es','en')}">${tr('Español','English')}</button></div>` + top + `
    <div style="border-top:5px solid ${brand};margin-bottom:14px"></div>
  <div class="pcard"><div class="small muted">${tr("Your project","Tu proyecto")}</div><h2>${esc(p.title)}</h2><div class="muted small">${esc(spanish && p.division==='roofing'?'Techos':DIV[p.division] || '')} · ${esc(p.number)}</div>
    ${p.portalNote ? `<div style="background:var(--brand-soft);border-radius:12px;padding:12px 14px;margin-top:14px"><b>${tr("Message from","Mensaje de")} ${esc(c.name)}:</b> ${esc(p.portalNote)}</div>` : ''}
    <div class="project-glance">
      <a href="#progress"><span>${tr("Current stage","Etapa actual")}</span><strong>${esc(status)}</strong>${curStep?tr('Step ','Paso ')+(cur+1)+tr(' of ',' de ')+steps.length:''}</a>
      <a href="#visits"><span>${tr("Next visit","Próxima visita")}</span><strong>${visits.length?fDT(visits[0].at):tr("None scheduled","Sin programar")}</strong>${visits.length?esc(visits[0].t || tr("Visit","Visita")):''}</a>
      <a href="#invoices"><span>${tr("Open balance","Saldo pendiente")}</span><strong>${money2(due)}</strong>${due?tr("Review invoices →","Revisar facturas →"):tr("View billing →","Ver facturación →")}</a>
    </div>
    <nav class="project-nav" aria-label="${tr("Project shortcuts","Accesos del proyecto")}"><a href="#documents">${tr("Documents","Documentos")}</a><a href="#service">${tr("Request service","Solicitar asistencia")}</a> ${phone?`<a href="tel:${phone}">${tr('Call team','Llamar al equipo')}</a>`:''}
    ${/^[^\s@?&#]+@[^\s@?&#]+$/.test(email)?`<a href="mailto:${esc(email)}?subject=${encodeURIComponent(p.number||'')}">${tr('Email team','Escribir al equipo')}</a>`:''}</nav>
  </div>
  <section class="pcard" id="progress"><h2>${tr("Project progress","Avance del proyecto")}</h2>
    ${curStep ? `<p>${esc(curStep[2])}</p>${next?`<p class="small muted">${tr("Up next","A continuación")} · <b>${esc(next[1])}</b></p>`:''}` : `<p>${cancelled?tr("This project was cancelled.","Este proyecto fue cancelado."):done?tr("Your project is complete. Thank you!","Tu proyecto está completo. ¡Gracias!"):tr("Your team has not posted a matching stage yet.","El equipo aún no ha actualizado la etapa.")}</p>`}
    ${cur>=0 && steps.length?`<ol class="project-path">${steps.map(([key,label],i)=>`<li class="${i<cur?'past':''}" ${i===cur?'aria-current="step"':''}><span>${i<cur?'✓':i+1}</span>${esc(label)}${i===cur?tr(" · Now"," · Actual"):''}</li>`).join('')}</ol>`:''}
  </section>
  ${sec(tr("📅 Upcoming visits","📅 Próximas visitas"), visits.length ? visits.map(v => `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid #eef0f4"><span>${esc(v.t || tr("Visit","Visita"))}</span><b class="small">${fDT(v.at)}</b></div>`).join('') : `<p class="muted small">${tr("No upcoming visits scheduled.","No hay visitas programadas.")}</p>`,'visits')}
  ${sec(tr("💳 Invoices & payments","💳 Facturas y pagos"), invs.length ? `<div class="table-wrap"><table><thead><tr><th>${tr("Invoice","Factura")}</th><th class="portal-due">${tr("Due","Vence")}</th><th class="right">Total</th><th class="right">${tr("Balance","Saldo")}</th><th></th></tr></thead><tbody>${invs.map(i => { const bal = balance(i); return `<tr><td><b>${esc(i.number)}</b><div class="small muted">${i.kind === 'deposit' ? tr("Deposit","Anticipo") : tr("Invoice","Factura")}</div></td><td class="portal-due">${fDate(i.due)}</td><td class="right">${money2(i.total)}</td><td class="right b">${money2(bal)}</td><td class="right">${i.token ? `<a class="btn sm ${bal > 0.009 ? 'primary' : ''}" href="portal.html?t=${esc(i.token)}">${bal > 0.009 ? tr("Pay","Pagar") : tr("View","Ver")}</a>` : '—'}</td></tr>`; }).join('')}</tbody></table></div><p class="b" style="text-align:right;margin-top:8px">${tr("Balance due","Saldo pendiente")}: ${money2(due)}</p>` : `<p class="muted small">${tr("No invoices yet.","Aún no hay facturas.")}</p>`,'invoices')}
  ${sec(tr("📄 Documents","📄 Documentos"), `${d.estimate ? `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eef0f4"><span>${tr("Proposal","Propuesta")} ${esc(d.estimate.number)}${d.estimate.status === 'approved' ? tr(" · signed"," · firmada") : ''}</span>${d.estimate.token ? `<a class="small" href="portal.html?t=${esc(d.estimate.token)}">${tr("Open","Abrir")}</a>` : ''}</div>` : ''}${(d.permits || []).map(x => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eef0f4"><span>${spanish?"Permiso · "+esc(x.type):esc(x.type)+" permit"}${x.number ? ' #' + esc(x.number) : ''}</span><span class="small b">${esc(permitNames[x.status] || x.status)}</span></div>`).join('')}${p.signoff ? `<div style="padding:8px 0" class="small">✍ ${tr("Completion signed by","Finalización firmada por")} ${esc(p.signoff.name)}${tr(' on ',' el ')}${fDate(p.signoff.at)}</div>` : ''}${!d.estimate && !(d.permits || []).length && !p.signoff ? `<p class="muted small">${tr("Documents will appear here as your project moves forward.","Los documentos aparecerán aquí a medida que avance el proyecto.")}</p>` : ''}`,'documents')}
  ${(d.warranties || []).length || (p.equipment || []).length ? sec(tr("🛡 Equipment & warranties","🛡 Equipos y garantías"), `${(p.equipment || []).map(e => `<div style="padding:6px 0;border-bottom:1px solid #eef0f4"><b>${esc(e.type)}</b> <span class="small muted">${esc([e.brand, e.model].filter(Boolean).join(' '))}${e.serial ? ' · S/N ' + esc(e.serial) : ''}</span></div>`).join('')}${(d.warranties || []).map(w => `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #eef0f4"><span>${esc(w.type)} <span class="small muted">· ${esc(w.provider)}</span></span><span class="small">${tr("until ","hasta ")}<b>${fDate(w.end)}</b></span></div>`).join('')}`) : ''}
  ${sec(tr("🛠 Need service?","🛠 ¿Necesitas asistencia?"), `${(d.tickets || []).length ? `<div style="margin-bottom:12px">${d.tickets.map(t => `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #eef0f4"><span>${esc(t.number)} · ${esc(t.title)}</span><span class="small b">${esc(ticketNames[t.status] || t.status)}</span></div>`).join('')}</div>` : ''}
    <label class="small b">${tr("What’s the problem?","¿Qué problema tienes?")}<input class="inp" id="srTitle" maxlength="120" placeholder="${tr("e.g. The inverter shows a red light","Ej. El inversor muestra una luz roja")}" style="width:100%;margin-top:4px"></label>
    <label class="small b" style="display:block;margin-top:10px">${tr("Details (optional)","Detalles (opcional)")}<textarea class="inp" id="srText" maxlength="2000" style="width:100%;min-height:80px;margin-top:4px"></textarea></label>
    <label class="small b" style="display:block;margin-top:10px">${tr("Best way and time to reach you (optional)","Medio y horario de contacto preferidos (opcional)")}<input class="inp" id="srContact" maxlength="200" style="width:100%;margin-top:4px"></label>
    <button class="btn primary bigbtn" id="srSend" style="margin-top:12px">${tr("Send request","Enviar solicitud")}</button><div id="srOut"></div>`,'service')}
  <p class="small muted" style="text-align:center;margin-top:24px">${esc(c.name)} · ${esc(c.phone || '')} · ${esc(c.email || '')}<br>${esc(c.address || '')} ${c.license ? '· ' + esc(c.license) : ''}</p>`;
  $('#projectLang').onclick=()=>{
    if ($('#srSend').disabled) return;
    const fields=['#srTitle','#srText','#srContact'].map(id=>[id,$(id).value]);
    spanish=!spanish;
    renderProject();
    fields.forEach(([id,value])=>$(id).value=value);
    $('#projectLang').focus();
  };
  $('#srSend').onclick = async () => {
    const title = $('#srTitle').value.trim(), out = $('#srOut'); out.innerHTML = '';
    if (title.length < 3) { out.innerHTML = `<div class="err">${tr("Tell us briefly what the problem is.","Describe brevemente el problema.")}</div>`; return; }
    const b = $('#srSend'); b.disabled = true; b.textContent = tr("Sending…","Enviando…");
    const { data: res, error } = await sb.rpc('opsboss_portal_service_request', { p_token: ptoken, p_title: title, p_text: $('#srText').value.trim(), p_contact: $('#srContact').value.trim() });
    if (error || res?.error) { b.disabled = false; b.textContent = tr("Send request","Enviar solicitud"); out.innerHTML = `<div class="err">${res?.error === 'limit' ? tr("You already sent several requests today — we’ll be in touch soon.","Ya recibimos varias solicitudes hoy. Te contactaremos pronto.") : tr("Could not send your request. Please call us.","No se pudo enviar la solicitud. Llámanos.")}</div>`; return; }
    await loadProject(); setTimeout(() => { const o = $('#srOut'); if (o) o.innerHTML = `<div style="background:#ecfdf5;color:#059669;border-radius:10px;padding:10px 12px;margin-top:10px">${tr("✓ Request ","✓ Solicitud ")}${esc(res.number)}${tr(" received. We’ll contact you shortly."," recibida. Nos comunicaremos contigo pronto.")}</div>`; }, 50);
  };
}
async function loadProject() {
  const { data: d, error } = await sb.rpc('opsboss_portal_project', { p_token: ptoken });
  if (error) { fail(tr("We couldn’t load your project","No pudimos cargar tu proyecto"), tr("Check your connection and try again.","Verifica tu conexión e inténtalo de nuevo.")); return; }
  if (d?.error) { fail(tr("Invalid link","Enlace no válido"), tr("This link expired or was replaced. Ask the company that sent it for a new one.","Este enlace caducó o fue reemplazado. Solicita otro a la empresa.")); return; }
  data = d;
  window.NexisProposal?.applyBrand?.(d.company.color || d.company.brandColor); document.title = `${d.project.title} — ${d.company.name || ''}`;
  renderProject();
}

const ptoken = params.get('p') || '';
if (ptoken && /^[a-f0-9]{64}$/.test(ptoken) && window.supabase && CFG.url) { sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: false, autoRefreshToken: false } }); loadProject(); return; }
if (!/^[a-f0-9]{64}$/.test(token)) { fail(tr("Invalid link","Enlace no válido"), 'Open the full link we sent you by text or email.'); return; }
if (!window.supabase || !CFG.url) { fail('Couldn’t load', 'Check your internet connection and reload the page.'); return; }
sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: false, autoRefreshToken: false } });
load();
})();

