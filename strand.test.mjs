import assert from 'node:assert/strict'
import {strandHotel} from './src/buildings/strand.js'
let peak=0
for(let i=0;i<360;i++){
 const p={variant:i/360,h:1.47+3.3*((i*13)%359)/359,r:.45+(i%13)/13,profile:[1,.82+.49*(i%17)/17,1]}
 let lobby,parts=[]
 const n=strandHotel(p,(...piece)=>parts.push(piece),(...args)=>{assert(!lobby);lobby=args})
 assert(n>=3&&n<=12)
 const floors=parts.filter(([c,x,y,z,w,h,d])=>w>1&&d>.94&&h>.05&&c===lobby[5])
 assert.equal(floors.length,n)
 let y=lobby[4]
 for(const f of floors){
   assert(Math.abs(f[2]-y)<1e-6)
   y+=f[5]
 }
 assert(Math.abs(y-p.h-.12)<1e-6)
 for(const [c,x,y,z,w,h,d] of parts){
   assert(Number.isFinite(c+x+y+z+w+h+d)&&w>0&&h>0&&d>0)
   assert(Math.abs(x)+w/2<=.98&&Math.abs(z)+d/2<=.98)
   assert(y>=lobby[4])
 }
 peak=Math.max(peak,parts.length)
}
console.log('360 profiles with supported storeys, unchanged ground level and parcel bounds. Maximum parts',peak)
import {strandDunes} from './src/world/dunes.js'
const sand={groundAt:(x,z)=>(120-z)/10,wAt:(x,z)=>120-z,sandy:(x,z)=>z<120,hash:n=>Math.sin(n)**2,clear:x=>x<0}
const foliage=[],plots=[]
const stats=strandDunes({...sand,part:(...args)=>foliage.push(args),palmAt:(x,y,z)=>plots.push([x,y,z])})
assert(stats.grasses>0&&stats.palms>0&&stats.lowest>=2.1)
for(const [shape,mat,tint,x,y,z,w,h,d] of foliage){
 assert(x<.5&&Math.abs(y-h/2-sand.groundAt(x,z)+.009)<1e-6)
}
for(const [x,y,z] of plots)assert(x<0&&sand.groundAt(x,z)===y)
console.log('Synthetic backshore setback and separate root heights passed')
