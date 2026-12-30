import {regionAudit} from './region-audit.mjs'
import {exposeSurvey} from './shoreline-audit.mjs'
import {chromium} from 'playwright-core'
import {browserOptions} from './browser-options.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const prefix=process.argv[2],touch=process.argv.includes('--touch')
const browser=await chromium.launch({...browserOptions(),args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:576,height:324},isMobile:touch,hasTouch:touch})
 page.setDefaultTimeout(600000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
 await page.route('**/src/main.js',async route=>{
   const response=await route.fetch()
   let source=await response.text()
   if(process.env.TIDAL||process.env.REGION)source=source.replace('if(!developer)motion(camera,0,0); renderCity(camera);','')
   const src=source.replace('renderer.setAnimationLoop(() => {','window.step = () => {').replace('});\n\n// Optional','};\n\n// Optional')
   await route.fulfill({response,body:src})
 })
 if(process.env.OLD_STRAND){
   const {readFile}=await import('node:fs/promises')
   for(const name of ['buildings.js','fillers.js']){
     const body=await readFile(process.env.OLD_STRAND+'/'+name,'utf8')
     await page.route('**/src/'+name,route=>route.fulfill({contentType:'text/javascript',body}))
   }
 }
 if(process.env.NETWORK)await (await import('./capture-network.mjs')).captureNetwork(page)
 if(process.env.REGION)await exposeSurvey(page)
 await page.goto(process.env.ENTRY||'http://127.0.0.1:8027/?local')
 await page.waitForSelector('#ready',{state:'attached'})
 await page.evaluate(async()=>{
   const load=n=>import('/src/'+n+'.js')
   const [terrain,cam,play,drive,mats,trees,lighting,roads,engine]=await Promise.all(['terrain','cameras','play','drive','materials','world/trees','lighting','roads','engine'].map(load))
   window.atlas={terrain,cam,play,drive,mats,trees,lighting,roads,engine}
 })
 if(process.env.NETWORK)await writeFile(process.env.NETWORK,await page.evaluate(()=>window.network))
 if(process.env.REGION)await writeFile(prefix+'.json',JSON.stringify(await regionAudit(page)))
 const step=n=>page.evaluate(n=>{
   const {cam,play,drive}=atlas
   for(let i=0;i<n;i++)cam.update(1/60)
   return {move:play.hero.travel,dir:cam.camera.quaternion.toArray(),drone:cam.droneView,drive:drive.player.active,stick:!!document.getElementById('touchStick')}
 },n)
 const init=await step(2)
 assert.equal(init.stick,touch)
 assert(!init.drive&&!init.drone)
 console.log('start',init)
 if(touch){
   await page.screenshot({path:prefix+'-touch.jpg'})
   const client=await page.context().newCDPSession(page)
   const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
   const box=await page.locator('#touchStick').boundingBox()
   const finger={id:1,x:box.x+box.width/2,y:box.y+14}
   await send('touchStart',finger)
   await send('touchStart',finger,{id:2,x:150,y:353})
   await send('touchMove',finger,{id:2,x:216,y:366})
   await page.waitForTimeout(130)
   await step(25)
   await send('touchEnd')
 }else{
   await page.keyboard.down('w');await step(25);await page.keyboard.up('w')
   await page.mouse.click(278,159)
   await page.waitForFunction(()=>!!document.pointerLockElement)
   await page.mouse.move(354,175,{steps:3})
   await page.evaluate(()=>document.exitPointerLock())
 }
 const moved=await step(28)
 console.log('travel/look',moved)
 assert(moved.move>init.move+.04)
 assert(2*Math.acos(Math.min(1,Math.abs(moved.dir.reduce((a,v,i)=>a+v*init.dir[i],0))))>.02)
 for(const [key,id] of [['v','drone'],['v','human'],['f','drive'],['f','human']]){
   if(touch)await page.locator('#'+id).tap()
   else await page.keyboard.press(key)
   const s=await step(42)
   console.log(id,s.drive,s.drone)
   assert.equal(s.drive,id==='drive')
   assert.equal(s.drone,id==='drone')
 }
 const scenes=process.env.REGION==='front'?await page.evaluate(async()=>{
   const {lots}=await import('/src/fillers.js')
   const hotels=lots.filter(p=>p.di===3&&p.id===69)
   function view(name,x,z,u,v,t,aim){
     const p=hotels.slice().sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]
     const c=Math.cos(p.a),s=Math.sin(p.a)
     return [name,[p.x+p.r*(c*u+s*t),p.y+p.r*v,p.z+p.r*(c*t-s*u)],[p.x,p.y+p.r*aim,p.z]]
   }
   return [view('hotel',-7.6,99.3,1.8,1.36,3.4,1.2),
      view('terrace',-45.4,87,-1.5,2.2,3.2,1.25),
      view('street',-7.6,99.3,-.95,.26,2.1,.58),
      ['strand',[-15,3,126],[-29,1,112]],
      view('lobby',-7.6,99.3,.35,.24,2.28,.86)]
 }):process.env.REGION==='grade'?[
 ['ridge',[132,9,-99],[123.5,4.9,-105.8]],
 ['turn',[127,6.24,-105.2],[123,5.8,-105.9]],
 ['south',[161,3.6,1],[157.8,1.15,-2.4]],
 ['west',[-205,8.1,-40],[-207.3,5.7,-43.2]]
 ]:process.env.REGION?[
 ['sound',[-244,4,-31],[-253,.1,-30]],
 ['mouth',[-223,4,-23],[-212,.1,-20]],
 ['strand',[-15,3,126],[-29,1,112]],
 ['center',[12,2.2,11],[5,.5,13]]
 ]:process.env.TIDAL?[
 ['creek',[148,2.2,-78],[151,.15,-74]],
 ['shore',[145,1.04,-78],[141,.08,-76]],
 ['inlet',[165,3.5,-72],[156,0,-75]],
 ]:[
 ['range',[-154,20,-57],[-194,5,-91]],
 ['divide',[-201,13,-64],[-184,6,-99]],
 ['westfield',[-149,8,-31],[-168,1,-49]],
 ['estuary',[-118,10,-30],[-139,1,-44]],
 ['foothill',[-169,10,7],[-176,2,35]],
 ['east',[124,11,-47],[99,.5,-46]]
 ]
 if(!touch)for(const [label,eye,target] of scenes){
   if(process.env.SHOTS&&!process.env.SHOTS.split(',').includes(label))continue
   const {image,...metrics}=await page.evaluate(({eye,target})=>{
     const {cam,terrain,mats,trees,lighting,roads,engine}=atlas
     const c=cam.camera,{renderer,uniforms,groundAt}=terrain
     c.position.set(...eye);c.lookAt(...target);c.near=.03;c.fov=53;c.updateProjectionMatrix()
     renderer.info.reset();uniforms.time.value=3
     mats.detailLevel(c);trees.treeDetail(c);lighting.lighting(c,0);roads.motion(c,3,0);engine.renderCity(c)
     const image=renderer.domElement.toDataURL('image/jpeg',.95)
     return {image,marsh:terrain.marshStats,clearance:c.position.y-groundAt(c.position.x,c.position.z),gl:renderer.getContext().getError(),...renderer.info.render}
   },{eye,target})
   console.log(label,metrics)
   await writeFile(prefix+'-'+label+'.jpg',Buffer.from(image.split(',')[1],'base64'))
   if(process.env.TIDAL&&metrics.marsh){
     assert(metrics.marsh.cells>0&&metrics.marsh.blades>0)
     assert.equal(metrics.marsh.rootError,0)
   }
   assert.equal(metrics.gl,0);assert(metrics.clearance>0)
 }
 assert.deepEqual(errors,[])
 console.log('passed',touch?'touch':'desktop')
}finally{await browser.close()}
