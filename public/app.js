const $=id=>document.getElementById(id), icon=n=>icons[n], esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const cues=['Speed up','Slow down','Pause','Wrap up','Go deeper','Move on','Give example','Stay on topic','Let me speak','Take over','Don’t commit','Great point']
const decks=[cues,['Qualify lead','Listen first','Hold pricing','Close deal','Explore budget','Next steps','Show ROI','Check scope','Let me speak','Take over','Don’t commit','Great point'],['Skip ahead','Slow down','Pause demo','Wrap up','Zoom in','Next slide','Show use case','Back to demo','Let me speak','Switch presenter','Hide details','Great point']]
const syms=['fast-forward','rewind','pause','scissors','zoom-in','skip-forward','lightbulb','crosshair','hand','mic','octagon-alert','thumbs-up'],tones=[0,0,3,3,1,1,1,1,2,2,4,0]
const colors=['#6de6bf','#84b6ff','#c19aff','#ffc079','#ff898d'],kinds=['fast','slow','pause','cut','focus','next','idea','focus','hand','voice','stop','praise']
const lineIcon=content=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+content+'</svg>'
Object.assign(icons,{
 sun:lineIcon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'),
 moon:lineIcon('<path d="M20.8 14.1A9 9 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9Z"/>'),
 screenOff:lineIcon('<path d="M5 4H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h13M9 4h11a2 2 0 0 1 2 2v9q0 1-1 1.6M12 17v4M8 21h8"/><path class="slash" d="M3 2l18 20"/>'),
 cameraOn:lineIcon('<rect x="2" y="5" width="13" height="14" rx="3"/><path d="M15 10l7-4v12l-7-4Z"/><circle class="led" cx="6.5" cy="9.5" r="1" fill="currentColor"/>'),
 noise:lineIcon('<path d="M2 10v4"/><path d="M6 6v12"/><path d="M10 3v18"/><path d="M14 9v6"/><path d="M18 5v14"/><path d="M22 11v2"/>'),
 muted:lineIcon('<path d="M9 5a3 3 0 0 1 6 0v5M9 9v2a3 3 0 0 0 4.7 2.5M5 10v1a7 7 0 0 0 12 5M19 10v1l-.2 1.7M12 18v4m-4 0h8"/><path class="slash" d="M2 2l20 20"/>')
})
cues.push('Stop screen','Turn on camera','Background noise','Mute yourself','Unmute yourself')
syms.push('screenOff','cameraOn','noise','muted','mic')
tones.push(4,1,3,4,0)
kinds.push('screenOff','cameraOn','noise','muted','unmute')
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
const appearance=window.matchMedia?.('(prefers-color-scheme: light)')
function applyTheme(){
 const selected=$('theme').value
 const next={system:appearance?.matches?'dark':'light',dark:appearance?.matches?'system':'light',light:appearance?.matches?'dark':'system'}[selected]
 const button=$('mode')
 button.innerHTML=icon({system:'monitor',light:'sun',dark:'moon'}[selected])
 button.title=selected+' mode · Switch to '+next
 button.setAttribute('aria-label',button.title)
 button.onclick=()=>{$('theme').value=next;applyTheme()}
 const light=selected==='light'||(selected==='system'&&appearance?.matches)
 document.documentElement.dataset.theme=light?'light':'dark'
}
$('theme').onchange=applyTheme

appearance?.addEventListener('change',applyTheme)
applyTheme()
const session=random()
const code=location.hash.slice(1)
if(code)history.replaceState(null,'',location.pathname)
let slot=0,confirmed=false,checking=false
const blocked=new Set()
const device=session.slice(0,6).toUpperCase()
window.addEventListener('hashchange',()=>{if(location.hash)location.reload()})

