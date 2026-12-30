import assert from 'node:assert/strict';import * as T from 'three';
import {catalogue,roadCatalogue,roadModel,aircraftModel,railModel,boatModel,militaryModel,staticCatalogueMesh,drawCatalogueRoad,beginCatalogueFrame,endCatalogueFrame,catalogueStats} from './src/vehicleCatalogue.js';
assert.equal(catalogue.length,149,'145 source models across 140 nonempty HTML files, plus four coach variants');
assert.equal(new Set(catalogue.map(m=>m.id)).size,catalogue.length);
const covered=new Set();
for(let i=0;i<20000;i++){const seed=(i+.5)/20000;for(const bus of [false,true]){const m=roadModel({seed,bus,r:{type:'street'}});assert.ok(m);covered.add(m.id);}}
const unassigned=roadCatalogue.filter(m=>!covered.has(m.id));assert.deepEqual(unassigned.map(m=>m.id),[]);
for(const model of catalogue){
 for(const tier of ['near','mid','far']){
   const m=staticCatalogueMesh(model,.4,.16,.14,tier),g=m.geometry,box=new T.Box3().setFromObject(m);
   assert.ok(g.index.count>0&&g.index.count%3===0,model.id);
   assert.ok(g.attributes.position.array.every(Number.isFinite),model.id);
   assert.ok(g.attributes.normal.array.every(Number.isFinite),model.id);
   assert.ok(g.index.array.every(i=>i<g.attributes.position.count),model.id);
   assert.ok(box.min.y>=-.002&&box.max.y<=.142,model.id+' vertical fit');
   assert.ok(box.min.x>=-.082&&box.max.x<=.082,model.id+' width fit');
   assert.ok(box.min.z>=-.202&&box.max.z<=.202,model.id+' length fit');
 }
}
for(let i=0;i<10;i++){assert.ok(aircraftModel(i/10));assert.ok(boatModel(i/10));assert.ok(militaryModel(i/10));}
for(const main of [true,false])for(const side of [-1,1])for(const coach of [true,false])assert.ok(railModel(main,side,coach));
const scene=new T.Scene();beginCatalogueFrame();for(let i=0;i<3100;i++){let agent={seed:(i+.5)/3100,r:{type:'street'},bus:i%10===0};assert.ok(drawCatalogueRoad(scene,agent,i,2,0,.5,.04,i%3===0?0:i%3===1?12:200,.35,.16,.13));}endCatalogueFrame();assert.equal(catalogueStats().instances,3100);beginCatalogueFrame();endCatalogueFrame();assert.equal(catalogueStats().instances,0);
console.log('Catalogue regression:',catalogue.length,'verified models,',roadCatalogue.length,'road vehicles reachable by seed, all LOD bounds finite, 3,100 instances and frame reset pass.');
