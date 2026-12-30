import assert from 'node:assert/strict'
import {watershed} from './src/watershed.js'
const nx=500,nz=280
function trial(){
 const height=Float32Array.from({length:(nx+1)*(nz+1)},(_,k)=>5+2*Math.cos(k%(nx+1)*.25))
 const water=new Float32Array(height.length).fill(15)
 const colors=new Float32Array(height.length*3)
 const original=height.slice()
 const protectedAt=(x,z)=>Math.abs(x+185)<4||Math.abs(z+75)<2
 for(let i=0;i<height.length;i+=107)water[i]=0
 const stats=watershed({nx,nz,width:nx,depth:nz,height,water,colors,protectedAt,noise:(x,y)=>Math.sin(x+2*y)})
 assert.ok(stats.uplift>1&&stats.cells>2000&&stats.cut>0&&stats.wet>0)
 assert.ok(Math.abs(stats.eroded-stats.deposited-stats.exportSediment)<1e-7)
 for(let i=0;i<height.length;i++){
   const x=i%(nx+1)-250,z=Math.floor(i/(nx+1))-140
   assert(Number.isFinite(height[i]))
   if(protectedAt(x,z)||x>=-118||water[i]===0||z>100||z< -123){
     assert.equal(height[i],original[i])
     assert.equal(colors[i*3],0)
   }
 }
 return {height,stats}
}
const a=trial()
assert.deepEqual(a,trial())
console.log('Grid protection, sediment balance and repeatability passed',a.stats)
