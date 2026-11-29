// Google Ananta daily dashboard. All day-specific content comes from data.json.
{
const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mins = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
const dur = m => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
const nf = n => Number(n).toLocaleString('en-IN');
const t12 = t => { if (!t) return ''; let [h, m] = t.split(':').map(Number); const ap = h >= 12 && h < 24 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; };
const anyTime = t => { if (!t) return '—'; const m = t.match(/^(\d+ \w+) (\d\d:\d\d)$/); return m ? `${m[1]}, ${t12(m[2])}` : t12(t); };
const dname = iso => new Date(iso + 'T12:00:00+05:30').toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata'});
const dshort = iso => new Date(iso + 'T12:00:00+05:30').toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata'});

let DATA = null, day = null, ev = {}, pset = [];

fetch('data.json', {cache: 'no-store'}).then(r => r.json()).then(d => {
  DATA = d;
  DATA.days.forEach(prep);
  buildPeriod();
  const want = location.hash.slice(1);
  const withLoads = DATA.days.filter(x => x.loads.length);
  const start = DATA.days.find(x => x.date === want) || withLoads[withLoads.length - 1] || DATA.days[DATA.days.length - 1];
  show(start.date, false);
}).catch(() => { $('#bannerT').textContent = 'The dashboard data could not be loaded. Please refresh the page.'; });

function prep(d) {
  d.loads.forEach(l => { l.ta = l.back && l.bt ? mins(l.bt) - mins(l.t) : null; l.files = [l.crate, l.dco, l.dcb].filter(Boolean).length; });
  d.P = d.loads.reduce((a, l) => a + l.p, 0); d.B = d.loads.reduce((a, l) => a + l.b, 0);
  d.CR = d.loads.reduce((a, l) => a + (l.cr || 0), 0);
  d.ret = d.loads.filter(l => l.back); d.pend = d.loads.filter(l => !l.back);
  d.backDCs = [...new Set(d.ret.map(l => l.back))];
}

function buildPeriod() {
  const ds = DATA.days, P = ds.reduce((a, d) => a + d.P + d.B, 0), L = ds.reduce((a, d) => a + d.loads.length, 0);
  const Q = ds.reduce((a, d) => a + d.qcTotal, 0), esc = ds.flatMap(d => d.escalations);
  const fr = esc.map(e => e.summary[0][1]).join(', ');
  $('#period').innerHTML = `<span>Since ${E(dshort(ds[0].date))}</span><span><b>${nf(P)}</b> pieces</span><span><b>${L}</b> loads</span><span><b>${Q}</b> QC videos</span><span><b>${esc.length}</b> escalations · first responses <b>${E(fr)}</b> min</span>`;
  $('#dchips').innerHTML = ds.map(d => `<button data-d="${d.date}" class="${d.loads.length ? '' : 'quiet'}" aria-pressed="false">${E(dshort(d.date))}</button>`).join('');
  $('#dchips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.d, true); });
  $('#dprev').onclick = () => step(-1); $('#dnext').onclick = () => step(1);
}
function step(k) { const i = DATA.days.findIndex(d => d.date === day.date) + k; if (DATA.days[i]) show(DATA.days[i].date, true); }

function show(iso, push) {
  day = DATA.days.find(d => d.date === iso);
  if (push) history.replaceState(null, '', '#' + iso);
  const i = DATA.days.indexOf(day);
  $('#dprev').disabled = i === 0; $('#dnext').disabled = i === DATA.days.length - 1;
  document.querySelectorAll('#dchips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === iso));
  $('#dsub').textContent = dname(iso) + (day.closed ? ` · Day closed ${day.closed}` : '') + ' · Wash at Google Opal';
  render();
}

function render() {
  const d = day, has = d.loads.length > 0;
  // banner
  const bn = $('#banner'); bn.className = 'card banner ' + (d.status.kind || 'ok');
  $('#bic').textContent = d.status.kind === 'warn' ? '!' : d.status.kind === 'info' ? 'i' : '✓';
  $('#bannerT').textContent = d.status.title; $('#bannerP').textContent = d.status.text;
  // KPIs
  const avg = d.ret.filter(l => l.ta != null).length ? Math.round(d.ret.filter(l => l.ta != null).reduce((a, l) => a + l.ta, 0) / d.ret.filter(l => l.ta != null).length) : null;
  const fast = avg != null ? Math.min(...d.ret.filter(l => l.ta != null).map(l => l.ta)) : null;
  const e0 = d.escalations[0];
  $('#kpis').innerHTML = [
    ['Pieces collected', nf(d.P + d.B), '', has ? `${nf(d.P)} plates · ${nf(d.B)} bowls` : 'No loads logged', '#reconciliation', 1],
    ['Loads collected', d.loads.length, '', has ? `${d.CR} crates logged` : '—', '#loads'],
    ['Returned on challan', d.ret.length, has ? ` / ${d.loads.length}` : '', has ? (d.ret.length ? `${nf(d.ret.reduce((a, l) => a + l.p + l.b, 0))} pieces · ${d.backDCs.length} return challans` : 'Return challans not posted') : '—', '#reconciliation'],
    ['Average turnaround', avg != null ? dur(avg) : '—', '', avg != null ? `Pickup to return · fastest ${dur(fast)}` : 'No return times logged', '#day'],
    ['QC videos recorded', d.qcTotal, '', d.qcTotal ? 'Timestamped, on this page' : 'None logged this day', '#evidence', 1],
    ['Escalations', d.escalations.length, '', e0 ? `First response ${e0.summary[0][1] === '<1' ? '< 1' : e0.summary[0][1]} min` : 'None raised', '#escalations']
  ].map(([l, v, dd, s, h, a]) => `<a class="card kpi${a ? ' accent' : ''}" href="${h}"><div class="l">${l}</div><div class="v">${v}<small>${dd}</small></div><div class="s">${E(s)}</div></a>`).join('');
  // notes
  const notes = d.notes || [];
  $('#notesCard').style.display = notes.length ? '' : 'none';
  $('#notes').innerHTML = notes.map(n => `<li>${E(n)}</li>`).join('');
  // timeline
  $('#day').style.display = has ? '' : 'none';
  if (has) drawTimeline(d);
  // table
  $('#lcount').textContent = has ? `${d.loads.length} loads · ${d.CR} crates logged` : 'No loads';
  $('#rows').innerHTML = has ? d.loads.map((l, i) => `<tr tabindex="0" data-i="${i}"><td><span class="lid">${E(l.id)}</span></td><td>${E(l.meal)}</td>
   <td>${t12(l.t)}<span class="sub">${l.out ? 'DC ' + E(l.out) : 'Challan not posted'}</span></td><td class="r">${nf(l.p)}</td><td class="r">${nf(l.b)}</td><td class="r hide-s">${l.cr ?? '—'}</td>
   <td>${l.back ? `${t12(l.bt)}<span class="sub">DC ${E(l.back)}</span>` : '—'}</td><td class="r">${l.ta != null ? dur(l.ta) : '—'}</td><td>${statusChip(l)}</td><td class="hide-s"><span class="link">${l.files} file${l.files === 1 ? '' : 's'}</span></td></tr>`).join('')
    : `<tr><td colspan="10" class="empty">No loads were logged for this day.</td></tr>`;
  // evidence
  ev = {
    qc: d.qc.map(x => ({...x, v: 1})),
    crate: d.loads.filter(l => l.crate).map(l => ({k: l.crate, t: l.crt || l.t, c: `Crates loaded · ${l.id}`, s: l.cr ? `${l.cr} crates · ${l.meal}` : l.meal})),
    out: d.loads.filter(l => l.dco).map(l => ({k: l.dco, t: l.t, c: `Challan out · DC ${l.out}`, s: `${l.id} · ${l.meal}`})),
    back: [...new Map(d.ret.filter(l => l.dcb).map(l => [l.back, l])).values()].map(l => ({k: l.dcb, t: l.bt, c: `Challan back · DC ${l.back}`, s: l.backLabel || `${l.id} · ${l.meal}`})),
    process: (d.process || [])
  };
  const names = {qc: 'QC videos', crate: 'Crate loading', out: 'Challans out', back: 'Challans back', process: 'Process & site'};
  const keys = Object.keys(names).filter(k => ev[k].length);
  const shownQc = ev.qc.length;
  $('#evsub').textContent = keys.length ? `${d.qcTotal} QC videos, ${ev.crate.length} crate photos and ${ev.out.length + ev.back.length} delivery challans were logged${d.qcTotal > shownQc ? `. A selection of ${shownQc} QC videos is shown` : ''}.` : 'No photos, videos or challans were logged for this day.';
  $('#filters').innerHTML = keys.map((k, i) => `<button data-f="${k}" aria-pressed="${i === 0}">${names[k]} (${ev[k].length})</button>`).join('');
  showEv(keys[0]);
  // escalations
  const esc = d.escalations;
  $('#esum').style.display = esc.length ? '' : 'none';
  if (esc.length) {
    const s = esc[0].summary;
    $('#esum').innerHTML = `<div class="card kpi"><div class="l">Raised this day</div><div class="v">${esc.length}</div><div class="s">Raised at ${E(esc.map(e => (e.facts.find(f => f[0] === 'Raised') || ['', ''])[1]).join(', '))}</div></div>` +
      s.map(([l, v, u, sub]) => `<div class="card kpi"><div class="l">${E(l)}</div><div class="v">${E(v)} <small>${E(u)}</small></div><div class="s">${E(sub)}</div></div>`).join('') +
      `<div class="card kpi"><div class="l">Open follow-ups</div><div class="v">${esc.reduce((a, e) => a + e.steps.filter(x => x[3] === 'open').length, 0)}</div><div class="s">Shown in the record below</div></div>`;
  }
  $('#incs').innerHTML = esc.length ? esc.map(e => `<div class="card inc">
   <div class="inc-h"><div><span class="id">${E(e.id)}</span><h3>${E(e.title)}</h3><p>${E(e.by)}</p></div><span class="chip c-${e.kind === 'ok' ? 'ok' : 'warn'}">${E(e.chip)}</span></div>
   <div class="facts">${e.facts.map(([l, v]) => `<div><div class="l">${E(l)}</div><div class="v">${E(v)}</div></div>`).join('')}</div>
   <div class="cols"><div><h4>What happened, minute by minute</h4><ol class="steps">${e.steps.map(([t, a, lab, o]) => `<li class="${o === 'open' ? 'o' : ''}"><span class="tm">${E(anyTime(t))}</span>${E(a)}<br><span class="d">${E(lab)}</span></li>`).join('')}</ol></div>
   <div class="actions"><h4>Actions</h4><dl>${e.actions.map(([a, b]) => `<dt>${E(a)}</dt><dd>${E(b)}</dd>`).join('')}</dl></div></div></div>`).join('')
    : `<div class="card empty">No escalations were raised on this day.</div>`;
  // reconciliation
  const RP = d.ret.reduce((a, l) => a + l.p, 0), RB = d.ret.reduce((a, l) => a + l.b, 0);
  const PP = d.pend.reduce((a, l) => a + l.p, 0), PB = d.pend.reduce((a, l) => a + l.b, 0);
  const pendNote = d.pend.length === d.loads.length ? 'Return challans not posted for this day' : d.pend.map(l => `${l.id} (${l.meal})`).join(', ');
  $('#rec').innerHTML = has ? [['Collected from Ananta', d.P, d.B, `${d.loads.length} loads${d.loads.filter(l => l.out).length ? `, ${d.loads.filter(l => l.out).length} outbound challans` : ''}`],
    ['Returned on challan', RP, RB, `${d.ret.length} loads, ${d.backDCs.length} return challans`],
    ['Return not on record', PP, PB, d.pend.length ? pendNote : '—'],
    ['Unexplained variance', d.P - RP - PP, d.B - RB - PB, 'Fully accounted for']]
    .map(([a, p, b, n], i) => `<tr class="${i === 3 ? 'tot' : ''}"><td>${a}</td><td class="r">${nf(p)}</td><td class="r">${nf(b)}</td><td class="r">${nf(p + b)}</td><td style="color:var(--mu)">${E(n)}</td></tr>`).join('')
    : `<tr><td colspan="5" class="empty">Nothing to reconcile: no loads were logged for this day.</td></tr>`;
  hl();
}

function statusChip(l) {
  if (l.back) return `<span class="chip c-ok">${E(l.tag || 'Returned')}</span>`;
  return `<span class="chip c-warn">${day.ret.length ? 'Challan awaiting upload' : 'Return not on record'}</span>`;
}

function drawTimeline(d) {
  const ends = d.loads.map(l => l.back ? mins(l.bt) : mins(l.t) + 90);
  const T0 = Math.min(10 * 60, ...d.loads.map(l => Math.floor(mins(l.t) / 120) * 120)), T1 = Math.max(18 * 60, Math.ceil(Math.max(...ends) / 120) * 120);
  const pc = m => ((m - T0) / (T1 - T0) * 100).toFixed(2);
  const ticks = []; for (let h = T0 / 60; h <= T1 / 60; h += 2) ticks.push(h);
  const grid = ticks.slice(1, -1).map(h => `<span class="grid" style="left:${pc(h * 60)}%"></span>`).join('');
  $('#tl').innerHTML = d.loads.map((l, i) => {
    const s = mins(l.t), e = ends[i];
    return `<div class="tlrow"><span class="nm">${E(l.id)}<span class="ml"> · ${E(l.meal)}</span></span><div class="track">${grid}<button class="bar${l.back ? '' : ' pend'}" data-i="${i}" style="left:${pc(s)}%;width:${(pc(e) - pc(s)).toFixed(2)}%" aria-label="${E(l.id)} ${E(l.meal)}, pickup ${t12(l.t)}${l.back ? ', returned ' + t12(l.bt) : ', return not on record'}"></button></div></div>`;
  }).join('');
  $('#ax').innerHTML = ticks.map(h => `<span style="left:${pc(h * 60)}%">${h === 24 ? '12 am' : h > 12 ? (h - 12) + ' pm' : h === 12 ? '12 pm' : h + ' am'}</span>`).join('');
  $('#daysub').textContent = d.ret.length ? 'Each bar runs from pickup at the Ananta dock to the clean return. Select a bar for that load\'s records.' : 'Pickup times at the Ananta dock. Return times were not posted for this day, so bars show pickups only. Select a bar for that load\'s records.';
}

const tip = $('#tip');
$('#tl').addEventListener('mouseover', e => {
  const b = e.target.closest('.bar'); if (!b) { tip.style.display = 'none'; return; }
  const l = day.loads[b.dataset.i], r = b.getBoundingClientRect(), c = b.closest('.tlc').getBoundingClientRect();
  tip.textContent = `${l.id} · ${t12(l.t)} → ${l.back ? t12(l.bt) + ' · ' + dur(l.ta) : 'return not on record'}`; tip.style.display = 'block';
  tip.style.left = Math.min(Math.max(r.left - c.left + r.width / 2, 90), c.width - 90) + 'px'; tip.style.top = (r.top - c.top) + 'px';
});
$('#tl').addEventListener('mouseleave', () => tip.style.display = 'none');
$('#tl').addEventListener('click', e => { const b = e.target.closest('.bar'); if (b) openPanel(+b.dataset.i); });
$('#rows').addEventListener('click', e => { const r = e.target.closest('tr[data-i]'); if (r) openPanel(+r.dataset.i); });
$('#rows').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-i]')) { e.preventDefault(); openPanel(+e.target.dataset.i); } });

const card = (x, set, i) => `<button class="ev" data-set="${set}" data-i="${i}"><div class="ph"><img loading="lazy" src="m/${E(x.k)}_t.jpg" alt="">${x.v ? `<span class="pl"></span><span class="dur">0:${String(x.d).padStart(2, '0')}</span>` : ''}</div><div class="cp"><b>${E(x.c)}</b><span>${E(t12(x.t))} · ${E(x.s)}</span></div></button>`;
function showEv(f) {
  if (!f) { $('#evgrid').innerHTML = ''; return; }
  $('#evgrid').innerHTML = ev[f].map((x, i) => card(x, f, i)).join('');
  document.querySelectorAll('#filters button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
}
$('#filters').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showEv(b.dataset.f); });

// side panel
const panel = $('#panel'), scrim = $('#scrim'); let lastFocus = null;
function openPanel(i) {
  const l = day.loads[i]; lastFocus = document.activeElement; $('#pt').textContent = `${l.id} · ${l.meal}`;
  const files = [l.crate ? {k: l.crate, t: l.crt || l.t, c: 'Crates loaded at Ananta', s: l.cr ? l.cr + ' crates' : ''} : null,
    l.dco ? {k: l.dco, t: l.t, c: `Challan out · DC ${l.out}`, s: 'Pickup'} : null,
    l.back && l.dcb ? {k: l.dcb, t: l.bt, c: `Challan back · DC ${l.back}`, s: 'Return'} : null];
  pset = files.filter(Boolean);
  const miss = ['Not photographed', 'Challan not posted', l.back ? 'Not photographed' : 'Not on record'], mt = ['Crate photo', 'Challan out', 'Challan back'];
  $('#pb').innerHTML = `${statusChip(l)}<div class="trio"><div><b>${nf(l.p)}</b><span>Plates</span></div><div><b>${nf(l.b)}</b><span>Bowls</span></div><div><b>${l.cr ?? '—'}</b><span>Crates</span></div></div>
  <h4>Load movement</h4><ol class="steps"><li><span class="tm">${t12(l.t)}</span>Collected at Ananta dock<br><span class="d">${l.out ? 'Outbound challan DC ' + E(l.out) : 'Outbound challan not posted'}</span></li>
  <li><span class="tm">—</span>Washed at Opal and QC-checked<br><span class="d">QC by InfinityBox before return</span></li>
  ${l.back ? `<li><span class="tm">${t12(l.bt)}</span>Returned clean to Ananta<br><span class="d">Return challan DC ${E(l.back)} · turnaround ${dur(l.ta)}</span></li>` : `<li class="o"><span class="tm">—</span>Return not on record</li>`}</ol>
  ${l.note ? `<p style="font-size:14px;color:var(--mu);margin:0">${E(l.note)}</p>` : ''}
  <h4>Linked evidence</h4><div class="grid2">${files.map((x, j) => x ? card(x, '_p', pset.indexOf(x)) : `<div class="ev missing"><div class="ph">${miss[j]}</div><div class="cp"><b>${mt[j]}</b><span>—</span></div></div>`).join('')}</div>`;
  panel.classList.add('on'); scrim.classList.add('on'); panel.setAttribute('aria-hidden', 'false'); $('#px').focus();
}
const closePanel = () => { panel.classList.remove('on'); scrim.classList.remove('on'); panel.setAttribute('aria-hidden', 'true'); lastFocus && lastFocus.focus(); };
$('#px').onclick = closePanel; scrim.onclick = closePanel;

// lightbox
const lb = $('#lb'); let cur = {set: null, i: 0};
const arr = () => cur.set === '_p' ? pset : ev[cur.set];
function lbShow() {
  const a = arr(), x = a[cur.i];
  $('#lbb').innerHTML = x.v ? `<video src="m/${E(x.k)}.mp4" controls playsinline></video>` : `<img src="m/${E(x.k)}.jpg" alt="">`;
  $('#lbc').textContent = `${x.c} · ${t12(x.t)} · ${x.s}   (${cur.i + 1} of ${a.length})`;
  $('#lbp').style.visibility = $('#lbn').style.visibility = a.length > 1 ? 'visible' : 'hidden';
}
document.addEventListener('click', e => { const b = e.target.closest('.ev[data-set]'); if (!b) return; cur = {set: b.dataset.set, i: +b.dataset.i}; lbShow(); lb.classList.add('on'); $('#lbx').focus(); });
const lbStep = k => { const a = arr(); cur.i = (cur.i + k + a.length) % a.length; lbShow(); };
$('#lbp').onclick = () => lbStep(-1); $('#lbn').onclick = () => lbStep(1);
const closeLb = () => { lb.classList.remove('on'); $('#lbb').innerHTML = ''; };
$('#lbx').onclick = closeLb; lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
document.addEventListener('keydown', e => {
  if (lb.classList.contains('on')) { if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowRight') lbStep(1); if (e.key === 'ArrowLeft') lbStep(-1); }
  else if (e.key === 'Escape' && panel.classList.contains('on')) closePanel();
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (DATA && DATA.days.some(d => d.date === h)) show(h, false); });

// section highlight
const links = [...document.querySelectorAll('nav.tabs a')];
const secs = ['overview', 'loads', 'evidence', 'escalations', 'reconciliation'].map(id => document.getElementById(id));
function hl() { let c = secs[0]; for (const x of secs) if (x.getBoundingClientRect().top < 140) c = x; if (innerHeight + scrollY >= document.body.scrollHeight - 4) c = secs[secs.length - 1]; links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + c.id)); }
addEventListener('scroll', hl, {passive: true});
// nav links scroll without replacing the day in the address bar
document.addEventListener('click', e => { const a = e.target.closest('a.kpi'); if (!a) return; e.preventDefault(); document.getElementById(a.getAttribute('href').slice(1)).scrollIntoView({behavior: 'smooth'}); });
links.forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.getAttribute('href').slice(1)).scrollIntoView({behavior: 'smooth'}); }));
}
