import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import WebSocket from 'ws'
const key=()=>randomBytes(16).toString('hex')
test('Three independent workers serve a host, P01 and P02', {skip:!process.env.REDIS_URL&&!process.env.CHECK_ISOLATION},async t=>{
 const ports=[31261,31262,31263]
 const ids=ports.map(()=>key())
 const clients=await Promise.all(ports.map(async port=>{
  const proc=spawn(process.execPath,['local.js'],{env:{...process.env,PORT:String(port)},stdio:'inherit'})
  t.after(()=>proc.kill())
  const origin='http://127.0.0.1:'+port
  for(let n=0;n<70;n++){if(await fetch(origin).catch(()=>null))break;await wait(50)}
  const ws=new WebSocket(origin.replace('http','ws')+'/api/ws',{origin})
  const queue=[]
  ws.on('message',buf=>queue.push(JSON.parse(buf)))
  await new Promise((yes,no)=>{ws.once('open',yes);ws.once('error',no)})
  t.after(()=>ws.terminate())
  return {queue,send:m=>ws.send(JSON.stringify(m)),next:async()=>{for(let n=0;n<100;n++){if(queue.length)return queue.shift();await wait(25)}throw Error('Timed out waiting for websocket relay')}}
 }))
 const [host,...guests]=clients
 host.send({role:'host',key:ids[0],invites:ids.slice(1)})
 const {room}=await host.next()
 await Promise.all(guests.map(async (g,index)=>{
   const slot=index+1
   g.send({role:'guest',key:room});await g.next()
   g.send({type:'join',key:ids[slot],slot,session:key(),confirmed:true})
 }))
 if(!process.env.REDIS_URL){await wait(700);assert.equal(host.queue.length,0);console.log('Local-only relay: neither remote guest reached the host');return}
 const peers={}
 for(let n=0;n<2;n++){
  const {ref,data}=await host.next()
  assert.equal(data.key,ids[data.slot])
  peers[data.slot]=ref
  host.send({ref,data:{type:'welcome',me:data.slot}})
 }
 assert.notEqual(peers[1],peers[2])
 assert.equal((await guests[0].next()).data.me,1)
 assert.equal((await guests[1].next()).data.me,2)
 for(let i=1;i<=2;i++){
  host.send({ref:peers[i],data:{type:'cue',text:'private '+i}})
  assert.equal((await guests[i-1].next()).data.text,'private '+i)
  guests[i-1].send({type:'cue',to:0,text:'reply'})
  assert.equal((await host.next()).ref,peers[i])
 }
 await wait(150);assert(guests.every(g=>!g.queue.length))
})