let users=[],guests=[],meeting='',me=0,to=-1,keys=[],id='',server,online=[0],finished=false,host=!code&&location.pathname==='/',art='',photo={},activeTimer,last=Date.now(),connected=false,ready=false,clients=new Map()
const visible=(which)=>['setup','room','end'].forEach(n=>$(n).hidden=n!==which)
const statusMsg=t=>$('notice').textContent=t
const oldFace=(p,i)=>'<span class="face" style="--c:'+colors[i%5]+'">'+(p.pic&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(p.pic)?'<img alt="" src="'+p.pic+'">':esc(p.name.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()))+'</span>'
function face(p,i){
 if(!p.emoji)return oldFace(p,i)
 if(p.pic)return '<span class="portrait">'+oldFace(p,i)+'<span>'+esc(p.emoji)+'</span></span>'
 return '<span class="face emoji" style="--c:'+colors[i%5]+'">'+esc(p.emoji)+'</span>'
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
for(let i=0;i<22;i++){let h=9+Math.sin(i*.71)**2*55;art+='<rect x="'+(i*7)+'" y="'+(45-h/2)+'" width="3" height="'+h+'" rx="2" fill="currentColor"/>'}
$('art').innerHTML=art
for(const field of ['hostPic','guestPic'])$(field).onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{const img=await createImageBitmap(file),canvas=document.createElement('canvas'),s=Math.min(img.width,img.height);canvas.width=canvas.height=120;canvas.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,120,120);img.close();photo[field]=canvas.toDataURL('image/jpeg',.76);e.target.previousElementSibling.innerHTML='<img alt="" src="'+photo[field]+'">'}catch{$('warning').textContent='Choose a supported image.'}}
const normalizeName=s=>s.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase()
function similarNames(a,b){
 const clean=s=>s.normalize('NFKD').replace(/[\p{M}\p{P}\s]/gu,'')
 const x=clean(a),y=clean(b)
 if(!x||!y)return false
 if(x===y)return true
 if(Math.min(x.length,y.length)<3)return false
 if(x.startsWith(y)||y.startsWith(x)||a.split(' ')[0]===b.split(' ')[0])return true
 if(Math.abs(x.length-y.length)>1)return false
 let i=0
 while(i<x.length&&x[i]===y[i])i++
 return x.slice(i+1)===y.slice(i+1)||x.slice(i+1)===y.slice(i)||x.slice(i)===y.slice(i+1)||(x[i]===y[i+1]&&x[i+1]===y[i]&&x.slice(i+2)===y.slice(i+2))
}
function checkNames(){
 const entries=[$('hostName').value,...guests.map(g=>g.name),$('guest').value].map(s=>s.trim()).filter(Boolean)
 let warning='',error=''
 for(let j=1;j<entries.length;j++)for(let i=0;i<j;i++){
  const a=normalizeName(entries[i]),b=normalizeName(entries[j])
  if(a===b)error='“'+entries[j]+'” is already in this meeting. Add a surname or initial.'
  else if(similarNames(a,b))warning='“'+entries[i]+'” and “'+entries[j]+'” look similar. Check the names before sharing links.'
 }
 const box=$('nameAlert')
 box.textContent=error||warning;box.hidden=!box.textContent;box.classList.toggle('error',!!error)
 $('warning').textContent=''
 return !error
}
for(const n of ['guest','hostName'])$(n).addEventListener('input',checkNames)
function roster(){checkNames();$('roster').innerHTML=guests.map((p,i)=>'<div class="flex listrow">'+face(p,i+1)+'<b>'+esc(p.name)+'</b><button class=bare aria-label="Remove participant" onclick="guests.splice('+i+',1);roster()">'+icon('x')+'</button></div>').join('')}
function add(){if(!checkNames())return false;const name=$('guest').value.trim();if(!name||guests.some(g=>g.name.toLowerCase()===name.toLowerCase())){$('warning').textContent='Enter a distinct participant name.';return false}
 guests.push({name,pic:photo.guestPic});$('guest').value='';photo.guestPic=null;$('guestPic').value='';$('guestPic').previousElementSibling.innerHTML=icon('users');$('warning').textContent='';roster();return true}
