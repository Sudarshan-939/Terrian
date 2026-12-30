import assert from 'node:assert/strict'
import {capacity,signGrid} from './src/world/signGrid.js'
for(const count of [1,255,256,257,511,capacity]){
 const sheet=signGrid(count),seen=new Set()
 for(let i=0;i<count;i++){
  const {u,v,uv}=sheet.cell(i)
  assert(u+256<=sheet.width&&(v+64)*sheet.scale<=sheet.height)
  const [l,b]=uv(0,0),[r,t]=uv(1,1)
  assert(l>0&&l<r&&r<1&&b>0&&b<t&&t<1)
  assert(Math.abs(l*sheet.width-u-2)<1e-7)
  assert(Math.abs((1-t)*sheet.height-(v+2)*sheet.scale)<1e-7)
  seen.add([u,v].join())
 }
 assert.equal(seen.size,count)
 assert.throws(()=>sheet.cell(count))
}
console.log('Distinct, fully bounded sign rectangles and UVs for 1, 255, 256, 257, 511 and 512 labels')
