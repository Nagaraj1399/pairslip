/* Offline question routing. Synthetic examples only. Decisions stay in engine.js. */
(function (root) {
'use strict';
const examples = {
  day: [
    'show the daily summary','do the totals match','can I close today','does the till balance',
    'how much remains open','why do totals agree','what is the difference in total amounts',
    'how many receipts are pending','summary of the day','total open amount','what is left to review','what needs checking today',
    'what is still unmatched','which sales need review','daily totals','how much is missing today',
    'மொத்தம் சரியா','இன்று கணக்கை முடிக்கலாமா','மீதம் எவ்வளவு','எத்தனை ரசீதுகள் மீதம்',
    'இன்றைய கணக்கு','மொத்தம் ஏன் சமம்','எவ்வளவு வரவு','எந்த விற்பனைகள் நிலுவையில் உள்ளன',
    'motham evlo','total correct ah','evlo balance','ethana pending','kanakku mudikalaama'
  ],
  explain: [
    'why is this missing','explain this sale','why was this matched','why are these different',
    'why does it need review','why no match','what is wrong','why is this open','reference mismatch',
    'explain the mismatch','why are there two payments','check this receipt','check my payment',
    'show matching evidence','why is this payment unpaired','why','why is it ambiguous',
    'ஏன் பொருந்தவில்லை','ஏன் இந்த ரசீது','காரணம் என்ன','ஏன் இரண்டு வரவுகள்','பொருத்தம் எப்படி',
    'ஏன் காணவில்லை','விளக்கம்','ஏன்','பணம் வரவில்லையா','இந்த வரவை சரிபார்',
    'yen match aagala','yen missing','enna problem','ethuku review','edhuku match agala','yen'
  ],
  next: [
    'what should I do next','how to fix this','what should I verify','what do I check next',
    'what should I check','how do I resolve it','how can I correct a mismatch','which one should I choose',
    'can I confirm this','how do I check the receipt','next step','what should I do',
    'அடுத்து என்ன செய்ய வேண்டும்','எப்படி சரிபார்ப்பது','எதை தேர்வு செய்வது','எப்படி சரி செய்வது',
    'அடுத்து என்ன','என்ன செய்வது','enna panrathu','aduthu enna','epdi sari panrathu'
  ],
  undo: [
    'undo the last decision','how do I undo','reverse a match','unmatch this pair',
    'how can I undo a mistake','wrong selection','தவறாக இணைத்தேன்','திரும்பப் பெறுவது எப்படி',
    'undo எப்படி','தவறான பொருத்தம்','undo epdi','thappa select panniten'
  ]
};
function clean(q){
  return q.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
}
function features(q){
  const out=new Set();
  for(const word of clean(q).split(' ').filter(Boolean)){
    out.add('='+word);
    const token=' '+word+' ';
    for(let i=0;i+2<token.length;i++)out.add(token.slice(i,i+3));
  }
  return out;
}
const corpus=[],df=new Map();
for(const [label,phrases] of Object.entries(examples))for(const phrase of phrases){
  const v=features(phrase);
  for(const f of v)df.set(f,(df.get(f)||0)+1);
  corpus.push({label,v});
}
function weight(f){return (1+Math.log((1+corpus.length)/(1+(df.get(f)||0))))**2}
function norm(v){let n=0;for(const f of v)n+=weight(f);return Math.sqrt(n)}
for(const item of corpus)item.n=norm(item.v);
function classify(text){
  const v=features(text),n=norm(v);
  if(!n)return 'unknown';
  let best=.45,answer='unknown';
  for(const item of corpus){
    let dot=0;
    for(const f of item.v)if(v.has(f))dot+=weight(f);
    const sim=dot/(n*item.n);
    if(sim>best){best=sim;answer=item.label}
  }
  return answer;
}
const money=v=>'₹'+(v/100).toLocaleString('en-IN',{minimumFractionDigits:v%100?2:0,maximumFractionDigits:2});
const sum=rows=>rows.reduce((a,r)=>a+r.value,0);
function ask(text, result, focused, tamil=false){
  const t=(en,ta)=>tamil?ta:en;
  const open=result.rows.filter(r=>!r.credit);
  const all=[...result.rows,...result.extra];
  const q=text.trim().slice(0,160);
  const tokens=q.toUpperCase().split(/[\s?!,;:]+/u);
  const ids=all.filter(r=>[r.id,r.ref,r.credit?.id,r.credit?.ref].some(v=>v&&(v.toUpperCase()===q.toUpperCase()||(!/^\d+$/.test(v)&&tokens.includes(v.toUpperCase())))));
  const amount=q.replace(/,/g,'').match(/(?:^|[₹\s])(\d+(?:\.\d{1,2})?)(?=\s|[?!]|$)/u);
  const hasTarget=ids.length||amount;
  const candidates=ids.length?ids:amount?result.rows.filter(r=>r.value===Math.round(Number(amount[1])*100)):[];
  const line=(msg,items=[])=>({text:msg,items:items.slice(0,6)});
  const unknown=t('Ask about an amount, receipt ID, the day’s totals or the next check.','தொகை, ரசீது எண், மொத்தம் அல்லது அடுத்த படி பற்றிக் கேளுங்கள்.');
  if(!ids.length&&/[\p{L}]+[-_#]?\d+/u.test(q))return line(t('I could not find that ID in this day.','இந்த எண்ணுக்கு இன்றைய பதிவில் பொருத்தம் இல்லை.'));
  if(hasTarget&&!candidates.length)return line(t('No sale has that amount. Check the Unpaired UPI tab for credits.','அந்தத் தொகைக்கு விற்பனை இல்லை. தனி வரவுகளைப் பார்க்கவும்.'));
  const cleaned=ids.length?q.split(/\s+/u).filter(x=>!/\d/.test(x)).join(' '):q.replace(/[₹\d,.]/g,' ');
  let intent=classify(cleaned);
  if(hasTarget&&intent==='unknown'&&!clean(cleaned))intent='explain';
  if(intent==='unknown')return line(unknown);
  if(intent==='undo')return line(t('Use Undo in Match details to reverse the most recent manual decision. For an automatic time match, choose Move to review.','கடைசி முடிவை மாற்ற, பொருத்த விவரத்தில் திரும்பு என்பதை அழுத்தவும். நேரப் பொருத்தத்திற்கு மீண்டும் சரிபார் என்பதைத் தேர்வு செய்யவும்.'));
  if(intent==='day'&&!hasTarget){
    const total=sum(result.rows),paid=total-sum(open)+sum(result.extra);
    return line(t(
      `Sales total ${money(total)}. UPI credits total ${money(paid)}. ${open.length} sales worth ${money(sum(open))} still need checking. ${result.extra.length} unpaired payments may cover some of them. Open sales alone do not establish a loss.`,
      `விற்பனை ${money(total)}. UPI வரவு ${money(paid)}. ${money(sum(open))} மதிப்புள்ள ${open.length} விற்பனைகளைச் சரிபார்க்க வேண்டும். ${result.extra.length} தனி வரவுகள் உள்ளன. இந்தத் தொகையை இழப்பு எனக் கருத வேண்டாம்.`),open);
  }
  if(candidates.length>1)return line(t(`${candidates.length} records fit. Pick a receipt below or enter its ID to distinguish them.`,`${candidates.length} பதிவுகள் உள்ளன. ஒரு ரசீதைத் தேர்வு செய்யவும் அல்லது அதன் எண்ணை உள்ளிடவும்.`),candidates);
  const r=candidates[0]||focused;
  if(!r)return line(unknown);
  const prefix=r.id+' · '+money(r.value)+'\n';
  const extra=r.status==='extra';
  const opposite=extra?open:result.extra;
  const same=opposite.filter(c=>r.value===c.value);
  const ref=r.ref&&opposite.find(c=>c.ref===r.ref);
  const labels=arr=>arr.slice(0,3).map(c=>c.id+(c.ref?' ('+c.ref+')':'')).join(', ')+(arr.length>3?' …':'');
  const detail=msg=>line(prefix+msg,[r]);
  if(r.reason==='duplicate')return detail(t(`Reference ${r.ref} repeats. Check both source files for duplicate rows before importing again.`,`${r.ref} மீண்டும் வருகிறது. இரண்டு கோப்புகளிலும் நகல் பதிவுகளைத் தேடி, சரிசெய்து மீண்டும் சேர்க்கவும்.`));
  if(r.reason==='conflict'&&ref)return detail(t(`${ref.id} has the same reference ${r.ref} but shows ${money(ref.value)}. Check the ${money(Math.abs(ref.value-r.value))} difference in the source files.`,`${ref.id} பதிவில் அதே எண் ${r.ref} உள்ளது. தொகை ${money(ref.value)}. ${money(Math.abs(ref.value-r.value))} வேறுபாட்டைச் சரிபார்க்கவும்.`));
  if(r.credit){
    const c=r.credit;
    const reason=r.reason==='time'?t(`Only one pair fits both ways within five minutes (${Math.abs(c.minutes-r.minutes)} min apart). Verify the receipt.`,`ஐந்து நிமிடங்களுக்குள் இருபுறமும் ஒரே பொருத்தம். இடைவெளி ${Math.abs(c.minutes-r.minutes)} நிமிடம். ரசீதைச் சரிபார்க்கவும்.`):r.reason==='reference'?t('The amount and unique reference agree.','தொகையும் குறிப்பு எண்ணும் பொருந்துகின்றன.'):t('You confirmed this pair.','இந்த இணைப்பை நீங்கள் உறுதி செய்தீர்கள்.');
    return detail(labels([c])+'. '+reason);
  }
  if(extra)return detail(t(`No sale is linked to this credit. ${same.length?'Open sales at this amount include '+labels(same)+'. ':''}Compare the payment reference against the receipt.`,`இந்த வரவு இணைக்கப்படவில்லை. ${same.length?'அதே தொகையில் உள்ள ரசீதுகள் '+labels(same)+'. ':''}ரசீதின் குறிப்பு எண்ணை ஒப்பிடவும்.`));
  if(r.reason==='absent')return detail(t(
    `The sale expects ${r.ref}. No credit has that reference. ${same.length?'Same amount, different or missing reference: '+labels(same)+'. ':''}Check the original receipt and provider record. Keep this sale open until verified.`,
    `ரசீது எண் ${r.ref} கொண்ட வரவு இல்லை. ${same.length?'அதே தொகைக்கான வேறு பதிவு '+labels(same)+'. ':''}அசல் ரசீதையும் வரவையும் ஒப்பிடவும். உறுதி செய்யும் வரை இணைக்க வேண்டாம்.`));
  const choices=result.options(r);
  const nearby=choices.filter(c=>Math.abs(c.minutes-r.minutes)<=5);
  if(!choices.length)return detail(t('No available payment fits this amount. Check that the export includes all successful credits for the same day.','இந்தத் தொகைக்கு வரவு கிடைக்கவில்லை. அதே நாளின் வெற்றிகரமான வரவுகளைச் சரிபார்க்கவும்.'));
  const pool=nearby.length?nearby:choices;
  const peers=open.filter(x=>x!==r&&!x.ref&&x.value===r.value&&pool.some(c=>Math.abs(x.minutes-c.minutes)<=5));
  const prompt=t('Check the receipt reference before choosing.','தேர்வு செய்யும் முன் ரசீதின் குறிப்பு எண்ணைச் சரிபார்க்கவும்.');
  return detail((intent==='next'?prompt+' ':'')+t(
    `${nearby.length?nearby.length+' within five minutes':'No credit within five minutes. Other same-amount records'}: ${labels(pool)}. ${peers.length?'Also possible for '+labels(peers)+'. ':''}Time alone cannot identify the payer.`,
    `${nearby.length?'ஐந்து நிமிடங்களுக்குள் '+nearby.length+' வரவுகள்':'ஐந்து நிமிடங்களுக்குள் வரவு இல்லை. அதே தொகையில் மற்ற வரவுகள்'}: ${labels(pool)}. ${peers.length?labels(peers)+' பதிவுக்கும் வாய்ப்பு உள்ளது. ':''}நேரத்தை மட்டும் வைத்து முடிவு செய்ய முடியாது.`)+(intent==='next'?'':' '+prompt));
}
const api={classify,ask};
if(typeof module!=='undefined')module.exports=api;else root.PairSlipHelp=api;
})(globalThis);