$('add').onsubmit=e=>{e.preventDefault();if(add())$('guest').focus()}
$('create').onclick=()=>{
 if(!checkNames())return
 if($('guest').value.trim()&&!add())return
 meeting=$('titleField').value.trim();let name=$('hostName').value.trim()
 if(guests.length>30){$('warning').textContent='Maximum 30 guests per room.';return}
 if(!name||!meeting||!guests.length||guests.some(g=>g.name.toLowerCase()===name.toLowerCase())){$('warning').textContent='Enter a meeting name, your name and at least one differently named participant.';return}
 users=[{name,pic:photo.hostPic},...guests];assignSymbols();origin=Date.now();tick();keys=users.map(()=>random());secret=random();last=Date.now();showRoom();$('invite').disabled=true;listen()
}
const tag=i=>'P'+String(i).padStart(2,'0')
function url(i){return location.origin+'/room/'+id+'/'+tag(i)+'#'+keys[i]}
function links(){
 $('urls').innerHTML=users.map((p,i)=>i?'<div class="listrow flex">'+face(p,i)+'<b>'+esc(p.name)+'<small class="tag">'+tag(i)+' · <span id="presence'+i+'"></span></small></b></div><div class="linkField"><input readonly aria-label="Invitation '+tag(i)+'" onclick="this.select()" value="'+url(i)+'"><button data-slot="'+i+'" aria-label="Copy link '+tag(i)+'" onclick="copyLink('+i+',this)">Copy link</button><div id="devices'+i+'"></div></div>':'').join('')
 inviteStatus()
 $('linkHint').textContent=shared?'Keep this tab open for the whole meeting.':'Keep this tab open. Single-server mode may require guests to retry.'
 $('links').showModal()
}
function disconnect(ref){
 const c=clients.get(ref)
 if(!c||!confirm('Disconnect '+label(c.i)+' on device '+c.sessionId.slice(0,6).toUpperCase()+'?'))return
 blocked.add(c.sessionId)
 c.write({type:'end',why:'Disconnected by host'})
 clients.delete(ref);presence()
}
function inviteStatus(){
 users.forEach((p,i)=>{
 const list=$('devices'+i);if(!list)return
 const entries=Array.from(clients).filter(([,c])=>c.i===i)
 const selected=list.querySelector('select')?.value
 list.replaceChildren()
 if(!entries.length)return
 const row=document.createElement('div'),btn=document.createElement('button'),select=document.createElement('select')
 row.className='device'
 select.setAttribute('aria-label','Device to disconnect for '+p.name)
 for(const [ref,c] of entries)select.add(new Option(c.sessionId.slice(0,6).toUpperCase(),ref))
 select.value=entries.some(([ref])=>ref===selected)?selected:entries.at(-1)[0]
 if(entries.length>1)row.append(select)
 btn.className='danger';btn.textContent='Disconnect';btn.onclick=()=>disconnect(select.value)
 btn.setAttribute('aria-label','Disconnect '+p.name)
 row.append(btn);list.append(row)
 })
 users.forEach((p,i)=>{const el=$('presence'+i);if(el)el.textContent=subscribers(i).length>1?'Connected · '+subscribers(i).length+' connections':subscribers(i).length?'Connected':'Waiting'})
}
$('invite').onclick=links
async function copyLink(i,b){
 const buttons=$('urls').querySelectorAll('button[data-slot]')
 buttons.forEach(el=>{el.disabled=true;el.textContent='Copy link'})
 $('manual')?.remove()
 const link=url(i),who=users[i].name+' ('+tag(i)+')'
 try{
  await navigator.clipboard.writeText(link)
  b.textContent='Copied ✓'
  $('linkHint').textContent='Copied the link for '+who+'.'
 }catch{
  const el=b.parentElement.querySelector("input");el.focus();el.select()
  $('linkHint').textContent='Clipboard blocked. Copy the selected link for '+who+' manually.'
 }finally{buttons.forEach(el=>el.disabled=false)}
}
function showRoom(){
 const resume=!$('room').hidden;visible('room');$('title').textContent=meeting;$('identity').textContent='Joined as '+badge(me)+users[me].name+(host?'':' · '+tag(me)+' · Device '+device);$('invite').hidden=!host;$('exit').textContent=host?'End':'Leave'
 $('state').textContent=host?'Connecting…':'Connected';if(!resume){to=users.length===2?(me?0:1):-1;display()}targets()
}
const label=n=>n===-1?'Everyone':users[n].name
function targets(){
 const pos=$('targets').scrollTop
 $('targets').innerHTML=[...(users.length>2?[-1]:[]),...users.map((_,i)=>i).filter(i=>i!==me)].map(i=>'<button onclick="pick('+i+')" aria-pressed="'+(to===i)+'" class="'+(to===i?'chosen':'')+'">'+(i===-1?icon('users'):face(users[i],i))+esc(label(i))+(i===-1?'':'<span class="dot '+(online.includes(i)?'online':'')+'"></span>')+(to===i?icon('check').replace('<svg ','<svg data-tick '):'')+'</button>').join('')
 $('targets').scrollTop=pos
 const chosen=$('targets').querySelector('.chosen')
 if(chosen){
  $('recipient').innerHTML=(to===-1?icon('users'):face(users[to],to))+'<b>'+esc(label(to))+'</b>'
  $('recipient').setAttribute('aria-label','Send to '+label(to))
 }
 $('count').textContent=online.length+' of '+users.length+' online';$('note').placeholder='Cue for '+label(to)+'…'
}
function pick(i){
 to=i;targets();statusMsg('')
 closePanels()
 $('recipient').focus({preventScroll:true})
}
function closePanels(){
 if(!$('targets'))return
 $('targets').hidden=true
 for(const id of ['recipient','more'])$(id).setAttribute('aria-expanded','false')
}
for(const id of ['recipient','more'])$(id).onclick=()=>{
 const opening=$(id).getAttribute('aria-expanded')==='false'
 closePanels()
 if(!opening)return
 $(id).setAttribute('aria-expanded','true')
 if(id==='recipient'){
  $('targets').hidden=false
  $('targets').querySelector('.chosen')?.focus({preventScroll:true})
  $('targets').querySelector('.chosen')?.scrollIntoView?.({block:'nearest'})
 }
}
document.addEventListener('click',e=>{
 if(!e.target.closest('#more,#menu,#recipient,#targets')||e.target.closest('#menu button'))closePanels()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePanels()})
