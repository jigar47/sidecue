import {EventEmitter} from 'node:events'
import http from 'node:http'
import {randomBytes, createHash} from 'node:crypto'
import {WebSocketServer} from 'ws'
import Redis from 'ioredis'

const valid = s => typeof s==='string' && /^[0-9a-f]{32}$/.test(s)
const address = secret => createHash('sha256').update(secret).digest('hex').slice(0,32)
const options = {maxRetriesPerRequest:1,enableOfflineQueue:false,connectTimeout:5000}
// For small deployments with no external service, only peers on the same
// warm function instance can see one another. No queues or saved messages.
const bus=new EventEmitter()
function memory(){
 const adapter=new EventEmitter()
 let channel
 const forward=msg=>adapter.emit('message',channel,msg)
 adapter.status='ready'
 adapter.subscribe=name=>{channel=name;bus.on(name,forward)}
 adapter.publish=(name,msg)=>Promise.resolve(bus.emit(name,msg))
 adapter.disconnect=()=>{if(channel)bus.off(channel,forward)}
 return adapter
}
function whenReady(client){
 if(client.status==='ready')return Promise.resolve()
 return new Promise((resolve,reject)=>{
  function done(error){
   clearTimeout(timer)
   client.off('ready',ok);client.off('error',fail);client.off('end',fail)
   if(error)reject(error);else resolve()
  }
  const ok=()=>done(),fail=()=>done(Error('Relay unavailable'))
  const timer=setTimeout(fail,6000)
  client.once('ready',ok);client.once('error',fail);client.once('end',fail)
 })
}
let publisher
function redis(){
  const uri=process.env.REDIS_URL
  if(!uri)return memory()
  if( (process.env.VERCEL && !uri.startsWith('rediss://'))) throw Error('Configure REDIS_URL')
  const client=new Redis(uri,options)
  client.on('error',()=>{}) // Never print connection strings or payloads.
  return client
}
export function createRelay(){
 const server=http.createServer((req,res)=>res.writeHead(426).end())
 const wss=new WebSocketServer({server,maxPayload:1024*1024,perMessageDeflate:false})
 wss.on('connection',(socket,req)=>{
  try{if(new URL(req.headers.origin).host!==req.headers.host)return socket.close(1008)}catch{return socket.close(1008)}
  const ref=randomBytes(16).toString('hex')
  let invites,sub,role,room,live=false,budget=40
  const timer=setInterval(()=>{if(!role)socket.close(1008);budget=40},5000)
  const send=obj=>{if(socket.readyState===1)socket.send(JSON.stringify(obj))}
  const shutdown=()=>socket.close(1011,'Relay unavailable')
  socket.on('error',()=>socket.terminate())
  socket.on('close',()=>{
    clearInterval(timer)
    sub?.disconnect()
    if(live&&role==='guest')publisher.publish('sc:'+room+':host',JSON.stringify({ref,data:{type:'leave'}})).catch(()=>{})
  })
  socket.on('message',async raw=>{
   try{
    const m=JSON.parse(raw)
    if(!role){
      if(!['guest','host'].includes(m.role)||!valid(m.key))return socket.close(1008)
      role=m.role
      if(role==='host'){
       if(!Array.isArray(m.invites)||m.invites.length<1||m.invites.length>30||!m.invites.every(valid)||new Set(m.invites).size!==m.invites.length)return socket.close(1008)
       invites=m.invites
      }
      room=role==='host'?address(m.key):m.key
      const topic='sc:'+room+':'+(role==='host'?'host':ref)
      publisher??=redis()
      sub=redis()
      sub.on('close',shutdown)
      sub.on('message',(_,msg)=>{
        if(socket.readyState!==1)return
        if(role==='host'){
         const {ref:guest,data}=JSON.parse(msg)
         if(data.type==='join'&&(!Number.isInteger(data.slot)||data.slot<1||!valid(data.key)||invites[data.slot-1]!==data.key)){
           publisher.publish('sc:'+room+':'+guest,JSON.stringify({data:{type:'end',why:'Invalid participant link',detail:'Ask the host for the complete link for your name.'}})).catch(shutdown)
           return
         }
        }
        socket.send(msg)
      })
      await Promise.all([whenReady(sub),whenReady(publisher)])
      if(socket.readyState!==1)return
      await sub.subscribe(topic)
      if(socket.readyState!==1)return
      live=true;send({ready:true,room,shared:Boolean(process.env.REDIS_URL)});return
    }
    if(!live || socket.readyState!==1)return
    if(m.keepalive){send({alive:true});return}
    if(role==='host'){
      if(!valid(m.ref)||!m.data)return
      await publisher.publish('sc:'+room+':'+m.ref,JSON.stringify({data:m.data}))
    }else{
      if(--budget<0||raw.length>4096||!['join','leave','cue','ping'].includes(m.type))return socket.close(1008)
      const receivers=await publisher.publish('sc:'+room+':host',JSON.stringify({ref,data:m}))
      if(!receivers&&m.type!=='leave')send({unreachable:true})
    }
   }catch{shutdown()}
  })
 })
 return server
}
export default createRelay()
