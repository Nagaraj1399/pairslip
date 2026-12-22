// Monetary amounts are integer paise throughout. No network or storage.
(function(root) {
'use strict';
function csv(input) {
  if (typeof input !== 'string' || input.length > 500000) throw Error('Use a CSV under 500 KB.');
  let rows=[], row=[], field='', quoted=false, closed=false;
  const s=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  for(let i=0;i<=s.length;i++){
    const c=s[i]??'\n';
    if(quoted){
      if(c!=='"') field+=c;
      else if(s[i+1]==='"'){ field+='"'; i++; }
      else {quoted=false;closed=true;}
    } else if(c===','||c==='\n'){
      row.push(field.trim());field='';closed=false;
      if(c==='\n'){
        if(row.length>1||row[0]) rows.push(row);
        row=[];
      }
    } else if(c==='"'&&!field&&!closed) quoted=true;
    else if(closed||c==='"') throw Error('Invalid CSV quotes.');
    else field+=c;
  }
  if(quoted) throw Error('Unclosed CSV quote.');
  return rows;
}
function parse(input){
  const [head,...rows]=csv(input);
  const cols=(head||[]).map(x=>x.toLowerCase());
  if(!['id','time','amount'].every(x=>cols.includes(x))||new Set(cols).size!==cols.length ||
    cols.some(x=>!['id','time','amount','ref'].includes(x))) throw Error('Use the header id,time,amount,ref. The ref column is optional.');
  if(!rows.length||rows.length>2000) throw Error('Include 1 to 2,000 rows for one day.');
  let ids=new Set();
  return rows.map((row,i)=>{
    const fail=msg=>{throw Error('Row '+(i+2)+' · '+msg)};
    if(row.length!==cols.length) fail('Check column count.');
    let get=k=>row[cols.indexOf(k)]||'';
    const id=get('id'),time=get('time'),ref=get('ref').toUpperCase(),amount=get('amount').replace(/^₹\s*/,'');
    const valid=/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _./#-]{0,47}$/u;
    if(!valid.test(id)||ref&&!valid.test(ref)) fail('Use IDs and references starting with a letter or digit, up to 48 characters.');
    if(ids.has(id.toUpperCase())) fail('Duplicate ID '+id);
    ids.add(id.toUpperCase());
    if(!time&&!ref) fail('Include a time or a transaction reference.');
    if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fail('Use 24-hour HH:MM.');
    if(!/^\d{1,8}(\.\d{1,2})?$/.test(amount)||!Number(amount)) fail('Use positive rupees, e.g. 240.50, without commas.');
    return {id,time,ref,minutes:time?+time.slice(0,2)*60+Number(time.slice(3)):NaN,value:Math.round(Number(amount)*100)};
  });
}
function reconcile(sales,credits,actions=[]){
  const used=new Map(),pairs=new Map(),held=new Set();
  const link=(s,c,reason)=>{
    if(used.has(c.id)||pairs.has(s.id)||s.value!==c.value) throw Error('Invalid link');
    pairs.set(s.id,{credit:c,reason});used.set(c.id,s.id);
  };
  const byRef=list=>{
    let r=new Map();
    for(const x of list) if(x.ref)r.set(x.ref,r.has(x.ref)?null:x);
    return r;
  };
  const sr=byRef(sales),cr=byRef(credits);
  const blocked=r=>r.ref&&(sr.get(r.ref)===null||cr.get(r.ref)===null);
  for(const s of sales){
    const c=cr.get(s.ref);
    if(c&&!blocked(s)&&s.value===c.value)link(s,c,'reference');
  }
  for(const {sale,credit} of actions){
    const s=sales.find(x=>x.id===sale),c=credits.find(x=>x.id===credit);
    if(!s||pairs.has(sale)) throw Error('Invalid review');
    if(credit===null){held.add(sale);continue;}
    if(!c||blocked(c)||blocked(s)||s.ref||sr.has(c.ref))throw Error('Check references');
    held.delete(sale);
    link(s,c,'manual');
  }
  // Only accept a time-based match when it is unique in BOTH directions.
  const graph=new Map(),deg=new Map();
  const pool=credits.filter(c=>!used.has(c.id)&&!blocked(c)&&!sr.has(c.ref));
  for(const s of sales)if(!s.ref&&!pairs.has(s.id)){
    let ids=[];
    for(const c of pool)if(c.value===s.value&&Math.abs(c.minutes-s.minutes)<=5){
      if(ids.length<2)ids.push(c);
      deg.set(c.id,(deg.get(c.id)||0)+1);
    }
    graph.set(s.id,ids);
  }
  for(const [id,edges] of graph)if(!held.has(id)&&edges.length===1&&deg.get(edges[0].id)===1){
    link(sales.find(x=>x.id===id),edges[0],'time');
  }
  const rows=sales.map(s=>{
    let pair=pairs.get(s.id);
    const reason=pair?.reason||(blocked(s)?'duplicate':s.ref?cr.has(s.ref)?'conflict':'absent':held.has(s.id)?'held':graph.get(s.id)?.length?'ambiguous':'missing');
    const status=pair?'matched':reason==='missing'||reason==='absent'?'missing':'review';
    return {...s,...pair,reason,status};
  });
  const extra=credits.filter(c=>!used.has(c.id)).map(c=>({...c,status:'extra',reason:blocked(c)?'duplicate':sr.has(c.ref)?'conflict':deg.has(c.id)?'pending':'unused'}));
  return {rows,extra,options:s=>s.ref?[]:extra.filter(c=>c.value===s.value&&!blocked(c)&&!sr.has(c.ref))};
}
function report(result){
  const lines=[['sale_id','sale_time','sale_inr','sale_ref','payment_id','payment_time','payment_inr','payment_ref','status','reason']];
  const fields=r=>r?[r.id,r.time,(r.value/100).toFixed(2),r.ref]:['','','',''];
  for(const r of result.rows)lines.push([...fields(r),...fields(r.credit),r.status,r.reason]);
  for(const c of result.extra)lines.push([...fields(),...fields(c),c.status,c.reason]);
  return lines.map(row=>row.map(x=>'"'+x.replace(/"/g,'""')+'"').join(',')).join('\r\n');
}
const sample=[
'id,time,amount,ref\nKS-041,09:10,650,R1001\nKS-042,09:25,480,\nKS-043,10:05,1250,R1003\nKS-044,10:22,320,\nKS-045,11:10,240,\nKS-046,11:12,240,\nKS-047,12:00,875,R1007\nKS-048,12:42,350,R1008\nKS-049,13:20,1560,\nKS-050,14:12,985,R1010\nKS-051,15:10,720,\nKS-052,17:16,780,R1012',
'id,time,amount,ref\nUPI-201,09:10,650,R1001\nUPI-202,09:26,480,R1002\nUPI-203,10:06,1250,R1003\nUPI-204,10:24,320,R1004\nUPI-205,11:11,240,R1005\nUPI-206,11:13,240,R1006\nUPI-207,12:00,875,R1007\nUPI-208,12:43,350,R1999\nUPI-209,13:23,1560,R1009\nUPI-210,14:12,985,R1010\nUPI-211,15:10,720,R1011\nUPI-212,17:18,780,R1012'];
function mapped(input,map){
  const [head, ...rows]=csv(input);
  rows.forEach((row,i)=>{if(row.length!==head.length)throw Error('Row '+(i+2)+' · Check column count.')});
  const order=['id','time','amount','ref'];
  if(new Set(Object.values(map).filter(i=>i>=0)).size!==Object.values(map).filter(i=>i>=0).length)throw Error('Use different columns for each field.');
  return parse(order.join(',')+'\n'+rows.map(row=>order.map(key=>'"'+(row[map[key]]||'').replace(/"/g,'""')+'"').join(',')).join('\n'));
}
const api={parse,reconcile,report,sample,csv,mapped};
if(typeof module!=='undefined')module.exports=api;else root.PairSlip=api;
})(globalThis);
