import {giveWay} from './traffic.js'
import {sampleRoadDeck} from './roadDeck.js'

// Existing paired exits are the authority for traffic routing. Select a
// forest of real deck intersections joining previously separate groups.
export function joinRoadGroups(roads,index){
  const ids=new Map(roads.map((r,i)=>[r,i]))
  const parent=roads.map((_,i)=>i)
  const find=i=>parent[i]===i?i:parent[i]=find(parent[i])
  const join=(i,j)=>{parent[find(i)]=find(j)}
  for(const [i,r] of roads.entries())for(const c of r.controls||[]){
    if(c.exit&&ids.has(c.exit.road))join(i,ids.get(c.exit.road))
  }
  const candidates=[]
  const allowed=r=>r.type!=='exp'&&r.type!=='ramp'
  const room=(r,s)=>Math.max(s,r.len-s)>1.8
  const free=(r,s)=>(r.controls||[]).every(c=>Math.abs(s-c.at)>1.65)
  for(const [i,r] of roads.entries()){
    if(!allowed(r))continue
    for(const h of index.crossings(r)){
      const o=h.o,j=ids.get(o)
      if(j===undefined||i>=j||find(i)===find(j)||!allowed(o)||h.sin<.64)continue
      if(!room(r,h.sa)||!room(o,h.sb)||!free(r,h.sa)||!free(o,h.sb))continue
      const a=sampleRoadDeck(r,h.i,h.x,h.z),b=sampleRoadDeck(o,h.j,h.x,h.z)
      if(!a||!b)continue
      const gap=Math.abs(a.y-b.y)
      if(gap>.03)continue
      // Prefer perpendicular junctions with full approaches on both sides.
      const clearance=Math.min(h.sa,r.len-h.sa,h.sb,o.len-h.sb)
      candidates.push({i,j,h,gap,score:h.sin+Math.min(1,clearance)*.35-gap*10})
    }
  }
  // A centreline can stop within the junction without crossing the
  // host centreline. Test the actual support triangle at that endpoint.
  if(index.near)for(const [i,r] of roads.entries()){
    if(!allowed(r)||r.len<2.1)continue
    for(const end of [0,r.n-1]){
      const x=r.x[end],z=r.z[end],sa=r.s[end]
      if(!free(r,sa))continue
      index.near(x,z,.01,(o,k)=>{
        const j=ids.get(o)
        if(j===undefined||find(i)===find(j)||!allowed(o))return false
        const dx=o.x[k+1]-o.x[k],dz=o.z[k+1]-o.z[k]
        const t=Math.max(0,Math.min(1,((x-o.x[k])*dx+(z-o.z[k])*dz)/(dx*dx+dz*dz||1)))
        const sb=o.s[k]+t*(o.s[k+1]-o.s[k])
        if(Math.min(sb,o.len-sb)<1.1||!free(o,sb))return false
        const a=sampleRoadDeck(r,end?end-1:0,x,z),b=sampleRoadDeck(o,k,x,z,.06)
        if(!a||!b||Math.abs(a.y-b.y)>.03)return false
        const n=end?end-1:1,ux=r.x[n]-x,uz=r.z[n]-z
        const sin=Math.abs(dx*uz-dz*ux)/(Math.hypot(dx,dz)*Math.hypot(ux,uz)||1)
        if(sin>.52)candidates.push({i,j,h:{x,z,sa,sb},gap:Math.abs(a.y-b.y),score:sin-.3})
        return false
      })
    }
  }
  const added=[]
  for(const {i,j,h,gap} of candidates.sort((a,b)=>b.score-a.score)){
    if(find(i)===find(j)||!free(roads[i],h.sa)||!free(roads[j],h.sb))continue
    giveWay(roads[i],h.sa,roads[j],h.sb)
    join(i,j)
    added.push({i,j,x:h.x,z:h.z,gap})
  }
  return added
}
