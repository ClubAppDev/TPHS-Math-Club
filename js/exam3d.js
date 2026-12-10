/* Real 3D exam name for the homepage countdown panel (three.js, WebGL).
   main.js writes the word into [data-xc-big] (data-word) and fires 'xc-word'; this file models it.
   If WebGL or the CDN is unavailable, the CSS letters in [data-xc-big] stay as the fallback. */
import * as THREE from 'three';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const host = document.querySelector('[data-xc-big]');
const gl = host && (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (_) { return false; } })();
if (host && gl) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const font = await new FontLoader().loadAsync('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/helvetiker_bold.typeface.json');

  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(28, 2, 0.1, 100);

  /* lights: cool key from the top left, warm red kicker from below to echo the site's reds */
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 4, 6); scene.add(key);
  const kick = new THREE.PointLight(0xff3b2e, 40, 20); kick.position.set(2, -2.5, 3); scene.add(kick);
  scene.add(new THREE.AmbientLight(0x3d1512, 0.6));

  /* side walls: a stripe texture laid front-to-back: steel bevel, black, red band, black */
  const stripe = document.createElement('canvas'); stripe.width = 4; stripe.height = 256;
  const g = stripe.getContext('2d');
  [[0, .1, '#e6e8eb'], [.1, .2, '#0d0303'], [.2, .24, '#ff4a3a'], [.24, .72, '#c0281f'], [.72, .76, '#6e140f'], [.76, 1, '#0d0303']]
    .forEach(([a, b, c]) => { g.fillStyle = c; g.fillRect(0, a * 256, 4, (b - a) * 256 + 1); });
  const sideTex = new THREE.CanvasTexture(stripe);
  sideTex.colorSpace = THREE.SRGBColorSpace; sideTex.flipY = false; sideTex.wrapS = THREE.RepeatWrapping;

  /* brushed-metal roughness for the front faces */
  const br = document.createElement('canvas'); br.width = br.height = 256;
  const b2 = br.getContext('2d'); b2.fillStyle = '#5a5a5a'; b2.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const v = 70 + Math.random() * 70 | 0; b2.strokeStyle = `rgb(${v},${v},${v})`; b2.globalAlpha = .35; b2.beginPath(); const y = Math.random() * 256; b2.moveTo(0, y); b2.lineTo(256, y + (Math.random() * 6 - 3)); b2.stroke(); }
  const brushed = new THREE.CanvasTexture(br); brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping; brushed.repeat.set(1.5, 1.5);

  const face = new THREE.MeshStandardMaterial({color: 0xf4f5f7, metalness: 1, roughness: .26, roughnessMap: brushed});
  const side = new THREE.MeshStandardMaterial({map: sideTex, metalness: .15, roughness: .42, envMapIntensity: .55});

  const SIZE = 1, DEPTH = .5, BT = .07, BS = .04;
  const group = new THREE.Group(); scene.add(group);
  let mesh = null, fitW = 1, fitH = 1;

  const build = w => {
    if (mesh) { group.remove(mesh); mesh.geometry.dispose(); }
    const geo = new TextGeometry(w, {font, size: SIZE, depth: DEPTH, curveSegments: 10, bevelEnabled: true, bevelThickness: BT, bevelSize: BS, bevelSegments: 5});
    /* map the side stripe front (t=0) to back (t=1); side-wall UVs are v = 1 - z, set before centring */
    const span = DEPTH + 2 * BT;
    sideTex.repeat.set(1, 1 / span); sideTex.offset.set(0, -(1 - DEPTH - BT) / span);
    geo.center();
    /* bend into a gentle arch, like a varsity banner */
    geo.computeBoundingBox();
    const half = (geo.boundingBox.max.x - geo.boundingBox.min.x) / 2 || 1;
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / half; p.setY(i, p.getY(i) - .22 * u * u); p.setZ(i, p.getZ(i) - .2 * u * u); }
    geo.computeVertexNormals(); geo.computeBoundingBox();
    const bb = geo.boundingBox; fitW = bb.max.x - bb.min.x; fitH = bb.max.y - bb.min.y;
    mesh = new THREE.Mesh(geo, [face, side]); group.add(mesh);
    fit();
  };

  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    const d = Math.max((fitW * 1.12 / 2) / Math.tan(hf / 2), (fitH * 1.35 / 2) / Math.tan(vf / 2));
    camera.position.set(0, -.55, d + DEPTH); camera.lookAt(0, -.08, 0);
    camera.updateProjectionMatrix();
    draw();
  };

  /* motion: slow sway, leaning toward the pointer; paused off screen and in hidden tabs */
  const aim = {x: 0, y: 0}, cur = {x: 0, y: 0};
  host.closest('[data-xc]').addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); aim.x = ((e.clientX - r.left) / r.width - .5) * 2; aim.y = ((e.clientY - r.top) / r.height - .5) * 2; });
  host.closest('[data-xc]').addEventListener('pointerleave', () => { aim.x = aim.y = 0; });
  let visible = true, raf = 0;
  const clock = new THREE.Clock();
  const draw = () => {
    const t = clock.getElapsedTime();
    cur.x += (aim.x - cur.x) * .06; cur.y += (aim.y - cur.y) * .06;
    group.rotation.y = (reduce ? 0 : Math.sin(t * .5) * .2) + cur.x * .28;
    group.rotation.x = .04 + (reduce ? 0 : Math.sin(t * .37) * .04) + cur.y * .12;
    group.position.y = reduce ? 0 : Math.sin(t * .8) * .03;
    renderer.render(scene, camera);
  };
  const loop = () => { raf = 0; if (!visible || document.hidden) return; draw(); if (!reduce) raf = requestAnimationFrame(loop); };
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) start(); }).observe(host);
  document.addEventListener('visibilitychange', start);
  if (reduce) host.closest('[data-xc]').addEventListener('pointermove', () => requestAnimationFrame(draw));

  host.appendChild(renderer.domElement);
  host.classList.add('is-3d');
  new ResizeObserver(fit).observe(host);
  build(host.dataset.word || 'AIME');
  addEventListener('xc-word', e => build(e.detail));
  start();
}
