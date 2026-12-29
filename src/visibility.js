import { REFRACTION } from "./water.js";
import * as T from "three";

// Static instances share a draw per material. Store contiguous runs for each
// city cell and stream only the active runs when the camera crosses a cell.
const terrainTiles = [];
// Regional views resolve individual facade fittings to less than a pixel.
// Use the same instance transforms and albedo with a lighter lighting model.
const atlasMaterials = new WeakMap();
function atlasMaterial(m) {
  if (!m.isMeshStandardMaterial || m.transparent || m.alphaTest) return m;
  if (!atlasMaterials.has(m)) {
    const simple = new T.MeshLambertMaterial({
      color:m.color, map:m.map, side:m.side, vertexColors:m.vertexColors,
      emissive:m.emissive, emissiveMap:m.emissiveMap, emissiveIntensity:m.emissiveIntensity,
    });
    // The PBR street shader compensates the scanned albedo by channel.
    // Preserve comparable reflectance in the inexpensive map material.
    if(m.userData.atlasGain) simple.color.multiplyScalar(m.userData.atlasGain);
    if(m.userData.asphalt){
      // The road ribbon UVs are per segment. Use its average albedo when
      // the street texture becomes subpixel, retaining bridge depth order.
      simple.map=null;
      simple.color.multiplyScalar(.88);
      simple.polygonOffset=true;
      simple.polygonOffsetFactor=m.polygonOffsetFactor;
      simple.polygonOffsetUnits=m.polygonOffsetUnits;
    }
    if (m.emissiveMap) simple.onBeforeRender = () => {
      simple.emissiveIntensity=m.emissiveIntensity;
    };
    atlasMaterials.set(m,simple);
  }
  return atlasMaterials.get(m);
}
const regionalRound=new T.CylinderGeometry(.5,.5,1,6);
const streams = [],
  surfaces = [];
export function stream(mesh, reach, label, detail = false) {
  const cells = new Map(),
    src = mesh.instanceMatrix.array;
  mesh.name = label;
  const span = detail ? 4 : 8;
  for (let i = 0; i < mesh.count; i++) {
    const x = Math.floor(src[i * 16 + 12] / span),
      z = Math.floor(src[i * 16 + 14] / span);
    const k = x * 4096 + z;
    if (!cells.has(k)) cells.set(k, { x: (x + 0.5) * span, z: (z + 0.5) * span, ids: [] });
    cells.get(k).ids.push(i);
  }
  const matrix = new Float32Array(src.length),
    color = mesh.instanceColor?.array.slice();
  let offset = 0;
  const runs = [],
    coarse = [];
  for (const { x, z, ids } of cells.values()) {
    const first = offset;
    for (const id of ids) {
      matrix.set(src.subarray(id * 16, id * 16 + 16), offset * 16);
      if (color) color.set(mesh.instanceColor.array.subarray(id * 3, id * 3 + 3), offset * 3);
      const v = 16 * offset;
      const horizontal = Math.max(
        Math.hypot(matrix[v], matrix[v + 2]),
        Math.hypot(matrix[v + 8], matrix[v + 10]),
      );
      if (horizontal > 0.4 && Math.abs(matrix[v + 5]) > 0.17) coarse.push(offset);
      offset++;
    }
    runs.push({ x, z, first, end: offset });
  }
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.instanceColor?.setUsage(T.DynamicDrawUsage);
  const tiny = /^(ball |leaf |curb |box walk|Lamps|Palms|trunk |bed |ring )/.test(label);
  // Far skyline is immutable. Upload it once rather than compacting thousands of
  // records on the very frame that the regional camera starts to move.
  let far;
  if (!detail && !tiny && coarse.length) {
    const geometry=label.startsWith("round ")?regionalRound:mesh.geometry;
    if(!geometry.attributes.color)geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*3).fill(1),3))
    far=new T.InstancedMesh(geometry,atlasMaterial(mesh.material),coarse.length);
    far.frustumCulled=false;
    far.receiveShadow=mesh.receiveShadow;
    far.name="Regional "+label;
    if(color)far.instanceColor=new T.InstancedBufferAttribute(new Float32Array(coarse.length*3),3);
    for (let i=0;i<coarse.length;i++) {
      const k=coarse[i];
      far.instanceMatrix.array.set(matrix.subarray(k*16,k*16+16),16*i);
      if(color)far.instanceColor.array.set(color.subarray(k*3,k*3+3),3*i);
    }
    far.visible=false;
    if(mesh.parent)mesh.parent.add(far);
    else mesh.addEventListener('added',()=>mesh.parent.add(far));
  }
  streams.push({far,
    mesh,
    runs,
    coarse,
    matrix,
    color,
    reach: (tiny ? Math.min(reach, 20) : reach) + span * 0.71 + 2,
    detail,
    tiny,
  });
}
export function surfaceTile(m, range) {
  if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
  surfaces.push({ m, range, near:m.material, far:atlasMaterial(m.material) });
}
const facing = new T.Vector3(),
  prior = new T.Vector3();
