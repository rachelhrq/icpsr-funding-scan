const { fmtDate } = require('./named');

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
.wrap{max-width:1440px;margin:0 auto;padding-block:16px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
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
#lead h2{font-size:22px}.tablewrap{overflow-x:auto}.tablewrap table{border-collapse:collapse;width:100%;min-width:620px}.tablewrap th,.tablewrap td{text-align:left;vertical-align:top;padding:8px 10px;border-top:1px solid var(--line)}.tablewrap th{font-size:13px;color:var(--muted)}#leadbox{width:100%;margin-top:8px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}
#lead h2{font-size:22px}
.tabs{display:flex;flex-wrap:wrap;gap:4px;border-bottom:1px solid var(--line);margin:12px 0}
.tab{padding:8px 14px;border:1px solid transparent;border-bottom:none;border-radius:8px 8px 0 0;background:none;color:var(--muted);cursor:pointer;font:inherit}
.tab[aria-selected=true]{color:var(--ink);background:var(--card);border-color:var(--line);font-weight:600;margin-bottom:-1px}
.cnt{display:inline-block;background:var(--chip);border-radius:999px;padding:0 8px;margin-left:4px;font-size:13px;color:var(--ink)}
.layout{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:start}
#sched{position:sticky;top:12px;max-height:calc(100vh - 24px);overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 14px}
#sched summary{font-weight:600;color:var(--ink)}
.sched{list-style:none;padding:0;margin:8px 0}.sched li{margin:0 0 12px;padding-left:10px;border-left:3px solid var(--line)}.sched li.soon{border-left-color:var(--flag)}
.sdate{font-weight:700}.soon .sdate{color:var(--flag)}.sched a{display:block;color:var(--ink);word-break:normal;overflow-wrap:break-word}
#reqlist{list-style:none;padding:0}#reqlist li{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin:6px 0}
#reqform{display:flex;flex-wrap:wrap;gap:8px}#reqname{flex:1 1 280px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}
@media (max-width:900px){.layout{grid-template-columns:minmax(0,1fr)}#sched{position:static;max-height:none;order:-1}}
@media print{.bar,.vet,.tabs,#sched{display:none}.card{break-inside:avoid}}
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

const DL_FILE = `var blob=new Blob([csv],{type:'text/csv'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()`;
const DL_SHOW = `var box=document.getElementById('leadbox');box.hidden=false;box.value=csv;b.textContent='Copy the text below into a .csv file'`;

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
    renderSched();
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
      startRequests(db);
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
  var recs={};try{JSON.parse(document.getElementById('data').textContent).forEach(function(r){recs[r.id]=r})}catch(e){}
  var RANK={strong:0,match:1,maybe:2},LABEL={strong:'Strong match',match:'Match',maybe:'Maybe / TBD'};
  var leadEl=document.getElementById('lead');
  function flagged(withMaybe){
    var list=[];
    Object.keys(vet).forEach(function(id){
      var v=norm(vet[id]),r=recs[id];
      if(!r||RANK[v.status]===undefined||(v.status==='maybe'&&!withMaybe))return;
      list.push({r:r,v:v});
    });
    list.sort(function(a,b){
      if(RANK[a.v.status]!==RANK[b.v.status])return RANK[a.v.status]-RANK[b.v.status];
      var x=a.r.deadline.sponsorIso||'9999',y=b.r.deadline.sponsorIso||'9999';return x<y?-1:x>y?1:0;
    });
    return list;
  }
  function row(f){
    var r=f.r,v=f.v;
    return [LABEL[v.status],r.title,r.funder,r.state,r.deadline.sponsor,r.money.amount,r.money.awards,r.money.period,(r.whyFit.terms||[]).join('; '),r.summary,v.notes,v.by?(names[v.by]||'A teammate'):'',r.programUrl||r.url||''];
  }
  var HEAD=['Staff rating','Opportunity','Funder','Status','Proposal deadline','Funding','Awards','Period','Why it fits ICPSR','Summary','Staff notes','Reviewed by','Link'];
  function csvCell(t){t=String(t==null?'':t);if(/^[=+\\-@\\t\\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'}
  function toCsv(list){return '﻿'+[HEAD].concat(list.map(row)).map(function(r){return r.map(csvCell).join(',')}).join('\\r\\n')}
  function toText(list){
    var nl=String.fromCharCode(10);
    var out=['ICPSR funding opportunities flagged by staff ('+list.length+')',''];
    list.forEach(function(f,i){var r=f.r;
      out.push((i+1)+'. '+r.title+' ['+LABEL[f.v.status]+']');
      out.push('   Funder: '+r.funder+' | Proposal deadline: '+r.deadline.sponsor+' | Funding: '+r.money.amount);
      if(r.summary)out.push('   '+r.summary);
      if(f.v.notes)out.push('   Staff note: '+f.v.notes);
      out.push('');
    });
    return out.join(nl);
  }
  function esc2(t){var d=document.createElement('div');d.textContent=t==null?'':t;return d.innerHTML}
  function renderLead(){
    var withMaybe=document.getElementById('leadmaybe').checked,list=flagged(withMaybe);
    var strong=list.filter(function(f){return f.v.status==='strong'}).length,match=list.filter(function(f){return f.v.status==='match'}).length;
    var dated=list.filter(function(f){return f.r.deadline.sponsorIso}).map(function(f){return f.r.deadline.sponsorIso}).sort()[0];
    var soon=dated?list.filter(function(f){return f.r.deadline.sponsorIso===dated})[0].r:null;
    document.getElementById('leadsum').textContent=list.length?list.length+' opportunities flagged by staff: '+strong+' strong match, '+match+' match'+(withMaybe?', '+(list.length-strong-match)+' maybe':'')+'.'+(soon?' Next proposal deadline: '+soon.deadline.sponsor+' ('+soon.title+').':''):'Nothing is flagged yet. Mark cards as Strong match or Match and they appear here.';
    document.getElementById('leadrows').innerHTML=list.map(function(f){var r=f.r;
      var href=/^https?:\\/\\//.test(r.programUrl||r.url||'')?(r.programUrl||r.url):'';
      return '<tr><td><b>'+esc2(LABEL[f.v.status])+'</b></td><td>'+(href?'<a href="'+esc2(href).replace(/"/g,'&quot;')+'" target="_blank" rel="noopener noreferrer">'+esc2(r.title)+'</a>':esc2(r.title))+'<div class="k">'+esc2(r.funder)+'</div></td><td>'+esc2(r.deadline.sponsor)+'</td><td>'+esc2(r.money.amount)+'</td><td>'+esc2(f.v.notes)+'</td></tr>';
    }).join('');
    leadEl.dataset.count=list.length;
    return list;
  }
  document.getElementById('leadbtn').addEventListener('click',function(){leadEl.hidden=!leadEl.hidden;if(!leadEl.hidden){renderLead();leadEl.scrollIntoView&&leadEl.scrollIntoView({block:'start'})}});
  document.getElementById('leadmaybe').addEventListener('change',renderLead);
  document.getElementById('leadcopy').addEventListener('click',function(){
    var text=toText(renderLead()),box=document.getElementById('leadbox');
    box.hidden=false;box.value=text;box.select();
    try{navigator.clipboard.writeText(text).then(function(){document.getElementById('leadcopy').textContent='Copied'},function(){})}catch(e){}
  });
  document.getElementById('leadcsv').addEventListener('click',function(){
    var csv=toCsv(renderLead()),name='icpsr-flagged-opportunities.csv',b=document.getElementById('leadcsv');
    function fallback(){__DLFB__}
    if(window.claude&&claude.use){claude.use('downloads').then(function(d){if(!d){fallback();return}d.save({filename:name,data:csv}).then(function(){b.textContent='Saved'},function(e){if(e&&e.code==='declined')return;var box=document.getElementById('leadbox');box.hidden=false;box.value=csv;b.textContent='Copy the text below into a .csv file'})},fallback)}else fallback();
  });
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
  var named=[];try{named=JSON.parse(document.getElementById('named').textContent||'[]')}catch(e){}
  function daysLeft(iso){var t=new Date();t.setHours(0,0,0,0);return Math.round((Date.parse(iso+'T00:00:00')-t.getTime())/864e5)}
  function fmt(iso){return new Date(iso+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
  function renderSched(){
    var body=document.getElementById('schedbody'),items=[],undated=[];
    flagged(false).forEach(function(f){var r=f.r,iso=r.deadline.sponsorIso,it={title:r.title,rating:LABEL[f.v.status],iso:iso,go:r.id,tab:'opportunities'};
      if(iso&&daysLeft(iso)>=0)items.push(it);else if(!iso)undated.push(it)});
    named.forEach(function(n){var c=n.current;if(!c)return;
      if(c.status==='posted'&&c.closeIso&&daysLeft(c.closeIso)>=0)items.push({title:n.name,rating:'Watched',iso:c.closeIso,tab:'named-proposals'});
      else if(c.status==='forecasted')undated.push({title:n.name,rating:'Watched, forecast'+(c.openIso?' '+fmt(c.openIso):''),tab:'named-proposals'})});
    items.sort(function(a,b){return a.iso<b.iso?-1:a.iso>b.iso?1:0});
    body.textContent='';
    function add(ul,it,dateText,soon){var li=el('li',soon?'soon':'');if(dateText)li.appendChild(el('div','sdate',dateText));
      var a=el('a','',it.title);a.href='#';a.dataset.tab=it.tab;if(it.go)a.dataset.go=it.go;li.appendChild(a);li.appendChild(el('span','chip',it.rating));ul.appendChild(li)}
    if(!items.length&&!undated.length){body.appendChild(el('p','k','Mark cards as Strong match or Match and their proposal deadlines appear here, soonest first. Named proposals with a posted deadline appear too.'));return}
    if(items.length){var ul=el('ul','sched');items.forEach(function(it){var d=daysLeft(it.iso);add(ul,it,fmt(it.iso)+' · '+(d===0?'today':d===1?'tomorrow':'in '+d+' days'),d<=14)});body.appendChild(ul)}
    if(undated.length){body.appendChild(el('h3','','No deadline yet'));var u2=el('ul','sched');undated.forEach(function(it){add(u2,it,'',false)});body.appendChild(u2)}
  }
  function showTab(name,fromHash){
    var ok=false;[].slice.call(document.querySelectorAll('.tab')).forEach(function(t){if(t.dataset.tab===name)ok=true});
    if(!ok)name='opportunities';
    [].slice.call(document.querySelectorAll('.tab')).forEach(function(t){t.setAttribute('aria-selected',t.dataset.tab===name?'true':'false')});
    [].slice.call(document.querySelectorAll('.tabpanel')).forEach(function(p){p.hidden=p.id!=='tab-'+name});
    if(!fromHash){try{location.hash='#'+name}catch(e){}}
  }
  function reveal(id){
    showTab('opportunities');
    var c=cards.filter(function(x){return x.dataset.id===id})[0];if(!c)return;
    if(c.hidden){filter.state='all';filter.review='all';filter.text='';document.getElementById('q').value='';apply()}
    c.scrollIntoView&&c.scrollIntoView({block:'start'});
  }
  [].slice.call(document.querySelectorAll('.tab')).forEach(function(t){t.addEventListener('click',function(){showTab(t.dataset.tab)})});
  document.getElementById('schedbody').addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[data-tab]');if(!a)return;e.preventDefault();
    if(a.dataset.go)reveal(a.dataset.go);else showTab(a.dataset.tab);
  });
  window.addEventListener('hashchange',function(){showTab(String(location.hash||'').slice(1),true)});
  showTab(String(location.hash||'').slice(1)||'opportunities',true);
  try{if(window.matchMedia&&matchMedia('(max-width:900px)').matches)document.querySelector('#sched details').open=false}catch(e){}
  function startRequests(db){
    var col=db.collection('named-requests'),box=document.getElementById('reqbox'),list=document.getElementById('reqlist'),form=document.getElementById('reqform'),inp=document.getElementById('reqname');
    box.hidden=false;inp.disabled=!canWrite;
    col.orderBy('at','desc').limit(100).onSnapshot(function(snap){
      list.textContent='';
      if(!snap.docs.length){list.appendChild(el('li','k','No requests yet.'))}
      snap.docs.forEach(function(d){var x=d.data()||{},li=el('li','',String(x.name||''));
        li.appendChild(el('span','k','requested '+(x.at?new Date(x.at).toLocaleDateString():'')+(x.by&&names[x.by]?' by '+names[x.by]:'')));
        if(canWrite){var b=el('button','pill','Remove');b.type='button';b.addEventListener('click',function(){col.doc(d.id).delete().catch(function(){})});li.appendChild(b)}
        list.appendChild(li)});
    },function(){});
    form.addEventListener('submit',function(e){e.preventDefault();var t=inp.value.trim();if(!t||!canWrite)return;
      col.add({name:t.slice(0,300),by:me,at:new Date().toISOString()}).then(function(){inp.value=''},function(){})});
  }
  var fs=17;try{fs=Number(localStorage.getItem('icpsr-opps-fs'))||17}catch(e){}
  function setFs(n){fs=Math.max(13,Math.min(24,n));document.documentElement.style.fontSize=fs+'px';try{localStorage.setItem('icpsr-opps-fs',fs)}catch(e){}}
  setFs(fs);
  document.getElementById('fsm').addEventListener('click',function(){setFs(fs-1)});
  document.getElementById('fsp').addEventListener('click',function(){setFs(fs+1)});
  var firstCard=cards[0];
  var holder=firstCard?firstCard.parentNode:null;
  var watchHead=null;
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

function namedMain(n) {
  const c = n.current;
  if (n.checkFailed) return '<p class="flag">Grants.gov could not be reached on the last check, so this status may be out of date.</p>';
  if (!c) return '<p class="summary">Not posted yet. The tool checks Grants.gov every Monday and this card will update when it appears.</p>';
  const when = c.status === 'posted'
    ? `<div class="fact"><span class="k">Proposal deadline</span><div class="deadline">${esc(fmtDate(c.closeIso) || 'No deadline posted')}</div></div>`
    : `<div class="fact"><span class="k">Forecast: estimated posting</span><div class="deadline">${esc(fmtDate(c.openIso) || 'No date given')}</div></div>`;
  return `<div class="keyfacts">${when}<div class="fact"><span class="k">Announcement</span><div>${link(c.url, `${c.number} · ${c.title}`)}</div></div></div>`;
}

function renderNamedItem(n) {
  const cls = n.state === 'Open now' ? 'b-active' : 'b-wait';
  const close = n.current && n.current.status === 'posted' ? n.current.closeIso || '' : '';
  const last = n.last ? `<div class="k">Last cycle: ${link(n.last.url, n.last.number || n.last.title)} · closed ${esc(fmtDate(n.last.closeIso) || 'date not listed')}</div>` : '';
  const related = (n.related || []).length
    ? `<div class="reasons">Related program, not the one you named: ${n.related.map((r) => `${link(r.url, `${r.number} ${r.title}`)} (${esc(r.status)}${r.openIso ? ', ' + esc(fmtDate(r.openIso)) : ''})`).join('; ')}</div>` : '';
  return `<article class="card namedcard" data-close="${esc(close)}">
  <header><span class="badge ${cls}">${esc(n.state)}</span><h2>${esc(n.name)}</h2>${n.funder ? `<div class="funder">${esc(n.funder)}</div>` : ''}</header>
  ${namedMain(n)}${last}${related}${n.notes ? `<p class="muted">${esc(n.notes)}</p>` : ''}
</article>`;
}

function renderNamed(items) {
  return `<h2 class="watchh">Named proposals we are waiting for</h2>
<p class="muted">Programs we know by name. Every Monday the tool looks each one up on Grants.gov, including forecasts, and shows whether it is open, forecast or not yet posted. To add one, send a request below, or ask the page owner to add it to the tracked list.</p>
${items.length ? items.map(renderNamedItem).join('\n') : '<p class="muted">No programs are tracked yet.</p>'}
<section id="reqbox" class="card" hidden>
  <h3>Request a program to watch</h3>
  <form id="reqform"><input id="reqname" type="text" maxlength="300" placeholder="Full program name, as written by the funder" aria-label="Program name"> <button class="pill" type="submit">Request to watch</button></form>
  <p class="k">Requests are shared with everyone on this page. The page owner adds them to the tracked list, and the tool then checks them every Monday.</p>
  <ul id="reqlist"></ul>
</section>`;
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
  const script = JS.replace('__EXPORT__', fragment ? EXPORT_COPY : EXPORT_DOWNLOAD).replace('__DLFB__', fragment ? DL_SHOW : DL_FILE);
  const head = fragment
    ? `<title>ICPSR Funding Opportunities</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>${CSS}</style>`
    : `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ICPSR Funding Opportunities</title><style>${CSS}</style></head>
<body>`;
  const named = meta.named || [];
  const watch = (meta.watch || []).map((w) => ({ ...w, url: safeUrl(w.url) }));
  return `${head}<div class="wrap">
<h1>ICPSR funding opportunities</h1>
<div class="sub">${records.length} opportunities: ${active} Active · ${awaiting} Awaiting posting · generated ${esc(meta.generatedAt)}.</div>
<nav class="tabs" role="tablist" aria-label="Sections">
  <button class="tab" role="tab" data-tab="opportunities" aria-selected="true">Opportunities <span class="cnt">${records.length}</span></button>
  <button class="tab" role="tab" data-tab="named-proposals" aria-selected="false">Named proposals <span class="cnt">${named.length}</span></button>
  <button class="tab" role="tab" data-tab="watch-list" aria-selected="false">Watch list <span class="cnt">${watch.length}</span></button>
</nav>
<div id="sharestate" class="k" role="status"></div>
<div class="layout"><main>
<section id="tab-opportunities" class="tabpanel" role="tabpanel">
<div class="bar">
  <input id="q" type="search" placeholder="Search title, funder, keywords" aria-label="Search">
  <span class="k"><span id="shown">${records.length}</span> shown</span>
  <button class="pill" data-filter="state:all" aria-pressed="true">All</button>
  <button class="pill" data-filter="state:Active" aria-pressed="false">Active</button>
  <button class="pill" data-filter="state:Awaiting posting" aria-pressed="false">Awaiting posting</button>
  <button class="pill" data-filter="review:all" aria-pressed="true">Any review</button>
  <button class="pill" data-filter="review:none" aria-pressed="false">Not yet reviewed</button>
  ${REVIEW.map(([k, l]) => `<button class="pill" data-filter="review:${k}" aria-pressed="false">${l}</button>`).join('\n  ')}
  <label class="sortl">Sort <select id="sort"><option value="score">Relevance</option><option value="deadline">Proposal deadline (soonest first)</option><option value="amount">Funding amount (largest first)</option></select></label>
  <span class="fsz"><button class="pill" id="fsm" aria-label="Smaller text">A&minus;</button><button class="pill" id="fsp" aria-label="Larger text">A+</button></span>
  <button class="pill" id="leadbtn">Leadership summary</button>
  <button class="pill" id="export">${fragment ? 'Copy staff review (JSON)' : 'Export staff review (JSON)'}</button>
</div>
<section id="lead" class="card lead" hidden aria-label="Leadership summary">
  <h2>Leadership summary</h2>
  <p id="leadsum"></p>
  <div class="bar"><label><input type="checkbox" id="leadmaybe"> Include Maybe / TBD</label>
    <button class="pill" id="leadcopy">Copy as text</button><button class="pill" id="leadcsv">Save as spreadsheet (CSV)</button></div>
  <div class="tablewrap"><table><thead><tr><th>Rating</th><th>Opportunity</th><th>Proposal deadline</th><th>Funding</th><th>Staff notes</th></tr></thead><tbody id="leadrows"></tbody></table></div>
  <textarea id="leadbox" rows="8" hidden aria-label="Summary text"></textarea>
</section>
<textarea id="copybox" rows="8" hidden aria-label="Staff review JSON"></textarea>
${records.map(renderCard).join('\n')}
</section>
<section id="tab-named-proposals" class="tabpanel" role="tabpanel" hidden>
${renderNamed(named)}
</section>
<section id="tab-watch-list" class="tabpanel" role="tabpanel" hidden>
${renderWatch(watch)}
</section>
</main>
<aside id="sched" aria-label="Deadline schedule"><details open><summary>Deadline schedule</summary><div id="schedbody"></div></details></aside>
</div>
</div>
<script id="named" type="application/json">${jsonForScript(named)}</script>
<script id="data" type="application/json">${jsonForScript(records)}</script>
<script id="vetting" type="application/json">${jsonForScript(meta.vetting || {})}</script>
<script>${script}</script>${fragment ? '' : '\n</body></html>'}`;
}

module.exports = { renderPage, renderCard, safeUrl, esc };
