import assert from 'node:assert/strict'
import {clearTriangle,shelfDepth} from './src/coast.js'
for(let i=0;i<18000;i++){
 const d=i*.001,s=shelfDepth(d)
 assert(s>=0&&s<=3.5)
 if(d<5)assert.equal(s,.3*d)
 if(i>0)assert(s>=shelfDepth(d-.001)-1e-10&&s-shelfDepth(d-.001)<.00034)
}
for(const [x,z] of [[.1,.2],[.76,.62],[.5,.5],[0,0]]){
 const arr=new Float32Array(9).fill(.55)
 clearTriangle(arr,2,2,2,2,x,z,.013)
 const k=4
 const h=x+z<=1?(1-x-z)*arr[k]+x*arr[k+1]+z*arr[k+3]:(x+z-1)*arr[k+4]+(1-x)*arr[k+3]+(1-z)*arr[k+1]
 assert(Math.abs(h-.537)<1e-6)
 assert(arr.filter(a=>a<.549).length<=3)
}
console.log('Continuous shelf, bounds and triangle corrections passed')
