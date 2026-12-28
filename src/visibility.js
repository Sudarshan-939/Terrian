import * as T from "three";

// Static instances share a draw per material. Store contiguous runs for each
// city cell and stream only the active runs when the camera crosses a cell.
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
    far=new T.InstancedMesh(mesh.geometry,mesh.material,coarse.length);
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
  surfaces.push({ m, range });
}
const facing = new T.Vector3(),
  prior = new T.Vector3();
const last = new T.Vector3(Infinity, 0, 0);
export function focus(camera) {
  const p = camera.position;
  camera.getWorldDirection(facing);
  if ((p.y>=42 && last.y>=42 && isFinite(last.x)) || (last.distanceToSquared(p) < (p.y>10?28:4) && prior.dot(facing) > 0.988 && (last.y>=42)===(p.y>=42))) return;
  prior.copy(facing);
  last.copy(p);
  const regional=p.y>=42;
  const lift = Math.max(0, p.y - 4);
  for (const { m, range } of surfaces)
    m.visible = lift > 40 || m.geometry.boundingSphere.distanceToPoint(p) < range + lift * 5;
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
      m.name = "Terrain";
      scene.add(m);
    }
}
