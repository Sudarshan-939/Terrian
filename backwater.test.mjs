import {shelf,reedBed} from './src/backwater.js'
import {Scene,PerspectiveCamera} from 'three'
import assert from 'node:assert/strict'
const width=360,depth=200,nx=540,nz=300
const height=new Float32Array((nx+1)*(nz+1)),water=height.slice()
const colors=new Float32Array(height.length*3)
const protectedAt=(x,z)=>Math.abs(x-150)<1.9
const noise=(x,z)=>Math.sin(x*1.3+z)*Math.cos(z*.9)
const groundAt=(x,z)=>(z+80)*.23
for(let k=0;k<height.length;k++){
  const z=Math.floor(k/(nx+1))*depth/nz-depth/2
  height[k]=groundAt(0,z)
  water[k]=z+80
}
const initial=height.slice()
const stats=shelf({width,depth,nx,nz,height,water,colors,protectedAt,noise})
assert(stats.cells>40&&stats.fill>0&&stats.cut>0)
for(let k=0;k<height.length;k++){
  const z=Math.floor(k/(nx+1))*depth/nz-depth/2,x=k%(nx+1)*width/nx-width/2
  if(protectedAt(x,z)||x<126||x>=169||z< -93||z>=-66||initial[k]<-.32||water[k]>.64)
    assert.equal(height[k],initial[k])
}
const scene=new Scene()
const planted=reedBed({scene,groundAt,protectedAt,noise})
assert(planted.blades>70&&planted.rootError===0)
const [patch]=scene.children
const [mesh,far,hidden]=patch.children
const camera=new PerspectiveCamera()
scene.updateMatrixWorld()
for(const [range,level] of [[2,mesh],[21,far],[82,hidden],[2,mesh]]){
  camera.position.copy(patch.position)
  camera.position.y=range
  camera.updateMatrixWorld()
  patch.update(camera)
  assert.deepEqual(patch.children.filter(c=>c.visible),[level])
}
assert.equal(far.geometry.index.count,3*planted.farTriangles)
assert.ok(planted.farTriangles<planted.blades)
assert.equal(mesh.geometry.index.count,9*planted.blades)
const pos=mesh.geometry.attributes.position
for(let i=0;i<pos.count;i+=5){
 for(let j=i;j<i+2;j++)assert(pos.getY(j)<groundAt(pos.getX(j),pos.getZ(j)))
}
console.log('Tidal shelf bounds, transport buffer, deep channel and root checks passed',stats,planted)
