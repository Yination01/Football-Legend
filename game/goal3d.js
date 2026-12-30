// 3D goal for the replay cutscene (design: docs/DESIGN-GOAL-3D.md, round 4 and 4b).
// The goal is drawn into an offscreen WebGL canvas, which app.js copies into the 2D pitch canvas
// before the actors, so players draw over it. Loaded on demand; if this fails, the 2D goal stays.
import * as THREE from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";

const CW = 800, CH = 480;          // pitch canvas space, in CSS pixels
const FOV = 35;                    // vertical field of view, degrees
const POST_X = 3.66;               // post centre lines, metres (the GLB adds the 120 mm tube)
const BAR_H = 2.44;                // height of the frame, metres
const NET_D = 1.8;                 // net depth behind the goal line, metres
const NET_COLS = 14, NET_ROWS = 6;

// Finds a perspective camera whose projection puts the four post corners where the 2D pitch projection
// puts them. The camera stands 1.5 m above the pitch, on the centre line; Gauss-Newton fits its distance
// and where it looks. The pitch's 2D projection is not a real camera, so the fit is close, not exact.
function fitCamera(gl, gr, barH) {
  const HC = 1.5;
  const targets = [
    [-POST_X, 0, 0, gl.x, gl.gy], [POST_X, 0, 0, gr.x, gr.gy],
    [-POST_X, BAR_H, 0, gl.x, gl.gy - barH], [POST_X, BAR_H, 0, gr.x, gr.gy - barH],
  ];
  const cam = new THREE.PerspectiveCamera(FOV, CW / CH, 0.1, 500);
  const residuals = (p) => {
    cam.position.set(0, HC, p[0]);
    cam.lookAt(0, p[1], 0);
    cam.updateMatrixWorld();
    const r = [];
    for (const [x, y, z, tx, ty] of targets) {
      const v = new THREE.Vector3(x, y, z).project(cam);
      r.push((v.x + 1) / 2 * CW - tx, (1 - v.y) / 2 * CH - ty);
    }
    return r;
  };
  let p = [56, -10.6];
  for (let it = 0; it < 40; it++) {
    const r0 = residuals(p);
    const J = [];
    for (let k = 0; k < 2; k++) {
      const q = p.slice(); q[k] += 1e-4;
      const r1 = residuals(q);
      J.push(r1.map((v, i) => (v - r0[i]) / 1e-4));
    }
    const A = [[0, 0], [0, 0]], b = [0, 0];
    for (let i = 0; i < r0.length; i++) {
      for (let a = 0; a < 2; a++) {
        b[a] -= J[a][i] * r0[i];
        for (let c = 0; c < 2; c++) A[a][c] += J[a][i] * J[c][i];
      }
    }
    const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    if (Math.abs(det) < 1e-12) break;
    const d = [(b[0] * A[1][1] - b[1] * A[0][1]) / det, (A[0][0] * b[1] - A[1][0] * b[0]) / det];
    p = [p[0] + d[0], p[1] + d[1]];
    if (Math.hypot(d[0], d[1]) < 1e-8) break;
  }
  const err = Math.max(...residuals(p).map(Math.abs));
  return { pos: [0, HC, p[0]], look: [0, p[1], 0], err };
}

// Procedural net: a box behind and over the frame, as line segments. Returns the geometry and the
// indices of the back-net vertices, which ripple when the ball goes in.
function buildNet() {
  const base = [];                  // [x, y, z, rippleable]
  const seg = (a, b, back) => { base.push([...a, back ? 1 : 0], [...b, back ? 1 : 0]); };
  const xs = [];
  for (let i = 0; i <= NET_COLS; i++) xs.push(-POST_X + (2 * POST_X) * i / NET_COLS);
  // back panel
  for (const x of xs) seg([x, 0, -NET_D], [x, BAR_H, -NET_D], true);
  for (let j = 0; j <= NET_ROWS; j++) { const y = BAR_H * j / NET_ROWS; seg([-POST_X, y, -NET_D], [POST_X, y, -NET_D], true); }
  // roof and sides, sloping back to the back panel
  for (const x of xs) seg([x, BAR_H, 0], [x, BAR_H, -NET_D], true);
  for (const s of [-POST_X, POST_X]) {
    for (let j = 0; j <= NET_ROWS; j++) { const y = BAR_H * j / NET_ROWS; seg([s, y, 0], [s, y, -NET_D], true); }
  }
  const pos = new Float32Array(base.length * 3), rip = new Uint8Array(base.length);
  base.forEach(([x, y, z, r], i) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; rip[i] = r; });
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return { geom, base: Float32Array.from(pos), rip };
}

// Mounts the goal. gl, gr: post base points in pitch pixels (CW x CH). barH: frame height in pixels.
export async function mountGoal3D(gl, gr, barH, url) {
  const canvas = document.createElement("canvas");
  canvas.width = CW * Math.min(window.devicePixelRatio || 1, 2);
  canvas.height = CH * Math.min(window.devicePixelRatio || 1, 2);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(1);
  renderer.setSize(CW, CH, false);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const sun = new THREE.DirectionalLight(0xffffff, 1.3);
  sun.position.set(2, 4, 6);
  scene.add(sun);

  const gltf = await new Promise((resolve, reject) => new GLTFLoader().load(url, resolve, undefined, reject));
  scene.add(gltf.scene);

  const net = buildNet();
  const netMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 });
  scene.add(new THREE.LineSegments(net.geom, netMat));

  const fit = fitCamera(gl, gr, barH);
  const cam = new THREE.PerspectiveCamera(FOV, CW / CH, 0.1, 500);
  cam.position.set(...fit.pos);
  cam.lookAt(...fit.look);
  cam.updateMatrixWorld();

  const posAttr = net.geom.getAttribute("position");
  return {
    canvas,
    fitError: fit.err,
    // ripple: frames since the ball went in (0 = no ripple). Called once per drawn frame.
    render(ripple) {
      const t = ripple > 0 ? ripple : 0;
      for (let i = 0; i < posAttr.count; i++) {
        const z0 = net.base[i * 3 + 2];
        if (!t || !net.rip[i]) { posAttr.array[i * 3 + 2] = z0; continue; }
        const x = net.base[i * 3], y = net.base[i * 3 + 1];
        const dist = Math.hypot(x, y - 1.2);
        const env = Math.exp(-t / 12) * Math.max(0, 1 - dist / 4);
        posAttr.array[i * 3 + 2] = z0 - 0.35 * env * Math.cos(t / 3.5 - dist * 3);
      }
      posAttr.needsUpdate = true;
      renderer.render(scene, cam);
    },
  };
}
