const {test}=require('node:test'), assert=require('node:assert/strict');
const {reconcile,parse,csv,report,mapped,sample}=require('./docs/engine');
const [sales,credits]=sample.map(parse);
const read=s=>parse('id,time,amount,ref\n'+s);
const pair=(s,c)=>reconcile(read(s),read(c)).rows[0];
test('equal totals still leave three open receipts',()=>{
 const sum=list=>list.reduce((v,x)=>v+x.value,0);
 const {rows,extra}=reconcile(sales,credits);
 assert.equal(sum(sales),845000);assert.equal(sum(sales),sum(credits));
 assert.equal(sum(rows.filter(x=>!x.credit)),83000);
 assert.equal(extra.length,3);
 assert.equal(rows.find(s=>s.id==='KS-048').reason,'absent');
});
test('manual decision resolves second receipt and can be undone',()=>{
 const {rows,extra}=reconcile(sales,credits,[{sale:'KS-045',credit:'UPI-205'}]);
 assert.equal(rows.find(s=>s.id==='KS-046').credit.id,'UPI-206');
 assert.equal(extra.length,1);
 assert.equal(reconcile(sales,credits).extra.length,3);
});
test('a credit cannot be spent twice',()=>assert.throws(()=>reconcile(sales,credits,[{sale:'KS-045',credit:'UPI-205'},{sale:'KS-046',credit:'UPI-205'}])));
test('a competing sale blocks the early match',()=>assert.equal(pair('a,12:00,80,\nb,12:02,80,','p,12:01,80,').reason,'ambiguous'));
test('duplicate references in either file are quarantined',()=>{
 assert.equal(pair('a,12:00,90,R','b,12:00,90,R\nc,12:00,90,R').reason,'duplicate');
 assert.equal(pair('a,12:00,90,R\nb,12:00,90,R','c,12:00,90,R').reason,'duplicate');
});
test('a reference cannot override a one-paisa conflict',()=>assert.equal(pair('a,12:00,90.01,R','b,12:00,90,R').reason,'conflict'));
test('time tolerance includes five minutes and excludes six',()=>{
 assert.equal(pair('a,12:00,90,','b,12:05,90,').reason,'time');
 assert.equal(pair('a,12:00,90,','b,12:06,90,').reason,'missing');
});
test('amount and time cannot override conflicting references',()=>assert.equal(pair('a,11:00,90,R','b,11:00,90,S').status,'missing'));
test('a held match remains open',()=>assert.equal(reconcile(sales,credits,[{sale:'KS-042',credit:null}]).rows[1].reason,'held'));
test('custom accounting export supports skipped time, BOM, quoted columns and leading zeros',()=>{
 let [row]=mapped('\uFEFFPayment Number,Customer,Amount,Reference Number\r\n001,"A, B",₹35.70,Z9',{id:0,time:-1,amount:2,ref:3});
 assert.equal(row.id,'001');assert.equal(row.value,3570);assert.equal(reconcile([row],read('P,12:00,35.70,Z9')).rows[0].reason,'reference');
});
test('invalid rows, duplicates and formula-like IDs are rejected',()=>{
 for(const bad of ['a,24:00,50,','a,11:00,0,','a,12:00,5.001,','A,12:00,50,\na,12:00,50,','=1,11:00,90,','a,11:00,90,@foo','a,,1,','"unclosed'])assert.throws(()=>read(bad));
});
test('CSV report represents every input exactly once',()=>{
 const lines=csv(report(reconcile(sales,credits))).slice(1);
 for(const s of sales)assert.equal(lines.filter(x=>x[0]===s.id).length,1);
 for(const c of credits)assert.equal(lines.filter(x=>x[4]===c.id).length,1);
});
test('input order does not determine the result',()=>{
 const summarise=r=>r.rows.map(x=>[x.id,x.credit?.id,x.reason]).sort();
 assert.deepEqual(summarise(reconcile(sales,credits)),summarise(reconcile([...sales].reverse(),[...credits].reverse())));
});
test('2,000 identical prices on both sides produce zero forced guesses',()=>{
 const batch=read(Array.from({length:2000},(_,i)=>i+',11:10,10,').join('\n'));
 assert.equal(reconcile(batch,batch).extra.length,2000);
});

const {ask,classify}=require('./docs/explain');
const sampleDay=reconcile(sales,credits);
test('three ways to ask about missing ₹350',()=>{
 for(const text of ['why is ₹350 missing?','₹350 ஏன் பொருந்தவில்லை?','350 yen match aagala']){
  const answer=ask(text,sampleDay,null,text.includes('ஏன்'));
  assert.match(answer.text,/R1008/);assert.match(answer.text,/R1999/);assert.equal(answer.items[0].id,'KS-048');
 }
});
test('ID selects the right row regardless of current focus',()=>{
 const a=ask('explain KS-048',sampleDay,sampleDay.rows[0]);assert.equal(a.items[0].id,'KS-048');
});
test('ambiguous amount requests a choice',()=>{
 assert.deepEqual(ask('₹240',sampleDay).items.map(r=>r.id),['KS-045','KS-046']);
});
test('daily response changes after confirmation',()=>{
 assert.match(ask('Do the totals match?',sampleDay).text,/₹830/);
 const revised=reconcile(sales,credits,[{sale:'KS-045',credit:'UPI-205'}]);
 assert.match(ask('மொத்தம் சரியா?',revised,null,true).text,/₹350/);
});
test('unrelated requests and invalid IDs do not invent matches',()=>{
 assert.equal(classify('what is the weather'),'unknown');
 assert.equal(ask('explain KS-9999',sampleDay,sales[0]).items.length,0);
 assert.equal(ask('why is ₹548 missing?',sampleDay,sales[0]).items.length,0);
});
test('conflicts show the amount difference',()=>{
 const result=reconcile(read('A,12:00,99.55,R1'),read('B,12:00,99.45,R1'));
 assert.match(ask('why',result,result.rows[0]).text,/₹0.10/);
});
test('held matches can be checked and confirmed again',()=>{
 const actions=[{sale:'KS-042',credit:null},{sale:'KS-042',credit:'UPI-202'}];
 assert.equal(reconcile(sales,credits,actions).rows[1].reason,'manual');
});
test('cannot manually take a credit with a conflicting reference reserved by another sale',()=>{
 assert.throws(()=>reconcile(read('A,12:00,100,R1\nB,12:00,90,'),read('C,12:00,90,R1'),[{sale:'B',credit:'C'}]));
});
test('column mapping rejects inconsistent row widths',()=>{
 assert.throws(()=>mapped('id,time,amount\nT,12:00,1,000',{id:0,time:1,amount:2,ref:-1}));
});
