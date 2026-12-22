'use strict';
let challengeStart=null,challengeTime=null;
function renderChallenge(){
  if(!demo){$('challenge').hidden=true;return}
  $('challenge').hidden=false;
  const ongoing=challengeStart!==null;
  const text=ongoing?t('Select the sale where the amount agrees but the reference differs.','தொகை ஒன்றாகவும் குறிப்பு எண் வேறாகவும் உள்ள விற்பனையைத் தேர்வு செய்யவும்.'):
     challengeTime!==null?t(`You found the mismatch in ${challengeTime}s.`,`${challengeTime} விநாடிகளில் வேறுபாட்டைக் கண்டீர்கள்.`):
     t('Both totals agree. Can you spot the wrong reference?','மொத்தம் சரி. குறிப்பு எண் வேறுபடும் ரசீது எது?');
  $('challenge').innerHTML=`<div>${icon(ongoing?'clock':'search')}<span>${text}</span></div>`+
    (ongoing?btn('stop',t('Stop','நிறுத்து'),'','bare'):btn('begin',challengeTime!==null?t('Try again','மீண்டும்'):t('Start challenge','தொடங்கு'),'','bare'));
}
function checkChallenge(row){
  if(row.status==='extra'||row.reason!=='absent'||!result.extra.some(p=>p.value===row.value&&p.ref!==row.ref)){
    message(t('Find a sale with a missing reference match.','குறிப்பு எண் பொருந்தாத ரசீதைத் தேடவும்.'));
    return;
  }
  challengeTime=((performance.now()-challengeStart)/1000).toFixed(1);
  challengeStart=null;renderChallenge();
  const other=result.extra.find(p=>p.value===row.value&&p.ref!==row.ref);
  const issue=new URL('https://github.com/Nagaraj1399/pairslip/issues/new');
  issue.searchParams.set('title','PairSlip sample day feedback');
  issue.searchParams.set('body',`I tried the sample in ${ta?'Tamil':'English'} and found the mismatch in ${challengeTime} seconds.\n\nWhat helped me spot it\n\nOne thing I would change\n\nPlease use made-up examples only. This feedback will be public.`);
  show(t('You found the mismatch','வேறுபாட்டைக் கண்டீர்கள்'),`<div class="proof">${row.id} · ${money(row.value)}<strong>${row.ref} ≠ ${other.ref}</strong>${other.id} · ${other.time}</div>
  <p>${t(`You found it in ${challengeTime} seconds. The payment arrived one minute later with a different reference. Keep the sale open until you can verify it.`,`${challengeTime} விநாடிகளில் கண்டுபிடித்தீர்கள். ஒரு நிமிடம் கழித்து வந்த வரவின் குறிப்பு எண் வேறு. சரிபார்க்கும் வரை இணைக்க வேண்டாம்.`)}</p>
  <p>${t('Optional feedback opens a public GitHub draft with your time and language. Use made-up examples only.','கருத்து தெரிவிக்க விரும்பினால் உங்கள் நேரம், மொழியுடன் GitHub வரைவு திறக்கும். பொதுவில் பகிர கற்பனைத் தரவை மட்டும் பயன்படுத்தவும்.')}</p>
  <div class="flex">${btn('close',t('Back to sales','திரும்பு'))}<a class="primary" target="_blank" rel="noopener noreferrer" id="feedback">${t('Give feedback','கருத்து தெரிவி')}</a></div>`);
  $('feedback').href=issue.href;
}
function openAsk(){
  const focused=visible.find(r=>r.id===selected);
  const prompts=[t('Do the totals match?','மொத்தம் சரியா?'),t('What should I check?','அடுத்து என்ன?'),t('How do I undo?','தவறாக இணைத்தேன்')];
  const initial=focused?t('Why is this receipt here?','காரணம் என்ன?'):prompts[0];
  show(t('Ask PairSlip','PairSlip உதவி'),`<p>${t('Ask about this receipt, an amount or the whole day.','இந்த ரசீது, தொகை அல்லது மொத்தக் கணக்கு பற்றிக் கேட்கலாம்.')}</p>
  <div class="question"><input id="question" type="text" maxlength="160" autocomplete="off" spellcheck="false" aria-label="${t('Receipt question','கேள்வி')}" placeholder="${t('Receipt ID or question','ரசீது எண் அல்லது கேள்வி')}">${btn('answer',t('Ask','கேள்'),'','primary')}</div>
  <div class="prompts">${prompts.map((p,i)=>btn('prompt'+i,p)).join('')}</div>
  <section class="answer" aria-live="polite"><div id="response"></div><div id="evidence"></div></section>
  <div class="local">${icon('lock')}${t('An on-device classifier selects the question type. Answers use only your records and matching rules.','கேள்வியின் வகையை இந்தச் சாதனமே கண்டறியும். பதிவுகள் மற்றும் பொருத்த விதிகளின் அடிப்படையில் பதில் தரப்படும்.')}</div>`);
  const field=$('question');
  const ask=()=>{
    const reply=PairSlipHelp.ask(field.value,result,focused,ta);
    $('response').textContent=reply.text;
    $('evidence').replaceChildren();
    for(const item of reply.items){
      const link=document.createElement('button');
      link.textContent=item.id+' · '+money(item.value);
      link.onclick=()=>{
        modal.close();view=item.status==='extra'?'extra':'all';query=item.id;selected=item.id;chosen='';page=0;
        $('find').value=query;list();
        $('review').scrollIntoView({block:'nearest'});
      };
      $('evidence').append(link);
    }
  };
  modal.querySelector('[data-act="answer"]').onclick=ask;
  prompts.forEach((p,i)=>modal.querySelector('[data-act="prompt'+i+'"]').onclick=()=>{field.value=p;ask()});
  field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)ask()});
  field.value=initial;ask();field.focus();field.select();
}
document.addEventListener('click',e=>{
 const act=e.target.closest('button')?.dataset.act;
 if(act==='ask')openAsk();
 if(act==='stop'){challengeStart=null;renderChallenge()}
 if(act==='begin'&&demo){
   view='all';selected=chosen=query='';page=0;$('find').value='';list();
   challengeStart=performance.now();challengeTime=null;renderChallenge();
   $('challenge').scrollIntoView({block:'nearest'});
 }
});
renderChallenge();
