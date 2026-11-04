/* Renders the material sample tiles for first-car.html (run: node tools/swatches/run.mjs).
   Each tile is a softly curved panel under studio light: real clear coat, metallic flake,
   brushed metal, pebbled leather and carbon weave. Two light angles per paint. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const S = 1280;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(S, S, false); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.85; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#0d0d0d');
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture;
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50); camera.position.set(0, 0, 5.2); camera.lookAt(0, 0, 0);
const key = new THREE.DirectionalLight(0xffffff, 2.2); scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 0.35); fill.position.set(2, -1, 3); scene.add(fill);

// a gently curved sample panel, larger than the frame so it fills the tile edge to edge
const geo = new THREE.PlaneGeometry(3.6, 3.6, 260, 260);
const pos = geo.attributes.position;
for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, -0.3 * x * x - 0.06 * y * y); }
geo.computeVertexNormals();
const panel = new THREE.Mesh(geo); panel.rotation.set(-0.12, 0.18, 0); scene.add(panel);

function canvasTex(size, draw, color) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t;
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// metallic flake: sparse, sharply tilted micro-mirrors
const flake = canvasTex(1024, (g, s) => {
  const img = g.createImageData(s, s);
  for (let i = 0; i < s * s; i++) {
    const on = rnd() < 0.09, a = on ? 1.1 : 0.04;
    img.data[i*4] = (0.5 + (rnd() - 0.5) * a) * 255; img.data[i*4+1] = (0.5 + (rnd() - 0.5) * a) * 255; img.data[i*4+2] = 255; img.data[i*4+3] = 255;
  }
  g.putImageData(img, 0, 0);
});
flake.repeat.set(1.6, 1.6);
// brushed grain
const brushed = canvasTex(1024, (g, s) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) { const v = 70 + rnd() * 120 | 0; g.fillStyle = `rgba(${v},${v},${v},${0.2 + rnd() * 0.4})`; g.fillRect(rnd() * s - s / 2, rnd() * s, 200 + rnd() * 900, 0.5 + rnd() * 1.2); }
});
brushed.repeat.set(1, 3);
// leather pebble, as a height field turned into normals
function heightToNormal(drawHeight, size, strength) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); drawHeight(g, size);
  const h = g.getImageData(0, 0, size, size).data, out = g.createImageData(size, size);
  const H = (x, y) => h[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    out.data[i] = (-dx / l * 0.5 + 0.5) * 255; out.data[i+1] = (dy / l * 0.5 + 0.5) * 255; out.data[i+2] = (1 / l * 0.5 + 0.5) * 255; out.data[i+3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}
const pebble = heightToNormal((g, s) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 2600; i++) { const x = rnd() * s, y = rnd() * s, r = 5 + rnd() * 9;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
}, 512, 2.2);
pebble.repeat.set(2.2, 2.2);
// carbon: 2x2 twill tows, and forged chunks
const twill = canvasTex(512, (g, s) => {
  const n = 16, w = s / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const warp = ((x + y) % 4) < 2;
    const gr = warp ? g.createLinearGradient(x * w, 0, x * w + w, 0) : g.createLinearGradient(0, y * w, 0, y * w + w);
    gr.addColorStop(0, '#1c1c1c'); gr.addColorStop(0.5, '#8a8a8a'); gr.addColorStop(1, '#1c1c1c');
    g.fillStyle = gr; g.fillRect(x * w, y * w, w, w);
  }
}, false);
twill.repeat.set(3.2, 3.2);
const forged = canvasTex(1024, (g, s) => {
  g.fillStyle = '#555'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) { const v = 40 + rnd() * 200 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.save(); g.translate(rnd() * s, rnd() * s); g.rotate(rnd() * 7);
    g.beginPath(); g.moveTo(0, 0); for (let k = 0; k < 5; k++) g.lineTo((rnd() - 0.5) * 120, (rnd() - 0.5) * 60); g.closePath(); g.fill(); g.restore(); }
});

window.renderTile = (spec, angle) => {
  const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(spec.hex) });
  if (spec.kind === 'paint') {
    Object.assign(m, { metalness: spec.metal, roughness: spec.rough, clearcoat: 1, clearcoatRoughness: spec.cr ?? 0.03 });
    if (spec.flake) { m.normalMap = flake; m.normalScale = new THREE.Vector2(spec.flake, spec.flake); }
  } else if (spec.kind === 'metal') {
    Object.assign(m, { metalness: 1, roughness: 0.38, roughnessMap: brushed, anisotropy: 0.8, envMapIntensity: 0.4 }); key.intensity = 1.2;
  } else if (spec.kind === 'leather') {
    Object.assign(m, { metalness: 0, roughness: 0.66, normalMap: pebble, normalScale: new THREE.Vector2(0.8, 0.8), sheen: 0.15, sheenRoughness: 0.7, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 0.7 });
  } else if (spec.kind === 'carbon') {
    const map = spec.forged ? forged : twill;
    Object.assign(m, { map, metalness: 0.2, roughness: spec.matte ? 0.55 : 0.3, clearcoat: spec.matte ? 0.2 : 1, clearcoatRoughness: spec.matte ? 0.5 : 0.04 });
    m.color = new THREE.Color(spec.hex).multiplyScalar(1.5);
  }
  if (spec.kind !== 'metal') key.intensity = 2.2;
  panel.material = m;
  // light angle A: soft highlight top-left; B: light swung across, the colour 'flops'
  if (angle === 0) { key.position.set(-3, 3.2, 4); panel.rotation.set(-0.12, 0.18, 0); }
  else { key.position.set(3.2, -1.5, 4); panel.rotation.set(0.1, -0.24, 0); }
  renderer.render(scene, camera);
  m.dispose();
  return renderer.domElement.toDataURL('image/png');
};
window.ready = true;
