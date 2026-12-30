// 3D goal for the replay cutscene (design: docs/DESIGN-GOAL-3D.md).
// Loaded on demand by app.js. If this module or the GLB fails to load, the game keeps its 2D goal.
import * as THREE from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";

const POST_CENTRE_M = 7.32; // width between the post centre lines, in metres (the GLB adds the 120 mm tube)

// Mounts the goal on an overlay canvas. Returns { draw, hide } or throws if WebGL or the GLB is unavailable.
export async function mountGoal3D(canvas, url) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const sun = new THREE.DirectionalLight(0xffffff, 1.3);
  sun.position.set(2, 4, 6);
  scene.add(sun);

  const gltf = await new Promise((resolve, reject) => new GLTFLoader().load(url, resolve, undefined, reject));
  const frame = new THREE.Group();
  frame.add(gltf.scene);
  scene.add(frame);

  // Orthographic camera in the pitch canvas's own pixel space (800 x 480, y down), so the goal
  // lines up with the 2D pitch projection.
  const cam = new THREE.OrthographicCamera(0, 800, 480, 0, -100, 100);
  let visible = false;

  return {
    // rect: the pitch canvas's on-screen rectangle. x0 and x1: the post centres, y0: the ground line.
    // All in pitch pixels (800 x 480 space). height is not used; the model's own proportions are kept.
    draw(rect, x0, x1, y0) {
      const k = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.left = rect.left + "px";
      canvas.style.top = rect.top + "px";
      canvas.style.width = rect.width + "px";
      canvas.style.height = rect.height + "px";
      renderer.setPixelRatio(k);
      renderer.setSize(rect.width, rect.height, false);
      const s = (x1 - x0) / POST_CENTRE_M;              // pixels per metre
      frame.scale.set(s, s, s);
      frame.position.set((x0 + x1) / 2, 480 - y0, 0);   // pitch y goes down, the camera's y goes up
      renderer.render(scene, cam);
      if (!visible) { canvas.style.display = "block"; visible = true; }
    },
    hide() {
      if (visible) { canvas.style.display = "none"; visible = false; }
    },
  };
}
