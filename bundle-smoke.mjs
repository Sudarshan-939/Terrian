import {chromium} from 'playwright-core'
import {browserOptions} from './browser-options.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({...browserOptions(),args:['--enable-unsafe-swiftshader']})
const html=await readFile(process.argv[2])
const server=createServer((req,res)=>{
 if(req.url!=='/'){res.writeHead(204);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(600000)
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('body#ready')
 const obs=await p.evaluate(()=>({
   modes:['human','drive','drone'].filter(id=>document.getElementById(id)),
   stick:!!document.querySelector('#touchStick'),
   canvas:document.querySelectorAll('canvas').length,
   gl:Array.from(document.querySelectorAll('canvas')).map(c=>c.getContext('webgl2')).filter(Boolean).map(c=>c.getError())
 }))
 console.log(obs,errors)
 assert(obs.stick&&obs.modes.length===3&&obs.gl.length>0&&obs.gl.every(x=>x===0))
 assert.deepEqual(errors,[])
 console.log('Standalone entry ready with touch controls')
}finally{server.close();await browser.close()}
