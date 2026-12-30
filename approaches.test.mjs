import assert from 'node:assert/strict'
import {liftApproach,fitApproaches} from './src/world/approaches.js'
const road=(type,x,z,y)=>({type,x,z,y,n:x.length,s:x.map((_,i)=>i*.25),slope:.1,w:1})
const src=road('rural',Array(160).fill(123.54),Array.from({length:160},(_,i)=>-105.8+i*.25),Array(160).fill(4))
const host=road('art',[123.29,123.54,123.79],[-105.8,-105.8,-105.8],[5.85,5.85,5.85])
const grid={near(x,z,r,callback){callback(host,0);callback(host,1)}}
const report=fitApproaches([src,host],grid)
assert.equal(report.length,1)
assert(report[0].after<1e-6&&report[0].before>1.8)
for(let i=1;i<src.n;i++)assert(Math.abs(src.y[i]-src.y[i-1])<=.0250001)
assert.equal(src.y.at(-1),4)
assert.equal(liftApproach(src,0,3),0)
const unrelated={...src,x:src.x.map(v=>v+1)}
assert.equal(fitApproaches([unrelated,host],grid).length,0)
console.log('Deck heights meet, slope within 10%, no cuts and coordinate guard passed')
