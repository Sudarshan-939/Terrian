import {developer,place,turn,zoom,swap,follow,switchRide} from './play.js'
import { player, enter, drive } from "./drive.js";
import { traffic } from "./roads.js";
import { scale } from "./config.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { renderer, street, roads, clamp, wAt } from "./terrain.js";
const V = T.Vector3;
export const camera = new T.PerspectiveCamera(40, innerWidth / innerHeight, 1, 3000);
const canvas = renderer.domElement,
  controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.screenSpacePanning = false;
controls.maxPolarAngle = 1.5;
controls.minDistance = 2;
controls.maxDistance = 2400;
export let human = !developer;
export let flight;
let
  yaw = 0,
  pitch = 0;
const keys = new Set(),
  forward = new V(),
  side = new V(),
  up = new V(0, 1, 0);
const eye = (x, z) => new V(x, street(x, z) + scale.eye, z);
function fly(to, look, duration = 0.85) {
  const dummy = camera.clone();
  dummy.position.copy(to);
  dummy.lookAt(look);
  flight = {
    start: camera.position.clone(),
    to,
    rot: camera.quaternion.clone(),
    end: dummy.quaternion,
    look,
    time: 0,
    duration,
    fov: camera.fov,
  };
  controls.enabled = false;
}
function resetOrbit() {
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
}
function setMode(walk) {
  if (player.active) {
    player.active = false;
    traffic.obstacle(null);
    document.querySelector("#drive").classList.remove("active");
    controls.target.copy(camera.position);
    human = !walk;
  } else if (human === walk) return;
  if (walk) {
    resetOrbit();
    // Start on the closest dry street to the orbit focus.
    let best = Infinity,
      pos;
    for (const r of roads)
      for (let j = 1; j < r.n; j++) {
        const x = r.x[j],
          z = r.z[j],
          d =
            (x - controls.target.x) ** 2 +
            (z - controls.target.z) ** 2 +
            (r.sidewalk?.[j] ? 0 : 60) +
            (["art", "col"].includes(r.type) ? 0 : 32);
        if (j < 4 || j > r.n - 5) continue;
        if (d < best && wAt(x, z) > 1) {
          best = d;
          yaw = Math.atan2(r.x[j - 1] - x, r.z[j - 1] - z);
          const offset = r.w * 0.5 + 0.066;
          pos = eye(x + Math.cos(yaw) * offset, z - Math.sin(yaw) * offset);
          yaw += 0.128;
        }
      }
    pitch = 0.041;
    fly(pos, pos.clone().add(new V(-Math.sin(yaw), Math.tan(pitch), -Math.cos(yaw))));
  } else {
    document.exitPointerLock?.();
    const p = camera.position.clone();
    fly(p.clone().add(new V(12, 16, 19)), p);
  }
  human = walk;
  document.querySelector("#human").classList.toggle("active", walk);
  document.querySelector("#drone").classList.toggle("active", !walk);
  document.querySelector("#help").textContent = walk
    ? "Click to look   /   WASD Walk   /   Shift Sprint   /   Esc Release"
    : "Drag Orbit   /   Scroll Zoom   /   WASD Pan   /   Q E Altitude   /   Shift Boost";
}
export function teleport(x, z) {
  if(!developer){if(!player.active)place(x,z);return;}
  if (player.active) setMode(false);
  const p = camera.position;
  if (human) {
    const to = eye(x, z);
    fly(to, to.clone().add(camera.getWorldDirection(forward)), 0.62);
  } else {
    const to = new V(x, Math.max(p.y, street(x, z) + 10), z);
    fly(
      to,
      to.clone().add(camera.getWorldDirection(forward).multiplyScalar(p.distanceTo(controls.target))),
      0.65,
    );
  }
}
export function visitSite(x, z, r = 1, railY) {
  if(!developer){teleport(x,z);return;}
  if (human || player.active) setMode(false);
  if (railY !== undefined) {
    const p = new V(x, railY + 0.21, z);
    fly(p.clone().add(new V(-3.26, 4.05, 5.08)), p);
    return;
  }
  const p = new V(x, street(x, z) + r * 0.4, z);
  fly(p.clone().add(new V(1.7, 2.5, 3.4).multiplyScalar(Math.max(2.4, r))), p);
}
function overview(top) {
  if (human || player.active) setMode(false);
  const d = Math.max(515, 820 / camera.aspect);
  fly(top ? new V(0, d, 0.01) : new V(28, 23, 37), top ? new V() : new V(5, 3, 2));
}
document.querySelector("#drive").onclick = () => {
  if (player.active) return;
  if (!enter(human ? camera.position : controls.target, traffic)) return;
  document.exitPointerLock?.();
  human = false;
  flight = null;
  controls.enabled = false;
  for (const id of ["human", "drone", "drive"])
    document.getElementById(id).classList.toggle("active", id === "drive");
  document.querySelector("#help").textContent = "W Accelerate   /   S Brake & reverse   /   A D Steer";
  camera.near = 0.018;
  camera.fov = 66;
  camera.updateProjectionMatrix();
};
document.querySelector("#top").onclick = () => overview(true);
document.querySelector("#angle").onclick = () => overview(false);
document.querySelector("#human").onclick = () => setMode(true);
document.querySelector("#drone").onclick = () => setMode(false);
addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  keys.add(e.code);
  if (!e.repeat && e.code === "KeyF") document.querySelector("#drive").click();
  if (!e.repeat && e.code === "KeyV" && developer) setMode(!human);
  if(!developer && e.code==='KeyQ'&&!e.repeat)swap();
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
canvas.addEventListener("click", () => {
  if (human) canvas.requestPointerLock()?.catch(() => {});
});
addEventListener("mousemove", (e) => {
  if (human && document.pointerLockElement === canvas && !flight) {
    if(!developer){turn(e.movementX,e.movementY);return;}
    yaw -= e.movementX * 0.002;
    pitch = clamp(pitch - e.movementY * 0.002, -1.51, 1.51);
  }
});
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
camera.position.set(28, 23, 37);
controls.target.set(5, 3, 2);
controls.update();
export function beginPlay(){
  if(developer)return;
  controls.enabled=false;
  for(const id of ['drone','top','angle'])document.getElementById(id).style.display='none';
  document.querySelector('footer').textContent='WASD Move · Shift Sprint · Alt Walk · C Crouch · Space Jump · F Drive · Q Shoulder · Click to look';
  const walk=document.getElementById('human'),ride=document.getElementById('drive');
  function toggle(){
    if(!switchRide())return;
    human=!player.active;
    walk.classList.toggle('active',human);
    ride.classList.toggle('active',player.active);
    ride.textContent=player.active?'Exit':'Drive';
    if(player.active)document.exitPointerLock?.();
  }
  ride.onclick=toggle;
  walk.onclick=()=>{if(player.active)toggle()};
  walk.classList.add('active');
  canvas.addEventListener('wheel',e=>zoom(e.deltaY),{passive:true});
  place(5,2);
  camera.fov=59;
  follow(camera,keys,0);
}
export function update(dt) {
  if(!developer){follow(camera,keys,dt);return;}
  if (player.active) {
    drive(dt, keys, camera, traffic);
    return;
  }
  const p = camera.position;
  if (flight) {
    const f = flight,
      t = Math.min(1, (f.time += dt) / f.duration),
      k = t * t * (3 - 2 * t);
    p.lerpVectors(f.start, f.to, k);
    camera.quaternion.slerpQuaternions(f.rot, f.end, k);
    camera.fov = T.MathUtils.lerp(f.fov, human ? 62 : 40, k);
    camera.near = human || p.y < 8 ? 0.012 : Math.min(1,p.y*.005);
    camera.updateProjectionMatrix();
    if (t === 1) {
      flight = null;
      controls.enabled = !human;
      if (!human) {
        controls.target.copy(f.look);
        controls.update();
      }
    }
    return;
  }
  if (human) camera.rotation.set(pitch, yaw, 0, "YXZ");
  camera.getWorldDirection(forward);
  forward.y = 0;
  forward.normalize();
  const axis = (a, b) => Number(keys.has("Key" + a)) - Number(keys.has("Key" + b));
  const speed =
    (human ? 0.84 : Math.max(4, p.y * 0.65)) * dt * (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 3 : 1);
  side
    .crossVectors(forward, up)
    .multiplyScalar(axis("D", "A"))
    .addScaledVector(forward, axis("W", "S"))
    .clampLength(0, 1)
    .multiplyScalar(speed);
  if (human) {
    p.add(side);
    p.x = clamp(p.x, -287.9, 287.9);
    p.z = clamp(p.z, -180.9, 180.9);
    const y = street(p.x, p.z) + scale.eye;
    p.y = Math.max(y - 0.035, T.MathUtils.lerp(p.y, y, 1 - Math.exp(-24 * dt)));
  } else {
    p.add(side);
    controls.target.add(side);
    p.y = Math.max(street(p.x, p.z) + 1.3, p.y + axis("E", "Q") * speed);
    controls.update();
  }
}
