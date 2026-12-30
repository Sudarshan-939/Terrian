import {survey} from './shoreline-audit.mjs'
export async function regionAudit(page){
 const water=await survey(page)
 const report=await page.evaluate(async()=>{
  const {roads,groundAt,approachReport,riversW,wAt,MW,MH,NX,NZ,height,waterZones}=await import('/src/terrain.js')
  const {sampleRoadDeck}=await import('/src/world/roadDeck.js')
  const {lots,duneStats}=await import('/src/fillers.js')
  const graph=roads.map(r=>[r.type,Array.from(new Set((r.controls||[]).filter(c=>c.exit).map(c=>roads.indexOf(c.exit.road)))),r.x[0],r.z[0],r.x[r.n-1],r.z[r.n-1],r.len])
  let covered=0,checks=0,worst=[]
  for(const [id,r] of roads.entries())for(let i=0;i<r.n-1;i++){
    const x=(r.x[i]+r.x[i+1])/2,z=(r.z[i]+r.z[i+1])/2,h=sampleRoadDeck(r,i,x,z)
    if(!h)continue
    checks++
    const obstruction=groundAt(x,z)-h.y
    if(obstruction>.003)worst.push([id,i,x,z,obstruction])
  }
  const island=[]
  for(let t=-3;t<=8;t+=.1){
    const x=-250.88435374+t,z=-29.64621677+t*.25
    island.push([x,z,groundAt(x,z),wAt(x,z),groundAt(x,z-1),groundAt(x,z+1)])
  }
  let cliffs=0,maxJump=0,wet=0
  for(let k=0;k<height.length;k++){
    if(height[k]<0)wet++
    for(const q of [k+1,k+NX+1]){
      if(q>=height.length||(q===k+1&&k%(NX+1)===NX)||Math.max(height[k],height[q])>-.4)continue
      const jump=Math.abs(height[k]-height[q])
      if(jump>1)cliffs++
      maxJump=Math.max(maxJump,jump)
    }
  }
  return {duneStats,hotels:lots.filter(p=>p.di===3&&p.id===69).map(({x,y,z,a,r,h,profile,variant,hotelFloors})=>({x,y,z,a,r,h,profile,variant,hotelFloors})),approachReport,graph,island,checks,covered:worst.length,worst:worst.sort((a,b)=>b[4]-a[4]).slice(0,20),cliffs,maxJump,wet,lots:lots.map(l=>[l.x,l.z,l.R,l.id])}
 })
 return {...water,...report}
}
