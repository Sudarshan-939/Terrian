import {readFileSync} from 'node:fs'
import {fitApproaches} from './src/world/approaches.js'
import {sampleRoadDeck} from './src/world/roadDeck.js'
const {network}=JSON.parse(readFileSync(process.argv[2]))
for(const r of network)r.slope=.1
const index={near(x,z,d,f){
 for(const r of network)for(let i=0;i<r.n-1;i++)if(Math.hypot(r.x[i]-x,r.z[i]-z)<3)f(r,i)
}}
const ys=network.map(r=>r.y.slice())
const result=fitApproaches(network,index)
for(const h of result){
  const r=network.find(r=>r.x[0]===h.x&&r.z[0]===h.z)
  let o,max=0,samples=0
  index.near(h.x,h.z,0,(a,i)=>{if(a!==r&&sampleRoadDeck(a,i,h.x,h.z))o=a})
  for(let j=0;j<9;j++){
    const dx=r.z[j+1]-r.z[j],dz=r.x[j]-r.x[j+1],length=Math.hypot(dx,dz)
    for(const k of [-.25,0,.25]){
      const x=r.x[j]+k*r.w*dx/length,z=r.z[j]+k*r.w*dz/length
      const a=sampleRoadDeck(r,j,x,z)||sampleRoadDeck(r,j-1,x,z)
      if(!a)continue
      for(let i=0;i<o.n-1;i++){
        const b=sampleRoadDeck(o,i,x,z)
        if(!b)continue
        samples++;max=Math.max(max,Math.abs(a.y-b.y))
      }
    }
  }
  console.log(r.id,o.id,h.n,h.before.toFixed(3),h.after.toFixed(4),samples,max.toFixed(4))
}
for(const r of network){
 const touched=new Set(),risk=new Set()
 let changes=0
 for(let i=0;i<r.n;i++){
   if(Math.abs(ys[r.id][i]-r.y[i])<.0001)continue
   changes++
   index.near(r.x[i],r.z[i],0,(o,j)=>{
    if(o===r||Math.hypot(o.x[j]-r.x[i],o.z[j]-r.z[i])>(o.w+r.w)*.5)return
    touched.add(o.id)
    if(Math.abs(o.y[j]-r.y[i])<.46&&Math.abs(ys[o.id][j]-ys[r.id][i])>=.46)risk.add(o.id)
   })
 }
 if(changes)console.log('road',r.id,changes,'touch',[...touched],'lost gap',[...risk])
}
