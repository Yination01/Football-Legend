#!/usr/bin/env node
// Copies the three.js files the game loads (pinned in package.json) into game/vendor/three/,
// so the browser can import them from the same origin. Run after changing the three version:
//   node scripts/vendor-three.js
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "node_modules", "three");
const OUT = path.join(ROOT, "game", "vendor", "three");
const FILES = [
  ["build/three.module.js", "three.module.js"],
  ["examples/jsm/loaders/GLTFLoader.js", "addons/loaders/GLTFLoader.js"],
  ["examples/jsm/utils/BufferGeometryUtils.js", "addons/utils/BufferGeometryUtils.js"],
];
for (const [from, to] of FILES) {
  const dest = path.join(OUT, to);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(SRC, from), dest);
  console.log("vendor: " + from + " -> game/vendor/three/" + to);
}
const pkg = require(path.join(SRC, "package.json"));
fs.writeFileSync(path.join(OUT, "VERSION"), pkg.version + "\n");
console.log("three " + pkg.version + " vendored (MIT, see LICENSE in node_modules/three)");
