// scene.js — Three.js scene, part factory, and step-by-step reveal.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export function createScene(container, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4ebe0);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
  camera.position.set(34, 30, 40);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 2, 0);
  controls.minDistance = 18;
  controls.maxDistance = 110;
  controls.maxPolarAngle = Math.PI * 0.52;

  // lighting
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6ddd0, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.15);
  key.position.set(20, 40, 24);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1; key.shadow.camera.far = 120;
  key.shadow.camera.left = -40; key.shadow.camera.right = 40;
  key.shadow.camera.top = 40; key.shadow.camera.bottom = -40;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x45c7b6, 0.35);
  rim.position.set(-24, 16, -20);
  scene.add(rim);

  // ground
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(70, 64),
    new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.6;
  ground.receiveShadow = true;
  scene.add(ground);

  // subtle reference grid for depth perception
  const grid = new THREE.GridHelper(120, 60, 0xc6bbac, 0xe6ddd0);
  grid.position.y = -1.55;
  grid.material.opacity = 0.35;
  grid.material.transparent = true;
  scene.add(grid);

  // orientation gizmo (RGB axes) in a corner of the ground
  const axes = new THREE.AxesHelper(6);
  axes.position.set(-16, -1.4, 14);
  scene.add(axes);

  const root = new THREE.Group();
  scene.add(root);
  let exploded = false;
  let running = false;
  let wireframe = false;
  let curUpto = 0, curSteps = [];
  const allMeshes = [];
  let hovered = null;
  const desiredTarget = new THREE.Vector3(0, 2, 0);

  // click-to-pick: jump to the step a clicked part belongs to
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', (ev) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(root.children, true);
    if (hits.length) {
      let o = hits[0].object;
      while (o && o.userData.step == null) o = o.parent;
      if (o && opts.onPick) opts.onPick(o.userData.step);
    }
  });
  renderer.domElement.addEventListener('pointermove', (ev) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(root.children, true);
    hovered = hits.length ? hits[0].object : null;
    renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
  });

  // ---- part factory -------------------------------------------------------
  const spinning = []; // {mesh, speed}
  function makePart(p) {
    let mesh;
    if (p.kind === 'cyl') {
      mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(p.r, p.r, p.h, 24),
        new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.6, metalness: 0.2 })
      );
    } else if (p.kind === 'fan') {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(p.r, p.r, p.h, 32),
        new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.7 })
      );
      g.add(ring);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(p.r * 0.28, p.r * 0.28, p.h + 0.1, 20),
        new THREE.MeshStandardMaterial({ color: 0x3a3d44 })
      );
      g.add(hub);
      for (let b = 0; b < 7; b++) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(p.r * 1.4, 0.12, p.r * 0.42),
          new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.6 })
        );
        blade.position.y = p.h * 0.5 + 0.02;
        blade.rotation.y = (b / 7) * Math.PI * 2;
        blade.position.x = Math.cos(blade.rotation.y) * p.r * 0.5;
        blade.position.z = Math.sin(blade.rotation.y) * p.r * 0.5;
        g.add(blade);
      }
      spinning.push({ mesh: g, speed: 2.2 });
      mesh = g;
    } else {
      // box / die
      const mat = new THREE.MeshStandardMaterial({
        color: p.color,
        roughness: p.kind === 'die' ? 0.35 : 0.7,
        metalness: p.kind === 'die' ? 0.5 : 0.15,
      });
      mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), mat);
      if (p.top) {
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(p.w * 0.96, 0.08, p.d * 0.96),
          new THREE.MeshStandardMaterial({ color: p.top, roughness: 0.3, metalness: 0.6 })
        );
        cap.position.y = p.h / 2 + 0.05;
        mesh.add(cap);
      }
    }
    mesh.position.set(p.x, (p.y || 0) + (p.h ? p.h / 2 : 0), p.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Build all parts, grouped by step index, hidden initially.
  const stepGroups = [];
  let flatIndex = 0;
  return {
    renderer, scene, camera, controls,
    setSize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    // reveal parts for steps [0..upto]
    reveal(upto, steps) {
      curUpto = upto; curSteps = steps;
      while (root.children.length) root.remove(root.children[0]);
      spinning.length = 0;
      let idx = 0;
      allMeshes.length = 0;
      for (let s = 0; s <= upto && s < steps.length; s++) {
        for (const p of steps[s].parts) {
          const m = makePart(p);
          m.userData.step = s;
          if (s === upto && upto > 0) m.userData.grow = 0.001; // animate new parts growing in
          if (exploded) m.position.y += idx * 1.6; // lift each part for an exploded view
          m.traverse((o) => { if (o.isMesh && o.material) { o.material.emissive = new THREE.Color(0x45c7b6); o.material.emissiveIntensity = 0; o.material.wireframe = wireframe; allMeshes.push(o); } });
          root.add(m);
          idx++;
        }
      }
      // frame the camera target on the assembled parts
      const bb = new THREE.Box3().setFromObject(root);
      if (!bb.isEmpty()) bb.getCenter(desiredTarget);
    },
    setExploded(v) { exploded = v; this.reveal(curUpto, curSteps); },
    isExploded() { return exploded; },
    setRunning(v) { running = v; if (!v) allMeshes.forEach((o) => (o.material.emissiveIntensity = 0)); },
    isRunning() { return running; },
    setWireframe(v) { wireframe = v; allMeshes.forEach((o) => (o.material.wireframe = v)); },
    isWireframe() { return wireframe; },
    setAutoRotate(v) { controls.autoRotate = v; controls.autoRotateSpeed = 1.2; },
    isAutoRotate() { return controls.autoRotate; },
    zoom(f) {
      const dir = camera.position.clone().sub(controls.target);
      const len = Math.min(controls.maxDistance, Math.max(controls.minDistance, dir.length() * f));
      dir.setLength(len);
      camera.position.copy(controls.target).add(dir);
    },
    setNight(v) {
      scene.background = new THREE.Color(v ? 0x0f2443 : 0xf4ebe0);
      ground.material.color.set(v ? 0x0d1b33 : 0xe6ddd0);
    },
    fit() {
      const bb = new THREE.Box3().setFromObject(root);
      if (bb.isEmpty()) return;
      const sphere = bb.getBoundingSphere(new THREE.Sphere());
      const dir = camera.position.clone().sub(controls.target).normalize();
      const dist = Math.max(controls.minDistance, sphere.radius * 2.6);
      controls.target.copy(sphere.center);
      desiredTarget.copy(sphere.center);
      camera.position.copy(sphere.center).add(dir.multiplyScalar(dist));
    },
    snapshot() { renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); },
    setView(name) {
      const d = 52;
      const t = new THREE.Vector3(0, 2, 0);
      const pos = name === 'front' ? new THREE.Vector3(0, 6, d)
        : name === 'side' ? new THREE.Vector3(d, 6, 0)
        : name === 'top' ? new THREE.Vector3(0.1, d, 0.1)
        : new THREE.Vector3(34, 30, 40);
      camera.position.copy(pos);
      controls.target.copy(t);
      desiredTarget.copy(t);
    },
    resetView() {
      camera.position.set(34, 30, 40);
      controls.target.set(0, 2, 0);
    },
    topView() {
      camera.position.set(0.1, 60, 0.1);
      controls.target.set(0, 0, 0);
    },
    render() {
      controls.update();
      for (const s of spinning) s.mesh.rotation.y += s.speed * 0.016;
      if (running && allMeshes.length) {
        const t = performance.now() / 600;
        for (let i = 0; i < allMeshes.length; i++) {
          const wave = Math.sin(t - i * 0.5);
          allMeshes[i].material.emissiveIntensity = 0.25 + 0.35 * (wave * 0.5 + 0.5);
        }
      } else {
        for (const o of allMeshes) o.material.emissiveIntensity = (o === hovered) ? 0.6 : 0;
      }
      // grow-in animation for freshly added parts
      for (const c of root.children) {
        if (c.userData.grow != null && c.userData.grow < 1) {
          c.userData.grow = Math.min(1, c.userData.grow + 0.08);
          const g = c.userData.grow;
          c.scale.setScalar(g < 1 ? g : 1);
        }
      }
      controls.target.lerp(desiredTarget, 0.08);
      renderer.render(scene, camera);
    },
    dispose() {
      renderer.dispose();
    },
  };
}