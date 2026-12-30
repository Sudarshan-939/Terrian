import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
const project=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const catalogue=path.resolve(process.argv[2]||'../Game-Vehicles-Source-20261230');
const output=path.resolve(process.argv[3]||path.join(project,'vehicle-import'));
const limit=Number(process.env.VEHICLE_LIMIT||0), filter=process.env.VEHICLE_FILTER||'';
fs.mkdirSync(output,{recursive:true});
const stubShim='import * as R from "/three/build/three.module.js"; export * from "/three/build/three.module.js"; window.__THREE=R; window.__scenes??=[]; export class Scene extends R.Scene { constructor(...a){super(...a);window.__scenes.push(this);} } export class WebGLRenderer { constructor(o={}){this.domElement=o.canvas||document.createElement("canvas");this.shadowMap={};this.capabilities={getMaxAnisotropy:()=>1,isWebGL2:true};this.info={render:{},memory:{},reset(){}};this.xr={enabled:false};this.outputColorSpace=R.SRGBColorSpace;this.toneMappingExposure=1;this.autoClear=true;this._size=new R.Vector2(innerWidth,innerHeight);this._target=null;this._ratio=1;this.state={};} setSize(w,h){this._size.set(w,h);this.domElement.width=w;this.domElement.height=h;} setPixelRatio(r){this._ratio=r;} getPixelRatio(){return this._ratio;} getSize(v){return v.copy(this._size);} getDrawingBufferSize(v){return v.copy(this._size);} getContext(){return {}; } getRenderTarget(){return this._target;} setRenderTarget(t){this._target=t;} render(){} clear(){} setAnimationLoop(){} getClearColor(v){return v.set(0);} getClearAlpha(){return 1;} setClearColor(){} setClearAlpha(){} setViewport(){} setScissor(){} setScissorTest(){} dispose(){} compile(){} } export class PMREMGenerator {constructor(){} fromScene(){return {texture:new R.Texture()};} fromEquirectangular(){return {texture:new R.Texture()};} dispose(){} compileEquirectangularShader(){} }';
const shim=process.env.VEHICLE_REAL==='1'?'import * as R from "/three/build/three.module.js"; export * from "/three/build/three.module.js"; window.__THREE=R; window.__scenes??=[]; export class Scene extends R.Scene {constructor(...a){super(...a);window.__scenes.push(this);}} export class WebGLRenderer extends R.WebGLRenderer {setAnimationLoop(){}}':stubShim;
const rootNames=['carRoot','car','vehicle','truck','bike','plane','aircraft','tank','root','train','trainRoot','trainGroup','loco','locomotive','model','body','world','boat','chassis','veh','rig'];
const append=';window.__candidates??=[];'+rootNames.map(n=>'try{if(typeof '+n+'!=="undefined"&&'+n+'?.isObject3D)window.__candidates.push({name:"'+n+'",object:'+n+'});}catch{}').join('')+'window.__finished=(window.__finished||0)+1;';
function transform(t,sourcePath,variant){
  // Import-only repairs for proven source-viewer construction errors. Original Game_Vehicles repository is unchanged.
  if(sourcePath.includes('vip-sedan.html'))t=t.replace('k=Math.min(Math.floor(j),e-1)','k=Math.min(Math.floor(j),sec.length-2)');
  if(sourcePath.includes('timeattack.html'))t=t.replace('section(x)[k]','section(x)[Math.max(0,Math.min(28,Math.round(k)))]');
  if(sourcePath.includes('codalunga.html'))t=t.replace('M.mesh,x=>0).parent=chassis;','M.mesh,chassis);');
  if(sourcePath.includes('ripped/v5/offroad.html'))t=t.replace('Math.ceil((u1-u0)*12)+1','Math.max(1,Math.ceil(Math.abs(u1-u0)*12)+1)');
  if(sourcePath.includes('sakura_roadster.html'))t=t.replace('function heart(g,x,y,r){g.beginPath();','function heart(g,x,y,r){g.beginPath?.();');
  if(sourcePath.includes('/flight/v1/index.html')&&variant){const builders={lazer:'buildLazer',shamal:'buildShamal',dodo:'buildDodo',mallard:'buildMallard',buzzard:'buildBuzzard'};const fn=builders[variant];if(fn)t=t.replace('App.start();','await buildNoise(); U.noise3D.value=NOISE.tex3D; U.waves.value=NOISE.waves; await buildGrunge(); const exportedCraft=await '+fn+'(); const modelScene=new THREE.Scene(); modelScene.add(exportedCraft.group); window.__candidates.push({name:"aircraft",object:exportedCraft.group}); window.__finished=1;');}

  const docs=[...t.matchAll(/<!doctype html/ig)];if(docs.length>1){t=variant==='first'?t.slice(docs[0].index,docs[1].index):t.slice(docs.at(-1).index);if(variant==='first'&&!t.trimEnd().endsWith('</html>'))t+='</script></body></html>';}
  // Use only the pinned local version of Three and prevent the catalogue viewers from rendering or animating.
  t=t.replace(/https?:\/\/(?:unpkg\.com\/|cdn\.jsdelivr\.net\/npm\/)three@[\d.]+\/build\/three\.module\.js/g,'/shim.mjs').replace(/https?:\/\/(?:unpkg\.com\/|cdn\.jsdelivr\.net\/npm\/)three@[\d.]+\/examples\/jsm\//g,'/three/examples/jsm/');
  t=t.replace(/<script\b([^>]*\btype\s*=\s*["']module["'][^>]*)>([\s\S]*?)<\/script>/gi,(_,a,b)=>'<script'+a+'>'+b+'\n'+append+'</script>');
  return t;
}
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{try{
  const url=new URL(req.url,'http://localhost');const u=decodeURIComponent(url.pathname);
  let data,ext=path.extname(u);
  if(u==='/shim.mjs'){data=shim;ext='.mjs';}
  else {let base,rel;if(u.startsWith('/three/')){base=path.join(project,'node_modules','three');rel=u.slice(7);}else if(u.startsWith('/catalogue/')){base=catalogue;rel=u.slice(11);}else{res.writeHead(404);return res.end('not found');}
  const file=path.resolve(base,rel);if(!file.startsWith(path.resolve(base)+path.sep))throw Error('outside root');data=fs.readFileSync(file);if(ext==='.html')data=transform(data.toString('utf8'),u,url.searchParams.get('craft'));}
  res.writeHead(200,{'Content-Type':types[ext]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
}catch(e){res.writeHead(404);res.end(String(e.message));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const exe=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch({executablePath:exe,headless:true,args:[...(process.env.VEHICLE_REAL==='1'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu']),'--disable-background-networking','--disable-dev-shm-usage']});
const files=fs.readdirSync(catalogue,{recursive:true}).filter(x=>x.endsWith('.html')).map(x=>x.replaceAll('\\','/')).flatMap(x=>x==='flight/v1/index.html'?['lazer','shamal','dodo','mallard','buzzard'].map(c=>x+'#'+c):x.startsWith('trains/')?[x,x+'#coach']:x==='flight/v2/floatplane.html'?[x,x+'#first']:[x]).sort().filter(x=>!filter||filter.split('|').some(f=>x.includes(f)));
const inventory=[];
function encodePage(){
const T=window.__THREE;
if(!T) return {error:'Three module not initialized',finished:window.__finished||0};
const scenes=window.__scenes||[], list=[];
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
const candidates=new Map();
for(const s of scenes){s.updateMatrixWorld(true);for(const o of s.children)if(o.isGroup||o.isMesh)candidates.set(o,'scene');}
for(const {name,object} of window.__candidates||[])if(object.parent)candidates.set(object,name);
const box=new T.Box3(),one=new T.Box3(),iv=new T.Matrix4(),mat=new T.Matrix4();
for(const [root,name] of candidates){if(!visible(root)||root.isLight||root.isCamera)continue;
 iv.copy(root.matrixWorld).invert();box.makeEmpty();let meshes=0,triangles=0;
 root.traverse(o=>{if(!o.isMesh||!visible(o)||!o.geometry?.attributes?.position)return;let m=Array.isArray(o.material)?o.material[0]:o.material;if(!m||m.visible===false||m.opacity<.08||m.side===T.BackSide)return;const g=o.geometry;g.computeBoundingBox();if(g.boundingBox.isEmpty()||!g.boundingBox.min.toArray().concat(g.boundingBox.max.toArray()).every(Number.isFinite)){g.boundingBox=new T.Box3();const pa=g.attributes.position,pv=new T.Vector3();for(let j=0;j<pa.count;j++){pv.fromBufferAttribute(pa,j);if(Number.isFinite(pv.x+pv.y+pv.z))g.boundingBox.expandByPoint(pv);}if(g.boundingBox.isEmpty())return;}mat.multiplyMatrices(iv,o.matrixWorld);one.copy(g.boundingBox).applyMatrix4(mat);box.union(one);meshes++;triangles+=Math.floor((g.index?.count||g.attributes.position.count)/3);});
 if(meshes<3||box.isEmpty())continue;let dims=box.getSize(new T.Vector3()),ext=Math.max(dims.x,dims.y,dims.z);if(!Number.isFinite(ext)||ext<.25||ext>120)continue;
 list.push({root,name,meshes,triangles,dims,box:box.clone(),parent:root.parent?.type,score:Math.log2(meshes+1)+Math.log2(triangles+1)*.2+(name==='scene'?0:3)+(root.parent?.isScene?2:0)});
}
list.sort((a,b)=>b.score-a.score);const diagnostic=list.slice(0,6).map(({name,meshes,triangles,dims,parent,score})=>({name,meshes,triangles,dims:dims.toArray(),parent,score}));
if(!list.length)return {error:'No candidate model geometry',finished:window.__finished||0,diagnostic};
let chosen=list[0];
// Prefer a scene-level whole-vehicle root over a nested cabin/part.
const whole=list.find(o=>o.parent==='Scene'&&o.meshes>=chosen.meshes*.72&&o.dims.length()>=chosen.dims.length()*.8);if(whole)chosen=whole;
if(location.pathname.includes('/trains/')){const rolling=list.filter(o=>o.parent==='Scene'&&Math.min(o.dims.x,o.dims.z)/Math.max(o.dims.x,o.dims.z)<.24&&o.dims.y/Math.max(o.dims.x,o.dims.z)<.33&&Math.max(o.dims.x,o.dims.z)>10&&o.meshes>20);if(rolling.length)chosen=new URL(location.href).searchParams.get('craft')==='coach'?(rolling.find(o=>o!==rolling[0]&&Math.abs(o.dims.x-rolling[0].dims.x)>.3)||rolling[1]||rolling[0]):rolling[0];}
const {root,name,dims,bbox}=chosen;let bb=chosen.box;let craft=location.pathname.includes('/flight/v1/'),b2=location.pathname.includes('/flight/v5/'),longX=craft||b2?false:dims.x>dims.z, center=bb.getCenter(new T.Vector3()),len=longX?dims.x:dims.z,width=longX?dims.z:dims.x,height=dims.y;
if(len<.001||width<.001||height<.001)return {error:'Invalid model bounds',diagnostic};
const raw=[];const textureCache=new Map(),uvVec=new T.Vector2();const colourRGB=(m,g,attr,rgb)=>{
 if(!m.map?.image||!g.attributes.uv)return null;
 try{let img=m.map.image,tex=textureCache.get(m.map);if(!tex){const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const cg=canvas.getContext('2d',{willReadFrequently:true});cg.drawImage(img,0,0,128,128);tex=cg.getImageData(0,0,128,128).data;textureCache.set(m.map,tex);m.map.updateMatrix();}const out=new Uint8Array(attr.count*3),uv=g.attributes.uv;for(let i=0;i<attr.count;i++){uvVec.fromBufferAttribute(uv,i);m.map.transformUv(uvVec);let x=Math.max(0,Math.min(127,Math.floor(uvVec.x*128))),y=Math.max(0,Math.min(127,Math.floor(uvVec.y*128))),k=4*(y*128+x);for(let j=0;j<3;j++){const v=tex[k+j]/255,base=m.map.colorSpace===T.SRGBColorSpace?(v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)):v;out[i*3+j]=Math.round(Math.min(255,rgb[j]*base));}}return out;}catch{return null;}
};const vec=new T.Vector3(),worldToRoot=new T.Matrix4().copy(root.matrixWorld).invert();
root.traverse(o=>{
 if(!o.isMesh||!visible(o)||!o.geometry?.attributes?.position)return;
 const g=o.geometry,attr=g.attributes.position,idx=g.index;
 if(attr.count>1000000)return;
 const local=new T.Matrix4().multiplyMatrices(worldToRoot,o.matrixWorld);
 const verts=new Float32Array(attr.count*3);
 for(let i=0;i<attr.count;i++){vec.fromBufferAttribute(attr,i).applyMatrix4(local);verts[i*3]=(longX?-(vec.z-center.z):craft?-(vec.x-center.x):(vec.x-center.x))/len;verts[i*3+1]=(vec.y-bb.min.y)/len;verts[i*3+2]=(longX?(vec.x-center.x):craft?-(vec.z-center.z):(vec.z-center.z))/len;}
 const mats=Array.isArray(o.material)?o.material:[o.material];let groups=(g.groups?.length&&mats.length>1)?g.groups:[{start:0,count:idx?.count||attr.count,materialIndex:0}];
 for(const group of groups){const m=mats[group.materialIndex]||mats[0];if(!m||m.visible===false||m.opacity<.08||m.side===T.BackSide)continue;let col=m.color||new T.Color(0xb5b5b5);if(m.emissive&&m.emissiveIntensity>.2&&m.emissive.getHex()!==0)col=col.clone().lerp(m.emissive,.5);
 const rgb=[col.r,col.g,col.b].map(v=>Math.max(0,Math.min(255,Math.round(v*255))));const end=Math.min(group.start+group.count,idx?.count||attr.count);const vColors=colourRGB(m,g,attr,rgb);raw.push({verts,idx:idx?.array||null,start:group.start,end,rgb,vColors});}
});
if(!raw.length)return {error:'No visible mesh triangles',diagnostic};
const base64=arr=>{const bytes=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);};
function cluster(res,detail=false){let table=new Map(),ps=[],cs=[],counts=[],inds=[],seen=new Set();
 const vertex=(v,ii,c)=>{let i=ii*3,x=v[i],y=v[i+1],z=v[i+2];if(!Number.isFinite(x+y+z))return -1;let key=Math.round(x*res)+','+Math.round(y*res)+','+Math.round(z*res)+'|'+c.map(x=>Math.round(x/(detail?20:16))).join(',');let k=table.get(key);if(k===undefined){k=counts.length;table.set(key,k);counts.push(1);ps.push(x,y,z);cs.push(...c);}else{counts[k]++;ps[k*3]+=x;ps[k*3+1]+=y;ps[k*3+2]+=z;}return k;};
 for(const part of raw){const {verts,idx,start,end,rgb,vColors}=part;const colorFor=k=>detail&&vColors?[vColors[k*3],vColors[k*3+1],vColors[k*3+2]]:rgb;for(let i=start;i+2<end;i+=3){const ia=idx?idx[i]:i,ib=idx?idx[i+1]:i+1,ic=idx?idx[i+2]:i+2,a=vertex(verts,ia,colorFor(ia)),b=vertex(verts,ib,colorFor(ib)),c=vertex(verts,ic,colorFor(ic));if(a===b||b===c||c===a||Math.min(a,b,c)<0)continue;const key=[a,b,c].sort((x,y)=>x-y).join(',');if(seen.has(key))continue;seen.add(key);inds.push(a,b,c);}}
 for(let i=0;i<counts.length;i++){ps[i*3]/=counts[i];ps[i*3+1]/=counts[i];ps[i*3+2]/=counts[i];}
 return {triangles:inds.length/3,vertices:counts.length,p:new Float32Array(ps),c:new Uint8Array(cs),i:new Uint32Array(inds)};
}
const tiers=[];
for(const [name,target,initial] of [['near',24000,128],['mid',1800,25],['far',350,10]]){let res=initial,lod=cluster(res,name==='near');for(let i=0;lod.triangles>target&&i<7&&res>3;i++){res=Math.max(3,Math.floor(res*.72));lod=cluster(res,name==='near');}tiers.push({name,triangles:lod.triangles,vertices:lod.vertices,position:base64(lod.p),color:base64(lod.c),index:base64(lod.i)});}
return {root:name,meshes:chosen.meshes,sourceTriangles:chosen.triangles,dims:[width,height,len],axis:longX?'x':'z',diagnostic,finished:window.__finished||0,tiers};
}
let cursor=0;
const workers=Array.from({length:Math.max(1,Math.min(4,Number(process.env.VEHICLE_WORKERS||3)))},async()=>{
 const ctx=await browser.newContext({viewport:{width:800,height:600}});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 await ctx.addInitScript(()=>{window.__scenes=[];window.__candidates=[];window.__finished=0;window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{};let seed=321;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);});
 while(true){let n=cursor++;if(n>=files.length||(limit&&n>=limit))break;const file=files[n],sourceFile=file.split('#')[0],variant=file.split('#')[1],dest=path.join(output,file.replaceAll('/','--')+'.json');if(fs.existsSync(dest)&&!process.env.VEHICLE_FORCE){let got=JSON.parse(fs.readFileSync(dest,'utf8'));if(got.tiers){inventory.push({...got,tiers:got.tiers.map(x=>({name:x.name,triangles:x.triangles,vertices:x.vertices})),file});continue;}}
 if(fs.statSync(path.join(catalogue,sourceFile)).size===0){console.log('EMPTY',file);inventory.push({file,error:'empty source file'});continue;}
 const page=await ctx.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.stack||e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});let result;
 try{await page.goto(base+'/catalogue/'+sourceFile.split('/').map(encodeURIComponent).join('/')+(variant?'?craft='+variant:''),{waitUntil:'load',timeout:25000});await page.waitForFunction(()=>window.__finished>0||window.__scenes?.length>0,null,{timeout:file.includes('flight/v1')?90000:5000}).catch(()=>{});await page.waitForTimeout(file.includes('tt-racer')?3500:400);result=await page.evaluate(encodePage);result.file=file;result.errors=errors.slice(0,5);if(result.tiers){fs.writeFileSync(dest,JSON.stringify(result));console.log('OK',file,result.root,result.meshes,result.tiers.map(t=>t.triangles).join('/'),errors.length?'warn:'+errors[0]:'');}else console.log('FAIL',file,result.error,errors.join('; ').slice(0,160));}catch(e){result={file,error:String(e.message),errors};console.log('FAIL',file,String(e.message).slice(0,160));}finally{await page.close();}
 inventory.push({...result,tiers:result.tiers?.map(x=>({name:x.name,triangles:x.triangles,vertices:x.vertices}))});
 }
 await ctx.close();
});
await Promise.all(workers);await browser.close();server.close();inventory.sort((a,b)=>a.file.localeCompare(b.file));fs.writeFileSync(path.join(output,'inventory.json'),JSON.stringify(inventory,null,2));console.log('COMPLETE',inventory.filter(x=>x.tiers).length,'/',inventory.length);
