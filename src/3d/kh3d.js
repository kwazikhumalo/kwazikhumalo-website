/* KHUMALO — the 3D moments, bundled with three.js into public/js/kh3d.js (npm run build:3d).
   Home: the KHUMALO wordmark as brushed aluminium.  Our first car: the paint as a lacquered sample.
   Loaded only by js/kh3d-boot.js, and only when WebGL works. Everything has a flat fallback underneath. */
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const damp = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt));

/* A small render host: sizes the canvas, renders only while on screen and the tab is visible. */
function host(el, setup) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'kh3d-canvas';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const api = setup({ scene, camera, renderer, el, canvas });
  el.appendChild(canvas);

  let w = 0, h = 0;
  const resize = () => {
    const r = el.getBoundingClientRect();
    if (!r.width || (r.width === w && r.height === h)) return;
    w = r.width; h = r.height;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    api.resize && api.resize(w, h);
  };
  new ResizeObserver(resize).observe(el); resize();

  let on = false, raf = 0, last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const keep = api.tick(dt, now / 1000);
    renderer.render(scene, camera);
    raf = (on && (keep || !reduced)) ? requestAnimationFrame(frame) : 0;
  };
  const start = () => { if (!raf && on && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  api.wake = start;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; on ? start() : (cancelAnimationFrame(raf), raf = 0); }, { rootMargin: '80px' }).observe(el);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else start(); });
  // first frame, then fade the 3D in over the flat fallback
  renderer.render(scene, camera);
  requestAnimationFrame(() => el.classList.add('is-3d'));
  return api;
}

/* Fine horizontal streaks: the grain of brushed aluminium. */
function brushedTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const y = Math.random() * 512, v = 90 + Math.random() * 90 | 0;
    g.fillStyle = `rgba(${v},${v},${v},${0.25 + Math.random() * 0.35})`;
    g.fillRect(Math.random() * 512 - 256, y, 120 + Math.random() * 520, 0.6 + Math.random());
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
  return t;
}

/* Tiny bright flecks for metallic paint, as a normal map. */
function flakeTexture() {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d'), img = g.createImageData(s, s);
  for (let i = 0; i < s * s; i++) {
    const x = (Math.random() * 2 - 1) * 0.35, y = (Math.random() * 2 - 1) * 0.35;
    img.data[i * 4] = (x * 0.5 + 0.5) * 255; img.data[i * 4 + 1] = (y * 0.5 + 0.5) * 255;
    img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 5); t.colorSpace = THREE.NoColorSpace;
  return t;
}

/* ---------- Home: the aluminium wordmark ---------- */
async function wordmark(el) {
  const svg = await (await fetch(el.dataset.svg)).text();
  const data = new SVGLoader().parse(svg);
  const geos = [];
  for (const p of data.paths) for (const shape of SVGLoader.createShapes(p)) {
    geos.push(new THREE.ExtrudeGeometry(shape, { depth: 70, curveSegments: 10, bevelEnabled: true, bevelThickness: 9, bevelSize: 6, bevelSegments: 4 }));
  }
  const geo = mergeGeometries(geos); geos.forEach((g) => g.dispose());
  geo.computeBoundingBox(); const bb = geo.boundingBox, size = new THREE.Vector3(); bb.getSize(size);
  geo.translate(-(bb.min.x + size.x / 2), -(bb.min.y + size.y / 2), -(bb.min.z + size.z / 2));

  const grain = brushedTexture(); grain.repeat.set(1 / 900, 1 / 140);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e4e7, metalness: 1, roughness: 0.24, roughnessMap: grain,
    anisotropy: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.15, envMapIntensity: 1.7
  });

  return host(el, ({ scene, camera }) => {
    const mesh = new THREE.Mesh(geo, mat);
    const pivot = new THREE.Group(); pivot.add(mesh);
    const s = 1 / size.x; mesh.scale.set(s, -s, s);   // SVG y runs down; three flips the faces for us
    scene.add(pivot);
    const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(-2, 3, 4); scene.add(key);
    const sweep = new THREE.DirectionalLight(0xffffff, 2.4); scene.add(sweep);

    const st = { rx: 0, ry: 0, tx: 0, ty: 0, z: 0, pointer: false, drag: null };
    const hero = el.closest('section');
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      st.pointer = true;
      st.ty = (e.clientX / innerWidth - 0.5) * 0.55;
      st.tx = (e.clientY / innerHeight - 0.5) * 0.3;
    }, { passive: true });
    // touch: drag sideways to turn it (vertical swipes still scroll the page)
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') st.drag = { x: e.clientX, ry: st.ty }; });
    addEventListener('pointermove', (e) => { if (st.drag) { st.pointer = true; st.ty = Math.max(-0.9, Math.min(0.9, st.drag.ry + (e.clientX - st.drag.x) / 220)); } }, { passive: true });
    addEventListener('pointerup', () => { if (st.drag) { st.drag = null; st.pointer = false; } });
    addEventListener('pointercancel', () => { st.drag = null; });

    return {
      resize(w, h) {
        // fit the word to the width, with room for the tilt
        const fit = 1.12, dist = (fit / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.aspect;
        camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0);
      },
      tick(dt, t) {
        const idle = (st.pointer || reduced) ? 0 : 1;
        const p = hero ? Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight)) : 0;
        const ty = st.ty + idle * Math.sin(t * 0.35) * 0.32;
        const tx = st.tx + idle * Math.sin(t * 0.23) * 0.06 + p * 0.7;
        st.ry = damp(st.ry, ty, 4, dt); st.rx = damp(st.rx, tx, 4, dt); st.z = damp(st.z, -p * 0.6, 6, dt);
        pivot.rotation.set(st.rx, st.ry, 0); pivot.position.z = st.z;
        // a band of light slowly crossing the metal, like a studio lamp passing
        sweep.position.set(Math.sin(t * (reduced ? 0 : 0.4)) * 2.6 - st.ry * 3, 0.35, 3);
        return Math.abs(st.ry - ty) > 1e-4 || Math.abs(st.rx - tx) > 1e-4;
      }
    };
  });
}

