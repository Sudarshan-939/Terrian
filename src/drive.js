import { allRoads, roads, wAt } from "./terrain.js";
import { intersects } from "./world/traffic.js";

export const player = {
  seed: 0.524,
  travel: 0,
  v: 0,
  braking: false,
  active: false,
  p: { x: 0, y: 0, z: 0, s: 0, c: 1, l: 0.197, w: 0.095, slope: 0 },
};
let angle = 0;
const lift = { exp: 0.045, ramp: 0.033, ring: 0.039, art: 0.027 };
function deck(q) {
  let delta = Infinity,
    hit;
  allRoads.near(q.x, q.z, 0.01, (r, i) => {
    const dx = r.x[i + 1] - r.x[i],
      dz = r.z[i + 1] - r.z[i],
      len = Math.hypot(dx, dz);
    if (len < 0.0001) return false;
    const f = Math.max(0, Math.min(1, ((q.x - r.x[i]) * dx + (q.z - r.z[i]) * dz) / (len * len)));
    const lateral = Math.hypot(q.x - r.x[i] - dx * f, q.z - r.z[i] - dz * f);
    if (lateral > r.w * 0.5 - 0.064) return false;
    const h = r.y[i] + (r.y[i + 1] - r.y[i]) * f + (lift[r.type] || 0.021);
    if (Math.abs(h - q.y) < delta) {
      delta = Math.abs(h - q.y);
      hit = { y: h, slope: (-(r.y[i + 1] - r.y[i]) * (dx * q.s + dz * q.c)) / (len * len) };
    }
    return false;
  });
  if (!hit || delta > 0.1) return false;
  Object.assign(q, hit);
  return true;
}
function free(q, traffic) {
  return !traffic.agents.some((a) => Math.abs(q.x - a.p.x) < 0.8 && intersects(q, a.p, 0.03));
}
export function enter(origin, traffic) {
  let best = Infinity;
  for (const r of roads)
    if (r.type === "street" || r.type === "col" || r.type === "art")
      for (let i = 1; i < r.n - 1; i++) {
        const x = r.x[i],
          z = r.z[i],
          dist = (x - origin.x) ** 2 + (z - origin.z) ** 2;
        if (dist >= best || wAt(x, z) < 1) continue;
        const a = Math.atan2(r.x[i + 1] - x, r.z[i + 1] - z),
          s = Math.sin(a),
          c = Math.cos(a);
        const q = { ...player.p, x: x + c * r.w * 0.25, z: z - s * r.w * 0.25, s, c, y: r.y[i] };
        if (!deck(q) || !free(q, traffic)) continue;
        best = dist;
        angle = a;
        Object.assign(player.p, q);
      }
  player.v = 0;
  player.active = best < Infinity;
  traffic.obstacle?.(player.active ? player.p : null);
  return player.active;
}
export function drive(dt, keys, camera, traffic) {
  const p = player.p;
  const throttle = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
  const turn = Number(keys.has("KeyA")) - Number(keys.has("KeyD"));
  const target = throttle * (throttle < 0 ? 0.67 : 1.96);
  player.braking = target < player.v;
  player.v +=
    Math.sign(target - player.v) * Math.min(Math.abs(target - player.v), dt * (player.braking ? 2.25 : 1.19));
  const n = Math.max(1, Math.ceil(Math.abs(player.v * dt) / 0.018)),
    step = (player.v * dt) / n;
  for (let i = 0; i < n; i++) {
    const a = angle + (turn * step * 2.16) / (1 + 0.48 * Math.abs(player.v)),
      s = Math.sin(a),
      c = Math.cos(a);
    const q = { ...p, x: p.x + s * step, z: p.z + c * step, s, c };
    if (!deck(q) || !free(q, traffic)) {
      if(Math.abs(player.v)>.55){
        const end=Math.sign(step)*p.l;
        player.impact={x:p.x+p.s*end,y:p.y+.028,z:p.z+p.c*end};
      }
      player.v = 0;
      break;
    }
    angle = a;
    Object.assign(p, q);
    player.travel += step;
  }
  traffic.obstacle?.(p);
  camera.position.set(p.x - 0.55 * p.s, p.y + 0.242 + 0.55 * p.slope, p.z - 0.55 * p.c);
  camera.lookAt(p.x + 0.32 * p.s, p.y + 0.084 - 0.32 * p.slope, p.z + 0.32 * p.c);
}
