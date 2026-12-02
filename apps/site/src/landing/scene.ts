// The landing page's 3D hero (T-184): a hotel at night that builds itself floor by floor, its
// windows changing like the rooms on the housekeeping board (occupied, ready, needs attention).
// Loaded on demand by main.ts, so three.js never delays the page; the drawn still underneath
// stays until the first frame is on screen.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';

export interface HeroScene {
  dispose(): void;
}

export interface HeroOptions {
  /** The element whose pointer movement steers the camera (the whole hero). */
  pointerArea: HTMLElement;
  /** Called once the first frame is drawn, so the still can fade out. */
  onReady(): void;
  /** Called if WebGL stops working; the still is shown again. */
  onLost(): void;
}

const FLOORS = 12;
const FLOOR_H = 0.56;
const WIDTH = 4.2;
const DEPTH = 3;
const PODIUM_H = 1;
const TOP = PODIUM_H + FLOORS * FLOOR_H;
const ISLAND = 7.2;

const ROOM_COLOURS = {
  dark: new Color('#13252b'),
  occupied: new Color('#ffc46b'),
  ready: new Color('#5eead4'),
  attention: new Color('#ff8f7a'),
};
type RoomState = keyof typeof ROOM_COLOURS;

function pickState(): RoomState {
  const r = Math.random();
  if (r < 0.52) return 'occupied';
  if (r < 0.7) return 'ready';
  if (r < 0.76) return 'attention';
  return 'dark';
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

interface Window {
  floor: number;
  position: Vector3;
  rotationY: number;
  colour: Color;
  target: Color;
}

function windowsOfTheTower(): Window[] {
  const out: Window[] = [];
  const faces = [
    { cols: 6, span: WIDTH, at: (u: number) => new Vector3(u, 0, DEPTH / 2 + 0.012), rot: 0 },
    {
      cols: 6,
      span: WIDTH,
      at: (u: number) => new Vector3(-u, 0, -DEPTH / 2 - 0.012),
      rot: Math.PI,
    },
    {
      cols: 4,
      span: DEPTH,
      at: (u: number) => new Vector3(WIDTH / 2 + 0.012, 0, -u),
      rot: Math.PI / 2,
    },
    {
      cols: 4,
      span: DEPTH,
      at: (u: number) => new Vector3(-WIDTH / 2 - 0.012, 0, u),
      rot: -Math.PI / 2,
    },
  ];
  for (let floor = 0; floor < FLOORS; floor++) {
    const y = PODIUM_H + floor * FLOOR_H + FLOOR_H * 0.52;
    for (const face of faces) {
      for (let c = 0; c < face.cols; c++) {
        const u = -face.span / 2 + ((c + 0.5) * face.span) / face.cols;
        const position = face.at(u).setY(y);
        const state = pickState();
        out.push({
          floor,
          position,
          rotationY: face.rot,
          colour: ROOM_COLOURS.dark.clone(),
          target: ROOM_COLOURS[state].clone(),
        });
      }
    }
  }
  return out;
}

function palm(height: number, lean: number, turn: number): Group {
  const tree = new Group();
  const bark = new MeshStandardMaterial({ color: '#6b5440', roughness: 0.9 });
  const leafMaterial = new MeshStandardMaterial({ color: '#1f7a52', roughness: 0.7 });
  const segments = 5;
  let top = new Vector3(0, 0, 0);
  for (let i = 0; i < segments; i++) {
    const h = height / segments;
    const r1 = 0.11 - i * 0.012;
    const piece = new Mesh(new CylinderGeometry(r1 - 0.012, r1, h, 7), bark);
    const bend = lean * ((i + 1) / segments) ** 1.6;
    piece.position.set(top.x + Math.sin(bend) * h * 0.5, top.y + h * 0.5, top.z);
    piece.rotation.z = -bend;
    piece.castShadow = true;
    tree.add(piece);
    top = new Vector3(top.x + Math.sin(bend) * h, top.y + Math.cos(bend) * h, top.z);
  }
  const crown = new Group();
  crown.position.copy(top);
  const leafGeometry = new ConeGeometry(0.2, 1.5, 4);
  leafGeometry.translate(0, 0.75, 0);
  leafGeometry.scale(1, 1, 0.22);
  for (let i = 0; i < 7; i++) {
    const holder = new Group();
    holder.rotation.y = (i / 7) * Math.PI * 2 + i * 0.3;
    const leaf = new Mesh(leafGeometry, leafMaterial);
    leaf.rotation.z = -1.85 - (i % 2) * 0.25;
    leaf.castShadow = true;
    holder.add(leaf);
    crown.add(holder);
  }
  tree.add(crown);
  tree.rotation.y = turn;
  return tree;
}

function softShadowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    const gradient = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(0,0,0,0.55)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gradient;
    g.fillRect(0, 0, 128, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function starfield(count: number): Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 45 + Math.random() * 15;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) - 4;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  return new Points(
    geometry,
    new PointsMaterial({ color: '#d7ecff', size: 0.16, transparent: true, opacity: 0.85 }),
  );
}

