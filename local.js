import server from './api/ws.js'
import {readFile} from 'node:fs/promises'
server.removeAllListeners('request')
server.on('request',async(req,res)=>{
 const pathname=req.url.split('?')[0]; const file=pathname==='/'||pathname.startsWith('/room/')?'index.html':pathname.slice(1)
 if(!/^[\w.-]+$/.test(file))return res.writeHead(404).end()
 try{
  const body=await readFile(new URL('./public/'+file,import.meta.url))
  res.setHeader('Content-Type',({png:'image/png',css:'text/css','html':'text/html; charset=utf-8',js:'text/javascript',woff2:'font/woff2'})[file.split('.').pop()]||'text/plain')
  res.end(body)
 }catch{res.writeHead(404).end()}
})
server.listen(Number(process.env.PORT||3000),'127.0.0.1')
