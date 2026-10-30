function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function safeUrl(u) {
  return /^https?:\/\//i.test(String(u || '')) ? String(u) : '';
}

function link(url, text) {
  const u = safeUrl(url);
  return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : esc(text);
}

function contactLine(c) {
  const parts = [c.name, c.title, c.email, c.phone].filter(Boolean);
  return `<li>${esc(parts.join(' · '))}</li>`;
}

const REVIEW = [['strong', 'Strong match'], ['match', 'Match'], ['maybe', 'Maybe / TBD'], ['no', 'Not relevant']];

function bulletItems(text) {
  return String(text || '')
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.;])\s+(?=[A-Z($])/))
    .map((t) => t.replace(/^[\s•\-*]+/, '').replace(/[;]\s*$/, '').trim())
    .filter(Boolean);
}

function bulletList(text) {
  const items = bulletItems(text);
  return items.length ? `<ul class="amts">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
}

function headlineAmount(money) {
  const text = String(money.amount || '');
  if (text.length <= 70) return { headline: text, detail: '' };
  if (money.amountValue) return { headline: `${'$' + Number(money.amountValue).toLocaleString('en-US')} mentioned (see terms below)`, detail: text };
  if (/not limited|no limit|not capped/i.test(text)) return { headline: 'No budget cap stated (see terms below)', detail: text };
  return { headline: 'See funding terms below', detail: text };
}

function renderCard(r) {
  const amt = headlineAmount(r.money);
  const awaiting = r.state !== 'Active';
  const reasons = (r.stateReasons || []).length ? `<div class="reasons">${r.stateReasons.map(esc).join(' · ')}</div>` : '';
  const flags = [...(r.deadline.warnings || []), ...(r.warnings || [])].filter((w) => !/ORSP/i.test(w));
  const flagHtml = flags.length ? `<div class="flag">${[...new Set(flags)].map(esc).join(' · ')}</div>` : '';
  const projects = r.whyFit.projects.length
    ? `<ul>${r.whyFit.projects.map((p) => `<li>${esc(p.project)}</li>`).join('')}</ul>`
    : '<div class="muted">No matching ICPSR project yet</div>';
  const grantees = r.grantees.length
    ? `<ul>${r.grantees.map((g) => `<li>${link(g.url, `${g.awardee}, ${g.year}: ${g.title}`)}</li>`).join('')}</ul>`
    : '<div class="muted">No awards found by program-name search; check the program page.</div>';
  const contacts = r.contacts.length ? `<ul>${r.contacts.map(contactLine).join('')}</ul>` : `<div class="muted">${esc([r.officer && r.officer.name, r.officer && r.officer.email, r.officer && r.officer.phone].filter(Boolean).join(' · ') || 'Not stated, see announcement')}</div>`;
  const sources = r.sources.length ? r.sources.map((u) => link(u, u)).join('<br>') : '';
  const searchText = [r.title, r.funder, r.directorate, r.summary, r.whyFit.terms.join(' ')].join(' ').toLowerCase();

  return `<article class="card ${awaiting ? 'awaiting' : 'active'}" data-id="${esc(r.id)}" data-state="${esc(r.state)}" data-score="${esc(r.score)}" data-amount="${esc(r.money.amountValue ?? '')}" data-deadline="${esc(r.deadline.sponsorIso || '')}" data-text="${esc(searchText)}">
  <header>
    <span class="badge ${awaiting ? 'b-wait' : 'b-active'}">${esc(r.state)}</span>
    <h2>${link(r.programUrl || r.url, r.title)}</h2>
    <div class="funder">${esc(r.funder)}${r.directorate ? ' · ' + esc(r.directorate) : ''}${r.number ? ' · ' + esc(r.number) : ''}</div>
    ${reasons}
  </header>
  ${r.inherited ? `<div class="reasons">${esc(r.inherited)}</div>` : ''}
  <div class="keyfacts">
    <div class="fact"><span class="k">Proposal deadline</span><div class="deadline">${esc(r.deadline.sponsor)}</div>${flagHtml}</div>
    <div class="fact money"><span class="k">Funding</span><div class="amount">${esc(amt.headline)}</div><ul class="amts">${[amt.detail, r.money.awards, r.money.period].filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
  </div>
  <section class="tiers"><h3>Funding tiers and terms</h3>${bulletList(r.money.tiers)}</section>
  ${r.inherited ? `<div class="reasons">${esc(r.inherited)}</div>` : ''}
  <p class="summary">${esc(r.summary)}</p>
  <div class="grid">
    <section><h3>Faculty expertise</h3>
      ${r.fieldsNote ? `<div>${esc(r.fieldsNote)}</div>` : '<div class="muted">No directorate or institute listed, so no field guidance.</div>'}
      ${r.piEligibility ? `<div class="fields">Who may be PI: ${esc(r.piEligibility)}</div>` : ''}
    </section>
    <section><h3>Why it fits ICPSR</h3>
      <div class="terms">${r.whyFit.terms.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
      ${projects}
      <div class="k">Relevance score ${esc(r.score)}</div>
    </section>
  </div>
  <details><summary>More details</summary>
    <div class="grid detail">
      <section><h3>Program officer and contacts</h3>${contacts}</section>
      <section><h3>Institutional eligibility</h3><div>${esc(r.eligibility)}</div></section>
      <section><h3>Previous grantees</h3>${grantees}</section>
      ${r.seriesNote ? `<section><h3>Earlier version of this program</h3><div>${esc(r.seriesNote)}</div></section>` : ''}
      <section><h3>Sources</h3><div class="src">${sources}</div>${(r.notes || []).length ? `<div class="muted">${r.notes.map(esc).join('<br>')}</div>` : ''}</section>
    </div>
  </details>
  <footer class="vet">
    <label>Staff review
      <select class="status"><option value="none">Not yet reviewed</option>${REVIEW.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
    </label>
    <span class="by k" aria-live="polite"></span>
    <input class="notes" type="text" placeholder="Notes (why it fits or does not)" aria-label="Notes">
  </footer>
</article>`;
}

const CSS = (`
:root{--bg:#f6f7f9;--card:#fff;--ink:#1c2430;--muted:#5f6b7a;--line:#dfe3e8;--accent:#1f5fbf;--on-accent:#fff;--active:#1d7a46;--wait:#9a6700;--flag:#b42318;--chip:#e8eefb}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#12161c;--card:#1a2029;--ink:#e6eaf0;--muted:#98a3b3;--line:#2b3441;--accent:#7aa7f0;--on-accent:#10151c;--active:#58c488;--wait:#e0b050;--flag:#ff8a80;--chip:#243049;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#12161c;--card:#1a2029;--ink:#e6eaf0;--muted:#98a3b3;--line:#2b3441;--accent:#7aa7f0;--on-accent:#10151c;--active:#58c488;--wait:#e0b050;--flag:#ff8a80;--chip:#243049;color-scheme:dark}
html{font:17px/1.5 system-ui}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:1rem/1.5 system-ui,-apple-system,Segoe UI,sans-serif}
.wrap{max-width:1180px;margin:0 auto;padding-block:16px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
h1{font-size:22px;margin:8px 0 2px}.sub{color:var(--muted);margin-bottom:12px}
.bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}
.bar input[type=search]{flex:1 1 240px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}
.pill{padding:6px 12px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink);cursor:pointer}
.pill[aria-pressed=true]{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:12px 0}
.card header{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}
.card h2{font-size:18px;margin:0;flex:1 1 240px;min-width:0}.card h2 a{color:var(--ink);text-decoration:none;word-break:normal;overflow-wrap:break-word}.card h2 a:hover{text-decoration:underline}
.funder{color:var(--muted);flex-basis:100%}.reasons{color:var(--wait);flex-basis:100%;font-size:13px}
.badge{font-size:12px;font-weight:600;padding:2px 9px;border-radius:999px;border:1px solid currentColor}.b-active{color:var(--active)}.b-wait{color:var(--wait)}
.summary{margin:8px 0 10px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
.grid section,.tiers{border-top:1px solid var(--line);padding-top:8px}.tiers{margin-top:10px;white-space:pre-wrap;border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:8px;padding:8px 12px;background:var(--bg)}.keyfacts{display:flex;flex-wrap:wrap;gap:12px 28px;margin:8px 0 4px}.fact{min-width:200px}.deadline{font-size:18px;font-weight:700}.amount{font-size:24px;font-weight:700;color:var(--active);line-height:1.2}.sortl{color:var(--muted);font-size:13px}.sortl select{padding:5px;border-radius:6px;border:1px solid var(--line);background:var(--card);color:var(--ink)}
h3{font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin:0 0 4px}
.k{color:var(--muted);font-size:13px}.muted{color:var(--muted)}.flag{color:var(--flag);font-size:13px;margin-top:4px}.fields{color:var(--muted);font-size:13px;margin-top:4px}
.chip{display:inline-block;background:var(--chip);border-radius:999px;padding:1px 9px;margin:0 4px 4px 0;font-size:13px}
ul{margin:4px 0;padding-left:18px}details{margin-top:10px}summary{cursor:pointer;color:var(--accent)}
.src a,a{color:var(--accent);word-break:break-all}.detail{margin-top:8px}
.vet{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;border-top:1px solid var(--line);padding-top:8px}
.vet .notes{flex:1 1 260px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}
.vet select{padding:5px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}
.watchh{font-size:18px;margin:28px 0 4px}.watchitem h2{font-size:16px}.card[data-review=strong]{border-left:6px solid var(--active)}.card[data-review=match]{border-left:4px solid var(--active)}.card[data-review=maybe]{border-left:4px solid var(--wait)}.card[data-review=no]{opacity:.55}.amts{margin:4px 0;padding-left:20px}.amts li{margin:2px 0}.amount{margin-bottom:2px}.fsz{display:inline-flex;gap:4px;align-items:center}
#copybox{width:100%;margin:0 0 12px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font:12px/1.4 ui-monospace,Menlo,monospace}
@media print{.bar,.vet{display:none}.card{break-inside:avoid}}
`).replace(/font-size:(\d+)px/g, (_, n) => `font-size:${(n / 15).toFixed(3)}rem`);

const EXPORT_DOWNLOAD = `
  document.getElementById('export').addEventListener('click',function(){
    var blob=new Blob([JSON.stringify(vet,null,2)],{type:'application/json'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='vetting.json';a.click();
  });`;

const EXPORT_COPY = `
  var exportBtn=document.getElementById('export');
  exportBtn.addEventListener('click',function(){
    var text=JSON.stringify(vet,null,2);
    function show(){var t=document.getElementById('copybox');t.hidden=false;t.value=text;t.focus();t.select();exportBtn.textContent='Select and copy the text below'}
    try{navigator.clipboard.writeText(text).then(function(){exportBtn.textContent='Copied to clipboard'},show)}catch(e){show()}
  });`;

const JS = `
(function(){
  var KEY='icpsr-opps-vetting-v2';
  var LEGACY={New:'none',Approved:'match',Rejected:'no'};
  function norm(v){v=v||{};var st=LEGACY[v.status]||v.status||'none';return {status:st,notes:v.notes||'',by:v.by||'',at:v.at||''}}
  var embedded=JSON.parse(document.getElementById('vetting').textContent||'{}');
  var saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
  var vet=Object.assign({},embedded,saved);
  var cards=[].slice.call(document.querySelectorAll('.card[data-id]'));
  var filter={state:'all',review:'all',text:''};
  var shared=null,me='',names={},canWrite=true;
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(vet))}catch(e){}}
  function docKey(id){var k=String(id).replace(/[^A-Za-z0-9_-]/g,function(c){return '~'+c.charCodeAt(0).toString(16)+'~'});if(k.length>190){var h=0;for(var i=0;i<k.length;i++){h=(h*31+k.charCodeAt(i))|0}k=k.slice(0,150)+'~'+(h>>>0).toString(16)}return k}
  function stamp(v){var t=v.by?(names[v.by]||'A teammate'):'';if(!t&&!v.at)return '';return (t?t+' · ':'')+(v.at?new Date(v.at).toLocaleDateString():'')}
  function paint(c){
    var v=norm(vet[c.dataset.id]);
    var sel=c.querySelector('.status'),n=c.querySelector('.notes');
    sel.value=v.status;if(document.activeElement!==n)n.value=v.notes;
    sel.disabled=n.disabled=!canWrite;
    c.querySelector('.by').textContent=v.status!=='none'||v.notes?stamp(v):'';
  }
  function apply(){
    cards.forEach(function(c){
      var v=norm(vet[c.dataset.id]);
      c.dataset.review=v.status;
      var ok=(filter.state==='all'||c.dataset.state===filter.state)&&(filter.review==='all'||v.status===filter.review)&&(!filter.text||c.dataset.text.indexOf(filter.text)>=0);
      c.hidden=!ok;
    });
    document.getElementById('shown').textContent=cards.filter(function(c){return !c.hidden}).length;
  }
  cards.forEach(function(c){
    var sel=c.querySelector('.status'),n=c.querySelector('.notes');
    paint(c);
    function save(){
      var v={status:sel.value,notes:n.value,by:me,at:new Date().toISOString()};
      vet[c.dataset.id]=v;persist();apply();paint(c);
      if(shared){shared.doc(docKey(c.dataset.id)).set({id:c.dataset.id,status:v.status,notes:v.notes,by:v.by,at:v.at}).then(function(){setShare('Shared with your team. Saved.')},function(){setShare('Could not save to the shared store. Your choice is kept in this browser only.')})}
    }
    sel.addEventListener('change',save);n.addEventListener('change',save);
  });
  function setShare(t){var e=document.getElementById('sharestate');if(e)e.textContent=t}
  if(window.claude&&claude.use){
    Promise.all([claude.use('db'),claude.use('user')]).then(function(r){
      var db=r[0],user=r[1];if(!db)return;
      shared=db.collection('reviews');
      var ready=Promise.resolve();
      if(user){
        ready=Promise.resolve(user.id()).then(function(id){me=id||''});
        try{var w=user.can('data.write');if(w===false){canWrite=false}}catch(e){}
      }
      ready.then(function(){
        setShare(canWrite?'Connecting to the shared review store...':'Read-only: ask the page owner for Contributor access to record reviews.');
        var timer=setTimeout(function(){setShare('Shared store not reachable yet. Showing the choices saved in this browser.')},10000);
        shared.onSnapshot(function(snap){
          if(!snap.metadata.fromCache)clearTimeout(timer);
          var ids={};
          snap.docs.forEach(function(d){var x=d.data();if(x&&x.id){vet[x.id]=norm(x);if(x.by)ids[x.by]=1}});
          function finish(){cards.forEach(paint);apply();setShare(canWrite?'Shared with your team: everyone sees the same reviews.':'Read-only: ask the page owner for Contributor access to record reviews.')}
          var need=Object.keys(ids).filter(function(i){return !names[i]});
          if(user&&user.profiles&&need.length){Promise.resolve(user.profiles(need)).then(function(ps){need.forEach(function(i){names[i]=(ps&&ps[i]&&ps[i].name)||''});finish()},finish)}else finish();
        },function(){clearTimeout(timer);setShare('Shared store unavailable. Your choices are kept in this browser only.')});
      });
    },function(){});
  }
  document.querySelectorAll('[data-filter]').forEach(function(b){
    b.addEventListener('click',function(){
      var k=b.dataset.filter.split(':');filter[k[0]]=k[1];
      document.querySelectorAll('[data-filter^="'+k[0]+':"]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});
      apply();
    });
  });
  document.getElementById('q').addEventListener('input',function(e){filter.text=e.target.value.toLowerCase();apply()});
__EXPORT__
  var fs=17;try{fs=Number(localStorage.getItem('icpsr-opps-fs'))||17}catch(e){}
  function setFs(n){fs=Math.max(13,Math.min(24,n));document.documentElement.style.fontSize=fs+'px';try{localStorage.setItem('icpsr-opps-fs',fs)}catch(e){}}
  setFs(fs);
  document.getElementById('fsm').addEventListener('click',function(){setFs(fs-1)});
  document.getElementById('fsp').addEventListener('click',function(){setFs(fs+1)});
  var firstCard=cards[0];
  var holder=firstCard?firstCard.parentNode:null;
  var watchHead=document.querySelector('.watchh');
  document.getElementById('sort').addEventListener('change',function(e){
    var k=e.target.value;
    var arr=cards.slice();
    arr.sort(function(a,b){
      if(k==='deadline'){var x=a.dataset.deadline||'9999',y=b.dataset.deadline||'9999';return x<y?-1:x>y?1:0}
      if(k==='amount'){return (Number(b.dataset.amount)||0)-(Number(a.dataset.amount)||0)}
      return (Number(b.dataset.score)||0)-(Number(a.dataset.score)||0);
    });
    arr.forEach(function(c){holder.insertBefore(c,watchHead||null)});
  });
  apply();
})();
`;

function jsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');
}

function cleanRecord(r) {
  const noOrsp = (w) => !/ORSP/i.test(w);
  return {
    ...r,
    deadline: { sponsor: r.deadline.sponsor, sponsorIso: r.deadline.sponsorIso || null, warnings: (r.deadline.warnings || []).filter(noOrsp) },
    warnings: (r.warnings || []).filter(noOrsp),
    url: safeUrl(r.url),
    programUrl: safeUrl(r.programUrl),
    sources: (r.sources || []).map(safeUrl).filter(Boolean),
    grantees: (r.grantees || []).map((g) => ({ ...g, url: safeUrl(g.url) })),
  };
}

function renderWatchItem(w) {
  const statusClass = w.status === 'Readable' ? 'b-active' : 'b-wait';
  return `<article class="card watchitem">
  <header>
    <span class="badge ${statusClass}">${esc(w.status)}</span>
    ${w.changed ? '<span class="badge b-wait">Changed since last scan</span>' : ''}
    <h2>${link(w.url, w.name)}</h2>
    <div class="funder">${esc(w.type)}${w.title ? ' · page title: ' + esc(w.title) : ''}</div>
  </header>
  ${w.note ? `<p class="summary">${esc(w.note)}</p>` : ''}
  ${w.matches.length ? `<div class="terms"><span class="k">Your keywords on this page</span> ${w.matches.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}
  ${w.highlights.length ? `<ul>${w.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
</article>`;
}

function renderWatch(items) {
  if (!items.length) return '';
  return `<h2 class="watchh">Watch list: foundations and State of Michigan</h2>
<p class="muted">These sources have no feed. For each one the tool checks that the page loads, looks for your keywords on it and lists lines that mention deadlines or open calls. Open the page to see the live opportunities.</p>
${items.map(renderWatchItem).join('\n')}`;
}

function renderPage(rawRecords, meta, opts = {}) {
  const records = rawRecords.map(cleanRecord);
  const active = records.filter((r) => r.state === 'Active').length;
  const awaiting = records.filter((r) => r.state !== 'Active').length;
  const fragment = opts.fragment === true;
  const script = JS.replace('__EXPORT__', fragment ? EXPORT_COPY : EXPORT_DOWNLOAD);
  const head = fragment
    ? `<title>ICPSR Funding Opportunities</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>${CSS}</style>`
    : `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ICPSR Funding Opportunities</title><style>${CSS}</style></head>
<body>`;
  return `${head}<div class="wrap">
<h1>ICPSR funding opportunities</h1>
<div class="sub">${records.length} opportunities: ${active} Active · ${awaiting} Awaiting posting · generated ${esc(meta.generatedAt)}. <span id="shown">${records.length}</span> shown.</div>
<div class="bar">
  <input id="q" type="search" placeholder="Search title, funder, keywords" aria-label="Search">
  <button class="pill" data-filter="state:all" aria-pressed="true">All</button>
  <button class="pill" data-filter="state:Active" aria-pressed="false">Active</button>
  <button class="pill" data-filter="state:Awaiting posting" aria-pressed="false">Awaiting posting</button>
  <button class="pill" data-filter="review:all" aria-pressed="true">Any review</button>
  <button class="pill" data-filter="review:none" aria-pressed="false">Not yet reviewed</button>
  ${REVIEW.map(([k, l]) => `<button class="pill" data-filter="review:${k}" aria-pressed="false">${l}</button>`).join('\n  ')}
  <label class="sortl">Sort <select id="sort"><option value="score">Relevance</option><option value="deadline">Proposal deadline (soonest first)</option><option value="amount">Funding amount (largest first)</option></select></label>
  <span class="fsz"><button class="pill" id="fsm" aria-label="Smaller text">A&minus;</button><button class="pill" id="fsp" aria-label="Larger text">A+</button></span>
  <button class="pill" id="export">${fragment ? 'Copy staff review (JSON)' : 'Export staff review (JSON)'}</button>
</div>
<div id="sharestate" class="k" role="status"></div>
<textarea id="copybox" rows="8" hidden aria-label="Staff review JSON"></textarea>
${records.map(renderCard).join('\n')}
${renderWatch((meta.watch || []).map((w) => ({ ...w, url: safeUrl(w.url) })))}
</div>
<script id="data" type="application/json">${jsonForScript(records)}</script>
<script id="vetting" type="application/json">${jsonForScript(meta.vetting || {})}</script>
<script>${script}</script>${fragment ? '' : '\n</body></html>'}`;
}

module.exports = { renderPage, renderCard, safeUrl, esc };