/* ---------- Our first car: the lacquered paint sample ---------- */
const FINISH = { // how each paint behaves under light
  'studio':        { metalness: 0.15, roughness: 0.18, clearcoat: 1, cr: 0.03, flake: 0.05 },
  'satin-white':   { metalness: 0.05, roughness: 0.45, clearcoat: 0.5, cr: 0.3, flake: 0 },
  'verde-mara':    { metalness: 0.65, roughness: 0.32, clearcoat: 1, cr: 0.04, flake: 0.35 },
  'verde-pampa':   { metalness: 0.45, roughness: 0.38, clearcoat: 1, cr: 0.06, flake: 0.25 },
  'grigio-londra': { metalness: 0.7, roughness: 0.3, clearcoat: 1, cr: 0.05, flake: 0.4 },
  'azzurro':       { metalness: 0.55, roughness: 0.33, clearcoat: 1, cr: 0.05, flake: 0.3 },
  'rose-gold':     { metalness: 0.9, roughness: 0.28, clearcoat: 1, cr: 0.04, flake: 0.5 }
};
function paint(el) {
  const inputs = [...document.querySelectorAll('input[name="paint"]')];
  const flakes = flakeTexture();
  const mat = new THREE.MeshPhysicalMaterial({ normalMap: flakes, normalScale: new THREE.Vector2(0.2, 0.2), envMapIntensity: 1.1 });
  const want = { color: new THREE.Color(), metalness: 0, roughness: 0, clearcoat: 0, cr: 0, flake: 0 };
  const set = (input, now) => {
    const f = FINISH[input.value] || FINISH.studio;
    want.color.set(input.dataset.hex); Object.assign(want, { metalness: f.metalness, roughness: f.roughness, clearcoat: f.clearcoat, cr: f.cr, flake: f.flake });
    if (now) { mat.color.copy(want.color); Object.assign(mat, { metalness: f.metalness, roughness: f.roughness, clearcoat: f.clearcoat, clearcoatRoughness: f.cr }); mat.normalScale.setScalar(f.flake); }
  };
  set(inputs.find((i) => i.checked) || inputs[0], true);

  const api = host(el, ({ scene, camera }) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), mat);
    scene.add(ball);
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 4, 5); scene.add(key);
    camera.position.set(0, 0, 4.6);
    const st = { ry: 0.6, rx: -0.15, vy: reduced ? 0 : 0.25, vx: 0, drag: null };
    el.addEventListener('pointerdown', (e) => {
      st.drag = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (e.pointerType !== 'touch') el.setPointerCapture(e.pointerId);
      api && api.wake();
    });
    addEventListener('pointermove', (e) => {
      if (!st.drag) return;
      const dx = e.clientX - st.drag.x, dy = e.clientY - st.drag.y, dt = Math.max(1, performance.now() - st.drag.t) / 1000;
      st.ry += dx / 160; st.rx = Math.max(-1, Math.min(1, st.rx + dy / 220));
      st.vy = dx / 160 / dt * 0.6; st.vx = dy / 220 / dt * 0.3;
      st.drag = { x: e.clientX, y: e.clientY, t: performance.now() };
    }, { passive: true });
    const up = () => { st.drag = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return {
      tick(dt) {
        if (!st.drag) {   // momentum, settling back to a slow turn
          st.ry += st.vy * dt; st.rx += st.vx * dt;
          st.vy = damp(st.vy, reduced ? 0 : 0.25, 1.6, dt); st.vx = damp(st.vx, 0, 3, dt);
          st.rx = damp(st.rx, -0.15, 1.2, dt);
        }
        ball.rotation.set(st.rx, st.ry, 0);
        mat.color.lerp(want.color, 1 - Math.exp(-7 * dt));
        mat.metalness = damp(mat.metalness, want.metalness, 7, dt); mat.roughness = damp(mat.roughness, want.roughness, 7, dt);
        mat.clearcoat = damp(mat.clearcoat, want.clearcoat, 7, dt); mat.clearcoatRoughness = damp(mat.clearcoatRoughness, want.cr, 7, dt);
        mat.normalScale.setScalar(damp(mat.normalScale.x, want.flake, 7, dt));
        return !!st.drag || Math.abs(st.vy) > 1e-3 || mat.color.r !== want.color.r;
      }
    };
  });
  inputs.forEach((i) => i.addEventListener('change', () => { set(i); api.wake(); }));
}

const m = document.getElementById('mark3d'); if (m) wordmark(m).catch(() => {});
const p = document.getElementById('paint3d'); if (p) try { paint(p); } catch (e) { /* the flat swatch stays */ }
