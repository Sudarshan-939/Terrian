import * as T from 'three';
import {models} from './vehicleCatalogueData.js';
export const catalogue=models;
const byId=new Map(models.map(m=>[m.id,m]));
const material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.56,metalness:.16,side:T.DoubleSide,envMapIntensity:.43});
const geoCache=new Map(), batches=new Map();
const obj=new T.Object3D();
function bytes(b64){let s=atob(b64),a=new Uint8Array(s.length);for(let j=0;j<a.length;j++)a[j]=s.charCodeAt(j);return a;}
function geometry(model,level){
 const key=model.id+'|'+level;if(geoCache.has(key))return geoCache.get(key);
 const t=model[level],p=new Int16Array(bytes(t.p).buffer),pos=Float32Array.from(p,v=>v/8192),col=bytes(t.c),idx=new Uint16Array(bytes(t.i).buffer);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3,true));g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();geoCache.set(key,g);return g;
}
const group=(categories,excluded=()=>false)=>models.filter(m=>categories.includes(m.category)&&!excluded(m));
const isAirboat=m=>m.id.includes('bayou_airboat');
const bikes=group(['chopper','race-bikes','pedal']);
const trucks=group(['all-terrain','topper','leonida-man','patroit','swamp-style'],isAirboat);
const utility=group(['blinged-up','all-terrain','topper','throwback','patroit','swamp-style'],isAirboat);
const sedans=group(['donks','hot-rods','low-raiders','retro','throwback','ultra-luxe','girlypop','law','demolition-derby']);
const sports=group(['clout-chaser','driveshaft-famous','fine-art','powerful','ripped','stock','street-racer','retro','girlypop']);
const shuttle=group(['ambulance','ultra-luxe','law'],m=>!(m.category==='ambulance'||m.id.includes('state_limo')||m.id.includes('swat')||m.id.includes('shooting-brake')));
const aircraft=group(['flight']), military=group(['military']), rail=group(['trains']), boats=models.filter(isAirboat);
export const roadCatalogue=[...new Set([...trucks,...utility,...sedans,...sports,...bikes,...shuttle])];
export function choose(pool,seed){if(!pool.length)return null;const f=(((Math.sin(seed*4723.1+1.29)*44129.38)%1)+1)%1;return pool[Math.floor(f*pool.length)];}
export function roadModel(agent){
 const {seed=0.5,bus}=agent;
 if(agent.catalogueId&&byId.has(agent.catalogueId)){const m=byId.get(agent.catalogueId);if(roadCatalogue.includes(m))return m;}
 if(bus)return choose(shuttle,seed)||choose(utility,seed);
 // Only use narrow two-wheel geometry on normal streets. Simulation keeps
 // the existing conservative car collision envelope and route controller.
 if(!agent.collision&&['street','col','rural'].includes(agent.r?.type)&&seed>.43&&seed<.485)return choose(bikes,seed);
 return choose(seed<.16?trucks:seed<.34?utility:seed>.62?sports:sedans,seed);
}
export function assignRoadCatalogue(agents){
 const active=agents.filter(a=>!a.walk&&!a.inactive),counts=new Map();
 for(const a of active){const m=roadModel(a);if(m){a.catalogueId=m.id;counts.set(m.id,(counts.get(m.id)||0)+1);}}
 for(const m of roadCatalogue){if(counts.has(m.id))continue;const bike=bikes.includes(m),candidate=active.find(a=>!a.bus&&(counts.get(a.catalogueId)||0)>1&&(!bike||['street','col','rural'].includes(a.r?.type))&&byId.get(a.catalogueId)?.category===m.category)||active.find(a=>!a.bus&&(counts.get(a.catalogueId)||0)>1&&(!bike||['street','col','rural'].includes(a.r?.type)));if(candidate){counts.set(candidate.catalogueId,counts.get(candidate.catalogueId)-1);candidate.catalogueId=m.id;counts.set(m.id,1);}}
 return {active:active.length,assigned:counts.size,missing:roadCatalogue.filter(m=>!counts.has(m.id)).map(m=>m.id)};
}
export const aircraftModel=seed=>choose(aircraft,seed);
export const aircraftAt=i=>aircraft[i%aircraft.length];
export const militaryAt=i=>military[i%military.length];
export const aircraftCount=aircraft.length;
export const militaryCount=military.length;
export const militaryModel=seed=>choose(military,seed);
export const boatModel=seed=>choose(boats,seed);
export function railModel(main,side,coach=false){
 const version=main?(side>0?'v1':'v2'):(side>0?'v3':'v4');
 const matching=rail.filter(m=>m.id.includes('/'+version+'/'));
 return (coach?matching.find(m=>m.id.includes('#coach')):matching.find(m=>!m.id.includes('#coach')))||matching[0]||choose(rail,side);
}
function fitted(model,L,W,H){
 const [width,height,length]=model.dims;
 // Preserve the native silhouette and fit the old physical envelope; height
 // and width caps ensure replacements don't extend through adjacent lanes or decks.
 return [Math.min(L,W*length/width),Math.min(L,H*length/height),L];
}
export function staticCatalogueMesh(model,L,W,H,level='mid',preserveAspect=false){
 if(!model)return null;const mesh=new T.Mesh(geometry(model,level),material);mesh.name='Catalogue '+model.id;const dims=fitted(model,L,W,H);mesh.scale.set(...(preserveAspect?Array(3).fill(Math.min(...dims)):dims));mesh.receiveShadow=true;mesh.castShadow=true;return mesh;
}
export function beginCatalogueFrame(){for(const b of batches.values())b.mesh.count=0;}
export function endCatalogueFrame(){for(const b of batches.values()){if(!b.mesh.count)continue;const a=b.mesh.instanceMatrix;a.clearUpdateRanges();a.addUpdateRange(0,b.mesh.count*a.itemSize);a.needsUpdate=true;}}
function bFor(scene,model,level){const key=model.id+'|'+level;let b=batches.get(key);
 if(!b){const m=new T.InstancedMesh(geometry(model,level),material,48);m.name='Catalogue '+key;m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=level==='near';m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);b={mesh:m,scene};batches.set(key,b);}
 if(b.mesh.count>=b.mesh.instanceMatrix.count){const old=b.mesh,m=new T.InstancedMesh(old.geometry,material,old.instanceMatrix.count*2);m.name=old.name;m.frustumCulled=false;m.receiveShadow=old.receiveShadow;m.castShadow=old.castShadow;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceMatrix.array.set(old.instanceMatrix.array);m.count=old.count;scene.remove(old);old.dispose();scene.add(m);b.mesh=m;}
 return b.mesh;
}
export function drawCatalogueRoad(scene,agent,x,y,z,yaw,pitch,distance,L,W,H){
 const model=roadModel(agent);if(!model)return false;
 const level=distance<1.56?'near':distance<18?'mid':'far';
 const m=bFor(scene,model,level);
 obj.position.set(x,y,z);obj.rotation.set(pitch,yaw,0,'YXZ');obj.scale.set(...fitted(model,L,W,H));obj.updateMatrix();m.setMatrixAt(m.count++,obj.matrix);
 return true;
}
export const catalogueStats=()=>({models:models.length,roads:roadCatalogue.length,aircraft:aircraft.length,rail:rail.length,boats:boats.length,military:military.length,activeBatches:[...batches.values()].filter(b=>b.mesh.count).length,instances:[...batches.values()].reduce((s,b)=>s+b.mesh.count,0)});
