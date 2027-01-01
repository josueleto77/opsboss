/* Nexis Power — propuesta para el cliente. La usan Tasquill (vista previa / PDF) y el portal de firma.
   Solo recibe datos “públicos” (sin costos, márgenes ni comisiones). */
(function () {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = v => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
  const m0 = v => (n(v) < 0 ? '-$' : '$') + Math.abs(Math.round(n(v))).toLocaleString('en-US');
  const m2 = v => (n(v) < 0 ? '-$' : '$') + Math.abs(n(v)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fD = s => { if (!s) return ''; const d = new Date(String(s).length === 10 ? s + 'T12:00' : s); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); };
  // Solo URLs http(s) o rutas relativas; se codifican los caracteres que romperían url('…').
  const safeUrl = u => { u = String(u || '').trim(); if (!u || /^(javascript|data|vbscript):/i.test(u) || !/^(https?:\/\/|\.?\/?[\w-])/i.test(u)) return ''; return u.replace(/[\s'"()\\<>]/g, c => encodeURIComponent(c)); };
  const ICON = {
    solar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    roofing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>',
    hvac: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M4.9 7l14.2 10M4.9 17L19.1 7"/><path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/></svg>',
  };
  const CSS = `
.nxp{--nx:#0b2545;--nx2:#f5a524;--ink:#0f172a;--mut:#5b6476;--line:#e6e9f0;--soft:#f6f8fb;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:#fff;line-height:1.5;max-width:900px;margin:0 auto;border-radius:18px;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,.08)}
.nxp *{box-sizing:border-box}
.nxp-cover{background:var(--nx);color:#fff;padding:34px 38px 30px;position:relative}
.nxp-cover:after{content:"";position:absolute;left:0;right:0;bottom:0;height:5px;background:var(--nx2)}
.nxp-top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}
.nxp-logo{display:flex;align-items:center;gap:10px;font-weight:800;letter-spacing:.14em;font-size:19px}
.nxp-logo img{max-height:46px;max-width:200px}
.nxp-mark{width:38px;height:38px;border-radius:10px;background:var(--nx2);color:var(--nx);display:grid;place-items:center}
.nxp-mark svg{width:22px;height:22px}
.nxp-meta{text-align:right;font-size:12.5px;opacity:.85}
.nxp-cover h1{font-size:30px;line-height:1.15;margin:28px 0 6px;letter-spacing:-.01em;font-weight:800}
.nxp-cover .sub{opacity:.85;font-size:14.5px}
.nxp-for{margin-top:18px;display:flex;gap:28px;flex-wrap:wrap;font-size:13px}
.nxp-for b{display:block;font-size:15px}
.nxp-for span{opacity:.7;text-transform:uppercase;font-size:10.5px;letter-spacing:.09em}
.nxp-body{padding:30px 38px 34px}
.nxp h2{font-size:19px;margin:0 0 12px;letter-spacing:-.01em}
.nxp-sec{margin-top:30px}
.nxp-glance{display:grid;grid-template-columns:1.25fr 1fr;gap:16px}
.nxp-big{background:var(--soft);border-radius:14px;padding:20px 22px}
.nxp-big .l{font-size:12px;color:var(--mut);text-transform:uppercase;letter-spacing:.08em}
.nxp-big .v{font-size:38px;font-weight:800;letter-spacing:-.02em;color:var(--nx);line-height:1.1;margin-top:4px}
.nxp-big .s{color:var(--mut);font-size:13.5px;margin-top:6px}
.nxp-kv{display:grid;gap:8px}
.nxp-kv>div{display:flex;justify-content:space-between;gap:10px;border-bottom:1px dashed var(--line);padding:6px 0;font-size:14px}
.nxp-kv>div b{white-space:nowrap}
.nxp-kv .hl b{color:#047857}
.nxp-svcs{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:16px}
.nxp-svc{border:1px solid var(--line);border-radius:14px;padding:14px 16px;display:flex;gap:12px;align-items:center}
.nxp-ic{width:42px;height:42px;border-radius:12px;background:#fff7e6;color:#b45309;display:grid;place-items:center;flex:none}
.nxp-ic svg{width:24px;height:24px}
.nxp-svc .t{font-weight:700;font-size:14.5px}
.nxp-svc .p{color:var(--mut);font-size:13px}
.nxp-card{border:1px solid var(--line);border-radius:16px;padding:22px;margin-top:16px;break-inside:avoid}
.nxp-card-h{display:flex;gap:14px;align-items:center;margin-bottom:14px}
.nxp-card-h h3{margin:0;font-size:18px}
.nxp-card-h .p{color:var(--mut);font-size:13.5px}
.nxp-specs{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:16px}
.nxp-spec{background:var(--soft);border-radius:12px;padding:11px 13px}
.nxp-spec .l{font-size:11px;color:var(--mut);text-transform:uppercase;letter-spacing:.07em}
.nxp-spec .v{font-weight:700;font-size:15px;margin-top:2px}
.nxp-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px}
.nxp-inc{list-style:none;margin:0;padding:0}
.nxp-inc li{position:relative;padding:5px 0 5px 26px;font-size:13.5px}
.nxp-inc li:before{content:"";position:absolute;left:0;top:8px;width:16px;height:16px;border-radius:50%;background:#dcfce7 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4.5 8.2l2.2 2.2 4.8-5' fill='none' stroke='%23047857' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/16px no-repeat}
.nxp-h4{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);margin:0 0 8px;font-weight:700}
.nxp-lines{width:100%;border-collapse:collapse;font-size:14px;table-layout:fixed}
.nxp-lines td{white-space:normal;background:none;padding:7px 0;border-bottom:1px solid var(--line);vertical-align:top}
.nxp-lines td:last-child{text-align:right;white-space:nowrap;padding-left:12px;width:105px}
.nxp-lines tr.tot td{border-bottom:0;font-weight:800;font-size:15.5px;padding-top:10px}
.nxp-lines tr.neg td:last-child{color:#047857}
.nxp-save{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:16px}
.nxp-save>div{border-radius:12px;padding:12px 14px;background:#ecfdf5}
.nxp-save .l{font-size:11px;color:#047857;text-transform:uppercase;letter-spacing:.07em}
.nxp-save .v{font-weight:800;font-size:19px;color:#065f46}
.nxp-pay{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.nxp-po{border:1.5px solid var(--line);border-radius:14px;padding:16px}
.nxp-po.rec{border-color:var(--nx2);background:#fffbeb}
.nxp-po .t{font-weight:700}
.nxp-po .v{font-size:24px;font-weight:800;color:var(--nx);margin:4px 0 2px}
.nxp-po .s{font-size:12.5px;color:var(--mut)}
.nxp-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;counter-reset:st}
.nxp-steps>div{background:var(--soft);border-radius:12px;padding:12px 14px;font-size:13px;counter-increment:st}
.nxp-steps>div:before{content:counter(st);display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--nx);color:#fff;font-weight:700;font-size:12px;margin-bottom:6px}
.nxp-steps b{display:block;font-size:14px}
.nxp-why{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
.nxp-why>div{border-left:3px solid var(--nx2);padding:4px 0 4px 12px;font-size:13px;color:var(--mut)}
.nxp-why b{display:block;color:var(--ink);font-size:14px}
.nxp-note{background:var(--soft);border-radius:12px;padding:12px 14px;font-size:13.5px;white-space:pre-wrap}
.nxp-fine{font-size:11px;color:#8a93a5;margin-top:26px;line-height:1.55}
.nxp-foot{background:var(--soft);padding:16px 38px;font-size:12.5px;color:var(--mut);display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
.nxp-foot b{color:var(--nx)}
@media(max-width:640px){.nxp-cover,.nxp-body{padding-left:20px;padding-right:20px}.nxp-foot{padding:14px 20px}.nxp-glance,.nxp-cols{grid-template-columns:minmax(0,1fr)}.nxp-specs,.nxp-save{grid-template-columns:repeat(2,minmax(0,1fr))}.nxp-card{padding:16px}.nxp-lines td{word-break:break-word}.nxp-cover h1{font-size:25px}.nxp-big .v{font-size:32px}.nxp-meta{text-align:left}}
.nxa{font-family:Georgia,"Times New Roman",serif;color:#111827;background:#fff;max-width:900px;margin:0 auto;padding:40px 46px;line-height:1.55;font-size:14px}
.nxa *{box-sizing:border-box}
.nxa-top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;border-bottom:3px solid var(--nx,#0b2545);padding-bottom:14px;flex-wrap:wrap}
.nxa-co{font-family:Inter,system-ui,sans-serif;font-weight:800;letter-spacing:.14em;color:var(--nx,#0b2545);font-size:17px}
.nxa-co img{max-height:42px}
.nxa-meta{font-family:Inter,system-ui,sans-serif;font-size:12px;color:#5b6476;text-align:right}
.nxa h1{font-size:24px;margin:22px 0 4px;text-align:center;letter-spacing:.02em}
.nxa .sub{text-align:center;color:#5b6476;font-size:13px;margin-bottom:20px}
.nxa-parties{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:18px}
.nxa-parties>div{border:1px solid #e3e6ee;border-radius:10px;padding:12px 14px;font-size:13px}
.nxa-parties b{display:block;font-size:14.5px}
.nxa-lbl{font-family:Inter,system-ui,sans-serif;font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;color:#6b7280;margin-bottom:3px}
.nxa table{width:100%;border-collapse:collapse;margin:6px 0 4px;table-layout:fixed}
.nxa td,.nxa th{padding:7px 8px;border-bottom:1px solid #e3e6ee;text-align:left;vertical-align:top;white-space:normal;background:none;font-size:13.5px}
.nxa th{font-family:Inter,system-ui,sans-serif;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#6b7280}
.nxa td.r,.nxa th.r{text-align:right;width:120px}
.nxa tr.tot td{font-weight:700;border-bottom:2px solid #111827}
.nxa h2{font-size:15.5px;margin:20px 0 6px}
.nxa p{margin:0 0 8px}
.nxa-notice{border:1.5px solid #111827;padding:10px 14px;margin:12px 0;font-size:13px}
.nxa-sig{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin-top:28px}
.nxa-sig>div{border-top:1.5px solid #111827;padding-top:6px;font-size:12.5px}
.nxa-sig .who{font-weight:700;font-size:14px}
.nxa-sig img{max-height:70px;display:block;margin-bottom:4px}
.nxa-stamp{font-family:Inter,system-ui,sans-serif;font-size:11.5px;color:#047857}
@media(max-width:640px){.nxa{padding:24px 18px}.nxa-parties,.nxa-sig{grid-template-columns:1fr}.nxa-meta{text-align:left}.nxa td.r,.nxa th.r{width:96px}}
@media print{.nxa{padding:0;max-width:none}.nxa h2{break-after:avoid}.nxa-sig{break-inside:avoid}}
@media print{.nxp{box-shadow:none;border-radius:0;max-width:none}.nxp-cover,.nxp-save>div,.nxp-spec,.nxp-big,.nxp-po.rec,.nxp-steps>div,.nxp-foot{-webkit-print-color-adjust:exact;print-color-adjust:exact}.nxp-card,.nxp-sec{break-inside:avoid}}`;
  const CSS2 = `
.nxp-cover.hero{background:linear-gradient(100deg,var(--nx) 0%,rgba(11,37,69,.86) 40%,rgba(11,37,69,.25) 72%,rgba(11,37,69,0) 100%),var(--hero) center/cover no-repeat,var(--nx);background:linear-gradient(100deg,var(--nx) 0%,color-mix(in srgb,var(--nx) 86%,transparent) 40%,color-mix(in srgb,var(--nx) 22%,transparent) 72%,transparent 100%),var(--hero) center/cover no-repeat,var(--nx);min-height:360px;display:flex;flex-direction:column}
.nxp-cover.hero h1,.nxp-cover.hero .sub,.nxp-cover.hero .nxp-for{max-width:520px;text-shadow:0 1px 12px rgba(0,0,0,.25)}
.nxp-cover.hero h1{margin-top:auto;padding-top:40px}
.nxp-cover.hero .nxp-meta,.nxp-cover.hero .nxp-logo{text-shadow:0 1px 8px rgba(0,0,0,.55)}
.nxp-lead{color:var(--mut);font-size:13.5px;margin:-6px 0 14px}
.nxp-eq{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}
.nxp-eqc{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#fff;break-inside:avoid}
.nxp-eqc .ph{aspect-ratio:4/3;background:var(--soft);display:flex;align-items:center;justify-content:center;color:var(--nx)}
.nxp-eqc .ph img{width:100%;height:100%;object-fit:cover;display:block}
.nxp-eqc .ph svg{width:44px;height:44px;opacity:.5}
.nxp-eqc .b{padding:10px 13px 12px}
.nxp-eqc .k{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);font-weight:600}
.nxp-eqc .t{font-weight:700;font-size:14px;line-height:1.3;margin-top:2px}
.nxp-eqc .s{color:var(--mut);font-size:12.5px;margin-top:3px}
@media(max-width:640px){.nxp-cover.hero{background:linear-gradient(180deg,rgba(11,37,69,.7) 0,rgba(11,37,69,0) 115px,rgba(11,37,69,0) 140px,rgba(11,37,69,1) 205px),var(--hero) center top/100% auto no-repeat,var(--nx);background:linear-gradient(180deg,color-mix(in srgb,var(--nx) 70%,transparent) 0,transparent 115px,transparent 140px,var(--nx) 205px),var(--hero) center top/100% auto no-repeat,var(--nx);min-height:0}.nxp-cover.hero h1{padding-top:96px;margin-top:0}.nxp-eq{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
@media print{.nxp-eqc,.nxp-cover.hero{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;
  function css() { if (document.getElementById('nxp-css')) return; const s = document.createElement('style'); s.id = 'nxp-css'; s.textContent = CSS + CSS2; document.head.appendChild(s); }

  // p: propuesta pública · o: { company, customer, number, date, validUntil, preparedBy, signed }
  function htmlV1(p, o) {
    css(); p = p || {}; o = o || {};
    const co = o.company || {}, cu = o.customer || {}, b = {...p.brand,logo:(!o.signed && companyLogo(co)) || p.brand?.logo || p.theme?.logo};
    const svcs = p.services || [];
    const style = `${b.color ? `--nx:${esc(b.color)};` : ''}${b.accent ? `--nx2:${esc(b.accent)};` : ''}`;
    const logo = b.logo ? `<img src="${esc(b.logo)}" alt="${esc(co.name || 'Nexis Power')}">` : `<span class="nxp-mark">${ICON.solar}</span><span>${esc((co.name || 'Nexis Power').toUpperCase())}</span>`;
    const names = svcs.map(s => s.short || s.title);
    const net = n(p.priceLayout === 2 ? (p.net ?? p.total) : (p.net || p.total));
    const glance = `<div class="nxp-glance">
      <div class="nxp-big"><div class="l">${n(p.rebate) ? 'Your estimated cost after incentives' : 'Your total investment'}</div><div class="v">${m0(net)}</div>
        <div class="s">${n(p.rebate) ? `Project price ${m0(p.total)} minus an estimated ${m0(p.rebate)} in rebates.` : 'One clear price — design, permits, equipment and installation included.'}${p.payFrom ? `<br>Or from <b>${m0(p.payFrom.amount)}/mo</b> with ${esc(p.payFrom.label)}.` : ''}</div></div>
      <div class="nxp-kv">
        ${svcs.map(s => `<div><span>${esc(s.short || s.title)}</span><b>${m0(s.price)}</b></div>`).join('')}
        ${n(p.discount) ? `<div class="hl"><span>${esc(p.discountLabel || 'Bundle savings')}</span><b>−${m0(p.discount)}</b></div>` : ''}
        <div><span><b>Project price</b></span><b>${m0(p.total)}</b></div>
        ${n(p.rebate) ? `<div class="hl"><span>Estimated rebates & incentives</span><b>−${m0(p.rebate)}</b></div>` : ''}
        ${n(p.deposit) ? `<div><span>Deposit to get started</span><b>${m0(p.deposit)}</b></div>` : ''}
      </div></div>
      ${svcs.length > 1 ? `<div class="nxp-svcs">${svcs.map(s => `<div class="nxp-svc"><div class="nxp-ic">${ICON[s.div] || ''}</div><div><div class="t">${esc(s.short || s.title)}</div><div class="p">${esc(s.headline || '')}</div></div></div>`).join('')}</div>` : ''}`;
    const card = s => `<div class="nxp-card"><div class="nxp-card-h"><div class="nxp-ic">${ICON[s.div] || ''}</div><div><h3>${esc(s.title)}</h3><div class="p">${esc(s.headline || '')}</div></div></div>
      ${(s.specs || []).length ? `<div class="nxp-specs">${s.specs.map(([l, v]) => `<div class="nxp-spec"><div class="l">${esc(l)}</div><div class="v">${esc(v)}</div></div>`).join('')}</div>` : ''}
      <div class="nxp-cols"><div><div class="nxp-h4">What’s included</div><ul class="nxp-inc">${(s.included || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${s.warranty ? `<div class="nxp-h4" style="margin-top:14px">Warranty</div><div style="font-size:13.5px">${esc(s.warranty)}</div>` : ''}</div>
      <div><div class="nxp-h4">Price</div><table class="nxp-lines">${(s.lines || []).map(([l, v]) => `<tr class="${n(v) < 0 ? 'neg' : ''}"><td>${esc(l)}</td><td>${n(v) < 0 ? '−' + m0(-n(v)) : m0(v)}</td></tr>`).join('')}<tr class="tot"><td>${esc(s.short || s.title)} total</td><td>${m0(s.price)}</td></tr></table>
        ${s.rebate ? `<p style="font-size:12.5px;color:#047857;margin:10px 0 0">Estimated ${esc(s.rebate.label)}: <b>${m0(s.rebate.amount)}</b></p>` : ''}</div></div>
      ${s.savings ? `<div class="nxp-save">${s.savings.map(([l, v]) => `<div><div class="l">${esc(l)}</div><div class="v">${esc(v)}</div></div>`).join('')}</div>` : ''}</div>`;
    const pays = (p.payments || []).length ? `<div class="nxp-sec"><h2>Ways to pay</h2><div class="nxp-pay">${p.payments.map((x, i) => `<div class="nxp-po ${x.rec ? 'rec' : ''}"><div class="t">${esc(x.title)}${x.rec ? ' · <span style="color:#b45309">Popular</span>' : ''}</div><div class="v">${esc(x.big)}</div><div class="s">${esc(x.sub || '')}</div></div>`).join('')}</div></div>` : '';
    const steps = (p.steps || []).length ? `<div class="nxp-sec"><h2>What happens next</h2><div class="nxp-steps">${p.steps.map(([t, d]) => `<div><b>${esc(t)}</b>${esc(d)}</div>`).join('')}</div></div>` : '';
    const why = (p.why || []).length ? `<div class="nxp-sec"><h2>Why ${esc(co.name || 'Nexis Power')}</h2><div class="nxp-why">${p.why.map(([t, d]) => `<div><b>${esc(t)}</b>${esc(d)}</div>`).join('')}</div></div>` : '';
    const hero = safeUrl(p.hero);
    const eqs = (p.equipment || []).filter(x => x && x.name);
    const equip = eqs.length ? `<div class="nxp-sec"><h2>Your equipment</h2><p class="nxp-lead">The products we’ll install in your home.</p><div class="nxp-eq">${eqs.map(x => { const u = safeUrl(x.img); return `<div class="nxp-eqc"><div class="ph">${u ? `<img src="${u}" alt="${esc(x.name)}">` : (ICON[x.div] || '')}</div><div class="b"><div class="k">${esc(x.label || '')}</div><div class="t">${esc(x.name)}</div>${x.spec ? `<div class="s">${esc(x.spec)}</div>` : ''}</div></div>`; }).join('')}</div></div>` : '';
    return `<div class="nxp" style="${style}">
      <div class="nxp-cover${hero ? ' hero' : ''}"${hero ? ` style="--hero:url('${hero}')"` : ''}><div class="nxp-top"><div class="nxp-logo">${logo}</div><div class="nxp-meta">Proposal ${esc(o.number || '')}<br>${fD(o.date)}${o.validUntil ? `<br>Valid until ${fD(o.validUntil)}` : ''}</div></div>
        <h1>${esc(p.headline || 'Your home energy proposal')}</h1><div class="sub">${esc(names.join(' · '))}</div>
        <div class="nxp-for"><div><span>Prepared for</span><b>${esc(cu.name || '')}</b>${esc([cu.address, [cu.city, cu.zip].filter(Boolean).join(' ')].filter(Boolean).join(', '))}</div>${o.preparedBy ? `<div><span>Your advisor</span><b>${esc(o.preparedBy)}</b>${esc(co.phone || '')}</div>` : ''}</div></div>
      <div class="nxp-body">
        <div><h2>Your investment at a glance</h2>${glance}</div>
        <div class="nxp-sec"><h2>Your project</h2>${svcs.map(card).join('')}</div>
        ${equip}
        ${pays}${steps}${why}
        ${p.notes ? `<div class="nxp-sec"><h2>Notes from your advisor</h2><div class="nxp-note">${esc(p.notes)}</div></div>` : ''}
        <div class="nxp-fine">${(p.fine || []).map(esc).join(' ')}${co.terms ? ' ' + esc(co.terms) : ''}</div>
      </div>
      <div class="nxp-foot"><span><b>${esc(co.name || 'Nexis Power')}</b>${co.license ? ' · ' + esc(co.license) : ''}</span><span>${[co.phone, co.email, b.web || 'nexispower.com'].filter(Boolean).map(esc).join(' · ')}</span></div>
    </div>`;
  }

  // Contrato (Home Improvement Agreement) generado desde la propuesta. o.signed = { name, at, image? }
  function agreement(p, o) {
    css(); p = p || {}; o = o || {};
    const co = o.company || {}, cu = o.customer || {}, b = {...p.brand,logo:(!o.signed && companyLogo(co)) || p.brand?.logo || p.theme?.logo}, a = p.agreement || {}, sg = o.signed, csg = o.contractorSigned;
    const style = `${b.color ? `--nx:${esc(b.color)};` : ''}`;
    const addr = [cu.address, [cu.city, cu.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    const svc = p.services || [], bal = Math.max(0, n(p.total) - n(p.deposit));
    return `<div class="nxa" style="${style}">
      <div class="nxa-top"><div class="nxa-co">${b.logo ? `<img src="${esc(b.logo)}" alt="${esc(co.name || '')}">` : esc((co.name || 'Nexis Power').toUpperCase())}</div>
        <div class="nxa-meta">${esc(co.address || '')}<br>${[co.phone, co.email].filter(Boolean).map(esc).join(' · ')}<br>${esc(co.license || '')}${a.hic ? ` · MA HIC Reg. #${esc(a.hic)}` : ''}</div></div>
      <h1>${esc(a.title || 'Home Improvement Agreement')}</h1>
      <div class="sub">Agreement for Proposal ${esc(o.number || '')} · ${fD(sg ? sg.at : o.date)}</div>
      <div class="nxa-parties"><div><div class="nxa-lbl">Contractor</div><b>${esc(co.name || '')}</b>${esc(co.address || '')}<br>${esc(co.phone || '')}${co.email ? ' · ' + esc(co.email) : ''}</div>
        <div><div class="nxa-lbl">Customer (Owner)</div><b>${esc(cu.name || '')}</b>${esc(addr)}<br>${[cu.phone, cu.email].filter(Boolean).map(esc).join(' · ')}</div></div>
      <div class="nxa-lbl">Project address</div><p><b>${esc(addr || 'As listed above')}</b></p>
      <h2>Work and contract price</h2>
      <table><thead><tr><th>Work</th><th class="r">Price</th></tr></thead><tbody>
        ${svc.map(x => `<tr><td><b>${esc(x.title)}</b><br><span style="color:#5b6476">${esc(x.headline || '')}</span></td><td class="r">${m2(x.price)}</td></tr>`).join('')}
        ${n(p.discount) ? `<tr><td>${esc(p.discountLabel || 'Discount')}</td><td class="r">−${m2(p.discount)}</td></tr>` : ''}
        <tr class="tot"><td>Contract price</td><td class="r">${m2(p.total)}</td></tr>
        ${n(p.deposit) ? `<tr><td>Deposit due at signing</td><td class="r">${m2(p.deposit)}</td></tr><tr><td>Balance due at substantial completion</td><td class="r">${m2(bal)}</td></tr>` : ''}
      </tbody></table>
      ${n(p.rebate) ? `<p style="font-size:12.5px;color:#5b6476">Estimated rebates of ${m0(p.rebate)} are not deducted from the contract price; they are paid by the program and are not guaranteed.</p>` : ''}
      ${(a.sections || []).map(([t, x], i) => `<h2>${i + 1}. ${esc(t)}</h2>${String(x || '').split(/\n{2,}/).map(par => /^NOTICE/i.test(par) ? `<div class="nxa-notice">${esc(par)}</div>` : `<p>${esc(par)}</p>`).join('')}`).join('')}
      <div class="nxa-sig">
        <div>${sg ? `${sg.image ? `<img src="${esc(sg.image)}" alt="Signature">` : ''}<div class="who">${esc(sg.name)}</div><div class="nxa-stamp">✓ Signed electronically ${fD(sg.at)}${sg.time ? ' · ' + esc(sg.time) : ''}</div>` : '<div style="height:44px"></div>'}<div>Customer (Owner) signature${sg ? '' : ' and date'}</div></div>
        <div>${csg ? `<div class="who">${esc(csg)}</div><div class="nxa-stamp">For ${esc(co.name || '')}</div>` : `<div class="who">${esc(co.name || '')}</div>`}<div>Contractor — authorized representative</div></div>
      </div></div>`;
  }

  /* ───────── Proposal v2: documento por páginas (estilo PDF) ─────────
     Tema por cuenta: p.theme { name, logo, accent, dark }. Contenido de la empresa: p.co. Por servicio: product, stats,
     layers, why, mfg, work, incl, notIncl, warr. Todo es opcional: una propuesta vieja se ve igual de bien con menos secciones. */
  const CSS3 = `
.nxd{--ac:#4f46e5;--dk:#151a2d;--hl:#f59e0b;--ink:#1b2033;--mut:#667085;--line:#e7e9f0;--soft:#f6f7fb;--tint:color-mix(in srgb,var(--ac) 7%,#fff);--tint2:color-mix(in srgb,var(--ac) 14%,#fff);font-family:"Source Sans 3","Source Sans Pro",system-ui,-apple-system,"Segoe UI",sans-serif;font-size:15px;color:var(--ink);line-height:1.55;max-width:880px;margin:0 auto;display:flex;flex-direction:column;gap:20px;-webkit-font-smoothing:antialiased}
.nxd *{box-sizing:border-box}
.nxd h1,.nxd h2,.nxd h3,.nxd h4,.nxd b,.nxd strong,.nxd-logo{font-family:Manrope,"Source Sans 3",system-ui,sans-serif}
.nxd-pg{background:#fff;border-radius:20px;box-shadow:0 1px 2px rgba(16,24,40,.05),0 8px 24px rgba(16,24,40,.06);padding:36px 44px 24px;display:flex;flex-direction:column;position:relative;overflow:hidden}
.nxd-mono{font-family:Manrope,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.09em;font-size:10.5px;font-weight:700}
.nxd-hd{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:26px}
.nxd-hd .nxd-mono{color:var(--mut);font-weight:600;background:var(--soft);padding:5px 10px;border-radius:99px}
.nxd-logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:19px;letter-spacing:-.02em;color:var(--dk)}
.nxd-logo img{max-height:38px;max-width:190px;display:block}
.nxd-logo .mk{width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,var(--ac),color-mix(in srgb,var(--ac) 60%,#000));display:grid;place-items:center;flex:none;box-shadow:0 4px 10px color-mix(in srgb,var(--ac) 35%,transparent)}
.nxd-logo .mk svg{width:18px;height:18px}
.nxd-ft{display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:26px;color:#98a2b3;font-weight:600}
.nxd-ft span:last-child{background:var(--soft);color:var(--mut);padding:3px 10px;border-radius:99px}
.nxd-kick{color:var(--ac)}
.nxd-sh{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:end;margin:2px 0 22px;padding-bottom:16px;position:relative}
.nxd-sh:after{content:"";position:absolute;left:0;bottom:0;width:100%;height:1px;background:var(--line)}
.nxd-sh:before{content:"";position:absolute;left:0;bottom:0;width:72px;height:3px;border-radius:3px;background:var(--ac);z-index:1}
.nxd-sh .num{width:46px;height:46px;border-radius:14px;background:var(--tint2);color:var(--ac);display:grid;place-items:center;font:800 17px Manrope,sans-serif;align-self:center}
.nxd-sh h2{font-size:29px;line-height:1.12;margin:3px 0 0;letter-spacing:-.025em;font-weight:800;color:var(--dk)}
.nxd-sh .sub{color:var(--mut);font-size:13px;text-align:right;max-width:240px}
.nxd h3{font-size:16.5px;margin:26px 0 12px;letter-spacing:-.01em;font-weight:800;color:var(--dk)}
.nxd p{margin:0 0 10px}
.nxd-cover{padding:0;background:var(--soft)}
.nxd-cover .ph{height:360px;background:var(--dk) center/cover no-repeat;position:relative}
.nxd-cover .ph:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,14,30,.55) 0%,rgba(10,14,30,0) 38%,rgba(10,14,30,0) 70%,rgba(10,14,30,.25) 100%)}
.nxd-cover .ph .nxd-hd{position:absolute;left:36px;right:36px;top:28px;margin:0}
.nxd-cover .ph .nxd-logo{color:#fff}
.nxd-cover .ph .nxd-mono{color:#fff;background:rgba(255,255,255,.16);backdrop-filter:blur(6px)}
.nxd-cover .bd{margin:-96px 28px 28px;background:#fff;border-radius:18px;box-shadow:0 12px 40px rgba(16,24,40,.14);padding:30px 34px 22px;display:flex;flex-direction:column;flex:1;position:relative}
.nxd-bar{display:none}
.nxd-cover h1{font-size:40px;line-height:1.05;margin:8px 0 6px;letter-spacing:-.03em;font-weight:800;color:var(--dk)}
.nxd-cover .addr{color:#475467;font-size:15px}
.nxd-cover .tag{display:inline-block;align-self:flex-start;color:var(--ac);background:var(--tint);font-size:13px;font-weight:600;margin-top:10px;padding:4px 12px;border-radius:99px}
.nxd-sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:24px 0}
.nxd-sum>div{padding:16px 18px;border-radius:14px;background:var(--soft);border:1px solid var(--line)}
.nxd-sum>div:last-child{background:linear-gradient(135deg,var(--dk),color-mix(in srgb,var(--ac) 55%,var(--dk)));border:0;color:#fff}
.nxd-sum .nxd-mono{color:var(--mut);font-size:10px}
.nxd-sum>div:last-child .nxd-mono{color:color-mix(in srgb,var(--hl) 85%,#fff)}
.nxd-sum b{display:block;font-size:25px;letter-spacing:-.02em;margin-top:4px;line-height:1.15;font-weight:800}
.nxd-sum small{color:var(--mut);font-size:12.5px}
.nxd-sum>div:last-child small{color:rgba(255,255,255,.72)}
.nxd-meta{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:16px;font-size:14px}
.nxd-meta .nxd-mono{color:var(--mut);font-size:10px;margin-bottom:4px}
.nxd-inside{border-top:1px solid var(--line);margin-top:22px;padding-top:14px;color:var(--mut);font-size:13px}
.nxd-2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:26px}
.nxd-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:16px 0}
.nxd-tiles.nxd-4{grid-template-columns:repeat(4,minmax(0,1fr))}
.nxd-tile{background:var(--tint);padding:14px 16px;border-radius:14px}
.nxd-tile .nxd-mono{color:var(--ac);font-size:10px}
.nxd-tile b{display:block;font-size:20px;margin-top:4px;letter-spacing:-.02em;font-weight:800;color:var(--dk)}
.nxd-tile small{color:var(--mut);font-size:12.5px;display:block;line-height:1.4}
.nxd-3{grid-template-columns:repeat(3,minmax(0,1fr))}
.nxd-box{background:var(--soft);border-radius:14px;padding:15px 17px;font-size:13.5px}
.nxd-box .nxd-mono{color:var(--ac);font-size:10px;margin-bottom:6px}
.nxd-photo img{width:100%;border-radius:18px;display:block;aspect-ratio:4/5;object-fit:cover;box-shadow:0 8px 24px rgba(16,24,40,.12)}
.nxd-cap{color:var(--mut);margin-top:8px;font-size:10px;font-weight:600}
.nxd-revs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.nxd-rev{background:var(--soft);border-radius:16px;padding:18px 20px;font-size:14px;position:relative}
.nxd-rev:before{content:"“";position:absolute;right:16px;top:-6px;font:800 64px Manrope,serif;color:var(--tint2)}
.nxd-rev .st{color:var(--hl);letter-spacing:2px;font-size:13px}
.nxd-rev .q{margin:6px 0 12px;font-size:14.5px;position:relative}
.nxd-rev .w{font-size:12.5px;color:var(--mut)}
.nxd-rev .w b{color:var(--ink)}
.nxd-prod{background:var(--soft);border-radius:18px;padding:20px;display:grid;grid-template-columns:96px minmax(0,1fr);gap:20px;align-items:center}
.nxd-prod .lg{width:96px;height:96px;background:#fff;border-radius:16px;box-shadow:0 2px 8px rgba(16,24,40,.08);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:10px;text-align:center}
.nxd-prod .lg img{max-width:80px;max-height:44px;object-fit:contain}
.nxd-prod .lg .nxd-mono{color:var(--ac);font-size:9px}
.nxd-prod .lg .nxd-mono+div{font-size:11.5px;font-weight:700;line-height:1.2}
.nxd-prod h4{margin:0 0 6px;font-size:18px;font-weight:800;color:var(--dk);letter-spacing:-.01em}
.nxd-prod p{font-size:14px;color:#475467;margin:0}
.nxd-prodph{margin-top:14px}
.nxd-prodph img{width:100%;height:220px;object-fit:contain;border-radius:18px;display:block}
.nxd-layers{position:relative;padding-left:4px}
.nxd-layers>div{display:grid;grid-template-columns:34px 160px minmax(0,1fr);gap:12px;align-items:center;padding:9px 0;font-size:14px;position:relative}
.nxd-layers>div:not(:last-child):after{content:"";position:absolute;left:15px;top:36px;bottom:-12px;width:2px;background:var(--tint2)}
.nxd-layers .n{width:32px;height:32px;border-radius:50%;background:#fff;border:2px solid var(--ac);color:var(--ac);display:grid;place-items:center;font-size:11px;letter-spacing:0;position:relative;z-index:1}
.nxd-layers b{font-weight:700;color:var(--dk)}
.nxd-layers span:last-child{color:#475467}
.nxd-note{color:var(--mut);font-size:12.5px;margin-top:10px}
.nxd-dark{background:linear-gradient(135deg,var(--dk) 0%,color-mix(in srgb,var(--ac) 62%,var(--dk)) 100%);color:#fff;border-radius:20px;padding:26px 28px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:22px;align-items:center;position:relative;overflow:hidden}
.nxd-dark:after{content:"";position:absolute;right:-60px;bottom:-80px;width:240px;height:240px;border-radius:50%;background:rgba(255,255,255,.06)}
.nxd-dark .nxd-mono{color:color-mix(in srgb,var(--hl) 85%,#fff);font-size:10px}
.nxd-dark h4{font-size:21px;margin:8px 0 10px;line-height:1.25;font-weight:800;letter-spacing:-.015em}
.nxd-dark p{font-size:14px;color:rgba(255,255,255,.82)}
.nxd-dark ul{margin:10px 0 0;padding:0;list-style:none;font-size:14px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 20px}
.nxd-dark li{padding-left:26px;position:relative}
.nxd-dark li:before{content:"✓";position:absolute;left:0;top:1px;width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,.18);font-size:11px;display:grid;place-items:center}
.nxd-dark img{max-width:150px;max-height:96px;background:#fff;border-radius:16px;padding:14px 16px;position:relative;z-index:1}
.nxd-big{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:16px}
.nxd-big>div{border:1px solid var(--line);border-radius:16px;padding:16px 18px;background:#fff}
.nxd-big b{display:block;color:var(--ac);font-size:23px;letter-spacing:-.02em;line-height:1.15;font-weight:800}
.nxd-big .t{font-weight:700;font-size:14px;margin:4px 0 4px;font-family:Manrope,sans-serif;color:var(--dk)}
.nxd-big small{color:var(--mut);font-size:12.5px;display:block;line-height:1.45}
.nxd-fine{color:var(--mut);font-size:11px;margin-top:14px;line-height:1.5}
.nxd-price{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.nxd-price>div{background:var(--soft);border-radius:18px;padding:20px 22px}
.nxd-price>div.k{background:linear-gradient(135deg,var(--dk),color-mix(in srgb,var(--ac) 60%,var(--dk)));color:#fff}
.nxd-price .nxd-mono{font-size:10px;color:var(--mut)}
.nxd-price .k .nxd-mono{color:color-mix(in srgb,var(--hl) 85%,#fff)}
.nxd-price b{display:block;font-size:clamp(22px,3.4vw,32px);overflow-wrap:anywhere;font-variant-numeric:tabular-nums;letter-spacing:-.03em;margin:4px 0 2px;line-height:1.1;font-weight:800}
.nxd-price small{font-size:13px;color:var(--mut)}
.nxd-price .k small{color:rgba(255,255,255,.75)}
.nxd-lines{width:100%;border-collapse:separate;border-spacing:0;font-size:14px;table-layout:fixed}
.nxd-lines td{padding:12px 14px;vertical-align:top}
.nxd-lines tr:nth-child(odd) td{background:var(--soft)}
.nxd-lines tr td:first-child{border-radius:10px 0 0 10px}
.nxd-lines tr td:last-child{border-radius:0 10px 10px 0;text-align:right;width:130px;font-variant-numeric:tabular-nums;font-weight:600}
.nxd-lines td small{display:block;color:var(--mut);font-size:12.5px;font-weight:400}
.nxd-lines tr.neg td:last-child{color:#027a48}
.nxd-lines tr.tot td{font-weight:800;font-size:15.5px;background:var(--tint2)!important;color:var(--dk);font-family:Manrope,sans-serif}
.nxd-lines tr.sub td{color:var(--mut)}
.nxd-pays{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
.nxd-pays>div{border:1px solid var(--line);border-radius:16px;padding:15px 17px;font-size:13px;background:#fff}
.nxd-pays>div.rec{border:2px solid var(--ac);background:var(--tint)}
.nxd-pays b{display:block;font-size:22px;margin:3px 0;font-weight:800;color:var(--dk)}
.nxd-pays .t{font-weight:700;font-size:13.5px;font-family:Manrope,sans-serif}
.nxd-pays .s{color:var(--mut)}
.nxd-war{background:var(--soft);border-radius:18px;padding:22px 24px;margin-bottom:14px}
.nxd-war .nxd-mono{color:var(--ac);font-size:10px}
.nxd-war h4{font-size:18px;margin:6px 0 8px;font-weight:800;color:var(--dk);letter-spacing:-.01em}
.nxd-war p{font-size:14px;color:#475467}
.nxd-war.hasyr{display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:18px}
.nxd-yr{align-self:start;width:104px;height:104px;border-radius:50%;background:linear-gradient(135deg,var(--ac),color-mix(in srgb,var(--ac) 55%,#000));color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 8px 20px color-mix(in srgb,var(--ac) 30%,transparent)}
.nxd-yr b{display:block;font-size:38px;line-height:1;font-weight:800}
.nxd-yr .nxd-mono{color:rgba(255,255,255,.85);font-size:9.5px}
.nxd-chk{list-style:none;padding:0;margin:10px 0 0;font-size:14px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 20px}
.nxd-chk.one{grid-template-columns:1fr}
.nxd-chk li{padding-left:28px;position:relative}
.nxd-chk li:before{content:"✓";position:absolute;left:0;top:2px;width:19px;height:19px;border-radius:50%;background:var(--tint2);color:var(--ac);font-size:11px;font-weight:800;display:grid;place-items:center}
.nxd-inc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.nxd-inc>div{background:var(--soft);border-radius:16px;padding:16px 18px}
.nxd-inc .nxd-mono{color:var(--ac);font-size:10px;margin-bottom:4px}
.nxd-steps{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:26px}
.nxd-step{display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;padding:12px 0;font-size:14px;position:relative}
.nxd-step:not(:last-child):after{content:"";position:absolute;left:19px;top:52px;bottom:-6px;width:2px;background:var(--tint2)}
.nxd-step .n{width:40px;height:40px;border-radius:12px;background:var(--ac);color:#fff;font:800 15px Manrope,sans-serif;display:grid;place-items:center}
.nxd-step b{display:block;font-size:15.5px;color:var(--dk)}
.nxd-step div{color:#475467}
.nxd-wt{background:var(--soft);border-radius:16px;padding:16px 18px;font-size:13.5px}
.nxd-wt>div{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid var(--line)}
.nxd-wt>div:last-child{border:0}
.nxd-wt b{text-align:right;color:var(--dk)}
.nxd-cta{background:linear-gradient(120deg,var(--ac),color-mix(in srgb,var(--ac) 50%,var(--dk)));color:#fff;border-radius:20px;padding:24px 26px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px;align-items:center;margin-top:22px}
.nxd-cta h4{margin:0 0 4px;font-size:21px;font-weight:800;letter-spacing:-.015em}
.nxd-cta p{margin:0;color:rgba(255,255,255,.85);font-size:14px}
.nxd-cta>div:last-child{background:#fff;color:var(--dk);border-radius:14px;padding:12px 16px}
.nxd-cta .nxd-mono{color:var(--mut);font-size:9.5px}
.nxd-cta b{display:block;font-size:17px;font-weight:800}
.nxd-eq{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin-top:12px}
.nxd-eq>div{border-radius:16px;overflow:hidden;font-size:13px;background:var(--soft)}
.nxd-eq .im{aspect-ratio:4/3;background:white center/contain no-repeat;position:relative}
.nxd-eq .im .lg{position:absolute;left:8px;bottom:8px;background:#fff;border-radius:8px;padding:5px 8px;box-shadow:0 2px 8px rgba(16,24,40,.18);display:flex}
.nxd-eq .im .lg img{height:18px;max-width:90px;object-fit:contain;display:block}
.nxd-eq .b{padding:10px 12px 12px}
.nxd-eq .nxd-mono{color:var(--ac);font-size:9.5px}
.nxd-eq strong{display:block;font-size:13.5px;line-height:1.3;color:var(--dk)}
.nxd-save{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:16px}
.nxd-save>div{background:#ecfdf3;border-radius:14px;padding:13px 16px}
.nxd-save .nxd-mono{color:#027a48;font-size:9.5px}
.nxd-save b{display:block;font-size:21px;color:#05603a;font-weight:800}
.nxd-notes{background:var(--soft);border-radius:14px;padding:14px 16px;font-size:14px;white-space:pre-wrap;margin-top:12px}
@media(max-width:700px){.nxd{gap:14px;font-size:14.5px}.nxd-pg{padding:24px 18px 16px;border-radius:16px}.nxd-cover{padding:0}.nxd-cover .ph{height:250px}.nxd-cover .ph .nxd-hd{left:16px;right:16px;top:16px}.nxd-cover .bd{margin:-60px 12px 16px;padding:22px 18px 16px}.nxd-cover h1{font-size:30px}.nxd-sh{grid-template-columns:auto minmax(0,1fr)}.nxd-sh .sub{grid-column:1/-1;text-align:left;max-width:none}.nxd-sh h2{font-size:23px}.nxd-sh .num{width:40px;height:40px}
.nxd-sum,.nxd-meta,.nxd-2,.nxd-revs,.nxd-inc,.nxd-steps,.nxd-price,.nxd-big,.nxd-chk,.nxd-dark ul{grid-template-columns:minmax(0,1fr)}.nxd-3,.nxd-save,.nxd-tiles.nxd-4{grid-template-columns:repeat(2,minmax(0,1fr))}.nxd-lines td:last-child{width:100px}.nxd-lines td{overflow-wrap:anywhere;padding:10px}
.nxd-prod{grid-template-columns:72px minmax(0,1fr);gap:14px;padding:16px}.nxd-prod .lg{width:72px;height:72px}.nxd-layers>div{grid-template-columns:34px minmax(0,1fr);gap:4px 12px}.nxd-layers span:last-child{grid-column:2}.nxd-dark,.nxd-cta{grid-template-columns:1fr}.nxd-dark img{display:none}.nxd-war.hasyr{grid-template-columns:1fr}.nxd-hd .nxd-mono{display:none}.nxd-ft span:first-child{display:none}}
@media print{@page{size:letter;margin:.35in}.nxd{max-width:none;gap:0;font-size:13.5px}.nxd-pg{box-shadow:none;border-radius:0;break-after:page;page-break-after:always;padding:0 4px;min-height:10.2in}.nxd-pg:last-child{break-after:auto;page-break-after:auto}.nxd-cover{background:#fff}.nxd-cover .bd{box-shadow:0 0 0 1px var(--line)}.nxd *{-webkit-print-color-adjust:exact;print-color-adjust:exact}.nxd-layers,.nxd-war,.nxd-inc>div,.nxd-rev,.nxd-big>div,.nxd-step,.nxd-dark{break-inside:avoid}}`;
  const LOGO_MK = '<svg viewBox="0 0 32 32"><path d="M9 22V10h6.5a4 4 0 0 1 0 8H12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="22" cy="21" r="3" fill="#fbbf24"/></svg>';
  const DIVL = { solar: 'Solar', roofing: 'Roofing', hvac: 'Heat pump' };
  const bg = u => { u = safeUrl(u); return u ? `background-image:url('${u}')` : ''; };
  function html(p, o) {
    css(); p = p || {}; o = o || {};
    if (!document.getElementById('nxd-font')) { const l = document.createElement('link'); l.id = 'nxd-font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Source+Sans+3:wght@400;600;700&display=swap'; document.head.appendChild(l); }
    if (!document.getElementById('nxd-css')) { const s = document.createElement('style'); s.id = 'nxd-css'; s.textContent = CSS3 + `
.nxd-scene{background:linear-gradient(155deg,#eff7ff,#f7fafb);border-radius:22px;margin:16px 0;overflow:hidden}
.nxd-scene svg{display:block;width:100%;max-height:245px;color:var(--dk)}
.nxd-guide{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:18px}
.nxd-guide>div{padding:12px 0;border-top:3px solid var(--ac);font-size:14px;line-height:1.45}
.nxd-guide b{display:block;font-size:16px;margin-bottom:6px;color:var(--dk)}
.nxd-example button[data-photo] img{height:220px;object-fit:cover}
.nxd-split{display:flex;overflow:hidden;height:16px;border-radius:20px;margin:18px 0 10px;background:#edf1f5}
.nxd-split i{background:var(--dk)}.nxd-split i:nth-child(2){background:var(--ac)}.nxd-split i:nth-child(3){background:#91a8ba}
.nxd-funding{background:#f4f7fa;padding:22px;border-radius:18px;margin:16px 0}
.nxd-funding strong{display:block;font-size:32px;color:var(--dk)}
.nxd-key{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:13px}
.nxd-key b{display:block;font-size:18px}
@media screen and (max-width:560px){.nxd-guide{grid-template-columns:1fr;gap:0}.nxd-guide>div{padding:9px 0}.nxd-key{display:grid}}
@media print{.nxd-scene svg{height:190px}.nxd-example button[data-photo] img{height:160px}.nxd-split,.nxd-scene{print-color-adjust:exact}}
.nxd-brands{display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin:16px 0 0;padding:12px 0;border-block:1px solid #e6ebef}
.nxd-brands img,.nxd-model header img{width:auto;height:32px;max-width:108px;object-fit:contain}
.nxd-model{display:grid;grid-template-columns:42% 1fr;gap:22px;align-items:center;border:1px solid #dfe6eb;padding:16px;margin:12px 0;border-radius:18px;break-inside:avoid;overflow-wrap:anywhere}
.nxd-model header{display:flex;align-items:center;flex-wrap:wrap;gap:12px;color:var(--mut)}
.nxd-model strong{display:block;font-size:20px;line-height:1.25;color:var(--dk);margin:10px 0}
.nxd button[data-photo]{display:block;background:white;border:0;padding:0;cursor:zoom-in;width:100%;border-radius:10px;overflow:hidden}
.nxd [data-photo] img{display:block;object-fit:contain;width:100%;height:170px}
.nxd-extra{display:flex;gap:8px;margin-top:10px}
.nxd-extra button[data-photo]{width:80px;border:1px solid #dee5ea}
.nxd-extra [data-photo] img{height:54px}
.nxd-nav{position:sticky;top:6px;align-self:center;background:var(--dk);color:white;display:flex;align-items:center;gap:8px;padding:6px;border-radius:15px;z-index:8;box-shadow:0 5px 18px #10233928;font:600 13px system-ui}
.nxd-nav button{cursor:pointer;color:white;border:0;padding:10px;background:#ffffff20;border-radius:10px;font:inherit}
.nxd-nav button:disabled{opacity:.4}
.nxd-nav [hidden]{display:none}
.nxd-light{border:none;border-radius:20px;padding:16px;max-width:90vw;background:white;color:#102339}
.nxd-light::backdrop{background:#061529db}
.nxd-light img{display:block;width:min(82vw,900px);height:70vh;object-fit:contain}
.nxd-light button{float:right;padding:10px 16px;cursor:pointer}
@media screen{.nxd.tour>.nxd-pg:not(.current){display:none}.nxd:fullscreen{display:block;overflow:auto;background:#edf1f6;padding:12px;max-width:none}.nxd:fullscreen>*{margin:0 auto 12px;max-width:860px}.nxd:fullscreen nav{width:fit-content}}
@media(max-width:560px){.nxd-model{grid-template-columns:1fr;gap:10px}.nxd-nav{gap:4px}.nxd-nav button{padding:10px 7px}.nxd-brands{gap:10px}}
@media print{.nxd-nav,.nxd-light{display:none!important}.nxd-model{grid-template-columns:36% 1fr;padding:10px}.nxd-model [data-photo] img{height:130px}.nxd-extra [data-photo] img{height:42px}.nxd-brands{margin:6px 0;padding:6px 0}.nxd-brands img{height:24px}}
`; document.head.appendChild(s); }
    const co = o.company || {}, cu = o.customer || {}, th = p.theme || {}, b = p.brand || {}, C = p.co || {};
    const svcs = p.services || [], one = svcs.length === 1 ? svcs[0] : null;
    const ac = th.accent || b.color, dk = th.dark;
    const style = `${ac ? `--ac:${esc(ac)};` : ''}${dk ? `--dk:${esc(dk)};` : ''}${th.highlight ? `--hl:${esc(th.highlight)};` : ''}`;
    const coName = co.name || th.name || 'Tasquill';
    const tlogo = safeUrl((!o.signed && companyLogo(co)) || th.logo || b.logo);
    const logo = tlogo ? `<span class="nxd-logo"><img src="${tlogo}" alt="${esc(th.name || coName)}"></span>` : `<span class="nxd-logo"><span class="mk">${LOGO_MK}</span>${esc(th.name || coName)}</span>`;
    const kind = one ? `${(DIVL[one.div] || 'Project').toUpperCase()} PROPOSAL` : 'HOME PROJECT PROPOSAL';
    const ref = o.number || '';
    const addr = [cu.address, [cu.city, cu.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    const rep = p.rep || {}, repName = o.preparedBy || rep.name || `Your ${coName} advisor`;
    const pages = []; let sec = 0;
    const H1 = (kick, title, sub) => { sec++; return `<div class="nxd-sh"><span class="num">${String(sec).padStart(2, '0')}</span><div><div class="nxd-mono nxd-kick">${esc(kick)}</div><h2>${esc(title)}</h2></div>${sub ? `<div class="sub">${esc(sub)}</div>` : '<div></div>'}</div>`; };
    const tile = ([l, v, s]) => `<div class="nxd-tile"><div class="nxd-mono">${esc(l)}</div><b>${esc(v)}</b>${s ? `<small>${esc(s)}</small>` : ''}</div>`;
    const chk = (xs, cls = '') => (xs || []).length ? `<ul class="nxd-chk ${cls}">${xs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const net = n(p.priceLayout === 2 ? (p.net ?? p.total) : (p.net || p.total));
    // Portada
    const glance = one && (one.glance || []).length ? one.glance : [['Your project', svcs.map(s => s.short || s.title).join(' + ') || '—', `${svcs.length} service${svcs.length === 1 ? '' : 's'}`], ...(n(p.rebate) ? [['After incentives', m0(net), `est. ${m0(p.rebate)} in rebates`]] : [['Deposit', m0(p.deposit), 'to get started']]), ['Your price', m0(p.total), 'installed']];
    const tagline = one ? `Your custom ${(DIVL[one.div] || '').toLowerCase()} proposal${one.product && one.product.brand ? ' · ' + [one.product.brand, one.product.name].filter(Boolean).join(' ') : ''}` : `Your custom proposal · ${svcs.map(s => s.short || s.title).join(' · ')}`;
    const inside = ['why ' + coName, ...svcs.map(s => 'your ' + (s.noun || (s.short || '').toLowerCase())), ...svcs.filter(s => s.why).map(s => 'why ' + (s.product && s.product.brand || 'the brand')), 'your investment', 'your warranties', 'everything included', 'what happens next and the fine print'];
    const brands = new Map();
    for (const x of [...svcs.map(s=>s.product),...(p.equipment||[])]) {
      if (x && safeUrl(x.logo) && !brands.has(x.logo)) brands.set(x.logo,x.brand || x.name);
    }
    const photo = (url,name) => safeUrl(url) ? `<button type="button" data-photo aria-label="Enlarge ${esc(name)}"><img alt="${esc(name)}" referrerpolicy="no-referrer" src="${esc(safeUrl(url))}"></button>` : '';
    pages.push(`<div class="nxd-pg nxd-cover"><div class="ph" style="${bg(p.hero)}"><div class="nxd-hd">${logo}<span class="nxd-mono">${esc(kind)}</span></div></div><div class="bd">
      <div class="nxd-bar"></div><div class="nxd-mono nxd-kick">${esc(one ? (one.coverKick || one.title) : 'Home upgrade')} · Proposal ${esc(ref)}</div>
      <h1>${esc(cu.name || 'Your proposal')}</h1><div class="addr">${esc(addr)}</div><div class="tag">${esc(tagline)}</div>
      ${brands.size ? `<div class="nxd-brands"><span class="nxd-mono">Selected brands</span>${[...brands].map(([url,name])=>`<img alt="${esc(name)}" referrerpolicy="no-referrer" src="${esc(safeUrl(url))}">`).join('')}</div>` : ''}
      <div class="nxd-sum">${glance.slice(0, 3).map(([l, v, s]) => `<div><div class="nxd-mono">${esc(l)}</div><b>${esc(v)}</b><small>${esc(s || '')}</small></div>`).join('')}</div>
      <div class="nxd-meta"><div><div class="nxd-mono">Prepared by</div><b>${esc(repName)}</b><br>${esc(coName)}${rep.email || co.email ? `<br>${esc(rep.email || co.email)}` : ''}${rep.phone || co.phone ? `<br>${esc(rep.phone || co.phone)}` : ''}</div><div><div class="nxd-mono">Date</div><b>${fD(o.date) || '—'}</b></div><div><div class="nxd-mono">Valid until</div><b>${fD(o.validUntil) || '—'}</b></div></div>
      <div class="nxd-inside">Inside: ${esc(inside.join(', '))}. Questions? Reply to your proposal email or contact ${esc(repName)} directly.</div></div></div>`);
    // Why us
    if (C.intro || (C.stats || []).length) {
      const revs = (C.reviews || []).filter(r => r && r[0]);
      pages.push(`<div class="nxd-pg">${H1('Why ' + coName, C.headline || 'One licensed team, start to finish', C.place)}
        <div class="nxd-2"><div>${C.intro ? `<p style="font-size:13.5px">${esc(C.intro)}</p>` : ''}${(C.stats || []).length ? `<div class="nxd-tiles">${C.stats.slice(0, 4).map(tile).join('')}</div>` : ''}${C.creds || C.lic ? `<div class="nxd-box"><div class="nxd-mono">Credentials</div>${C.creds ? `<b>${esc(C.creds)}</b>` : ''}${C.lic ? `<div style="margin-top:4px">${esc(C.lic)}</div>` : ''}</div>` : ''}</div>
        <div class="nxd-photo">${safeUrl(C.photo) ? `<img src="${safeUrl(C.photo)}" alt="">${C.photoCap ? `<div class="nxd-mono nxd-cap">${esc(C.photoCap)}</div>` : ''}` : ''}</div></div>
        ${revs.length ? `<h3>What homeowners say</h3><div class="nxd-revs">${revs.slice(0, 4).map(([q, w, where, t]) => `<div class="nxd-rev"><div class="st">★★★★★</div><div class="q">“${esc(String(q).replace(/^[“"\s]+|[”"\s]+$/g, ''))}”</div><div class="w"><b>${esc(w || '')}</b>${where ? ' · ' + esc(where) : ''}${t ? ' · ' + esc(t) : ''}</div></div>`).join('')}</div>` : ''}</div>`);
    }
    // Por servicio
    const eqAll = p.equipment || [];
    svcs.forEach(s => {
      const pr = s.product || {}, eq = eqAll.filter(x => x.div === s.div && x.name);
      pages.push(`<div class="nxd-pg">${H1('Your ' + (s.noun || (s.short || '').toLowerCase()), s.pageTitle || s.title, addr)}
        ${pr.name ? `<div class="nxd-prod"><div class="lg">${safeUrl(pr.logo) ? `<img src="${safeUrl(pr.logo)}" alt="${esc(pr.brand || '')}">` : ''}<div><div class="nxd-mono">${esc(pr.kind || '')}</div>${safeUrl(pr.logo) ? '' : `<div>${esc(pr.brand || '')}</div>`}</div></div><div><h4>${esc([pr.brand, pr.name].filter(Boolean).join(' '))}</h4>${pr.desc ? `<p>${esc(pr.desc)}</p>` : ''}</div></div>` : `<p>${esc(s.headline || '')}</p>`}
        ${safeUrl(pr.photo) && safeUrl(pr.photo) !== safeUrl(p.hero) ? `<div class="nxd-prodph">${photo(pr.photo,pr.name)}</div>` : ''}
        ${pr.gallery?.length ? `<div class="nxd-extra">${pr.gallery.map(u=>photo(u,pr.name)).join('')}</div>` : ''}
        ${(s.stats || []).length ? `<div class="nxd-tiles ${s.stats.length === 4 ? 'nxd-4' : 'nxd-3'}">${s.stats.slice(0, 6).map(tile).join('')}</div>` : (s.specs || []).length ? `<div class="nxd-tiles nxd-3">${s.specs.map(([l, v]) => tile([l, v])).join('')}</div>` : ''}
        ${(s.layers || []).length ? `<h3>${esc(s.layersTitle || 'How it’s built')}</h3><div class="nxd-layers">${s.layers.map(([t, d], i) => `<div><span class="nxd-mono n">${String(i + 1).padStart(2, '0')}</span><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('')}</div>${s.layersNote ? `<div class="nxd-note">${esc(s.layersNote)}</div>` : ''}` : ''}
        ${s.savings ? `<div class="nxd-save">${s.savings.map(([l, v]) => `<div><div class="nxd-mono">${esc(l)}</div><b>${esc(v)}</b></div>`).join('')}</div>` : ''}</div>`);
      const story=systemStory(s.div);
      if(story)pages.push(`<div class="nxd-pg">${H1('System guide',s.pageTitle || s.title,'Illustration only · final layout depends on the site survey')}
        ${story}
        ${safeUrl(s.completed)?`<div class="nxd-example">${photo(s.completed,'Completed installation example')}<small>Completed project · example from ${esc(coName)}</small></div>`:''}
        </div>`);
      if(s.div==='solar' && n(s.solarValue?.first)>0){
        const v=s.solarValue, values=[];
        let sum=0;
        for(let year=1;year<=25;year++){
          sum+=n(v.first)*Math.pow(1+n(v.escalation)/100,year-1);
          if(year===1 || year%5===0)values.push([year,sum]);
        }
        if(values.every(([,x])=>Number.isFinite(x)&&x>0)){
          const peak=Math.max(...values.map(([,x])=>x));
          pages.push(`<div class="nxd-pg">${H1('Solar outlook','Estimated energy value','Cumulative value of projected production')}
            ${values.map(([year,x])=>`<div class="nxd-key"><span>Through year ${year}</span><b>${m0(x)}</b></div><div class="nxd-split" style="margin:4px 0 18px"><i style="width:${100*x/peak}%;background:var(--ac)"></i></div>`).join('')}
            <div class="nxd-note">Starting rate $${n(v.rate).toFixed(4)}/kWh · annual rate change ${n(v.escalation)}% · constant annual production assumed.</div>
            <p>This estimate values all production at the assumed rate. Actual bill savings depend on energy use, export credits and future utility rates. Project costs are excluded.</p></div>`);
        }
      }
      for (let offset=0;offset<eq.length;offset+=3) {
        const group=eq.slice(offset,offset+3);
        pages.push(`<div class="nxd-pg">${H1(s.short || s.title,'Your equipment',addr)}
          ${group.map(x=>`<article class="nxd-model">
            <div>${photo(x.img,x.name) || `<span class="nxd-mono">${esc(x.label)}</span>`}</div>
            <div><header>${safeUrl(x.logo)?`<img src="${esc(safeUrl(x.logo))}" referrerpolicy="no-referrer" alt="">`:''}<span class="nxd-mono">${esc(x.label)}</span></header>
            <strong>${esc(x.name)}</strong>${esc(x.spec||'')}
            ${x.gallery?.length?`<div class="nxd-extra">${x.gallery.map(u=>photo(u,x.name)).join('')}</div>`:''}</div>
          </article>`).join('')}
          ${group.some(x=>x.img||x.gallery?.length)?'<small>Series photos for reference. Actual configuration may vary.</small>':''}</div>`);
      }
      const w = s.why;
      if (w && (w.head || (w.tiles || []).length)) pages.push(`<div class="nxd-pg">${H1('Why ' + (pr.brand || w.brand || ''), w.title || ('Why ' + (pr.name || pr.brand || '')), w.sub)}
        ${w.head ? `<div class="nxd-dark"><div>${w.kicker ? `<div class="nxd-mono">${esc(w.kicker)}</div>` : ''}<h4>${esc(w.head)}</h4>${w.body ? `<p>${esc(w.body)}</p>` : ''}${(w.bullets || []).length ? `<ul>${w.bullets.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>${safeUrl(pr.logo) ? `<img src="${safeUrl(pr.logo)}" alt="">` : ''}</div>` : ''}
        ${(w.tiles || []).length ? `<div class="nxd-big">${w.tiles.map(([bg_, t, x]) => `<div><b>${esc(bg_)}</b><div class="t">${esc(t)}</div><small>${esc(x || '')}</small></div>`).join('')}</div>` : ''}
        ${w.foot ? `<div class="nxd-fine">${esc(w.foot)}</div>` : ''}</div>`);
    });
    // Inversión
    const sched = (p.schedule || []).length ? p.schedule : [['Deposit, due at signing', n(p.deposit)], ['Balance, due on completion', Math.max(0, n(p.total) - n(p.deposit))]].filter(x => x[1] > 0);
    const lines = svcs.flatMap(s => (s.lines || []).map(([l, v, d], i) => `<tr class="${n(v) < 0 ? 'neg' : ''}"><td>${esc(l)}${d || (!i && s.lineSub) ? `<small>${esc(d || s.lineSub)}</small>` : ''}</td><td>${n(v) < 0 ? '−' + m2(-n(v)) : m2(v)}</td></tr>`));
    pages.push(`<div class="nxd-pg">${H1('Your investment', 'Your investment', 'One price · no hidden fees')}
      ${p.priceLayout === 2 ? `<div class="nxd-price">
        <div><div class="nxd-mono">Contract price</div><b>${m2(p.total)}</b><small>${n(p.discount) ? 'Includes your discount' : 'Installed price'}</small></div>
        <div class="k"><div class="nxd-mono">${n(p.rebate) ? 'Estimated net cost' : 'First payment'}</div>
        <b>${m2(n(p.rebate) ? net : (sched[0] || [null,p.total])[1])}</b>
        <small>${n(p.rebate) ? 'After estimated rebates, subject to approval' : esc((sched[0] || ['See payment schedule'])[0])}</small></div>
      </div>` : `<div class="nxd-price"><div><div class="nxd-mono">${n(p.rebate) ? 'Project price' : 'Total price'}</div><b>${m0(p.total)}</b><small>installed</small></div><div class="k"><div class="nxd-mono">${n(p.rebate) ? 'Your cost after incentives' : 'Your price'}</div><b>${m0(net)}</b><small>${n(p.deposit) ? `${m0(p.deposit)} down · balance on completion` : 'due on completion'}${p.payFrom ? ` · or from ${m0(p.payFrom.amount)}/mo` : ''}</small></div></div>`}
      <h3>What your price covers</h3><table class="nxd-lines">${lines.join('')}
        ${n(p.discount) ? `<tr class="neg"><td>${esc(p.discountLabel || 'Bundle savings')}</td><td>−${m2(p.discount)}</td></tr>` : ''}
        ${n(p.credit) ? `<tr><td>Price before rebate</td><td>${m2(n(p.total)+n(p.credit))}</td></tr><tr class="neg"><td>${esc(p.rebateName)} · applied once</td><td>−${m2(p.credit)}</td></tr>` : ''}
        <tr class="tot"><td>Total contract price</td><td>${m2(p.total)}</td></tr>
        ${n(p.rebate) ? `<tr class="sub"><td>Estimated rebates & incentives (paid to you after install)</td><td>−${m2(p.rebate)}</td></tr><tr class="sub"><td><b>Estimated net cost</b></td><td><b>${m2(net)}</b></td></tr>` : ''}</table>
      ${sched.length ? `<h3>Payment schedule</h3><table class="nxd-lines">${sched.map(([l, v]) => `<tr><td>${esc(l)}</td><td>${m2(v)}</td></tr>`).join('')}</table>` : ''}
      ${(p.payments || []).length > 1 ? `<h3>${p.heatLoan ? "Ways to pay" : "Payment and project value"}</h3><div class="nxd-pays">${p.payments.map(x => `<div class="${x.rec ? 'rec' : ''}"><div class="t">${esc(x.title)}</div><b>${esc(x.big)}</b><div class="s">${esc(x.sub || '')}</div></div>`).join('')}</div>` : ''}
      ${p.payNote ? `<div class="nxd-note">${esc(p.payNote)}</div>` : ''}</div>`);
    const loan=p.heatLoan;
    if(loan && n(loan.principal)>0 && n(p.total)>0){
      const parts=[['Deposit',n(p.deposit)],['HEAT Loan',n(loan.principal)],['Outside loan after deposit',n(loan.outside)]];
      if(parts.every(([,amount])=>amount>=0) && Math.abs(parts.reduce((v,x)=>v+x[1],0)-n(p.total))<0.02){
        pages.push(`<div class="nxd-pg">${H1('Payment example','How the project is funded','Mass Save HEAT Loan · eligible HVAC only · subject to approval')}
          <div class="nxd-funding"><div class="nxd-mono">Estimated monthly loan payment</div><strong>${m2(loan.amount)} / month</strong>${n(loan.months)} months · 0% APR</div>
          <h3>Contract price · ${m2(p.total)}</h3><div class="nxd-split" aria-hidden="true">${parts.map(([,v])=>`<i style="width:${100*v/n(p.total)}%"></i>`).join('')}</div>
          <div class="nxd-key">${parts.map(([label,v])=>`<div>${label}<b>${m2(v)}</b></div>`).join('')}</div>
          ${n(p.credit)?`<div class="nxd-note">${m2(p.credit)} already deducted from the contract price. No second deduction.</div>`:''}
          ${n(p.rebate)?`<div class="nxd-note">${m2(p.rebate)} estimated rebate paid separately if approved. It does not reduce the contract balance. Estimated net cost · ${m2(net)}.</div>`:''}
          <p>The monthly estimate covers the loan only. Your payment schedule shows when the contract payments are due.</p></div>`);
      }
    }
    // Garantías
    const wsv = svcs.filter(s => s.mfg || s.work || s.warranty);
    for (const covered of wsv) { const group=[covered]; pages.push(`<div class="nxd-pg">${H1('Your warranties', 'Your warranty coverage', group.map(s => s.product && s.product.brand).filter(Boolean).concat(coName).join(' + '))}
      ${group.map(s => `${s.warr?.length ? `<h3>${esc(s.short||s.title)}</h3><div class="nxd-pays">${s.warr.map(([title,term])=>`<div>${esc(title)}<b>${esc(term)}</b></div>`).join('')}</div>`:''}${s.mfg ? `<div class="nxd-war"><div class="nxd-mono">Manufacturer warranty${s.mfg.brand ? ' · ' + esc(s.mfg.brand) : ''}</div><h4>${esc(s.mfg.title || '')}</h4>${s.mfg.body ? `<p>${esc(s.mfg.body)}</p>` : ''}${chk(s.mfg.bullets, 'one')}</div>` : s.warranty ? `<div class="nxd-war"><div class="nxd-mono">${esc(s.short || '')} warranty</div><p>${esc(s.warranty)}</p></div>` : ''}
        ${s.work ? `<div class="nxd-war ${s.work.years ? 'hasyr' : ''}"><div><div class="nxd-mono">${esc(coName)} workmanship warranty${svcs.length > 1 ? ' · ' + esc(s.short || '') : ''}</div><h4>${esc(s.work.title || 'If our installation fails, we fix it')}</h4>${s.work.body ? `<p>${esc(s.work.body)}</p>` : ''}${chk(s.work.bullets)}</div>${s.work.years ? `<div class="nxd-yr"><b>${esc(s.work.years)}</b><span class="nxd-mono">Years</span></div>` : ''}</div>` : ''}`).join('')}
      ${group.some(s => s.work && s.work.fine) ? `<div class="nxd-fine">${esc(group.find(s => s.work && s.work.fine).work.fine)}</div>` : ''}</div>`);
    }
    // Todo incluido
    const isv = svcs.filter(s => (s.incl || []).length || (s.included || []).length);
    if (isv.length) pages.push(`<div class="nxd-pg">${H1('Everything included', svcs.length === 1 ? `Everything in your new ${s1noun(one)}` : 'Everything in your project', 'Included in the price')}
      <p style="font-size:13px;color:#3b4150">This is the full scope of what ${esc(coName)} does for you between signing and the final walkthrough.</p>
      ${isv.map(s => `${svcs.length > 1 ? `<h3>${esc(s.title)}</h3>` : ''}<div class="nxd-inc">${((s.incl || []).length ? s.incl : [['What’s included', s.included]]).map(([t, xs]) => `<div><div class="nxd-mono">${esc(t)}</div>${chk(xs, 'one')}</div>`).join('')}</div>${s.notIncl ? `<div class="nxd-fine">${esc(s.notIncl)}</div>` : ''}`).join('')}</div>`);
    // Próximos pasos
    const warrRows = svcs.flatMap(s => s.warr || []);
    pages.push(`<div class="nxd-pg">${H1('Next steps', 'What happens next', n(p.deposit) ? 'Your deposit holds your date and price' : '')}
      <div class="nxd-steps"><div>${(p.steps || []).map(([t, d], i) => `<div class="nxd-step"><span class="n">${String(i + 1).padStart(2, '0')}</span><div><b>${esc(t)}</b>${esc(d)}</div></div>`).join('')}</div>
      <div>${warrRows.length ? `<div class="nxd-wt"><div class="nxd-mono" style="color:var(--ac);border:0">Your warranties</div>${warrRows.map(([l, v]) => `<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}<div style="color:var(--mut);font-size:10.5px">Conditions apply. See your warranty documents.</div></div>` : ''}
        <div class="nxd-box" style="margin-top:12px"><div class="nxd-mono" style="color:var(--ac)">Your contact</div><b>${esc(repName)}</b><br>${[rep.email || co.email, rep.phone || co.phone].filter(Boolean).map(esc).join('<br>')}${b.web ? `<br>${esc(b.web)}` : ''}<br><span style="color:var(--mut)">Reference ${esc(ref)}</span></div></div></div>
      ${p.notes ? `<h3>Notes from your advisor</h3><div class="nxd-notes">${esc(p.notes)}</div>` : ''}
      <div class="nxd-cta"><div><h4>Ready to move forward?</h4><p>Review and e-sign your agreement online${n(p.deposit) ? '; your deposit holds your install date and pricing' : ''}. Questions? Contact ${esc(repName)}.</p></div>${o.validUntil ? `<div><div class="nxd-mono">Price held until</div><b>${fD(o.validUntil)}</b></div>` : ''}</div>
      <div class="nxd-fine">${(p.fine || []).map(esc).join(' ')}${co.terms ? ' ' + esc(co.terms) : ''}</div></div>`);
    const N = pages.length;
    return `<div class="nxd" style="${style}"><nav class="nxd-nav" aria-label="Presentation"><button type="button" data-step="tour">Present</button><button type="button" hidden data-step="-1" aria-label="Previous page">←</button><span hidden aria-live="polite"></span><button type="button" hidden data-step="1" aria-label="Next page">→</button><button type="button" data-step="full">Full screen</button></nav>${pages.map((pg, i) => i ? pg.replace('<div class="nxd-pg">', `<div class="nxd-pg"><div class="nxd-hd">${logo}<span class="nxd-mono">${esc(kind)}${ref ? ' · ' + esc(ref) : ''}</span></div>`).replace(/<\/div>$/, `<div class="nxd-ft nxd-mono"><span>Ref ${esc(ref)} · ${esc(coName)}</span><span>${String(i + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}</span></div></div>`) : pg.replace(/<\/div><\/div>$/, `<div class="nxd-ft nxd-mono"><span>Ref ${esc(ref)} · ${esc(coName)}</span><span>01 / ${String(N).padStart(2, '0')}</span></div></div></div>`)).join('')}</div>`;
  }
  const s1noun = s => s ? (s.noun || (s.short || '').toLowerCase()) : 'project';

  // Schematic only. The numbered callouts describe functions, not site-specific placement.
  function systemStory(div) {
    const stories = {
      solar: ['From sunlight to electricity',[
        ['Solar panels','The panels turn sunlight into direct current.'],
        ['Inverter','The inverter converts that power into alternating current for your home.'],
        ['Home','Appliances use solar power as it is generated. Output changes with sunlight.']
      ],`<circle cx="98" cy="60" r="29" fill="#ffbf47" stroke="none"/>
      <path d="M133 60l92 32m-110-5 87 31" stroke="#e6a330" stroke-dasharray="6 8"/>
      <g transform="translate(183 122) skewY(-26)"><rect width="164" height="44" fill="#31547e"/><path d="M0 22h164M41 0v44M82 0v44M123 0v44" stroke="white" stroke-width="2"/></g>
      <path d="M270 127v50h68v38h105" stroke="var(--ac)" stroke-width="6"/><rect x="250" y="154" width="40" height="52" rx="6" fill="white"/>
      <path d="M429 185h40l12 30h-64zM449 215v31m-15 0h30" fill="#ffce72"/>`,[[203,90],[232,177],[491,186]]],
      hvac: ['How your heat pump works',[
        ['Outdoor unit','In heating mode the system collects heat from outdoor air.'],
        ['Refrigerant lines','Refrigerant carries heat between the indoor and outdoor equipment.'],
        ['Indoor comfort','The indoor unit distributes conditioned air. In cooling mode heat moves outdoors.']
      ],`<path d="M138 222h90v-60h136" stroke="var(--ac)" stroke-width="9"/>
      <rect x="54" y="178" width="108" height="76" rx="7" fill="white"/><circle cx="97" cy="216" r="28" fill="#d7eaf3"/>
      <path d="M97 192v48m-24-24h48m-41-17 34 34m0-34-34 34M137 196v41"/>
      <rect x="350" y="129" width="128" height="48" rx="9" fill="white"/><path d="M362 164h104"/>
      <path d="M378 192q-8 27-42 32m78-32v42m36-42q8 27 42 32" stroke="var(--ac)" stroke-dasharray="8 7"/>`,[[101,150],[260,163],[506,147]]],
      roofing: ['The layers of your roof',[
        ['Roof deck','The deck provides a solid base for the roof assembly.'],
        ['Underlayment','A protective layer sits between the deck and the outer roofing material.'],
        ['Outer surface','The exposed surface sheds rain. See your scope for the specified materials.']
      ],`<path d="M156 143L360 42l204 101" stroke="#ba8357" stroke-width="14"/>
      <path d="M156 122L360 21l204 101" stroke="#5196ab" stroke-width="10"/>
      <path d="M207 75L360 0l153 75" stroke="var(--dk)" stroke-width="12" stroke-dasharray="26 4"/>`,[[194,157],[536,82],[259,24]]]
    };
    const story=stories[div];
    if(!story)return '';
    const [title,steps,art,spots]=story;
    return `<h3>${title}</h3><div class="nxd-scene"><svg viewBox="0 0 680 290" role="img" aria-label="${title} — conceptual diagram">
      <g stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M30 255h620" stroke="#9eb9c6"/><path d="M182 255V134l178-88 178 88v121z" fill="white"/>
      <path d="M152 145L360 42l208 103" stroke-width="9"/>${art}</g>
      ${spots.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="19" fill="#142a41" stroke="white" stroke-width="3"/><text x="${x}" y="${y+7}" fill="white" font-size="20" text-anchor="middle" font-weight="700">${i+1}</text>`).join('')}</svg></div>
      <div class="nxd-guide">${steps.map(([t,d],i)=>`<div><b>${i+1}. ${t}</b>${d}</div>`).join('')}</div>`;
  }
  function advance(root,delta) {
    const pages=[...root.querySelectorAll(':scope > .nxd-pg')];
    const i=Math.max(0,Math.min(pages.length-1,pages.findIndex(p=>p.classList.contains('current'))+delta));
    pages.forEach((p,j)=>p.classList.toggle('current',j===i));
    const nav=root.querySelector('.nxd-nav');
    nav.querySelector('span').textContent=`${i+1} / ${pages.length}`;
    nav.querySelector('[data-step="-1"]').disabled=i===0;
    nav.querySelector('[data-step="1"]').disabled=i===pages.length-1;
    root.scrollTop=0;
    root.scrollIntoView({block:'start'});
  }
  document.addEventListener?.('click',event=>{
    const button=event.target.closest('.nxd [data-step],.nxd [data-photo]');
    if(!button)return;
    const root=button.closest('.nxd'), action=button.dataset.step;
    if(!action){
      const modal=document.createElement('dialog');
      modal.className='nxd-light';
      modal.innerHTML='<form method="dialog"><button>Close ×</button></form>';
      modal.append(button.querySelector('img').cloneNode());
      root.append(modal);
      modal.onclose=()=>modal.remove();
      modal.showModal();
    } else if(action==='tour'){
      const on=root.classList.toggle('tour');
      button.textContent=on?'All pages':'Present';
      button.parentElement.querySelectorAll('span,[data-step="-1"],[data-step="1"]').forEach(el=>el.hidden=!on);
      if(on)advance(root,0);
    } else if(action==='full'){
      if(document.fullscreenElement)document.exitFullscreen();
      else if(root.requestFullscreen)root.requestFullscreen().catch(()=>button.hidden=true);
      else button.hidden=true;
    } else advance(root,Number(action));
  });
  document.addEventListener?.('keydown',e=>{
    const root=e.target.closest?.('.nxd.tour');
    if(root && !root.querySelector('dialog[open]') && ['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();advance(root,e.key==='ArrowLeft'?-1:1);
    }
  });
  let start;
  document.addEventListener?.('touchstart',e=>{
    start=e.touches.length===1 && e.target.closest('.nxd.tour .nxd-pg')?e.touches[0]:null;
  },{passive:true});
  document.addEventListener?.('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    start=null;
    const root=e.target.closest('.nxd.tour');
    if(root && Math.abs(dx)>Math.max(70,2*Math.abs(dy)))advance(root,dx<0?1:-1);
  },{passive:true});
  document.addEventListener?.('error',e=>{
    if(e.target.matches?.('.nxd [data-photo] img'))e.target.parentElement.replaceWith(e.target.alt);
    if(e.target.matches?.('.nxd-model header img'))e.target.remove();
  },true);
  // Generate a readable action color while retaining the original company accent.
  function applyBrand(value) {
    const style=document.documentElement?.style;
    if(!style)return;
    const valid=/^#[0-9a-f]{6}$/i.test(value||'');
    const keys=['--company-accent','--brand','--brand-2','--brand-ink','--brand-soft','--brand-line','--on-accent'];
    if(!valid){keys.forEach(k=>style.removeProperty(k));return;}
    const rgb=value.slice(1).match(/../g).map(x=>parseInt(x,16));
    const luminance=a=>a.reduce((sum,v,i)=>{
      const c=v/255;
      return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
    },0);
    const hex=a=>'#'+a.map(x=>x.toString(16).padStart(2,'0')).join('');
    const mix=(a,t,b)=>hex(a.map(x=>Math.round(x*(1-t)+b*t)));
    let action=rgb;
    while(luminance(action)>.18)action=action.map(x=>Math.floor(x*.94));
    const colors=[value,hex(action),mix(action,.16,0),'color-mix(in srgb, '+hex(action)+' 64%, var(--text))','color-mix(in srgb, '+value+' 11%, var(--panel))','color-mix(in srgb, '+value+' 36%, var(--panel))',luminance(rgb)>.179?'#000':'#fff'];
    keys.forEach((k,i)=>style.setProperty(k,colors[i]));
  }
  const companyLogo=co=>/^https:\/\/[^\s"'<>]+$/i.test(co.logo||'')?co.logo:'';
  window.NexisProposal = { applyBrand, html, htmlV1, agreement, money: m0, money2: m2 };
})();