export function startHeroScene(host: HTMLElement, options: HeroOptions): HeroScene {
  const small = host.clientWidth < 640;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 200);
  const lookAt = new Vector3(0, 3.6, 0);

  // Light: moonlight, a cool sky and warm light from the lobby.
  scene.add(new HemisphereLight('#9cc3ff', '#0b1416', 0.75));
  const moon = new DirectionalLight('#dbe9ff', 1.6);
  moon.position.set(-9, 14, 7);
  moon.castShadow = !small;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.left = -10;
  moon.shadow.camera.right = 10;
  moon.shadow.camera.top = 12;
  moon.shadow.camera.bottom = -6;
  moon.shadow.bias = -0.0008;
  scene.add(moon);
  const lobbyLight = new PointLight('#ffb35c', 14, 9, 2);
  lobbyLight.position.set(0, 0.9, DEPTH / 2 + 2.2);
  scene.add(lobbyLight);
  const poolLight = new PointLight('#38bdf8', 6, 5, 2);
  poolLight.position.set(3.7, 0.6, 3.3);
  scene.add(poolLight);

  const hotel = new Group();
  scene.add(hotel);

  // The island the hotel stands on, with a thin teal ring.
  const ground = new Mesh(
    new CylinderGeometry(ISLAND - 0.3, ISLAND, 0.5, 64),
    new MeshStandardMaterial({ color: '#1b2a2f', roughness: 0.95 }),
  );
  ground.position.y = -0.25;
  ground.receiveShadow = true;
  hotel.add(ground);
  const ring = new Mesh(
    new TorusGeometry(ISLAND - 0.17, 0.035, 8, 160),
    new MeshBasicMaterial({ color: '#2dd4bf', toneMapped: false }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.01;
  hotel.add(ring);
  const shade = new Mesh(
    new PlaneGeometry(11, 9),
    new MeshBasicMaterial({ map: softShadowTexture(), transparent: true, depthWrite: false }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.012;
  hotel.add(shade);

  // Podium with the lobby, its glass glowing warm, and a path to the door.
  const stone = new MeshStandardMaterial({ color: '#cfc4ad', roughness: 0.85 });
  const podium = new Mesh(new BoxGeometry(WIDTH + 2.4, PODIUM_H, DEPTH + 2.2), stone);
  podium.position.y = PODIUM_H / 2;
  podium.castShadow = podium.receiveShadow = true;
  hotel.add(podium);
  const lobbyGlass = new Mesh(
    new PlaneGeometry(WIDTH + 1.6, PODIUM_H * 0.62),
    new MeshBasicMaterial({ color: '#ffb866', toneMapped: false }),
  );
  lobbyGlass.position.set(0, PODIUM_H * 0.42, (DEPTH + 2.2) / 2 + 0.012);
  hotel.add(lobbyGlass);
  const canopy = new Mesh(
    new BoxGeometry(2.2, 0.08, 1.1),
    new MeshStandardMaterial({ color: '#0f3d36', roughness: 0.5 }),
  );
  canopy.position.set(0, PODIUM_H * 0.86, (DEPTH + 2.2) / 2 + 0.5);
  canopy.castShadow = true;
  hotel.add(canopy);
  const path = new Mesh(
    new BoxGeometry(1.4, 0.04, 3.4),
    new MeshStandardMaterial({ color: '#9e937e', roughness: 0.9 }),
  );
  path.position.set(0, 0.02, (DEPTH + 2.2) / 2 + 1.75);
  path.receiveShadow = true;
  hotel.add(path);
  const lampMaterial = new MeshBasicMaterial({ color: '#ffd59a', toneMapped: false });
  for (const side of [-1, 1]) {
    for (const z of [3.2, 4.6]) {
      const post = new Mesh(new CylinderGeometry(0.03, 0.03, 0.55, 6), stone);
      post.position.set(side * 0.95, 0.28, z);
      hotel.add(post);
      const bulb = new Mesh(new SphereGeometry(0.075, 12, 8), lampMaterial);
      bulb.position.set(side * 0.95, 0.6, z);
      hotel.add(bulb);
    }
  }

  // Pool and deck.
  const deck = new Mesh(new BoxGeometry(3.2, 0.08, 2), stone);
  deck.position.set(3.9, 0.04, 3.4);
  deck.receiveShadow = true;
  hotel.add(deck);
  const poolMaterial = new MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.7,
    roughness: 0.12,
    metalness: 0.1,
  });
  const pool = new Mesh(new BoxGeometry(2.6, 0.04, 1.4), poolMaterial);
  pool.position.set(3.9, 0.09, 3.4);
  hotel.add(pool);

  // The tower: one instance of each part per floor, so the floors can arrive one by one.
  const glass = new MeshStandardMaterial({ color: '#16323a', roughness: 0.25, metalness: 0.55 });
  const cores = new InstancedMesh(new BoxGeometry(WIDTH, FLOOR_H, DEPTH), glass, FLOORS);
  cores.castShadow = cores.receiveShadow = true;
  const slabs = new InstancedMesh(
    new BoxGeometry(WIDTH + 0.24, 0.075, DEPTH + 0.24),
    new MeshStandardMaterial({ color: '#e6ddcb', roughness: 0.7 }),
    FLOORS + 1,
  );
  slabs.castShadow = true;
  const windows = windowsOfTheTower();
  const panes = new InstancedMesh(
    new PlaneGeometry((WIDTH / 6) * 0.68, FLOOR_H * 0.56),
    new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    windows.length,
  );
  hotel.add(cores, slabs, panes);

  const roof = new Group();
  const crownBlock = new Mesh(new BoxGeometry(WIDTH * 0.62, 0.5, DEPTH * 0.6), glass);
  crownBlock.position.y = 0.25;
  crownBlock.castShadow = true;
  roof.add(crownBlock);
  const mast = new Mesh(new CylinderGeometry(0.025, 0.04, 1.4, 6), stone);
  mast.position.set(0.6, 1.2, 0);
  roof.add(mast);
  const beaconMaterial = new MeshBasicMaterial({ color: '#ff4d4d', toneMapped: false });
  const beacon = new Mesh(new SphereGeometry(0.07, 12, 8), beaconMaterial);
  beacon.position.set(0.6, 1.92, 0);
  roof.add(beacon);
  roof.position.y = TOP;
  roof.scale.setScalar(0.001);
  hotel.add(roof);

  const palms: [number, number, number, number, number][] = small
    ? [
        [-4.6, 0, 3.4, 2.8, 0.35],
        [6, 0, 0.5, 3.1, -0.3],
        [-5.4, 0, -1.4, 2.5, 0.25],
      ]
    : [
        [-4.6, 0, 3.4, 2.8, 0.35],
        [-5.7, 0, 1.4, 3.3, 0.28],
        [6, 0, 0.5, 3.1, -0.3],
        [5.5, 0, 2.5, 2.6, -0.22],
        [-5.5, 0, -2.1, 2.5, 0.25],
        [1.9, 0, 5.7, 2.3, -0.2],
      ];
  palms.forEach(([x, y, z, h, lean], i) => {
    const tree = palm(h, lean, i * 1.3);
    tree.position.set(x, y, z);
    hotel.add(tree);
  });

  // Fireflies around the gardens and stars overhead.
  const fireflyCount = small ? 30 : 70;
  const fireflySeeds = Float32Array.from({ length: fireflyCount * 3 }, () => Math.random());
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  const fireflyGeometry = new BufferGeometry();
  const fireflyAttribute = new BufferAttribute(fireflyPositions, 3);
  fireflyGeometry.setAttribute('position', fireflyAttribute);
  const fireflies = new Points(
    fireflyGeometry,
    new PointsMaterial({
      color: '#ffe3a1',
      size: 0.09,
      transparent: true,
      opacity: 0.9,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  hotel.add(fireflies);
  scene.add(starfield(small ? 260 : 520));

  // Placing the floors as they arrive.
  const m = new Matrix4();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const s = new Vector3();
  const p = new Vector3();
  const floorArrival = (floor: number, t: number) =>
    easeOutCubic(clamp01((t - 0.2 - floor * 0.085) / 0.6));
  let built = false;
  function placeFloors(t: number) {
    let done = true;
    for (let f = 0; f < FLOORS; f++) {
      const e = floorArrival(f, t);
      if (e < 1) done = false;
      const scale = Math.max(0.001, e);
      const drop = (1 - e) * 1.4;
      q.identity();
      s.set(scale, scale, scale);
      m.compose(p.set(0, PODIUM_H + f * FLOOR_H + FLOOR_H / 2 + drop, 0), q, s);
      cores.setMatrixAt(f, m);
      m.compose(p.set(0, PODIUM_H + f * FLOOR_H + drop, 0), q, s);
      slabs.setMatrixAt(f, m);
    }
    const last = floorArrival(FLOORS - 1, t);
    m.compose(p.set(0, TOP, 0), q, s.setScalar(Math.max(0.001, last)));
    slabs.setMatrixAt(FLOORS, m);
    roof.scale.setScalar(Math.max(0.001, easeOutCubic(clamp01((t - 1.35) / 0.5))));
    windows.forEach((w, i) => {
      const e = floorArrival(w.floor, t);
      const scale = Math.max(0.001, e);
      q.setFromAxisAngle(up, w.rotationY);
      p.set(w.position.x * scale, w.position.y + (1 - e) * 1.4, w.position.z * scale);
      m.compose(p, q, s.setScalar(scale));
      panes.setMatrixAt(i, m);
    });
    cores.instanceMatrix.needsUpdate = true;
    slabs.instanceMatrix.needsUpdate = true;
    panes.instanceMatrix.needsUpdate = true;
    built = done && t > 1.9;
  }

  // Rooms change through the night: a window now and then takes a new status.
  let nextChange = 1.4;
  const shown = new Color();
  function updateWindows(t: number, dt: number) {
    if (t > nextChange) {
      nextChange = t + 0.12 + Math.random() * 0.25;
      const w = windows[Math.floor(Math.random() * windows.length)];
      if (w) w.target.copy(ROOM_COLOURS[pickState()]);
    }
    const k = 1 - Math.exp(-dt * 3.5);
    windows.forEach((w, i) => {
      // A floor's lights come on just after it arrives.
      const lit = clamp01((t - 0.55 - w.floor * 0.085) / 0.4);
      w.colour.lerp(w.target, k);
      panes.setColorAt(i, shown.copy(w.colour).multiplyScalar(lit));
    });
    if (panes.instanceColor) panes.instanceColor.needsUpdate = true;
  }

  // Camera: follows the pointer a little, and pulls back as the hero scrolls away.
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (event: PointerEvent) => {
    const r = options.pointerArea.getBoundingClientRect();
    pointer.tx = ((event.clientX - r.left) / r.width - 0.5) * 2;
    pointer.ty = ((event.clientY - r.top) / r.height - 0.5) * 2;
  };
  const onLeave = () => {
    pointer.tx = 0;
    pointer.ty = 0;
  };
  options.pointerArea.addEventListener('pointermove', onPointer, { passive: true });
  options.pointerArea.addEventListener('pointerleave', onLeave, { passive: true });

  let distance = 22;
  function placeCamera() {
    const r = host.getBoundingClientRect();
    const scrolled = clamp01(-r.top / Math.max(1, r.height));
    const yaw = 0.72 + pointer.x * 0.22 + scrolled * 0.35;
    const pitch = 0.3 - pointer.y * 0.07 + scrolled * 0.12;
    const d = distance + scrolled * 4;
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * d,
      lookAt.y + Math.sin(pitch) * d,
      Math.cos(yaw) * Math.cos(pitch) * d,
    );
    camera.lookAt(lookAt);
  }

  function resize() {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Narrow stages need a wider view, and the camera far enough back that the whole island
    // fits across the stage.
    camera.fov = w / h < 0.9 ? 40 : 32;
    const halfWidth = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    distance = Math.max(17, (ISLAND + 0.3) / Math.tan(halfWidth));
    // Wide stages have height to spare: aim a little higher so the hotel sits lower.
    lookAt.y = camera.aspect > 1 ? 4.5 : 3.6;
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();

  // Draw only while the hero is on screen and the tab is visible.
  let onScreen = true;
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true;
    wake();
  });
  visibility.observe(host);
  const onVisibility = () => wake();
  document.addEventListener('visibilitychange', onVisibility);

  const onContextLost = (event: Event) => {
    event.preventDefault();
    stop();
    options.onLost();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  let frame = 0;
  let last = performance.now();
  let clock = 0;
  let ready = false;
  function tick(now: number) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    if (!built) placeFloors(clock);
    updateWindows(clock, dt);
    hotel.rotation.y += dt * 0.07;
    const k = 1 - Math.exp(-dt * 2.5);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    placeCamera();
    beaconMaterial.color.setRGB(Math.sin(clock * 3) > 0.6 ? 1 : 0.25, 0.08, 0.08);
    poolMaterial.emissiveIntensity = 0.6 + Math.sin(clock * 1.7) * 0.12;
    for (let i = 0; i < fireflyCount; i++) {
      const a = fireflySeeds[i * 3] ?? 0;
      const b = fireflySeeds[i * 3 + 1] ?? 0;
      const c = fireflySeeds[i * 3 + 2] ?? 0;
      const angle = a * Math.PI * 2 + clock * (0.05 + b * 0.08);
      const radius = 4.2 + b * 2.4;
      fireflyPositions[i * 3] = Math.cos(angle) * radius;
      fireflyPositions[i * 3 + 1] = 0.4 + c * 2.6 + Math.sin(clock * (0.8 + c) + a * 9) * 0.25;
      fireflyPositions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    fireflyAttribute.needsUpdate = true;
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      options.onReady();
    }
    if (onScreen && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (frame || !onScreen || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  placeFloors(0);
  wake();

  return {
    dispose() {
      stop();
      resizeObserver.disconnect();
      visibility.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      options.pointerArea.removeEventListener('pointermove', onPointer);
      options.pointerArea.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      scene.traverse((object: Object3D) => {
        const mesh = object as Partial<Mesh>;
        mesh.geometry?.dispose();
        const material = mesh.material;
        for (const each of Array.isArray(material) ? material : material ? [material] : []) {
          (each as Partial<MeshBasicMaterial>).map?.dispose();
          each.dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}
