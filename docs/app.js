'use strict';
const $=id=>document.getElementById(id),P=PairSlip, modal=$('modal');
let ta=false, demo=true, [sales,credits]=P.sample.map(P.parse), historyLog=[], view='all', query='',selected='', result, chosen='', page=0;
const t=(en,tm)=>ta?tm:en;
const paths={
 ask:'M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 8h8M8 13h5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17h.01',
 file:'M5 3h10l4 4v14H5ZM14 3v5h5M9 12h6M9 16h6',
 save:'M4 4h13l3 3v13H4ZM8 4v6h8V4M8 20v-6h8v6',
 plus:'M12 4v16M4 12h16', tick:'M5 12l4 4L19 6',close:'M6 6l12 12M18 6L6 18',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',
 review:'M3 4h14v16H3ZM7 9h6M7 13h3M16 16l5-5M17 20l4-4',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 alert:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7v6M12 17h.01',
 shop:'M4 11v10h16V11M4 3h16l2 6a3 3 0 0 1-5 2q-3 3-5 0-3 3-5 0a3 3 0 0 1-5-2ZM9 21v-6h6v6',
 bank:'m2 8 10-6 10 6H2ZM6 11v6m6-6v6m6-6v6M3 21h18',
 code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16'
};
const icon=k=>`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const btn=(id,s,i='',cls='')=>`<button type="button" data-act="${id}" class="${cls}">${i?icon(i):''}${s}</button>`;
const money=v=>'₹'+(v/100).toLocaleString('en-IN',{minimumFractionDigits:v%100?2:0,maximumFractionDigits:2});
const sum=a=>a.reduce((n,r)=>n+r.value,0);
const title=k=>({all:t('All sales','அனைத்தும்'),review:t('Review','சரிபார்'),missing:t('Missing','காணவில்லை'),matched:t('Matched','பொருந்தியது'),extra:t('Unpaired UPI','தனி வரவுகள்')})[k];
const badge=k=>`<span class="badge ${k}">${icon(k==='matched'?'check':k==='review'?'clock':'alert')}${title(k)}</span>`;
function why(s){
  return ({
    reference:t('Unique reference and amount agree.','தொகையும் தனிப்பட்ட குறிப்பு எண்ணும் பொருந்துகின்றன.'),
    time:t('Only one possible pair in both directions within five minutes. Verify the receipt.','ஐந்து நிமிடங்களுக்குள் இருபுறமும் ஒரே பொருத்தம். ரசீதைச் சரிபார்க்கவும்.'),
    manual:t('You paired this payment manually.','நீங்கள் இந்த வரவை இணைத்தீர்கள்.'),
    duplicate:t('Repeated reference. Correct the source files and import again.','குறிப்பு எண் மீண்டும் வருகிறது. கோப்பைத் திருத்தி மீண்டும் சேர்க்கவும்.'),
    conflict:t('The reference matches but the amounts differ. Check the source records.','குறிப்பு எண் பொருந்துகிறது. தொகை வேறுபடுகிறது.'),
    absent:t('No payment has this reference. Compare the receipt with the payment record.','இந்தக் குறிப்பு எண்ணுக்கு வரவு இல்லை. ரசீதைச் சரிபார்க்கவும்.'),
    held:t('You set this sale aside for a separate check.','இந்த விற்பனையைத் தனியே சரிபார்க்க வைத்துள்ளீர்கள்.'),
    ambiguous:t('More than one pairing is possible. Check the receipt before choosing.','பல பொருத்தங்கள் உள்ளன. ரசீதைச் சரிபார்த்து தேர்வு செய்யவும்.'),
    missing:t('No unique payment within five minutes. Check the original records.','ஐந்து நிமிடங்களில் வரவு இல்லை. பதிவுகளைச் சரிபார்க்கவும்.'),
    pending:t('This credit may belong to a sale under review.','சரிபார்க்கும் விற்பனைக்கு இந்த வரவு பொருந்தலாம்.'),
    unused:t('This credit is still unpaired. Check its reference against the sales log.','இந்த வரவு இணைக்கப்படவில்லை. குறிப்பு எண்ணைச் சரிபார்க்கவும்.')
  })[s.reason];
}
function paint(){
 document.documentElement.lang=ta?'ta':'en';
 result=P.reconcile(sales,credits,historyLog);
 let n=result.rows.filter(x=>x.credit).length,total=sales.length,percent=+(100*n/total).toFixed(1);
 let open=total-n,unresolved=sum(result.rows.filter(s=>!s.credit));
 $('nav').innerHTML=btn('help',t('How it works','வழிகாட்டி'),'help','bare')+btn('ask',t('Ask PairSlip','கேளுங்கள்'),'ask','ask')+btn('language',t('தமிழ்','English'),'globe','lang');
 let lines=Array.from({length:37},(_,i)=>`<path d="M ${i*6-80} 196 Q 130 ${i*5+5} 294 ${152-i*3} T 562 ${45-i*4}"/>`).join('');
 const stat=(label,amt,info)=>`<div class="stat"><div>${label}</div><strong>${money(amt)}</strong><small>${info}</small></div>`;
 $('app').innerHTML=`<section class="intro"><div><h1>${t('Daily reconciliation','தினசரி கணக்கு')}</h1>
 <div class="sub">${icon('shop')}${demo?t('Kaveri Stores','காவேரி ஸ்டோர்ஸ்')+' <span class="demo">'+t('Sample data','மாதிரி')+'</span>':t('Imported day','சேர்த்த கணக்கு')}</div></div>
 <div class="actions">${btn('export',t('Export report','அறிக்கை'),'save')}${btn('import',t('Import CSV','CSV சேர்க்க'),'plus','primary')}</div></section>
 <section class="summary"><svg class="waves" viewBox="0 0 510 180" fill="none" stroke="#5de2b2" stroke-width=".9" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
 <div class="rate"><div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" stroke="#ffffff24"/><circle cx="50" cy="50" r="44" stroke="#79f5bf" pathLength="100" stroke-dasharray="${100*n/total} 100"/></svg><b>${percent}%</b></div>
 <div><div>${t('Sales matched','பொருந்தியவை')}</div><strong>${n} <span>/ ${total}</span></strong></div></div>
 ${stat(t('Total sales','விற்பனை'),sum(sales),total+t(' receipts',' ரசீதுகள்'))}
 ${stat(t('UPI received','UPI வரவு'),sum(credits),credits.length+t(' payments',' வரவுகள்'))}
 ${stat(t('Open sales','தீராதவை'),unresolved,open+t(' to check',' மீதம்'))}</section>
 <div id="challenge" aria-live="polite"></div>
 <div class="grid"><section class="panel ledger"><div class="pad"><div class="flex"><h2>${t('Transactions','பரிவர்த்தனைகள்')}</h2><label class="search">${icon('search')}<input type="search" aria-label="Search" placeholder="${t('Search ID or amount','தேடுக')}" id="find"></label></div><div id="tabs"></div></div><div id="table"></div></section><aside id="review" class="panel"></aside></div>`;
 if(typeof renderChallenge==='function')renderChallenge();
 $('find').value=query;$('find').oninput=e=>{query=e.target.value;page=0;list()};
 $('foot').innerHTML=`<div>${icon('lock')} ${t('Files stay in this tab. Export before reloading.','கோப்புகள் இந்தப் பக்கத்தில் மட்டுமே இருக்கும். புதுப்பிப்பதற்கு முன் பதிவிறக்கவும்.')}</div><a href="https://github.com/Nagaraj1399/pairslip" target="_blank" rel="noopener noreferrer">${icon('code')} GitHub</a>`;
 list();
}
let visible=[],options=[];
function list(){
 const rows=result.rows.slice().sort((a,b)=>['review','missing','matched'].indexOf(a.status)-['review','missing','matched'].indexOf(b.status));
 const by=k=>k==='all'?rows:k==='extra'?result.extra:rows.filter(r=>r.status===k);
 $('tabs').innerHTML=['all','review','missing','matched','extra'].map(k=>`<button data-tab="${k}" aria-pressed="${view===k}">${title(k)} <span>${by(k).length}</span></button>`).join('');
 let q=query.trim().toLowerCase().replace(/[₹,]/g,'');
 const filtered=by(view).filter(r=>[r.id,r.ref,r.time,r.credit?.id,r.credit?.ref,r.value/100].join(' ').toLowerCase().includes(q));
 page=Math.min(page,Math.max(0,Math.ceil(filtered.length/10)-1));
 visible=filtered.slice(page*10,page*10+10);
 if(!visible.some(x=>x.id===selected)){selected=visible[0]?.id;chosen=''}
 $('table').innerHTML=`<div class="row head"><span>${view==='extra'?'UPI':t('Sale ID','ரசீது')}</span><span>${t('Time','நேரம்')}</span><span>${t('Amount','தொகை')}</span><span>${t('Status','நிலை')}</span></div>`+visible.map((s,i)=>`<button data-row="${i}" aria-pressed="${selected===s.id}" class="row"><span>${icon(view==='extra'?'bank':'file')}${s.id}</span><span>${s.time||'—'}</span><strong>${money(s.value)}</strong>${badge(s.status)}</button>`).join('')+(visible.length?'':`<p class="empty">${t('No entries in this view.','பதிவுகள் இல்லை.')}</p>`)+`<div class="pages">${page?btn('previous',t('Previous','முந்தைய')):''}${filtered.length?page*10+1:0}–${page*10+visible.length} / ${filtered.length}${page*10+10<filtered.length?btn('next',t('Next','அடுத்து')):''}</div>`;
 inspect();
}
function inspect(){
 let s=visible.find(r=>r.id===selected);
 const undo=historyLog.length?btn('undo',t('Undo','திரும்பு'),'','bare'):'';
 let html=`<div class="flex"><h2>${icon('review')}${t('Match details','பொருத்த விவரம்')}</h2>${undo}</div>`;
 if(s){
 const extra=s.status==='extra';
 options=extra||s.credit?[]:result.options(s).sort((a,b)=>Math.abs(a.minutes-s.minutes)-Math.abs(b.minutes-s.minutes));
 const slip=r=>`<div class="slip"><div><b>${r.id}</b><strong>${money(r.value)}</strong></div><div>${r.time||'—'} · ${r.ref||t('No reference','எண் இல்லை')}</div></div>`;
 html+=slip(s)+`<p>${why(s)}</p>`;
 if(s.credit)html+=`<h3>${t('Linked payment','இணைத்த வரவு')}</h3>`+slip(s.credit)+(s.reason==='time'?btn('hold',t('Move to review','மீண்டும் சரிபார்')):'');
 if(options.length){
 html+=`<h3>${t('Possible payments','சாத்தியமான வரவுகள்')} (${options.length})</h3><div class="options">`+options.map((c,i)=>`<label class="opt"><input type="radio" name="credit" value="${i}" ${chosen===c.id?'checked':''}><span><b>${c.id}</b><small>${c.time||'—'} · ${c.ref||'—'}</small></span><b>${money(c.value)}</b></label>`).join('')+`</div><button class="primary wide" data-act="pair" ${chosen?'':'disabled'}>${icon('tick')}${t('Confirm match','உறுதி செய்')}</button>`;
 }else if(s.reason==='conflict'){
 const other=(extra?result.rows:result.extra).find(x=>x.ref===s.ref);
 if(other)html+='<h3>'+t('Same reference · check amounts','அதே எண் · தொகையைப் பார்க்கவும்')+'</h3>'+slip(other);
 }else if(!s.credit){
 let others=(extra?result.rows.filter(r=>!r.credit):result.extra).filter(x=>x.value===s.value);
 if(others.length)html+=`<h3>${t('Same amount · check references','அதே தொகை · எண்களை சரிபார்க்கவும்')}</h3><div class="options">`+others.map(slip).join('')+'</div>';
 }
 }else html+=`<p>${t('Select a transaction to see the evidence.','பதிவைத் தேர்வு செய்யவும்.')}</p>`;
 $('review').innerHTML=html;
}

function show(title,body){
 modal.innerHTML=`<div class="flex"><h2 id="modtitle">${title}</h2><button class="bare" data-act="close" aria-label="Close">${icon('close')}</button></div>${body}`;
 modal.showModal();
}
function download(name,body){
 let a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\uFEFF',body],{type:'text/csv;charset=utf-8'}));a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
let inputs=[],timer;
function message(text){
 $('toast').textContent=text;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3500);
}
function reset(sample,lists){
 challengeStart=null;challengeTime=null;
 [sales,credits]=lists;demo=sample;historyLog=[];page=0;selected=query=chosen='';view='all';modal.close();modal.innerHTML='';inputs=[];paint();window.scrollTo(0,0);
}
function openImport(){
 inputs=[];
 show(t('Import a day','ஒரு நாளின் கணக்கு'),`<p>${t('Choose one day of UPI sales and successful incoming payments in rupees. Exclude refunds, failed payments and cash.','ஒரே நாளின் UPI விற்பனையையும் வெற்றிகரமான வரவுகளையும் மட்டும் சேர்க்கவும். ரொக்கம், திருப்பிய தொகை, தோல்வியுற்ற வரவுகளை நீக்கவும்.')}</p>
 <p>${t('Use the templates or map your own columns. Include HH:MM (24h) or a reference on each row. Up to 2,000 rows and 500 KB per file.','மாதிரி கோப்பைப் பயன்படுத்தவும் அல்லது பத்திகளைத் தேர்ந்தெடுக்கவும். நேரம் அல்லது குறிப்பு எண் தேவை. ஒரு கோப்புக்கு 2,000 வரிகள், 500 KB வரை.')}</p>
 ${[t('Sales','விற்பனை'),t('UPI payments','UPI வரவு')].map((label,i)=>`<section class="upload"><div class="flex"><label for="file${i}">${label}</label>${btn('template'+i,t('Sample CSV','மாதிரி CSV'),'file','bare')}</div><input type="file" id="file${i}" data-file="${i}" accept=".csv,text/csv"><div id="map${i}"></div></section>`).join('')}
 <details><summary>${t('Using Zoho Books or another export?','Zoho Books கோப்பைப் பயன்படுத்துகிறீர்களா?')}</summary><p>${t('Export a single day of received UPI payments as CSV. Use a unique payment number as ID and the shared UPI transaction number as ref. Leave time unmapped if unavailable. Check the column choices. No account connection is needed.','ஒரு நாளின் UPI பதிவுகளை CSV ஆக எடுக்கவும். தனிப்பட்ட பதிவெண்ணை ID ஆகவும் UPI எண்ணை ref ஆகவும் தேர்வு செய்யவும். நேரம் இல்லையெனில் அதை விடவும்.')}</p></details>
 <p role="alert" id="error"></p><p>${t('Importing replaces this session. Save your report first.','சேர்த்தால் தற்போதைய பதிவுகள் மாறும். முதலில் அறிக்கையை சேமிக்கவும்.')}</p><div class="flex">${btn('sample',t('Reset to sample','மாதிரிக்கு மாறு'))}${btn('load',t('Compare files','ஒப்பிடு'),'tick','primary')}</div>`);
}
async function fileChange(el){
 const i=el.dataset.file, file=el.files[0],target=$('map'+i);
 inputs[i]=null;target.replaceChildren();$('error').textContent='';
 if(!file)return;
 try{
 if(file.size>500000)throw Error('Maximum 500 KB per file.');
 const raw=await file.text();if(el.files[0]!==file||!el.isConnected)return;
 const [headers,...rows]=P.csv(raw);
 if(!rows.length||rows.length>2000||headers.length>100)throw Error('Use a header and 1–2,000 data rows, up to 100 columns.');
 let guesses={id:/^(id|payment number|payment#|payment id|order id|invoice number|transaction id|sale id|invoice#)$/i,time:/^(time|payment time|transaction time)$/i,amount:/^(amount|amount received|credit|total|amount \(inr\))$/i,ref:/^(ref|reference|reference number|utr|rrn|upi ref|reference#)$/i};
 target.className='mapping';
 for(const [key,re] of Object.entries(guesses)){
   let label=document.createElement('label'),select=document.createElement('select');label.textContent=key;select.name=key;
   select.add(new Option('—','-1'));headers.forEach((name,index)=>select.add(new Option(name.slice(0,70),String(index))));
   select.value=String(headers.findIndex(x=>re.test(x)));label.append(select);target.append(label);
 }
 inputs[i]=raw;
 }catch(e){target.textContent=e.message}
}
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.name==='credit'){chosen=options[+el.value].id;document.querySelector('[data-act="pair"]').disabled=false}
 if(el.dataset.file!=null)fileChange(el);
});
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 const {act,tab,row}=button.dataset;
 if(tab){view=tab;selected=chosen=query='';$('find').value='';page=0;list();return}
 if(row!=null){selected=visible[+row].id;chosen='';list();if(demo&&challengeStart!==null)checkChallenge(visible[+row]);if(innerWidth<900&&!modal.open)$('review').scrollIntoView({block:'start'});return}
 switch(act){
 case 'language':ta=!ta;paint();break;
 case 'next':case 'previous':page+=act==='next'?1:-1;list();$('tabs').scrollIntoView({block:'nearest'});break;
 case 'close':modal.close();break;
 case 'help':show(t('How PairSlip works','PairSlip வழிகாட்டி'),`<p>${t('Try the sample. Both totals are ₹8,450. Select KS-048 and compare R1008 with R1999. An equal amount can hide a different payment.','மாதிரியில் இரண்டு மொத்தமும் ₹8,450. KS-048 பதிவில் R1008 மற்றும் R1999 எண்களை ஒப்பிடவும். ஒரே தொகைக்கும் வேறு எண்கள் இருக்கலாம்.')}</p>
 <h3>${t('Check each link','ஒவ்வொரு இணைப்பையும் சரிபார்க்கவும்')}</h3>
 <p>${t('First we pair unique references with equal amounts. For sales without a reference we suggest a pair only when each side has exactly one candidate within five minutes at the same amount. You can move a time match back to review.','தனித்துவமான குறிப்பு எண்ணும் தொகையும் பொருந்த வேண்டும். குறிப்பு எண் இல்லாத விற்பனைக்கு ஐந்து நிமிடங்களில் அதே தொகையில் இருபுறமும் ஒரே வாய்ப்பு இருந்தால் இணைப்போம். நேரப் பொருத்தத்தை மீண்டும் சரிபார்க்கலாம்.')}</p>
 <p>${t('Check the receipt before confirming. A decision can resolve another sale. Undo reverses the last decision. Unpaired UPI includes payments still under review.','உறுதி செய்வதற்கு முன் ரசீதைப் பார்க்கவும். அதனால் மற்றொரு விற்பனையும் இணையலாம். கடைசி முடிவைத் திரும்பப் பெறலாம். தனி வரவுகளில் சரிபார்க்க வேண்டியவையும் அடங்கும்.')}</p>
 <p>${t('This tool compares records only. It cannot verify bank settlement. Files stay in memory until you reload. The CSV includes IDs and references. Keep it private.','இது பதிவுகளை மட்டுமே ஒப்பிடும். வங்கி வரவை உறுதி செய்யாது. பக்கத்தை புதுப்பித்தால் தரவு மறையும். அறிக்கையைப் பாதுகாப்பாக வைக்கவும்.')}</p>`);break;
 case 'import':openImport();break;
 case 'template0':case 'template1':download(act.endsWith('0')?'sales.csv':'payments.csv',P.sample[+act.at(-1)]);break;
 case 'sample':reset(true,P.sample.map(P.parse));break;
 case 'load':try{
  const lists=[0,1].map(i=>{
    if(!inputs[i])throw Error(t('Select both CSV files.','இரண்டு CSV கோப்புகளையும் தேர்வு செய்யவும்.'));
    const map=Object.fromEntries([...$('map'+i).querySelectorAll('select')].map(s=>[s.name,+s.value]));
    if(map.id<0||map.amount<0)throw Error('Map ID and amount in each file.');
    try{return P.mapped(inputs[i],map)}catch(e){throw Error((i?'UPI · ':'Sales · ')+e.message)}
  });
  if(inputs[0]===inputs[1])throw Error('Select two different files.');
  reset(false,lists);
 }catch(e){$('error').textContent=e.message}break;
 case 'export':download('pairslip-'+(demo?'sample':'report')+'.csv',P.report(result));break;
 case 'pair':case 'hold':case 'undo':{
  let previous=result.rows.filter(x=>x.credit).length;
  if(act==='undo'){selected=historyLog.pop().sale}
  else historyLog.push({sale:selected,credit:act==='hold'?null:chosen});
  chosen='';view='all';page=0;query='';paint();
  const delta=result.rows.filter(x=>x.credit).length-previous;
  message(act==='undo'?t('Decision undone','முடிவு ரத்து செய்யப்பட்டது'):act==='hold'?t('Moved to review','சரிபார்ப்புக்கு மாற்றப்பட்டது'):t(delta+' additional sale(s) matched',delta+' விற்பனைகள் இணைந்தன'));
  if(innerWidth<900)window.scrollTo(0,0);break;
 }
 }
});
paint();
