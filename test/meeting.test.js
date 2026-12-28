import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {spawn} from 'node:child_process'
import {JSDOM} from 'jsdom'
import {readFileSync} from 'node:fs'
import WebSocket from 'ws'
import {setTimeout as wait} from 'node:timers/promises'
async function until(check){for(let i=0;i<130;i++){if(await check())return;await wait(50)}throw Error('Timed out '+check)}
test('Independent clients, targeted cues, reconnect, invalid link and teardown',async t=>{
 const ports=process.env.REDIS_URL?[31241,31242,31243]:[31241]
 for(const port of ports){
  const proc=spawn(process.execPath,['local.js'],{env:{...process.env,PORT:String(port)},stdio:'inherit'})
  t.after(()=>proc.kill())
  await until(()=>fetch('http://127.0.0.1:'+port).then(r=>r.ok).catch(()=>false))
 }
 await wait(450)
 function open(hash='',index=0){
  const origin='http://127.0.0.1:'+ports[index%ports.length]
  const {window:w}=new JSDOM(readFileSync('public/index.html','utf8'),{url:origin+hash,runScripts:'outside-only'})
  t.after(()=>{w.dispatchEvent(new w.Event('pagehide'));w.close()})
  let socket
  w.WebSocket=class extends WebSocket{constructor(url){super(url,{origin});socket=this}}
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.confirm=()=>true
  w.eval(['icons','app'].map(n=>readFileSync('public/'+n+'.js','utf8')).join(';\n'))
  return {w,el:id=>w.document.getElementById(id),drop:()=>socket.terminate()}
 }
 const a=open()
 a.el('titleField').value='Meeting';a.el('hostName').value='Host'
 assert.equal(a.el('signals').children.length,17)
 a.el('guest').value=' HOST '
 assert.equal(a.w.add(),false)
 assert(a.el('nameAlert').textContent.includes('already'))
 a.el('guest').value='Hoste'
 a.el('guest').dispatchEvent(new a.w.Event('input'))
 assert(a.el('nameAlert').textContent.includes('similar'))
 for(const name of ['Neil','Priya']){a.el('guest').value=name;a.w.add()}
 a.el('create').click()
 await until(()=>a.el('links').open)
 let clipboard=''
 Object.defineProperty(a.w.navigator,'clipboard',{value:{writeText:async value=>{clipboard=value}}})
 const buttons=a.el('urls').querySelectorAll('button')
 const copied=[]
 for(let i=0;i<2;i++){
   await a.w.copyLink(i+1,buttons[i])
   const u=new URL(clipboard); copied.push(u.pathname+u.hash)
 }
 assert.match(copied[0],/[/]P01#/)
 assert.match(copied[1],/[/]P02#/)
 assert.notEqual(copied[0].split('#')[1],copied[1].split('#')[1])
 async function confirmGuest(t,name,duplicate=false){
  await until(()=>!t.el('confirmGuest').hidden)
  assert.equal(t.el('confirmGuest').textContent,'Join as '+name+(duplicate?' on another device':''))
  assert.equal(t.el('room').hidden,true)
  t.el('confirmGuest').click()
 }
 for(const mode of ['light','dark']){
  a.el('theme').value=mode;a.el('theme').onchange()
  assert.equal(a.w.document.documentElement.dataset.theme,mode)
 }
 const hash=i=>copied[i-1]
 const b=open(hash(1),1)
 await confirmGuest(b,"Neil")
 await until(()=>b.el('identity').textContent.includes('Neil · P01'))
 const c=open(hash(2),2),bad=open(hash(1).replace('P01','P02'),1)
 await confirmGuest(c,"Priya")
 await until(()=>c.el('identity').textContent.includes('Priya · P02'))
 await until(()=>b.el('count').textContent==='3 of 3 online')
 await until(()=>bad.el('reason').textContent==='Invalid participant link')
 const duplicate=open(hash(2),1)
 await confirmGuest(duplicate,"Priya",true)
 await until(()=>duplicate.el('count').textContent==='3 of 3 online')
 assert.equal(c.el('identity').textContent.split(" · Device")[0],duplicate.el('identity').textContent.split(" · Device")[0])
 assert.equal(a.el('count').textContent,'3 of 3 online')
 const emojis=Array.from(a.el('urls').querySelectorAll('.emoji'),e=>e.textContent)
 assert.equal(new Set(emojis).size,2)
 assert(c.el('identity').textContent.includes(emojis[1]))
 assert(b.el('targets').textContent.includes(emojis[1]))
 await until(()=>c.el('elapsed').textContent!=='00:00:00')
 assert.equal(a.w.ageLabel(3000),'3s ago')
 assert.equal(a.w.ageLabel(60000),'1m ago')
 assert.equal(a.el('age0').textContent,'')
 a.w.pick(1);a.w.send('Speed up')
 assert.equal(a.el('age0').textContent,'Just now')
 await until(()=>b.el('screen').textContent.includes('Speed up'))
 assert.equal(b.el('age0').textContent,'')
 assert(!c.el('screen').textContent.includes('Speed up'))
 c.el('autoClear').click()
 b.w.pick(2)
 assert(b.el('targets').querySelector('button[aria-pressed=true] [data-tick]'))
 b.w.send('Ask about integration')
 for(const guest of [c,duplicate]){
   await until(()=>guest.el('screen').textContent.includes('Ask about integration'))
   guest.el('historyBtn').click()
   assert.equal(guest.el('timeline').children.length,1)
   assert(!guest.el('timeline').textContent.includes('Speed up'))
 }
 await until(()=>duplicate.el('screen').dataset.kind==='idle')
 assert(c.el('screen').textContent.includes('Ask about integration'))
 assert.match(a.el('age0').textContent,/^[0-9]+s ago$/)
 c.el('dismiss').click()
 assert.equal(c.el('screen').dataset.kind,'idle')
 duplicate.w.pick(1);duplicate.w.send('Go deeper')
 await until(()=>c.el('timeline').children.length===2)
 assert.equal(a.el('total').textContent,'1')
 a.el('devices2').lastElementChild.querySelector('button').click()
 await until(()=>duplicate.el('reason').textContent==='Disconnected by host')
 await until(()=>a.el('presence2').textContent==='Connected')
 assert.equal(a.el('count').textContent,'3 of 3 online')
 const again=open(hash(2),1)
 await confirmGuest(again,"Priya",true)
 await until(()=>again.el('total').textContent==='2')
 again.el('historyBtn').click()
 assert.equal(again.el('timeline').textContent,c.el('timeline').textContent)
 b.drop()
 await until(()=>a.el('count').textContent.startsWith('2 of'))
 await until(()=>a.el('count').textContent.startsWith('3 of'))
 await until(()=>b.el('total').textContent==='3'&&b.el('state').textContent==='Connected')
 b.w.pick(0);b.w.send('Slow down')
 await until(()=>a.el('screen').textContent.includes('Slow down'))
 for(const text of ['Stop screen','Turn on camera','Background noise','Mute yourself','Unmute yourself']){
  b.w.send(text)
  await until(()=>a.el('screen').querySelector('h1')?.textContent===text)
  const row=a.el('screen').querySelector('.cueLine')
  assert(row.firstElementChild.textContent.includes('Neil'))
  assert(row.children[1].querySelector('svg'))
  assert(row.lastElementChild.textContent.includes('Host'))
 }
 a.el('exit').click()
 await until(()=>[b,c,again].every(p=>p.el('reason').textContent==='Meeting ended'))
 assert.equal(c.el('timeline').textContent,'')
})
