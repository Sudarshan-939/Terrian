import {readFileSync} from 'node:fs'
export function components({network}){
 const seen=new Set(),groups=[]
 for(const r of network){
   if(seen.has(r.id))continue
   const ids=[r.id];seen.add(r.id)
   for(const i of ids)for(const c of network[i].controls){
     if(!c.exit)continue
     const {road,stop}=c.exit,other=network[road].controls[stop]
     if(!other||other.exit?.road!==i||network[i].controls[other.exit.stop]!==c)throw Error('Missing reverse connection')
     if(!seen.has(road)){seen.add(road);ids.push(road)}
   }
   groups.push(ids)
 }
 return groups.sort((a,b)=>b.length-a.length)
}
for(const path of process.argv.slice(2)){
 const city=JSON.parse(readFileSync(path)),groups=components(city),main=new Set(groups[0])
 console.log(path,JSON.stringify({network:city.network.length,groups:groups.length,largest:main.size,isolated:groups.filter(c=>c.length===1).length,mainLength:city.network.reduce((v,r)=>v+(main.has(r.id)?r.len:0),0),totalLength:city.network.reduce((v,r)=>v+r.len,0),cars:city.cars.filter(c=>main.has(c.r)).length,total:city.cars.length,unlinkedLong:city.network.filter(r=>!main.has(r.id)&&r.len>25).map(r=>[r.id,r.type,Math.round(r.len)])}))
}
