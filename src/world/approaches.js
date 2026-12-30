import {ROAD_TOP,sampleRoadDeck} from './roadDeck.js'

// Surveyed T junctions. Guard by endpoint positions so a change to the
// road list cannot accidentally join two unrelated spans.
const sites=[
  [-189.93,-73.2,'rural','rural'],
  // Recovery must finish before the next ramp, 35.9 units south.
  [123.54,-105.8,'rural','art',33],
  [-207.3,-43.2,'rural','art'],
  [157.8,-2.4,'rural','art'],
]
export function liftApproach(r,station,target,radius=.26,limit=Infinity){
  const gap=target-ROAD_TOP[r.type]
  let lifted=0
  for(let j=0;j<r.n;j++){
    const run=Math.max(0,Math.abs(r.s[j]-station)-radius)
    // A rounded crown meets the original grade without cutting below
    // terrain, changing lanes, or running a new road through a parcel.
    const drop=run<.6?run*run/1.2:run-.3
    // Preserve the existing profile near the next grade-separated
    // crossing. Allow at most 1.8 percentage points of recovery grade.
    const headroom=.018*Math.max(0,limit-Math.abs(r.s[j]-station))
    const floor=Math.min(gap-r.slope*drop,r.y[j]+headroom)
    if(floor>r.y[j]){r.y[j]=floor;lifted++}
  }
  return lifted
}
export function fitApproaches(roads,index){
  const report=[]
  for(const [u,v,from,to,limit] of sites){
    const r=roads.find(o=>o.type===from&&Math.hypot(o.x[0]-u,o.z[0]-v)<.25)
    if(!r)continue
    const x=r.x[0],z=r.z[0],source=r.y[0]+ROAD_TOP[r.type]
    let best
    index.near(x,z,.02,(o,j)=>{
      if(o===r||o.type!==to)return false
      const h=sampleRoadDeck(o,j,x,z)
      if(!h)return false
      const dx=o.x[j+1]-o.x[j],dz=o.z[j+1]-o.z[j]
      const t=Math.max(0,Math.min(1,((x-o.x[j])*dx+(z-o.z[j])*dz)/(dx*dx+dz*dz||1)))
      const d=Math.hypot(x-o.x[j]-dx*t,z-o.z[j]-dz*t)
      if(d<.2&&(!best||d<best.d))best={o,j,d,y:h.y,s:o.s[j]+t*(o.s[j+1]-o.s[j])}
      return false
    })
    if(!best||Math.abs(source-best.y)>2)continue
    // A single matched point can leave a step where the opposite
    // tyre crosses. Level both ribbons over their whole shared patch.
    const radius=1.92
    const peak=(road,s)=>road.s.reduce((hi,d,i)=>
      Math.abs(d-s)<radius+.45?Math.max(hi,road.y[i]+ROAD_TOP[road.type]):hi,-Infinity)
    const level=Math.max(peak(r,0),peak(best.o,best.s))
    const n=liftApproach(r,0,level,radius)+liftApproach(best.o,best.s,level,radius,limit)
    const finish=sampleRoadDeck(best.o,best.j,x,z)
    report.push({x,z,n,before:Math.abs(source-best.y),after:Math.abs(r.y[0]+ROAD_TOP[r.type]-finish.y)})
  }
  return report
}
