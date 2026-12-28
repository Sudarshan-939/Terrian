import * as T from "three";
const clothes = [
  0x436274, 0x477564, 0xf5dfcc, 0x913237, 0xb76f29, 0x252438, 0x334151, 0x6b5067, 0x4d729a, 0xd5c499,
];
export function pedestrian(
  agent,
  x,
  y,
  z,
  c,
  s,
  close,
  alpha,
  footHeight,
  part,
  { shadow, shirt, limb, sphere, solid, face },
) {
  const { seed, travel } = agent;
  // Articulated gait. Pin the shoe to the support plane on the stance half-cycle.
  const scale = 0.51 + 0.083 * seed,
    skin = [0x9b654a, 0xdaa989, 0x784b39, 0xc68868, 0xebba96][Math.floor(seed * 83) % 5];
  const top = clothes[Math.floor(seed * 127) % 10],
    pants = [0x213951, 0x292834, 0x504137, 0x676763][Math.floor(seed * 61) % 4];
  const hair = [0x362920, 0x60391d, 0xb3804c, 0x211f22][Math.floor(seed * 39) % 4];
  const stride = Math.min(agent.v / 0.13, 1),
    phase = (travel - ((1 - alpha) * agent.v) / 30) * 67 + seed * 8;
  const bob = 0.004 * stride * Math.cos(phase * 2),
    waist = 0.118 + bob;

  function body(mesh, col, u, v, t, w, h, d, angle = 0, roll = 0) {
    part(mesh, col, u * scale, v * scale, t * scale, w * scale, h * scale, d * scale, angle, roll);
  }
  function bone(col, x, y, z, X, Y, Z, w) {
    const dx = X - x,
      dy = Y - y,
      dz = Z - z,
      len = Math.hypot(dx, dy, dz);
    body(
      limb,
      col,
      (x + X) / 2,
      (y + Y) / 2,
      (z + Z) / 2,
      w,
      len + w * 0.62,
      w,
      Math.atan2(dz, dy),
      -Math.asin(dx / len),
    );
  }
  part(shadow, 0xffffff, 0, 0.0014, 0, 0.089, 0.01, 0.113);
  body(close ? shirt : limb, top, 0, waist + 0.041, 0.002, seed > 0.54 ? 0.062 : 0.056, 0.095, 0.039, 0.065);
  body(sphere, pants, 0, waist, 0, 0.052, 0.035, 0.038);
  body(limb, skin, 0, waist + 0.088, 0.004, 0.023, 0.038, 0.022);
  body(close ? face : sphere, skin, 0, waist + 0.11, 0.006, 0.037, 0.046, 0.042);
  body(sphere, hair, 0, waist + 0.122, 0.001, 0.0395, 0.025, 0.044);
  if (close) {
    const detail = seed < 0.34 ? 0xf7e9d7 : 0x343737;
    for (const side of [-1, 1]) {
      body(limb, detail, 0.009 * side, waist + 0.075, 0.017, 0.006, 0.022, 0.005, 0, 0.55 * side);
      if (seed > 0.74) body(sphere, 0xe7c37b, 0.019 * side, waist + 0.105, 0.008, 0.003, 0.005, 0.004);
      if (seed > 0.26 && seed < 0.62)
        body(sphere, hair, 0.012 * side, waist + 0.098, 0.019, 0.009, 0.009, 0.006);
    }
    if (seed < 0.45) {
      for (let i = 0; i < 4; i++)
        body(sphere, 0xede2cd, 0, waist + 0.026 + i * 0.013, 0.022, 0.0025, 0.0025, 0.0025);
    }
    body(limb, top, 0, waist + 0.081, 0.004, 0.035, 0.013, 0.029);
    body(solid, 0x9e8971, 0, waist + 0.006, 0.02, 0.01, 0.005, 0.002);
    if (seed > 0.45) {
      body(solid, 0x39383b, 0, waist + 0.042, 0.022, 0.0015, 0.063, 0.0016);
      body(solid, 0xbfbfb6, 0, waist + 0.07, 0.024, 0.002, 0.006, 0.002);
      body(solid, top, 0.014, waist + 0.053, 0.021, 0.017, 0.015, 0.003);
    }
    body(sphere, skin, 0, waist + 0.108, 0.026, 0.006, 0.01, 0.007);
    body(sphere, 0x874738, 0, waist + 0.1, 0.023, 0.011, 0.002, 0.003);
    for (let j = 0; j < 9; j++) {
      const angle = (j - 4) * 0.46;
      body(
        sphere,
        hair,
        0.014 * Math.sin(angle),
        waist + 0.12 + 0.003 * Math.cos(angle),
        0.003 - 0.015 * Math.cos(angle),
        0.011,
        0.02,
        0.012,
        0.2,
      );
    }
    if (seed > 0.64) {
      for (const k of [-1, 1]) body(sphere, 0x232631, 0.008 * k, waist + 0.113, 0.025, 0.015, 0.009, 0.004);
      body(solid, 0xb39b73, 0, waist + 0.115, 0.027, 0.009, 0.001, 0.001);
    }
    if (seed > 0.71) body(limb, hair, 0, waist + 0.097, -0.016, 0.04, 0.062, 0.024, 0.15);
    if (seed < 0.22) {
      body(sphere, top, 0, waist + 0.128, 0.002, 0.049, 0.019, 0.048);
      body(solid, top, 0, waist + 0.125, 0.023, 0.043, 0.004, 0.024);
    }
    if (seed > 0.28 && seed < 0.64) body(limb, 0x503931, 0, waist + 0.042, -0.025, 0.051, 0.072, 0.029);
    body(limb, 0x302f30, 0, waist + 0.006, 0, 0.054, 0.006, 0.039);
  }
  for (let k of [-1, 1]) {
    const f = k * stride * Math.sin(phase),
      lift = Math.max(0, k * Math.cos(phase)) * stride;
    const zf = 0.038 * f,
      zk = 0.017 * f + 0.019 * lift + 0.007;
    const u = k * 0.015 * scale,
      t = (zf + 0.007) * scale;
    const floor = close ? footHeight(x + c * u + s * t, z - s * u + c * t, y) : y;
    const foot =
      0.019 * lift + 0.009 + T.MathUtils.clamp((floor - y + t * agent.p.slope) / scale, -0.03, 0.03);
    const knee = 0.062 + 0.012 * lift;
    bone(pants, k * 0.014, knee, zk, k * 0.014, waist, 0, 0.025);
    bone(pants, k * 0.015, foot, zf, k * 0.014, knee, zk, 0.021);
    body(sphere, 0x1c1c1e, k * 0.015, foot, zf + 0.008, 0.022, 0.018, 0.042);
    bone(top, k * 0.037, waist + 0.022, -0.015 * f - 0.006, k * 0.026, waist + 0.068, 0.003, 0.021);
    bone(
      seed > 0.45 ? top : skin,
      k * 0.037,
      waist - 0.013,
      0.012 - 0.032 * f,
      k * 0.037,
      waist + 0.022,
      -0.015 * f - 0.006,
      0.017,
    );
    if (close && k === 1)
      body(limb, 0x272931, k * 0.037, waist - 0.007, 0.012 - 0.03 * f, 0.018, 0.009, 0.019);
    body(sphere, skin, k * 0.037, waist - 0.016, 0.012 - 0.032 * f, 0.016, 0.022, 0.016);
    if (close) {
      body(sphere, 0xd3c0ab, k * 0.007, waist + 0.113, 0.0225, 0.006, 0.0025, 0.002);
      body(sphere, 0x291f1b, k * 0.007, waist + 0.113, 0.0236, 0.0026, 0.0026, 0.002);
      body(sphere, hair, k * 0.007, waist + 0.116, 0.024, 0.008, 0.0015, 0.0018, 0, 0.075 * k);
      body(sphere, skin, k * 0.019, waist + 0.11, 0.004, 0.006, 0.011, 0.007);
      body(sphere, 0xaaa394, k * 0.015, foot - 0.006, zf + 0.008, 0.022, 0.006, 0.042);
      for (let j = 0; j < 3; j++)
        body(solid, 0x89877e, k * 0.015, foot + 0.006, zf + 0.012 + 0.003 * j, 0.012, 0.0016, 0.0014);
      body(sphere, skin, k * 0.031, waist - 0.015, 0.018 - 0.032 * f, 0.009, 0.016, 0.009);
      for (let j = 0; j < 4; j++)
        body(
          limb,
          skin,
          k * 0.037,
          waist - 0.026,
          0.006 + j * 0.004 - 0.032 * f,
          0.0045,
          0.008,
          0.0045,
          0.38,
        );
      if (seed > 0.28 && seed < 0.64)
        body(limb, 0x503931, k * 0.021, waist + 0.055, 0.017, 0.007, 0.057, 0.006);
    }
  }
}
