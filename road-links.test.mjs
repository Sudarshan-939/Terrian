import assert from 'node:assert/strict'
import {joinRoadGroups} from './src/world/roadLinks.js'
const roads=[0,1,2,3,4,5].map(i=>({n:2,len:6,type:i===3?'exp':'street',w:.48,x:i?[0,0]:[-3,3],z:i?[-3,3]:[0,0],y:i===2?[1,1]:[0,0]}))
roads[5].controls=[{at:3,margin:.5}]
const index={crossings(r){
 if(r!==roads[0])return []
 return [2,3,4,5,1].map(n=>({i:0,j:0,x:0,z:0,o:roads[n],sa:3,sb:3,sin:n===4?.33:1}))
}}
const links=joinRoadGroups(roads,index)
assert.deepEqual(links,[{i:0,j:1,x:0,z:0,gap:0}])
assert.equal(roads[0].controls[0].lock,roads[1].controls[0].lock)
assert.equal(roads[0].controls[0].exit.road,roads[1])
assert.equal(joinRoadGroups(roads,index).length,0)
console.log('Matched at-grade junction, shared right of way, no duplicate, overpass, expressway, acute or occupied connections')