function updateDuration(){
 clearTimeout(activeTimer)
 const auto=$('autoClear').checked
 $('durationLabel').textContent=auto?'Clear in 5s':'Keep visible'
 if(auto&&$('screen').dataset.kind!=='idle')activeTimer=setTimeout(()=>display(),5000)
}
$('autoClear').onchange=updateDuration
function display(x){
 clearTimeout(activeTimer)
 const el=$('screen'),i=x?cues.findIndex(t=>t.toLowerCase()===x.text.toLowerCase()):-1
 el.dataset.kind=x?kinds[i]||'text':'idle';el.style.setProperty('--tone',colors[tones[i]??0])
 const party=(n,caption)=>'<div class="party"><small>'+caption+'</small>'+(n===-1?'<span class="face all">'+icon('users')+'</span>':face(users[n],n))+'<strong>'+esc(label(n))+'</strong></div>'
 const motion='<div class="motion"><i></i>'+icon(x?syms[i]||'message-square':'audio-lines')+'</div>'
 el.innerHTML=x?'<div class="cueLine">'+party(x.from,'From')+motion+party(x.to,'To')+'</div><h1 class="'+(x.text.length>30?'long':'')+'">'+esc(x.text)+'</h1>':'<div class=label>Listening for cues</div>'+motion+'<h2>Ready, '+esc(label(me))+'</h2><p>Incoming signals will appear here.</p>'
 if(x){
  const dismiss=document.createElement('button')
  dismiss.id='dismiss';dismiss.className='bare';dismiss.setAttribute('aria-label','Dismiss signal')
  dismiss.innerHTML=icon('x');dismiss.onclick=()=>display();el.append(dismiss)
  updateDuration()
 }
}
$('signals').innerHTML=cues.map((t,i)=>'<button style="--c:'+colors[tones[i]]+'" onclick="send(cues['+i+'])"><span class="lastSent" id="age'+i+'" aria-hidden="true"></span>'+icon(syms[i])+t+'</button>').join('')
for(const n of ['prev','next'])$(n).onclick=()=>$('signals').scrollBy({left:(n==='prev'?-1:1)*$('signals').clientWidth*.8,behavior:'smooth'})
const phrases=[...new Set([...decks.flat(),'Let the client speak','Ask about their budget','Mention the API integration','Please repeat that','Summarize next steps','Bring up the timeline'])]
let choices=[],idx=-1
function suggest(){const q=$('note').value.trim().toLowerCase();idx=-1;choices=q?phrases.filter(t=>t.toLowerCase().includes(q)&&t.toLowerCase()!==q).slice(0,4):[];$('suggest').innerHTML=choices.map((t,i)=>'<button type=button onclick="complete('+i+')">'+t+'</button>').join('')}
function complete(i){$('note').value=choices[i];$('note').focus();suggest()}
$('note').oninput=suggest
$('note').onkeydown=e=>{if(e.key==='Escape')$('suggest').replaceChildren();if(!$('suggest').childElementCount)return;if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();idx=(idx+(e.key==='ArrowUp'?-1:1)+choices.length)%choices.length;Array.from($('suggest').children).forEach((n,i)=>n.classList.toggle('chosen',idx===i))}else if(e.key==='Enter'&&idx>=0){e.preventDefault();complete(idx)}}
document.addEventListener('pointerdown',e=>{if(!$('compose').contains(e.target))$('suggest').replaceChildren()})
$('compose').onsubmit=e=>{e.preventDefault();send($('note').value.trim(),true)}
function send(text,custom){
 if(!text)return; if(!ready||!connected){statusMsg('Reconnecting. Please try again.');return}
 if(!online.some(i=>i!==me&&(i===to||to===-1))){statusMsg('No recipient online. Send again when they join.');return}
 let x={type:'cue',to,text}
 statusMsg('Sending…');if(host)route(me,x);else server(x)
 if(custom){$('note').value='';suggest()}
}
const symbols=Array.from('🦊🐼🐨🐯🐸🐙🐢🦁🐳🦉🐝🦋🐬🦄🐧🐞🦖🦚🦜🦥🐶🐱🐵🐰🐻🐮🐷🐲🐠🦀🐘🦒🐿🦔🦩🍉🍒🍋🍇🥝🍎🚀🌵🌻🌙⭐')
function assignSymbols(){
 const pool=symbols.slice()
 for(const p of users)p.emoji=pool.splice(Math.floor(Math.random()*pool.length),1)[0]
}
let origin=0,events=[],seq=0
const elapsed=()=>Math.max(0,Date.now()-origin)
function stamp(ms){
 const s=Math.floor(ms/1000)
 return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
const lastSent=new Map()
function ageLabel(ms){
 const seconds=Math.max(0,Math.floor(ms/1000))
 return seconds===0?'Just now':seconds<60?seconds+'s ago':seconds<3600?Math.floor(seconds/60)+'m ago':Math.floor(seconds/3600)+'h ago'
}
function refreshAges(){
 const now=elapsed()
 for(const [i,at] of lastSent){
  const el=$('age'+i),value=ageLabel(now-at)
  if(el.textContent!==value)el.textContent=value
 }
}
function tick(){if(origin){$('elapsed').textContent=stamp(elapsed());refreshAges()}}
const clock=setInterval(tick,500)
function badge(i){return i<0?'':(users[i]?.emoji||'')+' '}
function logRow(x){
 const row=document.createElement('article')
 row.innerHTML='<div class="row"><span>'+esc(badge(x.from)+label(x.from))+' → '+esc(badge(x.to)+label(x.to))+'</span><time>'+stamp(x.ms)+'</time></div><b>'+esc(x.text)+'</b>'
 return row
}
function updateLog(reset=false){
 $('total').textContent=events.length
 if(!$('historyPanel').open)return
 const list=$('timeline')
 if(reset)list.replaceChildren(...events.slice().reverse().map(logRow))
 else list.prepend(logRow(events.at(-1)))
 $('emptyHistory').hidden=!!events.length
}
$('historyBtn').onclick=()=>{$('historyPanel').showModal();updateLog(true);$('timeline').scrollTop=0}
function record(cue){
 if(events.length&&cue.seq<=events.at(-1).seq)return
 events.push(cue);updateLog()
 if(cue.from===me){
  const i=cues.findIndex(t=>t.toLowerCase()===cue.text.toLowerCase())
  if(i>=0){lastSent.set(i,cue.ms);refreshAges()}
 }
}
function subscribers(i){return [...clients.values()].filter(c=>c.i===i)}
function deliver(i,data){for(const c of subscribers(i))c.write(data)}
function route(from,x){
 if(typeof x?.text!=='string'||!x.text.trim()||x.text.length>180||!Number.isInteger(x.to)||x.to< -1||x.to>=users.length)return
 const recipients=online.filter(n=>n!==from&&(x.to===-1||n===x.to))
 const cue={type:'cue',seq:++seq,ms:elapsed(),from,to:x.to,text:x.text}
 if(recipients.length){
  const visibleTo=[from,...recipients]
  logbook.push({cue,visibleTo})
  for(const n of visibleTo){
   if(n===0){record(cue);if(from!==0)display(cue)}
   else deliver(n,cue)
  }
 }
 const msg=recipients.length?'Sent to '+(x.to===-1?recipients.length+' online teammate'+(recipients.length>1?'s':''):label(x.to)):'Recipient offline'
 if(from===0)statusMsg(msg);else deliver(from,{type:'result',msg})
}
const logbook=[]
function presence(){
 inviteStatus()
 online=[0,...new Set([...clients.values()].map(c=>c.i))]
 targets()
 clients.forEach(c=>c.write({type:'presence',online}))
}
function accept(i,write,ref,sessionId){
 if(i<1||finished)return
 const old=clients.get(ref)
 if(old&&old.i!==i)return
 // A reconnect supersedes only the same page's older socket.
 for(const [k,c] of clients)if(c.i===i&&c.sessionId===sessionId&&k!==ref)clients.delete(k)
 clients.set(ref,{i,write,sessionId,time:Date.now()})
 write({type:'welcome',room:id,users,me:i,meeting,elapsed:elapsed(),online:[0,...new Set([...clients.values()].map(c=>c.i))]})
 const mine=logbook.filter(e=>e.visibleTo.includes(i)).map(e=>e.cue)
 for(let index=0;index<mine.length;index+=64)write({type:'backfill',entries:mine.slice(index,index+64)})
 presence()
}
function receive(m,ref){
 const c=clients.get(ref)
 if(!c||finished)return
 c.time=Date.now()
 if(m.type==='cue')route(c.i,m)
 if(m.type==='leave'){clients.delete(ref);presence()}
 if(m.type==='ping')c.write({type:'pong',elapsed:elapsed(),online})
}
let missed=0,shared=false,socket,retry,guestKey,secret,delay=500,ack=0,joinedAt=0
function write(data){
 if(socket?.readyState!==1||!ready)return false
 socket.send(JSON.stringify(data));return true
}
function listen(){
 if(finished)return
 const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/ws')
 ws.onopen=()=>ws.send(JSON.stringify({role:host?'host':'guest',key:host?secret:id,invites:host?keys.slice(1):undefined}))
 ws.onmessage=e=>{
  if(finished||ws!==socket)return
  const m=JSON.parse(e.data)
  ack=Date.now()
  if(m.unreachable&&!host){
    if(++missed>=2||!shared){
     $('state').textContent='Finding host…'
     if(!connected)$('detail').textContent='Looking for the live room. Your invitation is still active.'
     ws.close()
    }
    return
  }
  if(m.ready){
   delay=500;ready=true;shared=m.shared
   if(host){
    id=m.room
    $('state').textContent=shared?'Live · Host':'Live · Single server'
    $('invite').disabled=false
    $('linkHint').textContent='Keep this tab open for the whole meeting.'
    if(!connected){connected=true;links()}
    else clients.forEach(c=>c.write({type:'pong'}))
   }else{
    joinedAt=Date.now()
    requestJoin()
   }
   return
  }
  if(!m.data)return
  if(!host){incoming(m.data);return}
  const ref=m.ref
  if(m.data.type==='join'){
    const i=keys.indexOf(m.data.key)
    if(i>0&&m.data.slot===i&&typeof m.data.session==='string'&&/^[a-f0-9]{32}$/.test(m.data.session)){
     if(blocked.has(m.data.session))write({ref,data:{type:'end',why:'Disconnected by host'}})
     else if(!m.data.confirmed)write({ref,data:{type:'preview',active:subscribers(i).some(c=>c.sessionId!==m.data.session),slot:i,name:users[i].name,emoji:users[i].emoji,meeting}})
     else accept(i,data=>write({ref,data}),ref,m.data.session)
    }
    else write({ref,data:{type:'end',why:'Invalid participant link'}})
  }else{
    receive(m.data,ref)
  }
 }
 ws.onclose=()=>{
  if(finished||ws!==socket)return
  ready=false;checking=false;$('confirmGuest').hidden=true;$('state').textContent='Reconnecting…'
  if(host){$('invite').disabled=true;$('linkHint').textContent='Waiting for relay…'}
  else {if(connected)last=Date.now();connected=false}
  retry=setTimeout(listen,delay+Math.random()*250);delay=Math.min(5000,delay*2)
 }
}
function requestJoin(){server({type:'join',key:guestKey,slot,session,confirmed})}
function incoming(m){
 if(finished)return;missed=0;last=Date.now()
 if(m.type==='end'){finish(m.why||'Meeting ended',m.detail);return}
 if(Number.isFinite(m.elapsed)){origin=Date.now()-m.elapsed;tick()}
 if(m.type==='preview'){
  if(confirmed||m.slot!==slot)return
  checking=true;$('state').textContent='Confirm identity'
  $('reason').textContent=m.emoji+' '+m.name+' · '+tag(slot)
  $('detail').textContent=m.active?m.name+' is already online in '+m.meeting+'. This link opens the same identity and history. If you are a different person, ask for your own link.':m.meeting+' · Check your name before joining.'
  const btn=$('confirmGuest');btn.hidden=false;btn.textContent=m.active?'Join as '+m.name+' on another device':'Join as '+m.name
  btn.onclick=()=>{confirmed=true;checking=false;btn.hidden=true;last=joinedAt=Date.now();$('state').textContent='Joining…';requestJoin()}
  return
 }
 if(m.type==='welcome'){if(!confirmed||m.me!==slot||m.room&&m.room!==id){finish('Identity mismatch');return}if(connected)return;connected=true;users=m.users;meeting=m.meeting;me=m.me;showRoom()}
 if(!connected)return
 if(m.type==='backfill')m.entries.filter(c=>c.to===-1||c.to===me||c.from===me).forEach(record)
 if(m.type==='cue'&&(m.to===-1||m.to===me||m.from===me)){record(m);if(m.from!==me)display(m)}
 if(m.online && online.join()!==m.online.join()){online=m.online;targets()}
 if(m.type==='result')statusMsg(m.msg)
}
function join(){
 const parts=/^\/room\/([a-f0-9]{32})\/P([0-9]{2})\/?$/.exec(location.pathname)
 if(!parts||!Number(parts[2])||!/^[a-f0-9]{32}$/.test(code)){finish('Invalid participant link','Ask for a fresh link from the current meeting.');return}
 id=parts[1];slot=Number(parts[2]);guestKey=code
 visible('end');$('reason').textContent='Joining meeting…';$('detail').textContent='Connecting to the host';$('again').hidden=true;$('state').textContent='Connecting…'
 server=write;listen()
}
const heartbeat=setInterval(()=>{
 if(host&&!secret)return
 if(!ready){
   if(!connected&&Date.now()-last>45000)finish('Unable to join','The host could not be reached. Ask the host to check the room and reopen your original invitation.')
   return
 }
 if(Date.now()-ack>22000){socket.close();return}
 write({keepalive:true})
 if(host){
  for(const [ref,c] of clients)if(Date.now()-c.time>30000)receive({type:'leave'},ref)
 }else if(!connected){
  if(checking)return
  if(!shared&&Date.now()-joinedAt>3500&&Date.now()-last<23000){socket.close();return}
  if(Date.now()-joinedAt>20000||Date.now()-last>30000)finish('Room unavailable','Check that the host still has this meeting open.')
  else requestJoin()
 }else if(Date.now()-last>20000)socket.close()
 else server({type:'ping'})
},4000)
function finish(why,detail='No meeting history was saved by SideCue.'){
 if(finished)return;finished=true;clearInterval(heartbeat);clearInterval(clock);lastSent.clear();origin=0;events=[];logbook.length=0;$('historyPanel').close();$('timeline').replaceChildren();clearTimeout(activeTimer)
 if(host)clients.forEach(c=>c.write({type:'end'}));else if(connected)server({type:'leave'})
 clearTimeout(retry);socket?.close()
 $('confirmGuest').hidden=true;clients.clear();users=[];keys=[];guests=[];photo={};$('links').close();visible('end')
 for(const n of ['setup','room','links'])$(n).replaceChildren()
 $('reason').textContent=why;$('detail').textContent=detail;$('state').textContent='Disconnected';$('again').hidden=false
}
$('exit').onclick=()=>{if(!host||confirm('End this meeting for everyone? All links will expire.'))finish(host?'Meeting ended':'You left the meeting')}
$('again').onclick=()=>location.replace("/")
window.addEventListener('pagehide',()=>finish('Meeting closed'))
if(host)visible('setup');else join()
