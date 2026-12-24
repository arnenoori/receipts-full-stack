// node shots.js <baseUrl> <outdir>
const {chromium}=require('playwright');const [,,B,O]=process.argv;const fs=require('fs');fs.mkdirSync(O,{recursive:true})
const ID='00000000-0000-4000-8000-000000000001'
const P=[['home','/',0],['sign-in','/sign-in',0],['sign-up','/sign-up',0],['receipts','/s'],['receipts-empty','/s?query=zzz'],['receipt',`/s/${ID}`],['receipt-missing','/s/nope'],['budget','/s/budget'],
['budget-spending','/s/budget',1,async p=>{await p.getByRole('tab',{name:/spending/i}).click()}],['budget-edit','/s/budget',1,async p=>{await p.getByRole('tab',{name:/update/i}).click()}],['chat','/s/chat'],
['chat-answer','/s/chat',1,async p=>{await p.locator('textarea').fill('Where did most of my money go this month?');await p.keyboard.press('Enter');await p.waitForTimeout(1800)}],
['upload','/s',1,async p=>{await p.getByRole('button',{name:/upload receipt/i}).first().click();await p.waitForTimeout(500)}],['not-found','/nothing-here',0]]
;(async()=>{const b=await chromium.launch();const out=[]
await Promise.all([['desktop',1440,900],['phone',390,844]].flatMap(([d,w,h])=>['light','dark'].map(async t=>{
 const c=await b.newContext({viewport:{width:w,height:h},colorScheme:t,isMobile:d==='phone',hasTouch:d==='phone'});await c.addInitScript(t=>localStorage.setItem('theme',t),t)
 for(const [n,u,s=1,act] of P){ await c.clearCookies(); if(s)await c.addCookies([{name:'rig_user',value:'u1',url:B}]); const p=await c.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,150)));p.on('console',m=>m.type()==='error'&&errs.push(m.text().slice(0,150)))
 let st;try{const r=await p.goto(B+u,{waitUntil:'load',timeout:15000});st=r.status();await p.waitForTimeout(900);if(act)await act(p);await p.waitForTimeout(700);await p.screenshot({path:`${O}/${n}-${d}-${t}.png`,timeout:8000});const sw=await p.evaluate(()=>document.documentElement.scrollWidth);out.push([n,d,t,st,sw>w?`OVERFLOW ${sw}`:'',[...new Set(errs)].join(' | ')].join('\t'))}catch(e){out.push([n,d,t,st,'FAIL',e.message.slice(0,200)].join('\t'))}await p.close()}})))
console.log(out.sort().join('\n'));b.close()})()