let lastAspect=0;
const last = new T.Vector3(Infinity, 0, 0);
export function focus(camera) {
  const p = camera.position;
  camera.getWorldDirection(facing);
  if (camera.aspect===lastAspect && ((p.y>=42 && last.y>=42 && isFinite(last.x)) || (last.distanceToSquared(p) < (p.y>10?28:4) && prior.dot(facing) > 0.988 && (last.y>=42)===(p.y>=42)))) return;
  lastAspect=camera.aspect;
  prior.copy(facing);
  last.copy(p);
  const regional=p.y>=42;
  for(const {mesh, fine, remote, mat, atlas} of terrainTiles){
    mesh.geometry = fine.boundingSphere.distanceToPoint(p) > 32 ? remote : fine;
    mesh.material = regional ? atlas : mat;
  }
  const lift = Math.max(0, p.y - 4);
  // Small, non-shadow-casting details can omit cells outside the horizontal
  // view. Include the full cell plus margin for cached movement and heading.
  const horizontal = Math.hypot(facing.x, facing.z);
  const slope = Math.tan(Math.atan(camera.aspect * Math.tan(camera.fov * Math.PI / 360)) + .2);
  const fx = facing.x / (horizontal || 1), fz = facing.z / (horizontal || 1);
  for (const { m, range, near, far } of surfaces) {
    m.material = regional ? far : near;
    m.visible = regional ? !near.userData.lanePaint : m.geometry.boundingSphere.distanceToPoint(p) < range + lift * 5;
  }
  for (const { mesh, far, runs, coarse, matrix, color, reach, detail, tiny } of streams) {
    if(far)far.visible=regional;
    if (regional || (tiny && p.y > 70) || (detail && lift > reach)) {
      mesh.visible = false;
      continue;
    }
    const radius = detail ? reach : lift > 40 ? Infinity : reach + Math.min(46,lift * (tiny ? .65 : 2.4));
    let n = 0;
    {
      for (const { x, z, first, end } of runs) {
        if (p.y < 10 && (x - p.x) * facing.x + (z - p.z) * facing.z < -11) continue;
        if ((p.x - x) ** 2 + (p.z - z) ** 2 + (detail ? lift * lift : 0) > radius * radius) continue;
        if (horizontal > .95 && slope > 0 && (detail || (p.x-x)**2+(p.z-z)**2>24**2)) {
          const dx = x - p.x, dz = z - p.z;
          const front = dx * fx + dz * fz, lateral = Math.abs(dx * fz - dz * fx);
          if (lateral > Math.max(0, front) * slope + (detail?9:17)) continue;
        }
        mesh.instanceMatrix.array.set(matrix.subarray(first * 16, end * 16), n * 16);
        if (color) mesh.instanceColor.array.set(color.subarray(first * 3, end * 3), n * 3);
        n += end - first;
      }
    }
    mesh.visible = n > 0;
    mesh.count = n;
    if (!n) continue;
    for (const a of [mesh.instanceMatrix, mesh.instanceColor])
      if (a) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = true;
      }
  }
}

// Share the terrain vertex buffers, including normals along chunk seams.
export function gridTiles(scene, g, mat, nx, nz) {
  const span = 80,
    v = new T.Vector3();
  for (let i = 0; i < nx; i += span)
    for (let j = 0; j < nz; j += span) {
      const tile = new T.BufferGeometry(),
        ids = [],
        bounds = new T.Box3();
      for (const [key, attr] of Object.entries(g.attributes)) tile.setAttribute(key, attr);
      for (let z = j; z < Math.min(nz, j + span); z++)
        for (let x = i; x < Math.min(nx, i + span); x++) {
          const a = z * (nx + 1) + x,
            b = a + nx + 1;
          ids.push(a, b, a + 1, b, b + 1, a + 1);
          bounds.expandByPoint(v.fromBufferAttribute(g.attributes.position, a));
          bounds.expandByPoint(v.fromBufferAttribute(g.attributes.position, b + 1));
        }
      tile.setIndex(ids);
      tile.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
      const m = new T.Mesh(tile, mat);
      m.receiveShadow = m.castShadow = true;
      const remote = new T.BufferGeometry();
      for (const [key,attr] of Object.entries(g.attributes)) remote.setAttribute(key,attr);
      remote.setIndex(simplifyTile(g, nx, i, j, Math.min(nx,i+span), Math.min(nz,j+span)));
      remote.boundingSphere = tile.boundingSphere;
      terrainTiles.push({mesh:m, fine:tile, remote, mat, atlas:atlasMaterial(mat)});
      m.name = "Terrain";
      m.layers.enable(REFRACTION);
      scene.add(m);
    }
}

// Keep every edge vertex shared with adjoining blocks. Recursively split
// uneven blocks to protect coastlines, cuttings and urban road elevations.
function simplifyTile(g, nx, left, top, right, bottom) {
  const out = [], stride = nx+1, pos = g.attributes.position;
  function block(x,z,n) {
    const start = z*stride+x;
    if(n===2) {
      for(const a of [start,start+1,start+stride,start+stride+1])
        out.push(a,a+stride,a+1,a+stride,a+stride+1,a+1);
      return;
    }
    let lo=Infinity, hi=-Infinity;
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){
      const y=pos.getY(start+j*stride+i);
      lo=Math.min(lo,y);
      hi=Math.max(hi,y);
    }
    const half=n/2;
    if(hi-lo > (lo<0&&hi>0 ? .01 : .09)){
      block(x,z,half);block(x+half,z,half);
      block(x,z+half,half);block(x+half,z+half,half);
      return;
    }
    const mid=start+half*(stride+1);
    for(let i=0;i<n;i++){
      const a=start+i*stride,b=start+n*stride+i,c=a+n,d=start+i;
      out.push(mid,a,a+stride,mid,b,b+1,mid,c+stride,c,mid,d+1,d);
    }
  }
  for(let z=top;z<bottom;z+=8)for(let x=left;x<right;x+=8)block(x,z,8);
  return out;
}
