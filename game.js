import * as THREE from './three.module.js';

const canvas = document.getElementById('game');
canvas.tabIndex = 0;
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') document.body.classList.add('touch-active');
}, { passive: true });
document.addEventListener('keydown', e => {
  if (e.key === 'Shift' || e.key.startsWith('Arrow') || ['w', 'a', 's', 'd'].includes(e.key.toLowerCase())) {
    e.preventDefault();
  }
  document.body.classList.remove('touch-active');
}, { passive: false });
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x4f6689);
scene.fog = new THREE.FogExp2(0xd19b91, 0.0018);

const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.08, 500);
const cameraRaycaster = new THREE.Raycaster();

const skyCanvas = document.createElement('canvas');
skyCanvas.width = 1536;
skyCanvas.height = 768;
const skyContext = skyCanvas.getContext('2d');
const skyGradient = skyContext.createLinearGradient(0, 0, 0, skyCanvas.height);
skyGradient.addColorStop(0, '#28519a');
skyGradient.addColorStop(0.35, '#5988c1');
skyGradient.addColorStop(0.62, '#9bb5ce');
skyGradient.addColorStop(0.78, '#efb58f');
skyGradient.addColorStop(0.88, '#ffce91');
skyGradient.addColorStop(1, '#d98275');
skyContext.fillStyle = skyGradient;
skyContext.fillRect(0, 0, skyCanvas.width, skyCanvas.height);
const sunsetGlow = skyContext.createRadialGradient(1030, 560, 12, 1030, 560, 460);
sunsetGlow.addColorStop(0, 'rgba(255,235,181,0.82)');
sunsetGlow.addColorStop(0.22, 'rgba(255,197,143,0.48)');
sunsetGlow.addColorStop(1, 'rgba(255,170,135,0)');
skyContext.fillStyle = sunsetGlow;
skyContext.fillRect(560, 100, 920, 600);
for (let cloudIndex = 0; cloudIndex < 95; cloudIndex++) {
  const seed = cloudIndex * 127.1 + 31.7;
  const x = ((Math.sin(seed) * 43758.5453) % 1 + 1) % 1 * skyCanvas.width;
  const y = 110 + (((Math.sin(seed * 1.73) * 19173.41) % 1 + 1) % 1) * 475;
  const cloudWidth = 45 + (((Math.sin(seed * 2.39) * 8192.7) % 1 + 1) % 1) * 210;
  const cloudHeight = 5 + (((Math.sin(seed * 3.13) * 9281.3) % 1 + 1) % 1) * 20;
  skyContext.save();
  skyContext.translate(x, y);
  skyContext.rotate(Math.sin(seed) * 0.08);
  const cloud = skyContext.createRadialGradient(0, 0, 1, 0, 0, cloudWidth);
  cloud.addColorStop(0, y > 410 ? 'rgba(255,223,195,0.34)' : 'rgba(255,255,255,0.29)');
  cloud.addColorStop(0.46, y > 410 ? 'rgba(255,192,169,0.17)' : 'rgba(220,233,251,0.16)');
  cloud.addColorStop(1, 'rgba(205,222,247,0)');
  skyContext.fillStyle = cloud;
  skyContext.scale(1, cloudHeight / cloudWidth);
  skyContext.beginPath();
  skyContext.arc(0, 0, cloudWidth, 0, Math.PI * 2);
  skyContext.fill();
  skyContext.restore();
}
const skyTexture = new THREE.CanvasTexture(skyCanvas);
skyTexture.colorSpace = THREE.SRGBColorSpace;
const daytimeCanvas = document.createElement('canvas');
daytimeCanvas.width = 1536;
daytimeCanvas.height = 768;
const daytimeContext = daytimeCanvas.getContext('2d');
const daytimeGradient = daytimeContext.createLinearGradient(0, 0, 0, daytimeCanvas.height);
daytimeGradient.addColorStop(0, '#1676ce');
daytimeGradient.addColorStop(0.52, '#55a6e8');
daytimeGradient.addColorStop(0.78, '#a8d7f0');
daytimeGradient.addColorStop(1, '#e2f1f5');
daytimeContext.fillStyle = daytimeGradient;
daytimeContext.fillRect(0, 0, daytimeCanvas.width, daytimeCanvas.height);
for (let cloudIndex = 0; cloudIndex < 75; cloudIndex++) {
  const seed = cloudIndex * 91.73 + 14.2;
  const fraction = value => ((Math.sin(value) * 43758.5453) % 1 + 1) % 1;
  const x = fraction(seed) * daytimeCanvas.width;
  const y = 90 + fraction(seed * 1.71) * 420;
  const radius = 30 + fraction(seed * 2.31) * 105;
  const cloud = daytimeContext.createRadialGradient(x, y, 2, x, y, radius);
  cloud.addColorStop(0, 'rgba(255,255,255,0.64)');
  cloud.addColorStop(0.58, 'rgba(255,255,255,0.35)');
  cloud.addColorStop(1, 'rgba(255,255,255,0)');
  daytimeContext.fillStyle = cloud;
  daytimeContext.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
const daytimeSkyTexture = new THREE.CanvasTexture(daytimeCanvas);
daytimeSkyTexture.colorSpace = THREE.SRGBColorSpace;
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(480, 40, 28),
  new THREE.MeshBasicMaterial({ map: skyTexture, side: THREE.BackSide, depthWrite: false, fog: false })
);
scene.add(skyDome);

const sunDisc = new THREE.Mesh(
  new THREE.SphereGeometry(12, 24, 16),
  new THREE.MeshBasicMaterial({ color: 0xffdca2, fog: false, toneMapped: false })
);
sunDisc.position.set(190, 32, -78);
scene.add(sunDisc);
const sunHalo = new THREE.PointLight(0xffae79, 45, 320, 2);
sunHalo.position.copy(sunDisc.position);
scene.add(sunHalo);

const hemi = new THREE.HemisphereLight(0xd8dfff, 0x55464d, 1.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc29b, 2.7);
sun.position.set(190, 82, -105);
sun.castShadow = true;
sun.shadow.camera.left = -120;
sun.shadow.camera.right = 120;
sun.shadow.camera.top = 120;
sun.shadow.camera.bottom = -120;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 230;
sun.shadow.bias = -0.0003;
scene.add(sun);
const cityFogColor = new THREE.Color(0xd19b91);
const neighborhoodFogColor = new THREE.Color(0x9ec9e0);
const cityHemisphereColor = new THREE.Color(0xd8dfff);
const neighborhoodHemisphereColor = new THREE.Color(0xe4f6ff);

const world = new THREE.Group();
scene.add(world);
const keys = {};
let started = false;
let yaw = Math.PI * 0.62;
let pitch = 0.08;
let inCar = false;
let cash = 2450;
let missionDone = false;
let missionStage = 0;
let mac = null;
let activeContract = null;
let stolenWineBottles = 0;
let stolenStoreItems = 0;
let toastTimer;
let wanted = 0;
let health = 100;
let currentWeapon = null;
let ammo = 0;
let reserveAmmo = 0;
let aiming = false;
let mouseAiming = false;
const touchAimPointers = new Set();
let aimBlend = 0;
let recoilKick = 0;
const ownedWeapons = new Set();
const weaponAmmo = new Map();
const weaponCatalog = [
  {
    name: '9MM PISTOL', price: 1200, magazine: 12, reserve: 48,
    description: 'Reliable sidearm · 12-round magazine', model: 'pistol',
    aim: { hipSpread: 0.028, aimedSpread: 0.006, aimSpeed: 8, zoom: 8, recoil: 0.018 }
  },
  {
    name: 'COMPACT SMG', price: 2800, magazine: 30, reserve: 90,
    description: 'Fast close-range fire · 30-round magazine', model: 'smg',
    aim: { hipSpread: 0.065, aimedSpread: 0.021, aimSpeed: 13, zoom: 5, recoil: 0.012 }
  },
  {
    name: 'PUMP SHOTGUN', price: 3600, magazine: 6, reserve: 30,
    description: 'Heavy close-range impact · 6 shells', model: 'shotgun',
    aim: { hipSpread: 0.12, aimedSpread: 0.078, aimSpeed: 5, zoom: 11, recoil: 0.052 }
  },
  {
    name: 'CITY CARBINE', price: 5200, magazine: 24, reserve: 72,
    description: 'Accurate mid-range fire · 24-round magazine', model: 'carbine',
    aim: { hipSpread: 0.036, aimedSpread: 0.004, aimSpeed: 6, zoom: 13, recoil: 0.024 }
  }
];
let bankRobbed = false;
let gunShopOpen = false;
let shopKind = 'armory';
let inventoryOpen = false;
const policeLastKnownPosition = new THREE.Vector3();
let policeHasVisual = false;
let reloading = false;
let draggingLook = false;
let attackCooldown = 0;
let punchTimer = 0;
let playerHitCooldown = 0;
let damageFlash = 0;
let playerStaggerTimer = 0;
const playerMomentum = new THREE.Vector3();
let playerCarHealth = 100;
let playerCarImpactCooldown = 0;
let playerCarWreckTimer = 0;
let playerCarWrecked = false;
let carCollisionCooldown = 0;
const vehicleEffects = [];

const groundMat = new THREE.MeshStandardMaterial({ color: 0x6b8067, roughness: 0.92 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(640, 640), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
world.add(ground);

// Ocean and beach along the western edge.
const beach = new THREE.Mesh(
  new THREE.PlaneGeometry(32, 640),
  new THREE.MeshStandardMaterial({ color: 0xd0b56f, roughness: 0.86 })
);
beach.rotation.x = -Math.PI / 2;
beach.position.set(-156, 0.012, 0);
beach.receiveShadow = true;
world.add(beach);

const ocean = new THREE.Mesh(
  new THREE.PlaneGeometry(110, 640, 40, 80),
  new THREE.MeshPhysicalMaterial({ color: 0x2d96a3, roughness: 0.25, metalness: 0.1, transmission: 0.08, clearcoat: 0.35 })
);
ocean.rotation.x = -Math.PI / 2;
ocean.position.set(-207, -0.03, 0);
ocean.receiveShadow = true;
world.add(ocean);

const riverBank = new THREE.Mesh(
  new THREE.PlaneGeometry(7, 640),
  new THREE.MeshStandardMaterial({ color: 0xc3b27e, roughness: 0.9 })
);
riverBank.rotation.x = -Math.PI / 2;
riverBank.position.set(293, 0.014, 0);
riverBank.receiveShadow = true;
world.add(riverBank);
const river = new THREE.Mesh(
  new THREE.PlaneGeometry(27, 640, 12, 80),
  new THREE.MeshPhysicalMaterial({
    color: 0x347e8d,
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.7,
    transparent: true,
    opacity: 0.94
  })
);
river.rotation.x = -Math.PI / 2;
river.position.set(310, -0.018, 0);
river.receiveShadow = true;
world.add(river);

function addRoad(x, z, width, length, rotation = 0) {
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshStandardMaterial({ color: 0x34373a, roughness: 0.88 })
  );
  road.rotation.set(-Math.PI / 2, 0, rotation);
  road.position.set(x, 0.025, z);
  road.receiveShadow = true;
  world.add(road);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xe8d89a });
  if (rotation === 0) {
    for (let p = -length / 2 + 4; p < length / 2; p += 8) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 3.8), lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(x, 0.032, z + p);
      world.add(line);
    }
  } else {
    for (let p = -length / 2 + 4; p < length / 2; p += 8) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.16), lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(x + p, 0.032, z);
      world.add(line);
    }
  }
}

for (let n = -4; n <= 4; n++) {
  addRoad(n * 31, 0, 18, 300);
  addRoad(0, n * 31, 300, 18, Math.PI / 2);
}
const sidewalkMaterial = new THREE.MeshStandardMaterial({ color: 0x92928a, roughness: 0.94 });
for (let n = -4; n <= 4; n++) {
  for (const side of [-1, 1]) {
    const verticalWalk = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 300), sidewalkMaterial);
    verticalWalk.rotation.x = -Math.PI / 2;
    verticalWalk.position.set(n * 31 + side * 10.1, 0.018, 0);
    verticalWalk.receiveShadow = true;
    world.add(verticalWalk);
    const horizontalWalk = new THREE.Mesh(new THREE.PlaneGeometry(300, 1.5), sidewalkMaterial);
    horizontalWalk.rotation.x = -Math.PI / 2;
    horizontalWalk.position.set(0, 0.019, n * 31 + side * 10.1);
    horizontalWalk.receiveShadow = true;
    world.add(horizontalWalk);
  }
}

function makeCrosswalkTexture(horizontalBands) {
  const stripeCanvas = document.createElement('canvas');
  stripeCanvas.width = 256;
  stripeCanvas.height = 64;
  const context = stripeCanvas.getContext('2d');
  context.fillStyle = '#f3f0e2';
  if (horizontalBands) {
    for (let y = 4; y < stripeCanvas.height; y += 16) context.fillRect(0, y, stripeCanvas.width, 8);
  } else {
    for (let x = 4; x < stripeCanvas.width; x += 16) context.fillRect(x, 0, 8, stripeCanvas.height);
  }
  const texture = new THREE.CanvasTexture(stripeCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const eastWestCrosswalkMaterial = new THREE.MeshBasicMaterial({
  map: makeCrosswalkTexture(false),
  transparent: true,
  alphaTest: 0.35,
  depthWrite: false
});
const northSouthCrosswalkMaterial = new THREE.MeshBasicMaterial({
  map: makeCrosswalkTexture(true),
  transparent: true,
  alphaTest: 0.35,
  depthWrite: false
});
function addCrosswalk(width, depth, x, z, material) {
  const stripes = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  stripes.rotation.x = -Math.PI / 2;
  stripes.position.set(x, 0.041, z);
  stripes.renderOrder = 1;
  world.add(stripes);
}
for (let road = -4; road <= 4; road++) {
  for (let crossing = -4; crossing <= 4; crossing++) {
    const roadOffset = road * 31;
    const crossingOffset = crossing * 31;
    for (const side of [-1, 1]) {
      addCrosswalk(4.2, 18, roadOffset + side * 11.3, crossingOffset, eastWestCrosswalkMaterial);
      addCrosswalk(18, 4.2, crossingOffset, roadOffset + side * 11.3, northSouthCrosswalkMaterial);
    }
  }
}

const trafficSignals = [];
const signalPoleMaterial = new THREE.MeshStandardMaterial({ color: 0x55595a, roughness: 0.68, metalness: 0.38 });
const signalHousingMaterial = new THREE.MeshStandardMaterial({ color: 0x202426, roughness: 0.54, metalness: 0.18 });
const stopLineMaterial = new THREE.MeshBasicMaterial({ color: 0xd9d8cf });
function addTrafficSignal(axis, direction, x, z, intersectionX, intersectionZ) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 5.2, 8), signalPoleMaterial);
  pole.position.set(x, 2.6, z);
  pole.castShadow = true;
  world.add(pole);
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.09, 3.2, 8),
    signalPoleMaterial
  );
  mast.rotation.set(axis === 'x' ? Math.PI / 2 : 0, 0, axis === 'z' ? Math.PI / 2 : 0);
  mast.position.set(
    x + (axis === 'z' ? direction * -1.15 : 0),
    5.05,
    z + (axis === 'x' ? direction * -1.15 : 0)
  );
  mast.castShadow = true;
  world.add(mast);
  const head = new THREE.Group();
  head.position.set(
    x + (axis === 'z' ? direction * -2.7 : 0),
    4.72,
    z + (axis === 'x' ? direction * -2.7 : 0)
  );
  head.rotation.y = axis === 'x'
    ? (direction > 0 ? Math.PI / 2 : -Math.PI / 2)
    : (direction > 0 ? 0 : Math.PI);
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.65, 0.48), signalHousingMaterial);
  head.add(housing);
  const lampMaterials = {
    red: new THREE.MeshStandardMaterial({ color: 0x4a1515, emissive: 0x220000, roughness: 0.35 }),
    amber: new THREE.MeshStandardMaterial({ color: 0x4a3710, emissive: 0x211300, roughness: 0.35 }),
    green: new THREE.MeshStandardMaterial({ color: 0x153b1c, emissive: 0x001d05, roughness: 0.35 })
  };
  for (const [color, y] of [['red', 0.48], ['amber', 0], ['green', -0.48]]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lampMaterials[color]);
    lamp.position.set(0, y, 0.27);
    head.add(lamp);
  }
  world.add(head);
  trafficSignals.push({ axis, intersectionX, intersectionZ, lamps: lampMaterials });
  const stopLine = new THREE.Mesh(
    axis === 'x' ? new THREE.PlaneGeometry(0.45, 7.2) : new THREE.PlaneGeometry(7.2, 0.45),
    stopLineMaterial
  );
  stopLine.rotation.x = -Math.PI / 2;
  stopLine.position.set(
    axis === 'x' ? intersectionX - direction * 8.8 : intersectionX + direction * 3,
    0.04,
    axis === 'x' ? intersectionZ + direction * 3 : intersectionZ - direction * 8.8
  );
  world.add(stopLine);
}

for (let road = -4; road <= 4; road++) {
  for (let crossing = -4; crossing <= 4; crossing++) {
    const intersectionX = crossing * 31;
    const intersectionZ = road * 31;
    if (Math.abs(road) % 3 !== 0 || Math.abs(crossing) % 3 !== 0) continue;
    for (const direction of [-1, 1]) {
      addTrafficSignal(
        'x',
        direction,
        intersectionX - direction * 10.1,
        intersectionZ + direction * 10.1,
        intersectionX,
        intersectionZ
      );
      addTrafficSignal(
        'z',
        direction,
        intersectionX - direction * 10.1,
        intersectionZ - direction * 10.1,
        intersectionX,
        intersectionZ
      );
    }
  }
}

function trafficSignalColor(axis, elapsedTime, intersectionX = 0, intersectionZ = 0) {
  const offset = ((Math.round(intersectionX / 31) * 7 + Math.round(intersectionZ / 31) * 11) % 8) * 1.4;
  const phase = (elapsedTime + offset + (axis === 'z' ? 12 : 0) + 32) % 24;
  if (axis === 'x') {
    if (phase < 10) return 'green';
    if (phase < 12) return 'amber';
    return 'red';
  }
  if (phase < 10) return 'green';
  if (phase < 12) return 'amber';
  return 'red';
}

function updateTrafficSignals(elapsedTime) {
  for (const signal of trafficSignals) {
    const active = trafficSignalColor(signal.axis, elapsedTime, signal.intersectionX, signal.intersectionZ);
    for (const [color, material] of Object.entries(signal.lamps)) {
      const on = active === color;
      material.color.setHex(on
        ? color === 'red' ? 0xff3030 : color === 'amber' ? 0xffb52e : 0x42ff5d
        : color === 'red' ? 0x4a1515 : color === 'amber' ? 0x4a3710 : 0x153b1c);
      material.emissive.setHex(on
        ? color === 'red' ? 0xff1010 : color === 'amber' ? 0xff8a00 : 0x00d52a
        : 0x080808);
      material.emissiveIntensity = on ? 1.5 : 0.08;
    }
  }
}

function nextTrafficLight(t) {
  const axis = t.axis;
  const direction = Math.sign(axis === 'x' ? Math.sin(t.mesh.rotation.y) : Math.cos(t.mesh.rotation.y));
  if (!direction) return null;
  const position = axis === 'x' ? t.mesh.position.x : t.mesh.position.z;
  const crossing = direction > 0
    ? (Math.floor(position / 31) + 1) * 31
    : (Math.ceil(position / 31) - 1) * 31;
  const distance = (crossing - position) * direction;
  if (distance < -1.5 || distance >= 13) return null;
  const intersectionX = axis === 'x' ? crossing : Math.round(t.mesh.position.x / 31) * 31;
  const intersectionZ = axis === 'z' ? crossing : Math.round(t.mesh.position.z / 31) * 31;
  if (Math.abs(Math.round(intersectionX / 31)) % 3 !== 0 ||
      Math.abs(Math.round(intersectionZ / 31)) % 3 !== 0) return null;
  return {
    distance,
    color: trafficSignalColor(axis, clock.elapsedTime, intersectionX, intersectionZ)
  };
}

function trafficSafeSpeed(t) {
  let safeSpeed = t.cruiseSpeed;
  const axis = t.axis;
  const direction = Math.sign(axis === 'x' ? Math.sin(t.mesh.rotation.y) : Math.cos(t.mesh.rotation.y));
  const position = axis === 'x' ? t.mesh.position.x : t.mesh.position.z;
  const crossing = direction > 0
    ? (Math.floor(position / 31) + 1) * 31
    : (Math.ceil(position / 31) - 1) * 31;
  const distanceToCrossing = (crossing - position) * direction;
  const intersectionX = axis === 'x' ? crossing : Math.round(t.mesh.position.x / 31) * 31;
  const intersectionZ = axis === 'z' ? crossing : Math.round(t.mesh.position.z / 31) * 31;
  const approachingSignal = nextTrafficLight(t);
  const trafficIndex = traffic.indexOf(t);

  if (approachingSignal && approachingSignal.color !== 'green') {
    const stoppingDistance = Math.max(0, approachingSignal.distance - 7);
    safeSpeed = Math.min(safeSpeed, Math.sqrt(stoppingDistance * 20));
  }

  for (let i = 0; i < traffic.length; i++) {
    const other = traffic[i];
    if (other === t || !other.mesh.visible) continue;

    if (other.axis === axis) {
      const laneOffset = axis === 'x'
        ? Math.abs(other.mesh.position.z - t.mesh.position.z)
        : Math.abs(other.mesh.position.x - t.mesh.position.x);
      if (laneOffset > 2.2) continue;

      const otherPosition = axis === 'x' ? other.mesh.position.x : other.mesh.position.z;
      const gap = (otherPosition - position) * direction - 6.2;
      if (gap > 0 && gap < 25) {
        safeSpeed = Math.min(safeSpeed, Math.sqrt(gap * 20));
      }
      continue;
    }

    const intersectionHasSignals =
      Math.abs(Math.round(intersectionX / 31)) % 3 === 0 &&
      Math.abs(Math.round(intersectionZ / 31)) % 3 === 0;
    if (intersectionHasSignals || i > trafficIndex) continue;

    const otherDirection = Math.sign(
      other.axis === 'x' ? Math.sin(other.mesh.rotation.y) : Math.cos(other.mesh.rotation.y)
    );
    const otherLaneAtIntersection = other.axis === 'x'
      ? Math.abs(other.mesh.position.z - intersectionZ)
      : Math.abs(other.mesh.position.x - intersectionX);
    const otherPosition = other.axis === 'x' ? other.mesh.position.x : other.mesh.position.z;
    const otherCrossing = other.axis === 'x' ? intersectionX : intersectionZ;
    const otherDistance = (otherCrossing - otherPosition) * otherDirection;
    const otherSignal = nextTrafficLight(other);
    const otherStoppedAtSignal = otherSignal && otherSignal.color !== 'green' && otherSignal.distance < 13;

    if (otherLaneAtIntersection <= 6.2 &&
        distanceToCrossing >= 0 && distanceToCrossing < 18 &&
        otherDistance >= -2 && otherDistance < 12 &&
        other.speed > 0.5 && !otherStoppedAtSignal) {
      const stoppingDistance = Math.max(0, distanceToCrossing - 6.5);
      safeSpeed = Math.min(safeSpeed, Math.sqrt(stoppingDistance * 20));
    }
  }

  return safeSpeed;
}

const buildingMats = [
  0x718099, 0xa09390, 0xb4a99e, 0x718b9c, 0x89828a, 0xa9a79c,
  0x687d98, 0x988b9a, 0x858e91, 0xc0ad9c, 0x647b88, 0x9b8279
];
const buildingColliders = [];
const storeDoors = [];
const cityBuildings = [];
const officeBuildings = [];
const homes = [];
const neighborhoodRoads = [];
const buildingLootItems = [];
const genericBuildingNames = [
  'BAYSIDE CAFE', 'PALM RECORDS', 'CORAL OFFICE', 'SUNSET MARKET',
  'HARBOR STUDIO', 'CANAL BOOKS', 'COASTAL DESIGN', 'SEAGLASS LOFT',
  'OCEAN AVENUE SHOP', 'BLUE HERON OFFICE', 'BOARDWALK GOODS', 'TIDELINE WORKS'
];
function displayName(value, fallback = 'ITEM') {
  if (typeof value !== 'string') return fallback;
  const name = value.trim();
  return name && name.toLowerCase() !== 'undefined' && name.toLowerCase() !== 'null' ? name : fallback;
}
const specialBlocks = new Map([
  ['-2,1', { kind: 'bank', color: 0xb39c77, label: 'COASTLINE BANK' }],
  ['1,1', { kind: 'armory', color: 0x777e85, label: 'HARBOR ARMS' }],
  ['-2,-2', { kind: 'jewelry', color: 0xb4a276, label: 'GOLDLINE JEWELERS' }],
  ['1,-2', { kind: 'liquor', color: 0x8a6e59, label: 'PALM LIQUOR' }],
  ['0,-2', { kind: 'electronics', color: 0x6d8294, label: 'WAVE ELECTRONICS' }],
  ['-3,1', { kind: 'grocery', color: 0x738a55, label: 'MANGROVE MARKET' }],
  ['2,1', { kind: 'pharmacy', color: 0x579184, label: 'BAYFRONT PHARMACY' }],
  ['0,2', { kind: 'pawn', color: 0x8c704e, label: 'SECOND CHANCE PAWN' }]
]);

function addBuilding(x, z, w, d, h, seed, special) {
  const jewelryDisplays = [];
  const bankCashBundles = [];
  const liquorBottles = [];
  const storeItems = [];
  const buildingItems = [];
  const officeDesks = [];
  let officeParking = null;
  let jewelrySafe = null;
  let bankVault = null;
  let registerData = null;
  let buildingName = displayName(
    special?.label,
    `${genericBuildingNames[seed % genericBuildingNames.length]} ${String(seed + 1).padStart(2, '0')}`
  );
  const doors = [];
  const mat = new THREE.MeshStandardMaterial({
    color: special?.color ?? buildingMats[seed % buildingMats.length],
    roughness: 0.78,
    metalness: 0.03
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (!special) {
    const floorHeight = Math.min(5.2, h - 0.8);
    const wall = (width, height, depth, px, py, pz) => {
      const piece = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
      piece.position.set(px, py, pz);
      piece.castShadow = true;
      piece.receiveShadow = true;
      world.add(piece);
      buildingColliders.push({
        x: px, z: pz, w: width, d: depth, mesh: piece,
        bottom: py - height / 2,
        top: py + height / 2
      });
    };
    const wallThickness = 0.48;
    const frontZ = z + d / 2 - wallThickness / 2;
    const doorWidth = Math.min(2.5, w - 2.2);
    const sideSpan = (w - doorWidth) / 2;
    wall(wallThickness, floorHeight, d, x - w / 2 + wallThickness / 2, floorHeight / 2, z);
    wall(wallThickness, floorHeight, d, x + w / 2 - wallThickness / 2, floorHeight / 2, z);
    wall(w, floorHeight, wallThickness, x, floorHeight / 2, z - d / 2 + wallThickness / 2);
    wall(sideSpan, floorHeight, wallThickness, x - (doorWidth + sideSpan) / 2, floorHeight / 2, frontZ);
    wall(sideSpan, floorHeight, wallThickness, x + (doorWidth + sideSpan) / 2, floorHeight / 2, frontZ);
    wall(doorWidth, floorHeight - 2.2, wallThickness, x, (floorHeight + 2.2) / 2, frontZ);
    const upperMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h - floorHeight, d),
      mat
    );
    upperMesh.position.set(x, (h + floorHeight) / 2, z);
    upperMesh.castShadow = true;
    upperMesh.receiveShadow = true;
    world.add(upperMesh);
    buildingColliders.push({ x, z, w, d, mesh: upperMesh, bottom: floorHeight, top: h });

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.9, 0.16, d - 0.9),
      new THREE.MeshStandardMaterial({ color: [0xe3ddd0, 0xd7e0df, 0xe9e3d6, 0xd8d9d4][seed % 4], roughness: 0.3, metalness: 0.04 })
    );
    floor.position.set(x, 0.025, z);
    floor.receiveShadow = true;
    world.add(floor);
    const interiorAccent = new THREE.MeshStandardMaterial({
      color: [0x6b7778, 0x657b7a, 0x7d715d, 0x586776][seed % 4],
      roughness: 0.58
    });
    const paleStone = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.28 });
    const wood = new THREE.MeshStandardMaterial({ color: [0x8c6448, 0x725542, 0x9b7758, 0x6e5141][seed % 4], roughness: 0.58 });
    const softFurnishing = new THREE.MeshStandardMaterial({
      color: [0xd8d4c9, 0xc6d4d0, 0xd8ccc0, 0xc8d1d9][seed % 4],
      roughness: 0.88
    });
    const addInteriorProp = (geometry, material, px, py, pz) => {
      const prop = new THREE.Mesh(geometry, material);
      prop.position.set(px, py, pz);
      prop.castShadow = true;
      prop.receiveShadow = true;
      world.add(prop);
      return prop;
    };
    const isOffice = /OFFICE|STUDIO|DESIGN|LOFT|WORKS/.test(buildingName);
    const accentColor = [0xe76f51, 0x2a9d8f, 0xe9b44c, 0x7461a8][seed % 4];
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.54, d * 0.5),
      new THREE.MeshStandardMaterial({ color: [0x8e9da0, 0xb1a79a, 0x8b9b9a, 0xb5aaa0][seed % 4], roughness: 0.96, side: THREE.DoubleSide })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(x, 0.12, z + 0.2);
    world.add(rug);
    addInteriorProp(new THREE.BoxGeometry(3.55, 0.52, 1.0), softFurnishing, x - 2.15, 0.4, z - 0.4);
    addInteriorProp(new THREE.BoxGeometry(3.65, 0.76, 0.24), softFurnishing, x - 2.15, 0.99, z - 0.8);
    addInteriorProp(new THREE.BoxGeometry(0.88, 0.45, 1.95), softFurnishing, x - 3.48, 0.36, z + 0.45);
    for (let cushion = 0; cushion < 3; cushion++) {
      addInteriorProp(
        new THREE.BoxGeometry(0.86, 0.48, 0.18),
        new THREE.MeshStandardMaterial({ color: [accentColor, 0xe5ddd0, 0x9daeb0][(cushion + seed) % 3], roughness: 0.9 }),
        x - 3.2 + cushion * 1.05,
        0.86,
        z - 0.66
      );
    }
    addInteriorProp(new THREE.BoxGeometry(2.25, 0.16, 1.05), paleStone, x - 1.65, 0.65, z + 1.25);
    for (const [legX, legZ] of [[-2.55, 0], [-0.75, 0], [-2.55, 0.8], [-0.75, 0.8]]) {
      addInteriorProp(new THREE.CylinderGeometry(0.045, 0.05, 0.55, 6), wood, x + legX, 0.34, z + legZ + 0.85);
    }
    addInteriorProp(new THREE.BoxGeometry(3.65, 0.82, 1.22), paleStone, x + 2.15, 0.48, z - 0.85);
    addInteriorProp(
      new THREE.BoxGeometry(3.8, 0.13, 1.35),
      new THREE.MeshStandardMaterial({ color: 0xf6f2e9, roughness: 0.22 }),
      x + 2.15,
      0.96,
      z - 0.85
    );
    addInteriorProp(new THREE.BoxGeometry(0.72, 1.3, 3.0), wood, x + w / 2 - 1.0, 0.72, z - 0.5);
    addInteriorProp(new THREE.BoxGeometry(0.9, 0.13, 3.2), paleStone, x + w / 2 - 1.0, 1.42, z - 0.5);
    addInteriorProp(new THREE.BoxGeometry(0.68, 2.2, 0.76), paleStone, x + w / 2 - 1.0, 1.1, z + 2.65);
    addInteriorProp(new THREE.BoxGeometry(2.65, 0.16, 1.0), wood, x + 1.85, 0.82, z + 2.6);
    for (const seatX of [x + 0.65, x + 3.05]) {
      addInteriorProp(new THREE.BoxGeometry(0.72, 0.12, 0.72), interiorAccent, seatX, 0.52, z + 2.6);
      addInteriorProp(new THREE.CylinderGeometry(0.045, 0.055, 0.5, 6), wood, seatX, 0.26, z + 2.6);
    }
    const wallArt = addInteriorProp(
      new THREE.PlaneGeometry(2.4, 1.25),
      new THREE.MeshBasicMaterial({ color: accentColor }),
      x,
      3.05,
      z - d / 2 + wallThickness + 0.018
    );
    wallArt.castShadow = false;
    addInteriorProp(new THREE.BoxGeometry(0.55, 0.12, 0.55), wood, x + w / 2 - 1.25, 0.3, z + d / 2 - 1.1);
    addInteriorProp(new THREE.SphereGeometry(0.58, 9, 7), new THREE.MeshStandardMaterial({ color: 0x4d8052, roughness: 0.92 }), x + w / 2 - 1.25, 0.94, z + d / 2 - 1.1);
    if (isOffice) {
      for (const side of [-1, 1]) {
        const deskX = x + side * 2.7;
        const deskZ = z + 2.0;
        addInteriorProp(new THREE.BoxGeometry(2.35, 0.14, 1.0), wood, deskX, 0.92, deskZ);
        for (const legSide of [-1, 1]) {
          addInteriorProp(new THREE.BoxGeometry(0.1, 0.82, 0.86), interiorAccent, deskX + legSide * 1.02, 0.42, deskZ);
        }
        addInteriorProp(new THREE.BoxGeometry(0.85, 0.58, 0.12), interiorAccent, deskX, 1.28, deskZ - 0.28);
        addInteriorProp(
          new THREE.PlaneGeometry(0.72, 0.44),
          new THREE.MeshBasicMaterial({ color: 0x6da6b5 }),
          deskX,
          1.3,
          deskZ - 0.205
        );
        addInteriorProp(new THREE.BoxGeometry(0.64, 0.12, 0.62), softFurnishing, deskX, 0.58, deskZ + 0.92);
        addInteriorProp(new THREE.CylinderGeometry(0.045, 0.055, 0.5, 6), wood, deskX, 0.28, deskZ + 0.92);
        officeDesks.push(new THREE.Vector3(deskX, 0, deskZ + 1.35));
      }
      const officeBackboard = addInteriorProp(
        new THREE.BoxGeometry(w - 2.3, 1.4, 0.12),
        paleStone,
        x,
        3.7,
        z - d / 2 + wallThickness + 0.1
      );
      officeBackboard.castShadow = false;
      for (let panel = 0; panel < 4; panel++) {
        addInteriorProp(
          new THREE.BoxGeometry(0.08, 1.2, 0.08),
          interiorAccent,
          x - (w - 3.2) / 2 + panel * (w - 3.2) / 3,
          3.7,
          z - d / 2 + wallThickness + 0.02
        );
      }
      const curbZ = frontZ + 3.4;
      const curbSpaces = [-4.25, 4.25].map((offset, index) => {
        const spaceX = x + offset;
        const stall = new THREE.Mesh(
          new THREE.PlaneGeometry(8.2, 4.5),
          new THREE.MeshStandardMaterial({ color: 0x626568, roughness: 0.94 })
        );
        stall.rotation.x = -Math.PI / 2;
        stall.position.set(spaceX, 0.035, curbZ);
        world.add(stall);
        for (const edge of [-1, 1]) {
          const line = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.025, 4.35),
            new THREE.MeshBasicMaterial({ color: 0xf0eee4 })
          );
          line.position.set(spaceX + edge * 4.0, 0.06, curbZ);
          world.add(line);
        }
        return { position: new THREE.Vector3(spaceX, 0, curbZ), occupiedBy: null };
      });
      const garageFloor = new THREE.Mesh(
        new THREE.BoxGeometry(w + 3, 0.18, d + 3),
        new THREE.MeshStandardMaterial({ color: 0x62696d, roughness: 0.88 })
      );
      garageFloor.position.set(x, -4.35, z);
      world.add(garageFloor);
      const undergroundSpaces = [];
      for (const slotX of [-4, 0, 4]) {
        const parkingX = x + slotX;
        const parkingZ = z - 1.5;
        undergroundSpaces.push({ position: new THREE.Vector3(parkingX, -4.1, parkingZ), occupiedBy: null });
        for (const edge of [-1, 1]) {
          const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.025, 7.4),
            new THREE.MeshBasicMaterial({ color: 0xe7e2ca })
          );
          stripe.position.set(parkingX + edge * 2.0, -4.2, parkingZ);
          world.add(stripe);
        }
      }
      for (const columnX of [-w / 2 + 1, w / 2 - 1]) {
        for (const columnZ of [-d / 2 + 1, d / 2 - 1]) {
          const column = new THREE.Mesh(
            new THREE.BoxGeometry(0.48, 3.8, 0.48),
            new THREE.MeshStandardMaterial({ color: 0xb9b8ad, roughness: 0.72 })
          );
          column.position.set(x + columnX, -2.35, z + columnZ);
          world.add(column);
        }
      }
      const ramp = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.24, 13.4),
        new THREE.MeshStandardMaterial({ color: 0x888a86, roughness: 0.8 })
      );
      ramp.rotation.x = -0.32;
      ramp.position.set(x, -2.05, frontZ + 1.5);
      ramp.receiveShadow = true;
      world.add(ramp);
      for (const side of [-1, 1]) {
        const rampWall = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 1.05, 13.4),
          new THREE.MeshStandardMaterial({ color: 0xb9b5aa, roughness: 0.85 })
        );
        rampWall.position.set(x + side * 2.65, -1.8, frontZ + 1.5);
        rampWall.rotation.x = -0.32;
        world.add(rampWall);
      }
      officeParking = {
        curbSpaces,
        undergroundSpaces,
        entrance: new THREE.Vector3(x, 0, frontZ + 8.2)
      };
    }
    for (const side of [-1, 1]) {
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 2.05, d * 0.46),
        interiorAccent
      );
      shelf.position.set(x + side * (w / 2 - 0.55), 1.04, z - 0.08);
      shelf.castShadow = true;
      world.add(shelf);
      for (let shelfLevel = 0; shelfLevel < 3; shelfLevel++) {
        const ledge = new THREE.Mesh(
          new THREE.BoxGeometry(0.64, 0.1, d * 0.44),
          new THREE.MeshStandardMaterial({ color: [0xd6c6a5, 0xc98d55, 0x668d84][(seed + shelfLevel) % 3], roughness: 0.76 })
        );
        ledge.position.set(shelf.position.x, 0.58 + shelfLevel * 0.62, shelf.position.z);
        world.add(ledge);
      }
    }

    const posterCanvas = document.createElement('canvas');
    posterCanvas.width = 256;
    posterCanvas.height = 192;
    const posterContext = posterCanvas.getContext('2d');
    posterContext.fillStyle = `#${accentColor.toString(16).padStart(6, '0')}`;
    posterContext.fillRect(0, 0, posterCanvas.width, posterCanvas.height);
    posterContext.fillStyle = '#fff0d3';
    posterContext.fillRect(12, 12, 232, 168);
    posterContext.fillStyle = '#202a33';
    posterContext.fillRect(18, 18, 220, 156);
    posterContext.fillStyle = `#${accentColor.toString(16).padStart(6, '0')}`;
    posterContext.font = 'bold 25px Arial';
    posterContext.textAlign = 'center';
    posterContext.textBaseline = 'middle';
    posterContext.fillText(buildingName, 128, 84, 210);
    posterContext.font = 'bold 14px Arial';
    posterContext.fillStyle = '#f1d59b';
    posterContext.fillText('EST. VICEWAVE 2026', 128, 125);
    const posterTexture = new THREE.CanvasTexture(posterCanvas);
    posterTexture.colorSpace = THREE.SRGBColorSpace;
    const poster = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 1.85),
      new THREE.MeshBasicMaterial({ map: posterTexture })
    );
    poster.position.set(x, 2.9, z - d / 2 + wallThickness + 0.015);
    world.add(poster);

    const ceilingCord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6),
      interiorAccent
    );
    ceilingCord.position.set(x, floorHeight - 0.55, z + 0.1);
    world.add(ceilingCord);
    const ceilingShade = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 7),
      new THREE.MeshStandardMaterial({ color: 0xffe6a3, emissive: accentColor, emissiveIntensity: 0.72, roughness: 0.28 })
    );
    ceilingShade.position.set(x, floorHeight - 1.08, z + 0.1);
    world.add(ceilingShade);
    for (const [lightX, lightZ] of [[-w * 0.28, -d * 0.28], [w * 0.28, -d * 0.28], [-w * 0.28, d * 0.27], [w * 0.28, d * 0.27]]) {
      const downlight = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.24, 0.07, 12),
        new THREE.MeshStandardMaterial({ color: 0xfff1cf, emissive: 0xffc66f, emissiveIntensity: 0.55, roughness: 0.24 })
      );
      downlight.position.set(x + lightX, floorHeight - 0.08, z + lightZ);
      world.add(downlight);
    }
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 384;
    signCanvas.height = 96;
    const signContext = signCanvas.getContext('2d');
    signContext.fillStyle = `#${accentColor.toString(16).padStart(6, '0')}`;
    signContext.fillRect(0, 0, signCanvas.width, signCanvas.height);
    signContext.fillStyle = '#172129';
    signContext.fillRect(6, 6, 372, 84);
    signContext.fillStyle = '#fff1d2';
    signContext.font = 'bold 30px Arial';
    signContext.textAlign = 'center';
    signContext.textBaseline = 'middle';
    signContext.fillText(buildingName, 192, 48, 352);
    const signTexture = new THREE.CanvasTexture(signCanvas);
    signTexture.colorSpace = THREE.SRGBColorSpace;
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(w - 0.8, 8.5), 1.05, 0.18),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.52, emissive: accentColor, emissiveIntensity: 0.2 })
    );
    signBoard.position.set(x, 3.35, frontZ + 0.14);
    world.add(signBoard);
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w - 1, 8.2), 0.86),
      new THREE.MeshBasicMaterial({ map: signTexture })
    );
    signFace.position.set(x, 3.35, frontZ + 0.24);
    world.add(signFace);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w - 1, 0.2, 1.5),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.78 })
    );
    awning.position.set(x, 2.55, frontZ + 0.8);
    awning.castShadow = true;
    world.add(awning);
    for (const side of [-1, 1]) {
      const planter = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.62, 0.72),
        new THREE.MeshStandardMaterial({ color: [0x9b624c, 0x597b70, 0xb58a4a, 0x5c536d][seed % 4], roughness: 0.86 })
      );
      planter.position.set(x + side * (doorWidth / 2 + 0.82), 0.31, frontZ + 1.3);
      planter.castShadow = true;
      world.add(planter);
      const plant = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 8, 6),
        new THREE.MeshStandardMaterial({ color: [0x3f8153, 0x548d4b, 0x4b7653][(seed + (side > 0 ? 1 : 0)) % 3], roughness: 0.9 })
      );
      plant.position.set(planter.position.x, 0.88, planter.position.z);
      plant.castShadow = true;
      world.add(plant);
    }

    const doorLeaves = [];
    for (const side of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(x + side * doorWidth / 2, 0, frontZ);
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(doorWidth / 2 - 0.08, 2.16, 0.14),
        new THREE.MeshStandardMaterial({ color: [0x684a37, 0x3d5d62, 0x776044, 0x4a4b55][seed % 4], roughness: 0.7 })
      );
      panel.position.set(-side * (doorWidth / 4 - 0.04), 1.08, 0);
      panel.castShadow = true;
      leaf.add(panel);
      leaf.userData.side = side;
      world.add(leaf);
      doorLeaves.push(leaf);
    }
    storeDoors.push({
      x,
      z: frontZ,
      kind: 'building',
      label: buildingName,
      leaves: doorLeaves,
      open: false,
      target: 0
    });

    if (!isOffice) {
      const itemProfiles = [
        ['VINTAGE CAMERA', 'GOLD WATCH', 'DESIGNER BAG', 'TABLET'],
        ['CASH TILL', 'SIGNED ALBUM', 'LAPTOP', 'SILVER NECKLACE'],
        ['ART PRINT', 'COLLECTIBLE FIGURE', 'CAMERA LENS', 'WALLET'],
        ['OFFICE TABLET', 'BRANDED HEADPHONES', 'DESK CLOCK', 'ENVELOPE']
      ][seed % 4];
      const itemColors = [0x8c4f39, 0xb3944d, 0x3d7488, 0x6a6485];
      const lootOffsets = [
        [-w * 0.27, -d * 0.22],
        [w * 0.27, -d * 0.22],
        [-w * 0.27, -d * 0.42],
        [w * 0.27, -d * 0.42]
      ];
      for (let itemIndex = 0; itemIndex < itemProfiles.length; itemIndex++) {
        const itemGroup = new THREE.Group();
        const itemColor = itemColors[(seed + itemIndex) % itemColors.length];
        const itemMesh = itemIndex % 3 === 0
          ? new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.38, 0.38), new THREE.MeshStandardMaterial({ color: itemColor, roughness: 0.52, metalness: 0.18 }))
          : itemIndex % 3 === 1
            ? new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.38, 10), new THREE.MeshStandardMaterial({ color: itemColor, roughness: 0.5, metalness: 0.24 }))
            : new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.3), new THREE.MeshStandardMaterial({ color: itemColor, roughness: 0.58, metalness: 0.08 }));
        itemMesh.position.y = itemIndex % 3 === 1 ? 0.19 : 0.26;
        itemMesh.castShadow = true;
        itemGroup.add(itemMesh);
        itemGroup.position.set(x + lootOffsets[itemIndex][0], 0, z + lootOffsets[itemIndex][1]);
        world.add(itemGroup);
        const item = {
          mesh: itemGroup,
          name: `${itemProfiles[itemIndex]} ${String(seed + 1).padStart(2, '0')}`,
          position: itemGroup.position.clone(),
          reward: 140 + ((seed * 67 + itemIndex * 83) % 520),
          looted: false
        };
        buildingItems.push(item);
        buildingLootItems.push({
          type: 'buildingItem',
          position: item.position,
          state: item,
          door: storeDoors[storeDoors.length - 1],
          buildingName
        });
      }
    }
    mesh.userData.buildingName = buildingName;
    mesh.userData.buildingItems = buildingItems;
  } else {
    const wall = (width, height, depth, px, py, pz) => {
      const piece = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
      piece.position.set(px, py, pz);
      piece.castShadow = true;
      piece.receiveShadow = true;
      world.add(piece);
      buildingColliders.push({
        x: px, z: pz, w: width, d: depth, mesh: piece,
        bottom: py - height / 2,
        top: py + height / 2
      });
    };
    const sideThickness = 0.55;
    const frontZ = z + d / 2 - sideThickness / 2;
    const doorWidth = 3.2;
    const sideSpan = (w - doorWidth) / 2;
    wall(sideThickness, h, d, x - w / 2 + sideThickness / 2, h / 2, z);
    wall(sideThickness, h, d, x + w / 2 - sideThickness / 2, h / 2, z);
    wall(w, h, sideThickness, x, h / 2, z - d / 2 + sideThickness / 2);
    wall(sideSpan, h, sideThickness, x - w / 2 + sideSpan / 2, h / 2, frontZ);
    wall(sideSpan, h, sideThickness, x + w / 2 - sideSpan / 2, h / 2, frontZ);
    wall(doorWidth, h - 2.7, sideThickness, x, (h + 2.7) / 2, frontZ);
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(w - 1.1, 0.18, d - 1.1),
      new THREE.MeshStandardMaterial({ color: 0xe7e1d5, roughness: 0.32, metalness: 0.03 })
    );
    floor.position.set(x, 0.02, z);
    floor.receiveShadow = true;
    world.add(floor);
    const ceiling = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.2, 0.28, d - 0.2),
      new THREE.MeshStandardMaterial({ color: 0xd1c9b5, roughness: 0.9 })
    );
    ceiling.position.set(x, h - 0.18, z);
    world.add(ceiling);
    const interiorLight = new THREE.PointLight(0xffdfad, 4, 17, 2);
    interiorLight.position.set(x, h - 1, z);
    world.add(interiorLight);
    const entryRug = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.2),
      new THREE.MeshStandardMaterial({ color: [0x8c9b9a, 0xb7a58d, 0x899aa5, 0x9ca99c][seed % 4], roughness: 0.96, side: THREE.DoubleSide })
    );
    entryRug.rotation.x = -Math.PI / 2;
    entryRug.position.set(x, 0.13, z + d / 2 - 2.1);
    world.add(entryRug);
    const specialPlantMaterial = new THREE.MeshStandardMaterial({ color: 0x4c8051, roughness: 0.92 });
    const planterMaterial = new THREE.MeshStandardMaterial({ color: 0x9c7658, roughness: 0.78 });
    for (const side of [-1, 1]) {
      const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.62, 9), planterMaterial);
      planter.position.set(x + side * (w / 2 - 1.35), 0.31, z + d / 2 - 1.2);
      world.add(planter);
      const plant = new THREE.Mesh(new THREE.SphereGeometry(0.62, 9, 7), specialPlantMaterial);
      plant.position.set(planter.position.x, 0.95, planter.position.z);
      plant.castShadow = true;
      world.add(plant);
    }
    const specialWallArt = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.35),
      new THREE.MeshStandardMaterial({ color: 0xe7d5b4, roughness: 0.64, emissive: special.color, emissiveIntensity: 0.08 })
    );
    specialWallArt.position.set(x - w / 2 + 0.31, 4.1, z - 0.3);
    specialWallArt.rotation.y = Math.PI / 2;
    world.add(specialWallArt);
    const specialArtDetail = new THREE.Mesh(
      new THREE.CircleGeometry(0.43, 12),
      new THREE.MeshStandardMaterial({ color: 0x52949a, roughness: 0.48 })
    );
    specialArtDetail.position.set(x - w / 2 + 0.29, 4.1, z - 0.3);
    specialArtDetail.rotation.y = Math.PI / 2;
    world.add(specialArtDetail);

    const shelfMaterial = new THREE.MeshStandardMaterial({ color: 0x574839, roughness: 0.78 });
    const counterMaterial = new THREE.MeshStandardMaterial({ color: 0x67513a, roughness: 0.58 });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w - 3.4, 1.05, 0.95), counterMaterial);
    counter.position.set(x, 0.55, z - d / 2 + 2.1);
    counter.castShadow = true;
    world.add(counter);
    if (special.kind !== 'bank') {
      for (const side of [-1, 1]) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.5, d - 4.8), shelfMaterial);
        shelf.position.set(x + side * (w / 2 - 1.25), 1.25, z + 0.4);
        shelf.castShadow = true;
        world.add(shelf);
        for (let level = 0; level < 3; level++) {
          const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, d - 5.2), counterMaterial);
          ledge.position.set(x + side * (w / 2 - 1.25), 0.65 + level * 0.72, z + 0.4);
          world.add(ledge);
        }
        if (special.kind === 'liquor') {
          for (let level = 0; level < 3; level++) {
            for (const shelfZ of [-2.25, 0.4, 3.05]) {
              const bottle = new THREE.Group();
              const glassColor = [0x6a2a27, 0x96733c, 0x315744][(liquorBottles.length + seed) % 3];
              const glass = new THREE.MeshStandardMaterial({
                color: glassColor,
                roughness: 0.24,
                metalness: 0.12
              });
              const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.38, 10), glass);
              body.position.y = 0.19;
              bottle.add(body);
              const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.15, 8), glass);
              neck.position.y = 0.445;
              bottle.add(neck);
              const label = new THREE.Mesh(
                new THREE.CylinderGeometry(0.133, 0.133, 0.12, 10),
                new THREE.MeshStandardMaterial({ color: [0xd8c28c, 0xe7d7b4, 0xc3b3d9][level], roughness: 0.7 })
              );
              label.position.y = 0.18;
              bottle.add(label);
              const cap = new THREE.Mesh(
                new THREE.CylinderGeometry(0.058, 0.058, 0.07, 8),
                new THREE.MeshStandardMaterial({ color: 0xc6a34d, metalness: 0.48, roughness: 0.35 })
              );
              cap.position.y = 0.555;
              bottle.add(cap);
              bottle.position.set(x + side * (w / 2 - 1.25), 0.65 + level * 0.72, z + shelfZ);
              bottle.traverse(part => {
                if (part.isMesh) part.castShadow = true;
              });
              world.add(bottle);
              liquorBottles.push({
                mesh: bottle,
                name: `WINE BOTTLE ${liquorBottles.length + 1}`,
                position: bottle.position.clone(),
                looted: false
              });
            }
          }
        }
      }
    }
    const register = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.42, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x242a2d, roughness: 0.44 })
    );
    register.position.set(x + w * 0.22, 1.28, z - d / 2 + 1.95);
    world.add(register);
    registerData = {
      mesh: register,
      position: register.position.clone(),
      looted: false
    };

    const storeItemNames = {
      armory: ['AMMO BOX', 'CLEANING KIT', 'EAR PROTECTION', 'SIGHT TOOL', 'HOLSTER', 'FIELD BINOCULARS'],
      electronics: ['SMARTPHONE', 'HEADPHONES', 'HANDHELD CONSOLE', 'CAMERA', 'TABLET', 'PORTABLE SPEAKER'],
      grocery: ['RED APPLE', 'SODA CAN', 'CEREAL BOX', 'ORANGE', 'COFFEE BAG', 'JUICE CARTON'],
      pharmacy: ['VITAMIN BOTTLE', 'FIRST AID KIT', 'MEDICINE BOX', 'THERMOMETER', 'BANDAGE ROLL', 'SANITIZER'],
      pawn: ['WRISTWATCH', 'FILM CAMERA', 'POCKET RADIO', 'SILVER BRACELET', 'BINOCULARS', 'OLD GAME CONSOLE']
    };
    const merchandise = storeItemNames[special.kind] ?? [];
    for (let itemIndex = 0; itemIndex < merchandise.length; itemIndex++) {
      const itemGroup = new THREE.Group();
      const itemMaterial = new THREE.MeshStandardMaterial({
        color: [
          0x4b98c4, 0xb85f48, 0xc3a247, 0x67855b, 0x9567a8, 0x5daaa0
        ][(itemIndex + seed) % 6],
        roughness: 0.48,
        metalness: special.kind === 'electronics' || special.kind === 'pawn' ? 0.3 : 0.04
      });
      if (special.kind === 'grocery') {
        const fruit = itemIndex % 3 === 0;
        const product = new THREE.Mesh(
          fruit ? new THREE.SphereGeometry(0.23, 12, 9) : new THREE.CylinderGeometry(0.16, 0.16, 0.42, 10),
          itemMaterial
        );
        product.position.y = fruit ? 0.24 : 0.23;
        itemGroup.add(product);
        if (!fruit) {
          const canTop = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.14, 0.035, 10),
            new THREE.MeshStandardMaterial({ color: 0xc7c8c0, metalness: 0.6, roughness: 0.3 })
          );
          canTop.position.y = 0.45;
          itemGroup.add(canTop);
        }
      } else if (special.kind === 'pharmacy') {
        const box = itemIndex % 2 === 1;
        const product = new THREE.Mesh(
          box ? new THREE.BoxGeometry(0.42, 0.48, 0.34) : new THREE.CylinderGeometry(0.16, 0.18, 0.42, 10),
          itemMaterial
        );
        product.position.y = 0.25;
        itemGroup.add(product);
        if (!box) {
          const cap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.09, 0.09, 0.09, 8),
            new THREE.MeshStandardMaterial({ color: 0xe9e5d6, roughness: 0.55 })
          );
          cap.position.y = 0.5;
          itemGroup.add(cap);
        }
      } else if (special.kind === 'armory' || special.kind === 'electronics' || special.kind === 'pawn') {
        const shape = itemIndex % 3;
        const product = new THREE.Mesh(
          shape === 0
            ? new THREE.BoxGeometry(0.5, 0.42, 0.38)
            : shape === 1
              ? new THREE.BoxGeometry(0.58, 0.22, 0.28)
              : new THREE.CylinderGeometry(0.2, 0.2, 0.34, 12),
          itemMaterial
        );
        product.position.y = shape === 1 ? 0.22 : 0.26;
        itemGroup.add(product);
        if (special.kind === 'electronics' && itemIndex === 1) {
          const screen = new THREE.Mesh(
            new THREE.BoxGeometry(0.39, 0.025, 0.24),
            new THREE.MeshStandardMaterial({ color: 0x172b37, emissive: 0x1c5269, emissiveIntensity: 0.5 })
          );
          screen.position.set(0, 0.34, 0);
          itemGroup.add(screen);
        }
      }
      const xOffset = (itemIndex - (merchandise.length - 1) / 2) * 1.12;
      itemGroup.position.set(x + xOffset, 1.12, z - d / 2 + 2.1);
      itemGroup.traverse(part => {
        if (part.isMesh) part.castShadow = true;
      });
      world.add(itemGroup);
      storeItems.push({
        mesh: itemGroup,
        name: merchandise[itemIndex],
        position: itemGroup.position.clone(),
        looted: false
      });
    }

    if (special.kind === 'bank') {
      const vault = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, 0.5, 16),
        new THREE.MeshStandardMaterial({ color: 0x59636a, roughness: 0.38, metalness: 0.72 })
      );
      vault.rotation.x = Math.PI / 2;
      vault.position.set(x, 2, z - d / 2 + 1.5);
      world.add(vault);
      bankVault = {
        mesh: vault,
        position: new THREE.Vector3(x, 0, z - d / 2 + 1.5),
        opening: false,
        opened: false,
        progress: 0
      };
      for (const [index, offset] of [-3.1, 0, 3.1].entries()) {
        const bundle = new THREE.Group();
        const paper = new THREE.MeshStandardMaterial({ color: 0x6a9c5a, roughness: 0.82 });
        const band = new THREE.MeshStandardMaterial({ color: 0xdcc27b, roughness: 0.48, metalness: 0.15 });
        for (let layer = 0; layer < 4; layer++) {
          const note = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.42), paper);
          note.position.y = layer * 0.09;
          bundle.add(note);
        }
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.44), band);
        strap.position.y = 0.14;
        bundle.add(strap);
        bundle.position.set(x + offset, 0.52, z + 0.45);
        bundle.traverse(part => {
          if (part.isMesh) part.castShadow = true;
        });
        world.add(bundle);
        bankCashBundles.push({
          mesh: bundle,
          name: `CASH BUNDLE ${index + 1}`,
          position: new THREE.Vector3(x + offset, 0, z + 0.45),
          looted: false
        });
      }
    } else {
      for (let display = -1; display <= 1; display++) {
        const displayX = x + display * 2.25;
        if (special.kind === 'jewelry') {
          const pedestal = new THREE.Mesh(
            new THREE.BoxGeometry(1.8, 0.38, 0.95),
            new THREE.MeshStandardMaterial({ color: 0x25272a, roughness: 0.46, metalness: 0.42 })
          );
          pedestal.position.set(displayX, 0.2, z + 0.15);
          pedestal.castShadow = true;
          world.add(pedestal);
          const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0xc3e6ee, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.42,
            transmission: 0.22, side: THREE.DoubleSide
          });
          const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 0.82), glassMat);
          caseMesh.position.set(displayX, 0.76, z + 0.15);
          world.add(caseMesh);
          const gems = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.13, 0),
            new THREE.MeshStandardMaterial({ color: 0xffd76f, metalness: 0.6, roughness: 0.2, emissive: 0x5b3910 })
          );
          gems.position.set(displayX - 0.33, 0.72, z + 0.15);
          world.add(gems);
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.13, 0.035, 8, 16),
            new THREE.MeshStandardMaterial({ color: 0xe7c965, metalness: 0.8, roughness: 0.22 })
          );
          ring.position.set(displayX + 0.33, 0.72, z + 0.15);
          world.add(ring);
          const necklace = new THREE.Mesh(
            new THREE.TorusGeometry(0.2, 0.025, 7, 18),
            new THREE.MeshStandardMaterial({ color: 0xd9bb61, metalness: 0.78, roughness: 0.24 })
          );
          necklace.position.set(displayX, 0.72, z + 0.3);
          necklace.rotation.x = Math.PI / 2;
          world.add(necklace);
          const pendant = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.075, 0),
            new THREE.MeshStandardMaterial({ color: 0x74c9df, metalness: 0.45, roughness: 0.18, emissive: 0x16465b })
          );
          pendant.position.set(displayX, 0.73, z + 0.1);
          world.add(pendant);
          jewelryDisplays.push({
            mesh: caseMesh,
            gems,
            lootObjects: [
              { mesh: gems, name: 'CUT GEM', reward: 450, position: gems.position.clone(), looted: false },
              { mesh: ring, name: 'GOLD RING', reward: 600, position: ring.position.clone(), looted: false },
              { mesh: necklace, name: 'GOLD NECKLACE', reward: 800, position: necklace.position.clone(), looted: false },
              { mesh: pendant, name: 'BLUE PENDANT', reward: 500, position: pendant.position.clone(), looted: false }
            ],
            position: new THREE.Vector3(displayX, 0, z + 0.15),
            broken: false,
            looted: false
          });
        } else {
          const caseMesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.7, 0.75, 0.8),
            new THREE.MeshPhysicalMaterial({
              color: special.color,
              roughness: 0.2,
              metalness: 0.3,
              transmission: 0.18,
              transparent: true,
              opacity: 0.8
            })
          );
          caseMesh.position.set(displayX, 0.85, z + 0.15);
          world.add(caseMesh);
        }
      }
      if (special.kind === 'jewelry') {
        const safeGroup = new THREE.Group();
        const safeBody = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 2.2, 1.3),
          new THREE.MeshStandardMaterial({ color: 0x4b5359, roughness: 0.42, metalness: 0.72 })
        );
        safeBody.position.set(x, 1.1, z - d / 2 + 1.55);
        safeBody.castShadow = true;
        world.add(safeBody);
        const door = new THREE.Group();
        door.position.set(x - 0.98, 1.1, z - d / 2 + 2.22);
        const doorMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.95, 1.95, 0.18),
          new THREE.MeshStandardMaterial({ color: 0x707a7f, roughness: 0.3, metalness: 0.8 })
        );
        doorMesh.position.x = 0.98;
        door.add(doorMesh);
        const wheel = new THREE.Mesh(
          new THREE.TorusGeometry(0.34, 0.055, 8, 16),
          new THREE.MeshStandardMaterial({ color: 0xc1b17e, roughness: 0.28, metalness: 0.82 })
        );
        wheel.position.set(0.98, 0, 0.12);
        door.add(wheel);
        world.add(door);
        jewelrySafe = {
          door,
          position: new THREE.Vector3(x, 0, z - d / 2 + 2.7),
          opening: false,
          opened: false,
          progress: 0
        };
      }
    }
  }

  const coolWindowMaterial = new THREE.MeshStandardMaterial({
    color: 0x8aabc2,
    roughness: 0.2,
    metalness: 0.35,
    emissive: 0x182b48,
    emissiveIntensity: 0.24
  });
  const litWindowMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd69a,
    roughness: 0.26,
    metalness: 0.08,
    emissive: 0xffa347,
    emissiveIntensity: 0.72
  });
  const windowGeometry = new THREE.PlaneGeometry(1.28, 1.62);
  const windowCapacity = Math.max(1, Math.ceil(h / 2.65) * 24);
  const coolWindows = new THREE.InstancedMesh(windowGeometry, coolWindowMaterial, windowCapacity);
  const litWindows = new THREE.InstancedMesh(windowGeometry, litWindowMaterial, windowCapacity);
  coolWindows.count = 0;
  litWindows.count = 0;
  coolWindows.frustumCulled = false;
  litWindows.frustumCulled = false;
  const windowTransform = new THREE.Object3D();
  for (let row = 0, yy = 2.8; yy < h - 1.8; row++, yy += 2.65) {
    for (let side = 0; side < 4; side++) {
      const verticalFace = side === 1 || side === 3;
      const faceSpan = verticalFace ? d : w;
      const columns = Math.max(2, Math.floor((faceSpan - 1.2) / 2.25));
      const columnSpan = (columns - 1) * 2.25;
      for (let column = 0; column < columns; column++) {
        const variation = (seed * 11 + row * 7 + column * 13 + side * 17) % 7;
        if (variation === 0 || variation === 4) continue;
        const offset = -columnSpan / 2 + column * 2.25;
        const rotation = side * Math.PI / 2;
        if (side === 0) {
          windowTransform.position.set(x + offset, yy, z + d / 2 + 0.016);
        } else if (side === 1) {
          windowTransform.position.set(x + w / 2 + 0.016, yy, z + offset);
        } else if (side === 2) {
          windowTransform.position.set(x + offset, yy, z - d / 2 - 0.016);
        } else {
          windowTransform.position.set(x - w / 2 - 0.016, yy, z + offset);
        }
        windowTransform.rotation.set(0, rotation, 0);
        windowTransform.scale.set(1, 1, 1);
        windowTransform.updateMatrix();
        const isLit = variation === 1 || variation === 3;
        const windows = isLit ? litWindows : coolWindows;
        windows.setMatrixAt(windows.count++, windowTransform.matrix);
      }
    }
  }
  coolWindows.instanceMatrix.needsUpdate = true;
  litWindows.instanceMatrix.needsUpdate = true;
  world.add(coolWindows, litWindows);

  if (!special && h > 22) {
    const facadeTrim = new THREE.MeshStandardMaterial({
      color: 0xc4b9ae,
      roughness: 0.42,
      metalness: 0.34
    });
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, h, 0.28),
        facadeTrim
      );
      fin.position.set(x + side * (w / 2 - 0.34), h / 2, z + d / 2 + 0.075);
      fin.castShadow = true;
      world.add(fin);
    }
    for (let floor = 9; floor < h - 2; floor += 9) {
      const belt = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.35, 0.16, d + 0.35),
        facadeTrim
      );
      belt.position.set(x, floor, z);
      belt.castShadow = true;
      world.add(belt);
    }
  }
  if (!special && h > 18 && seed % 3 === 1) {
    const balconyMaterial = new THREE.MeshStandardMaterial({ color: 0x747a7a, roughness: 0.7, metalness: 0.18 });
    for (let yy = 5; yy < h - 2; yy += 6.8) {
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.16, 0.75), balconyMaterial);
      balcony.position.set(x, yy, z + d / 2 + 0.34);
      balcony.castShadow = true;
      world.add(balcony);
      const railing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.72, 0.08), balconyMaterial);
      railing.position.set(x, yy + 0.42, z + d / 2 + 0.67);
      world.add(railing);
    }
  }
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.3, 0.35, d + 0.3),
    new THREE.MeshStandardMaterial({ color: 0x65676a, roughness: 0.9 })
  );
  roof.position.set(x, h + 0.15, z);
  roof.castShadow = true;
  world.add(roof);
  if (!special && h < 17 && seed % 3 === 0) {
    const pitchedRoof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.min(w, d) * 0.38, 2.8, 4),
      new THREE.MeshStandardMaterial({ color: 0x65594d, roughness: 0.94 })
    );
    pitchedRoof.rotation.y = Math.PI / 4;
    pitchedRoof.position.set(x, h + 1.55, z);
    pitchedRoof.castShadow = true;
    world.add(pitchedRoof);
  } else if (!special && h > 25) {
    const penthouse = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.48, 2.3, d * 0.52),
      new THREE.MeshStandardMaterial({ color: 0x777a79, roughness: 0.8 })
    );
    penthouse.position.set(x, h + 1.3, z);
    penthouse.castShadow = true;
    world.add(penthouse);
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.09, 3.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x5d6266, metalness: 0.6, roughness: 0.5 })
    );
    antenna.position.set(x + w * 0.2, h + 4.3, z);
    world.add(antenna);
  }
  if (special) {
    const signWidth = Math.min(w - 1, 10);
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const signContext = signCanvas.getContext('2d');
    signContext.fillStyle = `#${special.color.toString(16).padStart(6, '0')}`;
    signContext.fillRect(0, 0, signCanvas.width, signCanvas.height);
    signContext.fillStyle = '#171d25';
    signContext.fillRect(8, 8, signCanvas.width - 16, signCanvas.height - 16);
    signContext.strokeStyle = '#f6e5bb';
    signContext.lineWidth = 5;
    signContext.strokeRect(12, 12, signCanvas.width - 24, signCanvas.height - 24);
    signContext.fillStyle = '#fff4d8';
    signContext.font = 'bold 42px Arial';
    signContext.textAlign = 'center';
    signContext.textBaseline = 'middle';
    signContext.fillText(special.label, 256, 64, 460);
    const signTexture = new THREE.CanvasTexture(signCanvas);
    signTexture.colorSpace = THREE.SRGBColorSpace;
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x30414d, roughness: 0.14, metalness: 0.28, transmission: 0.35, transparent: true, opacity: 0.65
    });
    const doorWidth = 3.2;
    const frontZ = z + d / 2 - 0.275;
    for (const side of [-1, 1]) {
      const doorLeaf = new THREE.Group();
      doorLeaf.position.set(x + side * doorWidth / 2, 0, frontZ);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.5, 0.08), glassMat);
      pane.position.set(-side * 0.72, 1.25, 0);
      doorLeaf.add(pane);
      doorLeaf.userData.side = side;
      doors.push(doorLeaf);
      world.add(doorLeaf);
    }
    storeDoors.push({ x, z: frontZ, kind: special.kind, label: buildingName, leaves: doors, open: false, target: 0 });
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(w - 1, 10), 1.15, 0.22),
      new THREE.MeshStandardMaterial({ color: special.color, roughness: 0.42, emissive: special.color, emissiveIntensity: 0.13 })
    );
    const signY = h > 18 ? 4.5 : 6.2;
    sign.position.set(x, signY, z + d / 2 + 0.15);
    world.add(sign);
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(signWidth, 1.15),
      new THREE.MeshBasicMaterial({ map: signTexture, toneMapped: false })
    );
    signFace.position.set(x, signY, z + d / 2 + 0.28);
    world.add(signFace);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w - 1.5, 0.22, 1.3),
      new THREE.MeshStandardMaterial({ color: special.color, roughness: 0.7 })
    );
    awning.position.set(x, 3.1, z + d / 2 + 0.72);
    world.add(awning);
    if (special.kind === 'bank') {
      for (const columnX of [-4.5, 4.5]) {
        const column = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.42, 4.6, 10),
          new THREE.MeshStandardMaterial({ color: 0xc3b596, roughness: 0.76 })
        );
        column.position.set(x + columnX, 2.3, z + d / 2 + 0.65);
        column.castShadow = true;
        world.add(column);
      }
    }
  }
  return {
    x,
    z,
    w,
    d,
    kind: special?.kind ?? 'building',
    label: buildingName,
    jewelryDisplays,
    bankCashBundles,
    liquorBottles,
    storeItems,
    buildingItems,
    officeDesks,
    officeParking,
    jewelrySafe,
    bankVault,
    registerData,
    doors
  };
}

let seed = 0;
const specialBuildings = new Map();
for (let gx = -4; gx <= 3; gx++) {
  for (let gz = -4; gz <= 3; gz++) {
    const x = (gx + 0.5) * 31;
    const z = (gz + 0.5) * 31;
    const key = `${gx},${gz}`;
    const special = specialBlocks.get(key);
    const w = special ? 12 : 10.5 + (seed % 3) * 1.4;
    const d = special ? 12 : 10.5 + (seed % 2) * 1.8;
    const centrality = Math.max(0, 1 - Math.hypot(x, z) / 190);
    const h = special
      ? (special.kind === 'bank' ? 22 : 13)
      : 20 + ((seed * 13) % 24) + Math.round(centrality * 42);
    const buildingSeed = seed++;
    const building = addBuilding(x, z, w, d, h, buildingSeed, special);
    cityBuildings.push({ ...building, label: building.label, kind: building.kind });
    if (building.officeParking) officeBuildings.push(building);
    if (special) specialBuildings.set(special.kind, { ...building, label: special.label });
  }
}

function addPalm(x, z, scale = 1) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7a5540, roughness: 1 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.48 * scale, 7 * scale, 7), trunkMat);
  trunk.position.y = 3.5 * scale;
  trunk.castShadow = true;
  group.add(trunk);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3d8c59, roughness: 0.82, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const leaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.18 * scale, 2.8 * scale, 3, 5), leafMat);
    leaf.position.y = 7 * scale;
    leaf.rotation.z = Math.PI / 2.4;
    leaf.rotation.y = i * Math.PI * 2 / 9;
    leaf.castShadow = true;
    group.add(leaf);
  }
  group.position.set(x, 0, z);
  world.add(group);
}

for (let x = -140; x <= 140; x += 14) {
  addPalm(x, -142 + (Math.abs(x) % 3) * 2, 0.85);
  if (x > -140) addPalm(x, 142 - (Math.abs(x) % 3) * 2, 0.82);
}
for (let z = -135; z <= 135; z += 18) addPalm(-142, z, 0.78);

const boundaryTreeTrunk = new THREE.MeshStandardMaterial({ color: 0x59402f, roughness: 1 });
const boundaryTreeLeaves = [
  new THREE.MeshStandardMaterial({ color: 0x315e3d, roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: 0x3c7048, roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: 0x497e50, roughness: 0.95 })
];
function addBoundaryTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 4.4, 7), boundaryTreeTrunk);
  trunk.position.y = 2.2;
  trunk.castShadow = true;
  tree.add(trunk);
  for (let layer = 0; layer < 3; layer++) {
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(3.2 - layer * 0.72, 4.4, 7),
      boundaryTreeLeaves[((Math.floor(x + z) + layer) % boundaryTreeLeaves.length + boundaryTreeLeaves.length) % boundaryTreeLeaves.length]
    );
    canopy.position.y = 4.2 + layer * 1.65;
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    tree.add(canopy);
  }
  tree.scale.setScalar(scale);
  tree.position.set(x, 0, z);
  world.add(tree);
}
for (let x = -128; x <= 288; x += 8.5) {
  addBoundaryTree(x, -309 + Math.sin(x * 0.09) * 1.4, 0.9 + (Math.abs(Math.floor(x)) % 4) * 0.045);
}

const beachUmbrellaMats = [0xf26a5b, 0x3f98a9, 0xf0cd67, 0x7355a6].map(color =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75 })
);
const beachTowelMats = [0xd5535b, 0x4c8eb5, 0xe7d28d, 0x6d9d65].map(color =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.92, side: THREE.DoubleSide })
);
const beachPoleMat = new THREE.MeshStandardMaterial({ color: 0xe5ddd0, roughness: 0.56, metalness: 0.3 });
for (let z = -288, index = 0; z <= 288; z += 48, index++) {
  const beachSetup = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.8, 8), beachPoleMat);
  pole.position.y = 1.4;
  beachSetup.add(pole);
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 2.1, 0.72, 12, 1),
    beachUmbrellaMats[index % beachUmbrellaMats.length]
  );
  canopy.position.y = 2.8;
  canopy.castShadow = true;
  beachSetup.add(canopy);
  beachSetup.position.set(-164 + (index % 2) * 8, 0, z);
  beachSetup.rotation.y = index * 0.7;
  world.add(beachSetup);

  const towel = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 5.2), beachTowelMats[(index + 1) % beachTowelMats.length]);
  towel.rotation.x = -Math.PI / 2;
  towel.rotation.z = index % 2 ? 0.16 : -0.16;
  towel.position.set(-153 + (index % 2) * 7, 0.025, z + 2.5);
  towel.receiveShadow = true;
  world.add(towel);
}

const neighborhoodLampMat = new THREE.MeshStandardMaterial({ color: 0x373d42, roughness: 0.55, metalness: 0.72 });
const neighborhoodLampGlow = new THREE.MeshStandardMaterial({
  color: 0xffe6a3,
  emissive: 0xffbb5c,
  emissiveIntensity: 1.35,
  roughness: 0.3
});
function addNeighborhoodStreetLight(x, z) {
  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 6.2, 8), neighborhoodLampMat);
  pole.position.y = 3.1;
  pole.castShadow = true;
  lamp.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.12), neighborhoodLampMat);
  arm.position.set(0.52, 5.95, 0);
  lamp.add(arm);
  const light = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.38), neighborhoodLampGlow);
  light.position.set(1.03, 5.82, 0);
  lamp.add(light);
  lamp.position.set(x, 0, z);
  world.add(lamp);
}
function addNeighborhoodRoad(z) {
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(152, 9),
    new THREE.MeshStandardMaterial({ color: 0x45484a, roughness: 0.9 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(210, 0.026, z);
  road.receiveShadow = true;
  world.add(road);
  neighborhoodRoads.push({ x: 210, z, width: 152, length: 9 });
  for (const side of [-1, 1]) {
    const sidewalk = new THREE.Mesh(
      new THREE.PlaneGeometry(152, 1.3),
      new THREE.MeshStandardMaterial({ color: 0xb9b5aa, roughness: 0.95 })
    );
    sidewalk.rotation.x = -Math.PI / 2;
    sidewalk.position.set(210, 0.032, z + side * 5.05);
    sidewalk.receiveShadow = true;
    world.add(sidewalk);
  }
  const turnaround = new THREE.Mesh(
    new THREE.CircleGeometry(8, 24),
    new THREE.MeshStandardMaterial({ color: 0x45484a, roughness: 0.9 })
  );
  turnaround.rotation.x = -Math.PI / 2;
  turnaround.position.set(279, 0.028, z);
  turnaround.receiveShadow = true;
  world.add(turnaround);
  const centerLine = new THREE.Mesh(
    new THREE.PlaneGeometry(146, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xe6d6a0 })
  );
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.position.set(210, 0.034, z);
  world.add(centerLine);
}

for (let z = -135; z <= 145; z += 40) addNeighborhoodRoad(z);
for (const road of neighborhoodRoads) {
  for (let x = 168; x <= 258; x += 30) addNeighborhoodStreetLight(x, road.z - 7);
}
const flowerPlacements = [];
const shrubPlacements = [];
const flowerColors = [0xf3d34a, 0xf18a54, 0xec6eaa, 0xf0e7ce];

function addResidentialHome(index, x, z, forSale = false) {
  const width = 14;
  const depth = 13;
  const height = 6.4;
  const twoStory = index % 5 !== 1;
  const upperHeight = twoStory ? 3.15 : 0;
  const eaveHeight = height + upperHeight;
  const roofRise = twoStory ? 2.8 : 2.55;
  const frontZ = z + depth / 2;
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: [0xd0b997, 0xb9c2b0, 0xd1a998, 0xb5c4c6, 0xd3cba9][index % 5],
    roughness: 0.88
  });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xf0e7d3, roughness: 0.76 });
  const roofMaterial = new THREE.MeshStandardMaterial({
    color: [0x65504a, 0x4f5657, 0x6a5842, 0x56545e][index % 4],
    roughness: 0.93
  });
  const makeWall = (w, h, d, px, py, pz) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMaterial);
    mesh.position.set(px, py, pz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.add(mesh);
    buildingColliders.push({ x: px, z: pz, w, d, mesh, bottom: py - h / 2, top: py + h / 2 });
  };

  makeWall(0.5, height, depth, x - width / 2, height / 2, z);
  makeWall(0.5, height, depth, x + width / 2, height / 2, z);
  makeWall(width, height, 0.5, x, height / 2, z - depth / 2);
  const doorWidth = 2.6;
  const sideWidth = (width - doorWidth) / 2;
  makeWall(sideWidth, height, 0.5, x - (doorWidth + sideWidth) / 2, height / 2, frontZ);
  makeWall(sideWidth, height, 0.5, x + (doorWidth + sideWidth) / 2, height / 2, frontZ);
  makeWall(doorWidth, height - 2.5, 0.5, x, (height + 2.5) / 2, frontZ);

  if (twoStory) {
    const upperCenter = height + upperHeight / 2;
    makeWall(0.5, upperHeight, depth, x - width / 2, upperCenter, z);
    makeWall(0.5, upperHeight, depth, x + width / 2, upperCenter, z);
    makeWall(width, upperHeight, 0.5, x, upperCenter, z - depth / 2);
    const upperWindowWidth = 2.5;
    const upperSideWidth = (width - upperWindowWidth * 2 - 0.8) / 2;
    makeWall(upperSideWidth, upperHeight, 0.5, x - (width - upperSideWidth) / 2, upperCenter, frontZ);
    makeWall(0.8, upperHeight, 0.5, x, upperCenter, frontZ);
    makeWall(upperSideWidth, upperHeight, 0.5, x + (width - upperSideWidth) / 2, upperCenter, frontZ);
    for (const offset of [-1.65, 1.65]) {
      const upperWindow = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 1.7, 0.24),
        trimMaterial
      );
      upperWindow.position.set(x + offset, height + upperHeight / 2, frontZ + 0.2);
      world.add(upperWindow);
      const upperGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(2.08, 1.42),
        new THREE.MeshStandardMaterial({
          color: 0x8db8ce,
          roughness: 0.2,
          metalness: 0.1,
          emissive: 0x1b3946,
          emissiveIntensity: 0.18
        })
      );
      upperGlass.position.set(x + offset, height + upperHeight / 2, frontZ + 0.34);
      world.add(upperGlass);
      const upperDivider = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.12), trimMaterial);
      upperDivider.position.set(x + offset, height + upperHeight / 2, frontZ + 0.4);
      world.add(upperDivider);
    }
  }

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(width - 1, 0.16, depth - 1),
    new THREE.MeshStandardMaterial({ color: 0xe7e2d7, roughness: 0.3, metalness: 0.025 })
  );
  floor.position.set(x, 0.03, z);
  floor.receiveShadow = true;
  world.add(floor);

  const interiorPalette = [
    { rug: 0x89979b, couch: 0xd9d7d0, accent: 0xc6ad84 },
    { rug: 0xa59a8c, couch: 0xd7ddd9, accent: 0x8aa6a1 },
    { rug: 0x7e9098, couch: 0xe0ddd6, accent: 0xd0b38b },
    { rug: 0x9c9385, couch: 0xd5d9d4, accent: 0x91aaa5 },
    { rug: 0x82969c, couch: 0xe2dfd8, accent: 0xb9a584 }
  ][index % 5];
  const roomRug = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 4.1),
    new THREE.MeshStandardMaterial({ color: interiorPalette.rug, roughness: 0.95, side: THREE.DoubleSide })
  );
  roomRug.rotation.x = -Math.PI / 2;
  roomRug.position.set(x, 0.13, z + 0.15);
  world.add(roomRug);
  const couchMaterial = new THREE.MeshStandardMaterial({ color: interiorPalette.couch, roughness: 0.88 });
  const couchBase = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.58, 1.15), couchMaterial);
  couchBase.position.set(x - 1.45, 0.43, z - 3.45);
  couchBase.castShadow = true;
  world.add(couchBase);
  const couchBack = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.05, 0.32), couchMaterial);
  couchBack.position.set(x - 1.45, 1.06, z - 3.87);
  couchBack.castShadow = true;
  world.add(couchBack);
  for (let cushion = 0; cushion < 3; cushion++) {
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.55, 0.32),
      new THREE.MeshStandardMaterial({ color: interiorPalette.accent, roughness: 0.92 })
    );
    pillow.position.set(x - 2.85 + cushion * 1.38, 0.95, z - 3.56);
    pillow.rotation.z = (cushion - 1) * 0.05;
    world.add(pillow);
  }
  const coffeeTable = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.16, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x5c4232, roughness: 0.62 })
  );
  coffeeTable.position.set(x - 1.35, 0.62, z - 1.75);
  coffeeTable.castShadow = true;
  world.add(coffeeTable);
  for (const [legX, legZ] of [[-2.3, -2.2], [-0.4, -2.2], [-2.3, -1.3], [-0.4, -1.3]]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.07, 0.62, 6),
      new THREE.MeshStandardMaterial({ color: 0x443329, roughness: 0.74 })
    );
    leg.position.set(x + legX, 0.31, z + legZ);
    world.add(leg);
  }
  const wallArt = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.55),
    new THREE.MeshStandardMaterial({ color: interiorPalette.accent, roughness: 0.55, emissive: interiorPalette.rug, emissiveIntensity: 0.16 })
  );
  wallArt.position.set(x + width / 2 - 0.28, 3.55, z - 1.2);
  wallArt.rotation.y = -Math.PI / 2;
  world.add(wallArt);
  const pictureDetail = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 12),
    new THREE.MeshStandardMaterial({ color: 0x76aeb0, roughness: 0.42, emissive: 0x23434a, emissiveIntensity: 0.18 })
  );
  pictureDetail.position.set(x + width / 2 - 0.25, 3.55, z - 1.2);
  pictureDetail.rotation.y = -Math.PI / 2;
  world.add(pictureDetail);
  const homePlantPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.25, 0.48, 9),
    new THREE.MeshStandardMaterial({ color: 0x9a624c, roughness: 0.82 })
  );
  homePlantPot.position.set(x + 5.2, 0.28, z + 1.8);
  world.add(homePlantPot);
  const homePlant = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 8, 7),
    new THREE.MeshStandardMaterial({ color: 0x4b8051, roughness: 0.9 })
  );
  homePlant.position.set(x + 5.2, 0.92, z + 1.8);
  homePlant.castShadow = true;
  world.add(homePlant);
  const homeCabinetMaterial = new THREE.MeshStandardMaterial({ color: 0x725743, roughness: 0.62 });
  const homeCounterMaterial = new THREE.MeshStandardMaterial({ color: 0xf2eee5, roughness: 0.2 });
  const kitchenCabinet = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.55, 0.86), homeCabinetMaterial);
  kitchenCabinet.position.set(x - 1.7, 0.79, z - depth / 2 + 0.95);
  kitchenCabinet.castShadow = true;
  world.add(kitchenCabinet);
  const kitchenCounter = new THREE.Mesh(new THREE.BoxGeometry(5.62, 0.14, 1.02), homeCounterMaterial);
  kitchenCounter.position.set(kitchenCabinet.position.x, 1.62, kitchenCabinet.position.z);
  world.add(kitchenCounter);
  for (let panel = 0; panel < 4; panel++) {
    const cabinetPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.15, 0.06),
      new THREE.MeshStandardMaterial({ color: [0x90745a, 0x81664f, 0xa18363, 0x765a45][(index + panel) % 4], roughness: 0.6 })
    );
    cabinetPanel.position.set(kitchenCabinet.position.x - 1.98 + panel * 1.32, 0.82, kitchenCabinet.position.z + 0.46);
    world.add(cabinetPanel);
  }
  const kitchenIsland = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.98, 1.4), homeCabinetMaterial);
  kitchenIsland.position.set(x + 2.25, 0.53, z - 0.4);
  kitchenIsland.castShadow = true;
  world.add(kitchenIsland);
  const islandCounter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 1.56), homeCounterMaterial);
  islandCounter.position.set(kitchenIsland.position.x, 1.09, kitchenIsland.position.z);
  world.add(islandCounter);
  const diningTable = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.16, 1.35), homeCabinetMaterial);
  diningTable.position.set(x + 1.65, 0.9, z + 2.7);
  diningTable.castShadow = true;
  world.add(diningTable);
  for (const seatX of [x + 0.45, x + 2.85]) {
    const diningChair = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), homeCabinetMaterial);
    diningChair.position.set(seatX, 0.48, z + 2.7);
    diningChair.castShadow = true;
    world.add(diningChair);
  }
  const livingPendantCord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 6), trimMaterial);
  livingPendantCord.position.set(x - 1.4, 5.55, z + 1.1);
  world.add(livingPendantCord);
  const livingPendant = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc56e, emissiveIntensity: 0.68, roughness: 0.24 })
  );
  livingPendant.position.set(x - 1.4, 4.82, z + 1.1);
  world.add(livingPendant);

  const doorLeaves = [];
  for (const side of [-1, 1]) {
    const leaf = new THREE.Group();
    leaf.position.set(x + side * doorWidth / 2, 0, frontZ);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 2.45, 0.16),
      new THREE.MeshStandardMaterial({ color: forSale ? 0x597c68 : 0x745a45, roughness: 0.74 })
    );
    panel.position.set(-side * 0.61, 1.22, 0);
    panel.castShadow = true;
    leaf.add(panel);
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xc9a65a, metalness: 0.72, roughness: 0.28 })
    );
    knob.position.set(-side * 0.18, 1.2, 0.1);
    leaf.add(knob);
    leaf.userData.side = side;
    world.add(leaf);
    doorLeaves.push(leaf);
  }
  const door = {
    x,
    z: frontZ,
    kind: 'home',
    homeIndex: index,
    leaves: doorLeaves,
    open: false,
    target: 0
  };
  storeDoors.push(door);

  const frontWindows = [-4.25, 4.25];
  for (const offset of frontWindows) {
    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.55, 0.24), trimMaterial);
    windowFrame.position.set(x + offset, 3.55, frontZ + 0.22);
    world.add(windowFrame);
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(2.12, 1.28),
      new THREE.MeshStandardMaterial({ color: 0x84b0bf, roughness: 0.24, metalness: 0.08, emissive: 0x152832 })
    );
    glass.position.set(x + offset, 3.55, frontZ + 0.36);
    world.add(glass);
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 0.12), trimMaterial);
    divider.position.set(x + offset, 3.55, frontZ + 0.42);
    world.add(divider);
  }

  const pitch = Math.atan2(roofRise, depth / 2 + 0.35);
  const roofSlopeLength = Math.hypot(depth / 2 + 0.35, roofRise);
  for (const side of [-1, 1]) {
    const roofPanel = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.9, 0.24, roofSlopeLength + 0.3),
      roofMaterial
    );
    roofPanel.position.set(x, eaveHeight + roofRise / 2, z + side * (depth / 4 + 0.08));
    roofPanel.rotation.x = side < 0 ? -pitch : pitch;
    roofPanel.castShadow = true;
    roofPanel.receiveShadow = true;
    world.add(roofPanel);
  }
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-width / 2, 0);
  gableShape.lineTo(width / 2, 0);
  gableShape.lineTo(0, roofRise);
  gableShape.closePath();
  const gableGeometry = new THREE.ShapeGeometry(gableShape);
  const frontGable = new THREE.Mesh(gableGeometry, wallMaterial);
  frontGable.position.set(x, eaveHeight, frontZ + 0.22);
  frontGable.castShadow = true;
  world.add(frontGable);
  const backGable = new THREE.Mesh(gableGeometry, wallMaterial);
  backGable.position.set(x, eaveHeight, z - depth / 2 - 0.22);
  backGable.rotation.y = Math.PI;
  backGable.castShadow = true;
  world.add(backGable);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.2, 3), trimMaterial);
  porch.position.set(x, 0.25, frontZ + 1.35);
  porch.castShadow = true;
  world.add(porch);
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 2.5), roofMaterial);
  porchRoof.position.set(x, 3.1, frontZ + 1.2);
  world.add(porchRoof);
  for (const offset of [-3.3, 3.3]) {
    const column = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.8, 0.22), trimMaterial);
    column.position.set(x + offset, 1.65, frontZ + 2.15);
    column.castShadow = true;
    world.add(column);
  }

  const garageSide = index % 2 === 0 ? -1 : 1;
  const garageWidth = 5.2;
  const garageDepth = 6.2;
  const garageX = x + garageSide * (width / 2 + garageWidth / 2 - 0.12);
  const garageZ = z + 0.7;
  const garageWallMaterial = new THREE.MeshStandardMaterial({
    color: wallMaterial.color.clone().multiplyScalar(0.94),
    roughness: 0.9
  });
  const garageWall = new THREE.Mesh(
    new THREE.BoxGeometry(garageWidth, 3.1, garageDepth),
    garageWallMaterial
  );
  garageWall.position.set(garageX, 1.55, garageZ);
  garageWall.castShadow = true;
  garageWall.receiveShadow = true;
  world.add(garageWall);
  buildingColliders.push({
    x: garageX,
    z: garageZ,
    w: garageWidth,
    d: garageDepth,
    mesh: garageWall,
    bottom: 0,
    top: 3.1
  });
  const garageDoor = new THREE.Mesh(
    new THREE.BoxGeometry(4.15, 2.45, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xe7ddc9, roughness: 0.72 })
  );
  garageDoor.position.set(garageX, 1.35, garageZ + garageDepth / 2 + 0.02);
  world.add(garageDoor);
  for (let panel = 0; panel < 4; panel++) {
    const garageRib = new THREE.Mesh(
      new THREE.BoxGeometry(4.05, 0.06, 0.035),
      new THREE.MeshStandardMaterial({ color: 0xb7ad9b, roughness: 0.65 })
    );
    garageRib.position.set(garageX, 0.48 + panel * 0.55, garageDoor.position.z + 0.085);
    world.add(garageRib);
  }
  const garageRoof = new THREE.Mesh(
    new THREE.BoxGeometry(garageWidth + 0.35, 0.2, garageDepth + 0.35),
    roofMaterial
  );
  garageRoof.position.set(garageX, 3.18, garageZ);
  garageRoof.castShadow = true;
  world.add(garageRoof);

  const loot = [];
  const lootProfiles = [
    { name: 'FLAT-SCREEN TV', reward: 420, color: 0x242b2e, size: [1.25, 0.78, 0.18] },
    { name: 'TABLE LAMP', reward: 95, color: 0xe0c88e, size: [0.34, 0.62, 0.34] },
    { name: 'JEWELRY BOX', reward: 260, color: 0x774f43, size: [0.52, 0.38, 0.42] }
  ];
  for (let itemIndex = 0; itemIndex < lootProfiles.length; itemIndex++) {
    const profile = lootProfiles[itemIndex];
    const itemGroup = new THREE.Group();
    const object = new THREE.Mesh(
      new THREE.BoxGeometry(...profile.size),
      new THREE.MeshStandardMaterial({ color: profile.color, roughness: 0.58, metalness: itemIndex === 2 ? 0.2 : 0.04 })
    );
    object.position.y = profile.size[1] / 2;
    object.castShadow = true;
    itemGroup.add(object);
    if (itemIndex === 0) {
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.08, 0.62),
        new THREE.MeshStandardMaterial({ color: 0x18272e, emissive: 0x10232b, roughness: 0.18 })
      );
      screen.position.set(0, 0.4, profile.size[2] / 2 + 0.01);
      itemGroup.add(screen);
    }
    if (itemIndex === 1) {
      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.27, 0.28, 10, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xf1dbac, roughness: 0.8, side: THREE.DoubleSide })
      );
      shade.position.y = 0.7;
      itemGroup.add(shade);
    }
    itemGroup.position.set(x + [-3.8, 3.5, 0][itemIndex], 0, z - 1.25);
    world.add(itemGroup);
    loot.push({
      mesh: itemGroup,
      name: `${profile.name} ${String(index + 1).padStart(2, '0')}`,
      reward: profile.reward,
      position: itemGroup.position.clone(),
      looted: false
    });
  }

  const home = {
    index,
    x,
    z,
    w: width,
    d: depth,
    label: `PALM COURT HOME ${String(index + 1).padStart(2, '0')}`,
    price: forSale ? 1800 : 0,
    forSale,
    playerOwned: false,
    robbed: false,
    loot,
    door
  };
  homes.push(home);
  cityBuildings.push({ ...home, kind: forSale ? 'forSaleHome' : 'home' });

  const driveway = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 9.2),
    new THREE.MeshStandardMaterial({ color: 0xa39e92, roughness: 0.9 })
  );
  driveway.rotation.x = -Math.PI / 2;
  driveway.position.set(garageX, 0.045, z + 8.8);
  world.add(driveway);
  for (const side of [-1, 1]) {
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(3.9, 0.16, 1.55),
      new THREE.MeshStandardMaterial({ color: 0x554736, roughness: 1 })
    );
    bed.position.set(x + side * 4.65, 0.1, frontZ + 4.8);
    world.add(bed);
    for (let flower = 0; flower < 11; flower++) {
      const flowerX = x + side * 4.65 + Math.sin(index * 17 + flower * 2.7) * 1.55;
      const flowerZ = frontZ + 4.8 + Math.cos(index * 7 + flower * 1.9) * 0.52;
      flowerPlacements.push({
        x: flowerX,
        z: flowerZ,
        color: (index + flower + (side > 0 ? 2 : 0)) % flowerColors.length
      });
    }
  }
  for (const side of [-1, 1]) {
    shrubPlacements.push({ x: x + side * 6.4, z: frontZ + 2.7, scale: 0.88 });
    shrubPlacements.push({ x: x + side * 10.2, z: z - 2.5, scale: 1.1 });
  }
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(27, 30),
    new THREE.MeshStandardMaterial({ color: [0x6a9850, 0x709b52, 0x648f4b, 0x78a45a][index % 4], roughness: 1 })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(x, 0.025, z);
  lawn.receiveShadow = true;
  world.add(lawn);
  for (let stone = 0; stone < 3; stone++) {
    const pathStone = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.09, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xbdb6a4, roughness: 0.96 })
    );
    pathStone.position.set(x, 0.07, frontZ + 2.9 + stone * 1.05);
    world.add(pathStone);
  }
  if (index % 2 === 0) {
    addBoundaryTree(x + (index % 4 === 0 ? -10.6 : 10.6), z - 2.8, 0.64 + (index % 3) * 0.04);
  }
  return home;
}

let homeIndex = 0;
const homeRows = [-115, -75, -35, 5, 45, 85, 125];
const homeColumns = [153, 183, 213, 243, 273];
for (const z of homeRows) {
  for (const x of homeColumns) {
    const forSale = homeIndex === 7;
    addResidentialHome(homeIndex++, x, z, forSale);
  }
}

const flowerStemGeometry = new THREE.CylinderGeometry(0.035, 0.05, 0.48, 5);
const flowerStemMaterial = new THREE.MeshStandardMaterial({ color: 0x397144, roughness: 0.9 });
const flowerStems = new THREE.InstancedMesh(flowerStemGeometry, flowerStemMaterial, flowerPlacements.length);
const flowerHeadGeometry = new THREE.SphereGeometry(0.17, 7, 5);
const flowerHeads = flowerColors.map(color => new THREE.InstancedMesh(
  flowerHeadGeometry,
  new THREE.MeshStandardMaterial({ color, roughness: 0.78 }),
  flowerPlacements.filter(flower => flower.color === flowerColors.indexOf(color)).length
));
const flowerTransform = new THREE.Object3D();
const flowerCounts = flowerColors.map(() => 0);
flowerPlacements.forEach((flower, index) => {
  flowerTransform.position.set(flower.x, 0.31, flower.z);
  flowerTransform.scale.set(1, 1, 1);
  flowerTransform.updateMatrix();
  flowerStems.setMatrixAt(index, flowerTransform.matrix);
  flowerTransform.position.y = 0.61;
  flowerTransform.scale.set(1, 0.78, 1);
  flowerTransform.updateMatrix();
  flowerHeads[flower.color].setMatrixAt(flowerCounts[flower.color]++, flowerTransform.matrix);
});
flowerStems.instanceMatrix.needsUpdate = true;
for (const flowerHead of flowerHeads) flowerHead.instanceMatrix.needsUpdate = true;
const shrubInstances = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.65, 8, 6),
  new THREE.MeshStandardMaterial({ color: 0x427b43, roughness: 0.94 }),
  shrubPlacements.length
);
const shrubTransform = new THREE.Object3D();
shrubPlacements.forEach((shrub, index) => {
  shrubTransform.position.set(shrub.x, 0.45 * shrub.scale, shrub.z);
  shrubTransform.scale.set(shrub.scale * 1.35, shrub.scale * 0.72, shrub.scale);
  shrubTransform.updateMatrix();
  shrubInstances.setMatrixAt(index, shrubTransform.matrix);
});
shrubInstances.instanceMatrix.needsUpdate = true;
world.add(flowerStems, ...flowerHeads, shrubInstances);

const parkGround = new THREE.Mesh(
  new THREE.CircleGeometry(92, 48),
  new THREE.MeshStandardMaterial({ color: 0x597a4f, roughness: 1 })
);
parkGround.rotation.x = -Math.PI / 2;
parkGround.position.set(-32, 0.035, 222);
world.add(parkGround);
const parkPond = new THREE.Mesh(
  new THREE.CircleGeometry(19, 40),
  new THREE.MeshPhysicalMaterial({ color: 0x328c9c, roughness: 0.28, metalness: 0.08, clearcoat: 0.6 })
);
parkPond.rotation.x = -Math.PI / 2;
parkPond.position.set(-25, 0.055, 226);
world.add(parkPond);
for (let i = 0; i < 13; i++) {
  const angle = i * Math.PI * 2 / 13;
  const x = -32 + Math.cos(angle) * (31 + (i % 3) * 4);
  const z = 222 + Math.sin(angle) * (31 + (i % 3) * 4);
  const path = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.08, 13),
    new THREE.MeshStandardMaterial({ color: 0xc4b88e, roughness: 1 })
  );
  path.position.set(x, 0.085, z);
  path.rotation.y = -angle;
  world.add(path);
}
for (let x = -125; x <= 85; x += 28) {
  addPalm(x, 174 + (Math.abs(x) % 4) * 3, 0.8 + (Math.abs(x) % 3) * 0.08);
  addPalm(x + 7, 275 - (Math.abs(x) % 4) * 3, 0.9);
}
for (let z = 185; z <= 285; z += 26) {
  addPalm(-133 + (z % 3) * 4, z, 0.88);
  addPalm(86 + (z % 4) * 3, z, 0.8);
}

function makeCar(color, isPlayer = false) {
  const group = new THREE.Group();
  const wheels = [];
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.22, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.12
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 8), bodyMat);
  body.position.y = 1.15;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x91b3c2, roughness: 0.12, metalness: 0.32, transparent: true, opacity: 0.38, clearcoat: 0.9
  });
  const frame = new THREE.MeshStandardMaterial({ color: 0x20272a, roughness: 0.42, metalness: 0.48 });
  for (const x of [-1.72, 1.72]) {
    for (const z of [-1.82, 1.52]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.22, 0.16), frame);
      pillar.position.set(x, 2.08, z);
      pillar.castShadow = true;
      group.add(pillar);
    }
    const sideWindow = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 0.88), glass);
    sideWindow.rotation.y = Math.PI / 2;
    sideWindow.position.set(x, 2.15, -0.15);
    group.add(sideWindow);
  }
  const roofFront = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.18, 1.12), bodyMat);
  roofFront.position.set(0, 2.77, 1.15);
  roofFront.castShadow = true;
  group.add(roofFront);
  const roofRear = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.18, 1.12), bodyMat);
  roofRear.position.set(0, 2.77, -1.45);
  roofRear.castShadow = true;
  group.add(roofRear);
  for (const x of [-1.57, 1.57]) {
    const roofRail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 1.8), bodyMat);
    roofRail.position.set(x, 2.77, -0.15);
    group.add(roofRail);
  }
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 0.95), glass);
  windshield.position.set(0, 2.15, 1.57);
  windshield.rotation.x = -0.1;
  group.add(windshield);
  const rearWindow = windshield.clone();
  rearWindow.position.z = -1.87;
  rearWindow.rotation.y = Math.PI;
  group.add(rearWindow);
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.5, metalness: 0.7 });
  for (const z of [-3.7, 3.7]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 0.25), bumperMat);
    bumper.position.set(0, 0.75, z);
    group.add(bumper);
  }
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.72 });
  for (const x of [-2.15, 2.15]) for (const z of [-2.45, 2.45]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.5, 16), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.78, z);
    wheel.userData.front = z > 0;
    wheel.castShadow = true;
    group.add(wheel);
    wheels.push(wheel);
  }
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff0b0, emissive: 0xffdf78, emissiveIntensity: 3 });
  for (const x of [-1.45, 1.45]) {
    const light = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), lightMat);
    light.position.set(x, 1.25, 4.02);
    group.add(light);
  }
  group.scale.setScalar(0.68);
  group.userData.wheels = wheels;
  group.userData.body = body;
  group.userData.originalBodyColor = bodyMat.color.clone();
  return group;
}

function createHumanoid({ shirt, pants, skin = 0x936b52, hair = 0x29221e, shoes = 0x24252a, appearance = 0 }) {
  const mesh = new THREE.Group();
  const material = (color, roughness = 0.82) => new THREE.MeshStandardMaterial({ color, roughness });
  const skinMat = material(skin, 0.9);
  const shirtMat = material(shirt);
  const pantsMat = material(pants);
  const shoeMat = material(shoes, 0.72);
  const hairMat = material(hair, 0.95);

  function part(geometry, mat, parent, position, scale) {
    const object = new THREE.Mesh(geometry, mat);
    object.position.set(...position);
    if (scale) object.scale.set(...scale);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  const torso = new THREE.Group();
  mesh.add(torso);
  part(new THREE.CapsuleGeometry(0.42, 0.82, 5, 10), shirtMat, torso, [0, 1.95, 0], [1, 1, 0.72]);
  part(new THREE.SphereGeometry(0.48, 14, 12), shirtMat, torso, [0, 2.44, 0], [1.32, 0.76, 0.75]);
  const injuryMarks = [];
  const injuryMat = new THREE.MeshBasicMaterial({ color: 0x963b49, transparent: true, opacity: 0.76, depthWrite: false });
  for (const [px, py, size] of [[-0.18, 2.25, 0.085], [0.12, 2.47, 0.07], [0.23, 2.12, 0.06]]) {
    const mark = part(new THREE.SphereGeometry(size, 8, 6), injuryMat, torso, [px, py, 0.39]);
    mark.visible = false;
    injuryMarks.push(mark);
  }
  part(new THREE.BoxGeometry(0.62, 0.12, 0.48), material(0x28272a, 0.7), torso, [0, 1.43, 0]);
  part(new THREE.BoxGeometry(0.12, 0.12, 0.5), material(0xb49b67, 0.5), torso, [0, 1.43, 0.04]);
  for (const side of [-1, 1]) {
    part(new THREE.BoxGeometry(0.2, 0.24, 0.025), shirtMat, torso, [side * 0.19, 2.18, 0.31]);
    part(new THREE.SphereGeometry(0.025, 6, 6), material(0xddd2bb, 0.5), torso, [side * 0.19, 2.27, 0.33]);
  }
  part(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 10), skinMat, torso, [0, 2.84, 0]);

  const head = new THREE.Group();
  head.position.set(0, 3.18, 0);
  mesh.add(head);
  part(new THREE.SphereGeometry(0.37, 18, 14), skinMat, head, [0, 0.08, 0], [0.86, 1.08, 0.9]);
  const hairStyle = Math.abs(appearance) % 5;
  const topScale = [
    [1.03, 0.62, 1.02],
    [0.9, 0.43, 0.88],
    [1.15, 0.38, 1.06],
    [0.82, 0.78, 0.9],
    [1.12, 0.52, 0.74]
  ][hairStyle];
  part(new THREE.SphereGeometry(0.3, 14, 10), hairMat, head, [0, 0.34, -0.04], topScale);
  part(new THREE.SphereGeometry(0.2, 12, 8), hairMat, head, [0, 0.12, -0.27], [1.65, 0.55, 0.55]);
  if (hairStyle === 1 || hairStyle === 4) {
    part(new THREE.SphereGeometry(0.19, 12, 8), hairMat, head, [0, 0.04, -0.32], [1.25, 1.1, 1.25]);
  }
  if (hairStyle === 2) {
    part(new THREE.SphereGeometry(0.13, 10, 8), hairMat, head, [0.2, 0.02, -0.39], [0.72, 1.25, 0.8]);
  }
  if (hairStyle === 3) {
    const bun = part(new THREE.SphereGeometry(0.15, 10, 8), hairMat, head, [0.02, 0.1, -0.39], [1, 0.9, 1.2]);
    bun.rotation.x = -0.2;
  }
  if (Math.abs(appearance) % 4 === 2) {
    part(new THREE.SphereGeometry(0.2, 12, 8), hairMat, head, [0, -0.17, 0.22], [1.1, 0.62, 0.68]);
  }
  for (const side of [-1, 1]) {
    part(new THREE.SphereGeometry(0.09, 10, 8), skinMat, head, [side * 0.31, 0.02, 0]);
    part(new THREE.SphereGeometry(0.045, 8, 6), material(0xf1dfc2), head, [side * 0.13, 0.13, 0.322], [1, 0.75, 0.45]);
    part(new THREE.SphereGeometry(0.022, 8, 6), material(0x282522), head, [side * 0.13, 0.13, 0.34], [1, 1, 0.5]);
    part(new THREE.BoxGeometry(0.11, 0.025, 0.035), hairMat, head, [side * 0.13, 0.2, 0.326]);
  }
  part(new THREE.ConeGeometry(0.075, 0.17, 8), skinMat, head, [0, 0.005, 0.34], [1, 1, 0.65]).rotation.x = Math.PI / 2;
  part(new THREE.BoxGeometry(0.16, 0.025, 0.035), material(0x70483b), head, [0, -0.14, 0.326]);

  const arms = [];
  const elbows = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.52, 2.53, 0);
    torso.add(shoulder);
    part(new THREE.CapsuleGeometry(0.17, 0.55, 4, 8), shirtMat, shoulder, [0, -0.37, 0]);
    const elbow = new THREE.Group();
    elbow.position.y = -0.72;
    shoulder.add(elbow);
    part(new THREE.SphereGeometry(0.16, 10, 8), shirtMat, elbow, [0, 0, 0]);
    part(new THREE.CapsuleGeometry(0.13, 0.48, 4, 8), skinMat, elbow, [0, -0.34, 0]);
    part(new THREE.SphereGeometry(0.14, 10, 8), skinMat, elbow, [0, -0.7, 0.025], [0.85, 1.1, 0.85]);
    for (let finger = -1; finger <= 1; finger++) {
      part(
        new THREE.CapsuleGeometry(0.035, 0.13, 3, 5),
        skinMat,
        elbow,
        [finger * 0.065, -0.84, 0.055]
      );
    }
    part(new THREE.CapsuleGeometry(0.04, 0.12, 3, 5), skinMat, elbow, [side * 0.11, -0.72, 0.08]);
    arms.push(shoulder);
    elbows.push(elbow);
  }

  const legs = [];
  const knees = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.2, 1.52, 0);
    mesh.add(hip);
    part(new THREE.CapsuleGeometry(0.19, 0.62, 5, 8), pantsMat, hip, [0, -0.36, 0]);
    const knee = new THREE.Group();
    knee.position.y = -0.75;
    hip.add(knee);
    part(new THREE.SphereGeometry(0.17, 10, 8), pantsMat, knee, [0, 0, 0]);
    part(new THREE.CapsuleGeometry(0.15, 0.58, 4, 8), pantsMat, knee, [0, -0.37, 0]);
    part(new THREE.BoxGeometry(0.3, 0.2, 0.48), shoeMat, knee, [0, -0.75, 0.1]);
    legs.push(hip);
    knees.push(knee);
  }

  mesh.scale.setScalar(0.5 + (Math.abs(appearance) % 6) * 0.016);
  head.scale.set(0.92 + (Math.abs(appearance) % 3) * 0.08, 0.94 + (Math.abs(appearance + 1) % 3) * 0.07, 0.94);
  return { mesh, torso, head, arms, elbows, legs, knees, injuryMarks };
}

function createCarOccupant(carMesh, seed) {
  const outfits = [
    { shirt: 0x3f8fa6, pants: 0x313947, skin: 0x9a6f53, hair: 0x272322 },
    { shirt: 0xb86a3f, pants: 0x424a55, skin: 0x79523f, hair: 0x302a25 },
    { shirt: 0x695a9c, pants: 0x3d4c61, skin: 0xc18a68, hair: 0x372a24 },
    { shirt: 0xa74d62, pants: 0x353639, skin: 0x8c6049, hair: 0x242126 },
    { shirt: 0x6f7651, pants: 0x343b3c, skin: 0xd0a17e, hair: 0x554237 },
    { shirt: 0x39725c, pants: 0x4a4540, skin: 0x704d3f, hair: 0x1d1b1b },
    { shirt: 0xb6a76c, pants: 0x364553, skin: 0xb47c5b, hair: 0x392c22 },
    { shirt: 0x526d9a, pants: 0x30313a, skin: 0x8c6550, hair: 0x191919 },
    { shirt: 0x915e75, pants: 0x3a4248, skin: 0xe0b595, hair: 0x6b5142 },
    { shirt: 0x9b7a48, pants: 0x44403b, skin: 0x90614b, hair: 0x30241f }
  ];
  const outfit = { ...outfits[seed % outfits.length] };
  outfit.shirt = new THREE.Color().setHSL((seed * 0.61803398875) % 1, 0.54, 0.43 + (seed % 3) * 0.06).getHex();
  const rig = createHumanoid({ ...outfit, appearance: seed + 100 });
  rig.mesh.scale.setScalar(0.78);
  rig.mesh.position.set(-0.72, 0.38, 0.74);
  rig.legs[0].rotation.x = -1.05;
  rig.legs[1].rotation.x = -1.05;
  rig.knees[0].rotation.x = 0.38;
  rig.knees[1].rotation.x = 0.38;
  rig.arms[0].rotation.x = -0.78;
  rig.arms[1].rotation.x = -0.78;
  rig.arms[0].rotation.z = -0.32;
  rig.arms[1].rotation.z = 0.32;
  rig.head.rotation.y = -0.08;
  carMesh.add(rig.mesh);
  return {
    mesh: rig.mesh,
    rig,
    name: `Driver ${seed + 1}`,
    heading: 0,
    speed: 0,
    health: 100,
    phase: seed * 1.8,
    hostile: false,
    attackTimer: 1,
    swingTimer: 0,
    knockback: new THREE.Vector3(),
    downTimer: 0,
    vehicleImpactCooldown: 0,
    fallDirection: 1
  };
}

const playerRig = createHumanoid({ shirt: 0xc65379, pants: 0x29354a, skin: 0x8e6049, hair: 0x252326, shoes: 0x242127 });
const player = playerRig.mesh;
player.position.set(-14, 0, 5);
world.add(player);

const firstPersonArms = new THREE.Group();
firstPersonArms.scale.setScalar(0.78);
const fpSleeve = new THREE.MeshStandardMaterial({ color: 0xc65379, roughness: 0.88 });
const fpSkin = new THREE.MeshStandardMaterial({ color: 0x8e6049, roughness: 0.92 });
const firstPersonPunchArm = new THREE.Group();
firstPersonPunchArm.position.set(0.42, -0.5, -0.88);
firstPersonArms.add(firstPersonPunchArm);
for (const side of [-1, 1]) {
  const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.48, 5, 10), fpSleeve);
  if (side === 1) {
    forearm.position.set(0, -0.19, -0.12);
    forearm.rotation.z = 0.68;
    forearm.rotation.x = -0.24;
    firstPersonPunchArm.add(forearm);
  } else {
    forearm.position.set(-0.42, -0.69, -1.02);
    forearm.rotation.z = -0.68;
    forearm.rotation.x = -0.24;
    firstPersonArms.add(forearm);
  }
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), fpSkin);
  hand.position.set(side === 1 ? -0.08 : -0.27, side === 1 ? -0.45 : -0.95, side === 1 ? -0.25 : -1.18);
  hand.scale.set(0.8, 1.05, 0.72);
  if (side === 1) firstPersonPunchArm.add(hand);
  else firstPersonArms.add(hand);
}
for (let knuckle = -1; knuckle <= 1; knuckle++) {
  const detail = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), fpSkin);
  detail.position.set(-0.15 + knuckle * 0.055, -0.43, -0.31);
  firstPersonPunchArm.add(detail);
}
firstPersonArms.visible = false;
camera.add(firstPersonArms);
scene.add(camera);

function createWeaponProp(kind) {
  const weapon = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x20262b, metalness: 0.78, roughness: 0.3 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x101419, metalness: 0.68, roughness: 0.38 });
  const gripMaterial = new THREE.MeshStandardMaterial({ color: 0x34302b, roughness: 0.82 });
  const addPart = (geometry, material, position, rotation = [0, 0, 0]) => {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(...position);
    part.rotation.set(...rotation);
    part.castShadow = true;
    weapon.add(part);
    return part;
  };
  const rifle = kind === 'carbine' || kind === 'shotgun';
  const bodyLength = kind === 'pistol' ? 0.43 : kind === 'smg' ? 0.68 : kind === 'shotgun' ? 0.82 : 0.92;
  addPart(new THREE.BoxGeometry(kind === 'pistol' ? 0.17 : 0.21, 0.18, bodyLength), metal, [0, 0.02, 0.04]);
  addPart(new THREE.CylinderGeometry(0.035, 0.04, kind === 'pistol' ? 0.28 : kind === 'shotgun' ? 0.53 : 0.46, 10),
    darkMetal, [0, 0.05, bodyLength * 0.5 + 0.16], [Math.PI / 2, 0, 0]);
  addPart(new THREE.BoxGeometry(0.13, 0.27, 0.16), gripMaterial, [0, -0.19, -0.045], [-0.2, 0, 0]);
  if (kind === 'pistol') {
    addPart(new THREE.BoxGeometry(0.18, 0.08, 0.3), darkMetal, [0, 0.13, 0.02]);
    addPart(new THREE.BoxGeometry(0.19, 0.08, 0.13), metal, [0, -0.08, 0.17]);
  } else {
    addPart(new THREE.BoxGeometry(0.1, 0.09, 0.24), darkMetal, [0, 0.14, 0.08]);
    const stockLength = kind === 'carbine' ? 0.34 : kind === 'shotgun' ? 0.28 : 0.12;
    addPart(new THREE.BoxGeometry(0.15, 0.15, stockLength), gripMaterial, [0, 0, -bodyLength * 0.5 - stockLength * 0.42]);
    if (kind === 'shotgun') {
      addPart(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 10), metal, [0, -0.1, 0.16], [Math.PI / 2, 0, 0]);
    } else {
      addPart(new THREE.BoxGeometry(0.12, 0.16, 0.18), darkMetal, [0, -0.17, 0.11]);
    }
    if (rifle) addPart(new THREE.BoxGeometry(0.035, 0.045, bodyLength * 0.72), darkMetal, [0, 0.14, 0.02]);
  }
  return weapon;
}

const heldWeapons = new Map();
for (const definition of weaponCatalog) {
  const firstPersonModel = createWeaponProp(definition.model);
  firstPersonModel.position.set(0.33, -0.76, -0.94);
  firstPersonModel.rotation.y = Math.PI;
  firstPersonModel.scale.setScalar(0.78);
  firstPersonArms.add(firstPersonModel);

  const thirdPersonModel = createWeaponProp(definition.model);
  thirdPersonModel.position.set(0, -0.78, 0.11);
  thirdPersonModel.scale.setScalar(0.62);
  playerRig.elbows[1].add(thirdPersonModel);
  heldWeapons.set(definition.name, { firstPersonModel, thirdPersonModel });
}

function updateHeldWeapons() {
  for (const [name, models] of heldWeapons) {
    const equipped = currentWeapon === name && !inCar;
    models.firstPersonModel.visible = equipped;
    models.thirdPersonModel.visible = equipped;
    models.firstPersonModel.position.set(
      THREE.MathUtils.lerp(0.33, 0.18, aimBlend),
      THREE.MathUtils.lerp(-0.76, -0.62, aimBlend),
      THREE.MathUtils.lerp(-0.94, -0.82, aimBlend) + recoilKick * 1.8
    );
    models.thirdPersonModel.position.z = 0.11 - recoilKick * 0.6;
  }
}

const car = makeCar(0xffcf3e, true);
car.position.set(-25.5, 0, -1);
car.rotation.y = Math.PI / 2;
world.add(car);

const traffic = [];
const colors = [0xe85b63, 0x48c69d, 0x5795c5, 0xe2c45c, 0xb56fc5];
for (let i = 0; i < 36; i++) {
  const axis = i % 2 === 0 ? 'x' : 'z';
  const road = (Math.floor(i / 2) % 9) - 4;
  const positive = Math.floor(i / 2) % 2 === 0;
  const mesh = makeCar(colors[i % colors.length]);
  const heading = axis === 'x'
    ? (positive ? Math.PI / 2 : -Math.PI / 2)
    : (positive ? 0 : Math.PI);
  const travelIndex = Math.floor(i / 14);
  mesh.position.set(
    axis === 'x' ? -105 + travelIndex * 42 : road * 31 + (positive ? 3 : -3),
    0,
    axis === 'z' ? -105 + travelIndex * 42 : road * 31 + (positive ? 3 : -3)
  );
  mesh.rotation.y = heading;
  world.add(mesh);
  traffic.push({
    mesh,
    axis,
    speed: 5 + (i % 5),
    cruiseSpeed: 5 + (i % 5),
    collisionTimer: 0,
    occupant: createCarOccupant(mesh, i)
  });
}

const marker = new THREE.Group();
const ring = new THREE.Mesh(
  new THREE.TorusGeometry(3.2, 0.28, 10, 32),
  new THREE.MeshBasicMaterial({ color: 0xff59be })
);
ring.rotation.x = Math.PI / 2;
ring.position.y = 0.45;
marker.add(ring);
const beam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.12, 2.2, 18, 18, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xff59be, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
);
beam.position.y = 9;
marker.add(beam);
marker.position.set(78, 0, -72);
world.add(marker);

function makeMarker(x, z, color) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.22, 8, 24),
    new THREE.MeshBasicMaterial({ color })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.38;
  group.add(ring);
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 1.6, 12, 14, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
  );
  beacon.position.y = 6;
  group.add(beacon);
  group.position.set(x, 0, z);
  world.add(group);
  return group;
}

function frontOf(kind) {
  const building = specialBuildings.get(kind);
  return new THREE.Vector3(building.x, 0, building.z + building.d / 2 - 1.7);
}

const bankMarker = makeMarker(frontOf('bank').x, frontOf('bank').z, 0xff8b53);
const gunShopMarker = makeMarker(frontOf('armory').x, frontOf('armory').z, 0x5ce1a3);
const jewelryMarker = makeMarker(frontOf('jewelry').x, frontOf('jewelry').z, 0xf3d671);
const robberyTargets = [
  { name: 'COASTLINE BANK', marker: bankMarker, color: '#ff8b53', reward: 12500, heat: 4, robbed: false },
  { name: 'GOLDLINE JEWELERS', marker: jewelryMarker, color: '#f3d671', reward: 6800, heat: 3, robbed: false }
];
const robberyTargetByKind = new Map([
  ['bank', robberyTargets.find(target => target.name === 'COASTLINE BANK')],
  ['jewelry', robberyTargets.find(target => target.name === 'GOLDLINE JEWELERS')]
]);
for (const building of specialBuildings.values()) {
  const target = robberyTargetByKind.get(building.kind);
  if (!target) continue;
  target.lootStarted = false;
  target.lootItems = [
    ...(building.registerData ? [{
      type: 'register',
      position: building.registerData.position,
      state: building.registerData,
      reward: building.kind === 'bank' ? 2500 : 500,
      hideOnLoot: true
    }] : []),
    ...(building.bankVault ? [{
      type: 'bankVault',
      position: building.bankVault.position,
      state: building.bankVault,
      reward: 10000
    }] : []),
    ...building.bankCashBundles.map(bundle => ({
      type: 'cashBundle',
      position: bundle.position,
      state: bundle,
      reward: 1200,
      hideOnLoot: true
    })),
    ...building.jewelryDisplays.flatMap(display => display.lootObjects.map(object => ({
      type: 'jewelryObject',
      position: object.position,
      state: { looted: object.looted, display, mesh: object.mesh },
      reward: object.reward,
      name: object.name,
      hideOnLoot: true
    }))),
    ...(building.jewelrySafe ? [{
      type: 'jewelrySafe',
      position: building.jewelrySafe.position,
      state: building.jewelrySafe,
      reward: 4000
    }] : [])
  ];
}
const liquorStore = specialBuildings.get('liquor');
const liquorLootItems = liquorStore.liquorBottles.map(bottle => ({
  type: 'storeBottle',
  position: bottle.position,
  state: bottle,
  name: bottle.name
}));
const storeLootItems = Array.from(specialBuildings.values()).flatMap(building =>
  building.storeItems.map(item => ({
    type: 'storeItem',
    position: item.position,
    state: item,
    name: item.name
  }))
);
const homeLootItems = homes.flatMap(home => home.loot.map(item => ({
  type: 'homeItem',
  position: item.position,
  state: item,
  home,
  name: item.name,
  reward: item.reward
})));
const jewelryStore = specialBuildings.get('jewelry');
const jewelryRobbery = robberyTargets.find(target => target.name === 'GOLDLINE JEWELERS');
const glassShards = [];
const glassShardMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xb9e8f0, roughness: 0.14, metalness: 0.05, transparent: true, opacity: 0.7,
  transmission: 0.15, side: THREE.DoubleSide
});

const pedestrians = [];
const pedestrianPants = [0x313947, 0x424a55, 0x3d4c61, 0x353639, 0x4a4540, 0x364553, 0x30313a];
const pedestrianSkins = [0x9a6f53, 0x79523f, 0xc18a68, 0x8c6049, 0xd0a17e, 0x704d3f, 0xb47c5b, 0xe0b595];
const pedestrianHair = [0x272322, 0x302a25, 0x372a24, 0x242126, 0x554237, 0x1d1b1b, 0x392c22, 0x191919];
const pedestrianFirstNames = ['Avery', 'Jordan', 'Riley', 'Morgan', 'Casey'];
const pedestrianLastNames = ['Reed', 'Santos', 'Kim', 'Hayes', 'Patel', 'Brooks'];
for (let i = 0; i < 44; i++) {
  const firstName = pedestrianFirstNames[Math.floor(i / pedestrianLastNames.length) % pedestrianFirstNames.length];
  const lastName = pedestrianLastNames[i % pedestrianLastNames.length];
  const shirtColor = new THREE.Color().setHSL((i * 0.61803398875) % 1, 0.42 + (i % 3) * 0.08, 0.39 + (i % 4) * 0.045);
  const rig = createHumanoid({
    shirt: shirtColor.getHex(),
    pants: pedestrianPants[(i * 3) % pedestrianPants.length],
    skin: pedestrianSkins[(i * 5) % pedestrianSkins.length],
    hair: pedestrianHair[(i * 3) % pedestrianHair.length],
    appearance: i + 1
  });
  const npc = rig.mesh;
  const sidewalkRoad = (Math.floor(i / 4) % 9) - 4;
  const side = i % 2 === 0 ? -1 : 1;
  const sidewalkOffset = 10.1 + (i % 3) * 0.5;
  let walkAxis;
  if (Math.floor(i / 2) % 2 === 0) {
    npc.position.set(sidewalkRoad * 31 + side * sidewalkOffset, 0, -136 + (i * 43 % 272));
    walkAxis = 'z';
  } else {
    npc.position.set(-136 + (i * 57 % 272), 0, sidewalkRoad * 31 + side * sidewalkOffset);
    walkAxis = 'x';
  }
  const walkStart = npc.position.clone();
  const walkDirection = i % 2 === 0 ? 1 : -1;
  const walkTarget = walkStart.clone();
  if (walkAxis === 'z') {
    walkTarget.z = THREE.MathUtils.clamp(walkTarget.z + walkDirection * (36 + (i % 4) * 18), -140, 140);
  } else {
    walkTarget.x = THREE.MathUtils.clamp(walkTarget.x + walkDirection * (36 + (i % 4) * 18), -140, 140);
  }
  const walkEnd = walkStart.clone();
  if (walkAxis === 'z') walkEnd.z = -walkTarget.z * 0.72;
  else walkEnd.x = -walkTarget.x * 0.72;
  world.add(npc);
  pedestrians.push({
    mesh: npc,
    rig,
    name: `${firstName} ${lastName}`,
    heading: i * 1.7,
    speed: 1.2 + (i % 4) * 0.25,
    health: 100,
    phase: i * 1.8,
    walkRoute: [walkStart, walkTarget, walkEnd],
    walkRouteIndex: 1,
    walkPause: (i % 5) * 0.8,
    walkAxis,
    hostile: false,
    attackTimer: 0.5 + (i % 4) * 0.25,
    swingTimer: 0,
    knockback: new THREE.Vector3(),
    downTimer: 0,
    vehicleImpactCooldown: 0,
    fallDirection: 1
  });
}

const neighborhoodResidentProfiles = [
  { shirt: 0x587f75, pants: 0x35433b, skin: 0xb47c5b, hair: 0x35271f },
  { shirt: 0x9b624c, pants: 0x3d4149, skin: 0x80563f, hair: 0x1b1918 },
  { shirt: 0x607a9c, pants: 0x323845, skin: 0xe0b18d, hair: 0x241e1b },
  { shirt: 0x927c4c, pants: 0x384239, skin: 0x6f4939, hair: 0x181717 },
  { shirt: 0x785f82, pants: 0x393a42, skin: 0xc18d6b, hair: 0x5a4032 },
  { shirt: 0xa66457, pants: 0x42404a, skin: 0x94644b, hair: 0x282321 },
  { shirt: 0x4c8790, pants: 0x38403e, skin: 0x79523f, hair: 0x302a25 },
  { shirt: 0x8a6e54, pants: 0x3d4c61, skin: 0xd0a17e, hair: 0x554237 }
];
for (let index = 0; index < neighborhoodResidentProfiles.length; index++) {
  const home = homes[index * 3];
  const rig = createHumanoid({ ...neighborhoodResidentProfiles[index], appearance: index + 70 });
  const resident = {
    mesh: rig.mesh,
    rig,
    name: `Neighborhood Resident ${index + 1}`,
    heading: -Math.PI / 2,
    speed: 0.85,
    health: 100,
    phase: index * 2.2,
    hostile: false,
    attackTimer: 1,
    swingTimer: 0,
    knockback: new THREE.Vector3(),
    downTimer: 0,
    vehicleImpactCooldown: 0,
    fallDirection: 1,
    homeResident: true,
    walkRoute: [
      new THREE.Vector3(home.x - 1, 0, home.door.z + 6.8),
      new THREE.Vector3(home.x + 5.2, 0, home.door.z + 7.5),
      new THREE.Vector3(home.x - 5.2, 0, home.door.z + 7.5)
    ],
    walkRouteIndex: 1,
    walkPause: index * 0.65
  };
  resident.mesh.position.set(home.x - 1, 0, home.door.z + 6.8);
  resident.mesh.rotation.y = Math.PI;
  world.add(resident.mesh);
  pedestrians.push(resident);
}

const cameroonRig = createHumanoid({ shirt: 0x4b764e, pants: 0x283642, skin: 0x704c3d, hair: 0x211c1a, shoes: 0x252326 });
const cameroon = {
  mesh: cameroonRig.mesh,
  rig: cameroonRig,
  name: 'Cameroon',
  heading: Math.PI,
  speed: 0,
  health: 100,
  phase: 0,
  hostile: false,
  attackTimer: 0.6,
  swingTimer: 0,
  knockback: new THREE.Vector3(),
  downTimer: 0,
  vehicleImpactCooldown: 0,
  fallDirection: 1
};
const armoryBuilding = specialBuildings.get('armory');
cameroon.mesh.position.set(armoryBuilding.x + 2.2, 0, armoryBuilding.z + 1.4);
cameroon.mesh.rotation.y = Math.PI;
world.add(cameroon.mesh);
pedestrians.push(cameroon);
gunShopMarker.position.set(cameroon.mesh.position.x, 0, cameroon.mesh.position.z);

const macRig = createHumanoid({
  shirt: 0x201c2b,
  pants: 0x171a20,
  skin: 0x8d624d,
  hair: 0x181519,
  shoes: 0x171719
});
mac = {
  mesh: macRig.mesh,
  rig: macRig,
  name: 'Mac',
  heading: 1.1,
  speed: 1.05,
  health: 100,
  phase: 2.4,
  hostile: false,
  attackTimer: 1,
  swingTimer: 0,
  knockback: new THREE.Vector3(),
  downTimer: 0,
  vehicleImpactCooldown: 0,
  fallDirection: 1
};
mac.mesh.position.set(-20.5, 0, 8.3);
mac.mesh.rotation.y = Math.atan2(Math.cos(mac.heading), Math.sin(mac.heading));
world.add(mac.mesh);
pedestrians.push(mac);

const bossGlasses = new THREE.Group();
const glassesFrameMaterial = new THREE.MeshStandardMaterial({
  color: 0x17151c,
  metalness: 0.62,
  roughness: 0.24
});
const glassesLensMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x514f72,
  metalness: 0.4,
  roughness: 0.16,
  clearcoat: 1
});
for (const side of [-1, 1]) {
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.17, 0.065), glassesLensMaterial);
  lens.position.set(side * 0.13, 0.13, 0.33);
  bossGlasses.add(lens);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.08), glassesFrameMaterial);
  top.position.set(side * 0.13, 0.23, 0.33);
  bossGlasses.add(top);
  const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.38), glassesFrameMaterial);
  sideBar.position.set(side * 0.29, 0.14, 0.16);
  bossGlasses.add(sideBar);
}
const glassesBridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.07), glassesFrameMaterial);
glassesBridge.position.set(0, 0.2, 0.35);
bossGlasses.add(glassesBridge);
macRig.head.add(bossGlasses);

const akBack = createWeaponProp('carbine');
akBack.scale.setScalar(0.82);
akBack.position.set(0.3, 2.24, -0.3);
akBack.rotation.set(0.22, Math.PI, -0.48);
mac.mesh.add(akBack);
const macAura = new THREE.Mesh(
  new THREE.TorusGeometry(1.05, 0.075, 10, 40),
  new THREE.MeshBasicMaterial({ color: 0xd7b04f, transparent: true, opacity: 0.82 })
);
macAura.rotation.x = Math.PI / 2;
macAura.position.y = 0.08;
mac.mesh.add(macAura);

const storeWorkerProfiles = [
  { kind: 'bank', name: 'Nina Alvarez', shirt: 0x476879, pants: 0x292f39, skin: 0xb78163, hair: 0x35271f },
  { kind: 'jewelry', name: 'Darius Cole', shirt: 0x694d78, pants: 0x30343a, skin: 0x80563f, hair: 0x1b1918 },
  { kind: 'liquor', name: 'Elena Marquez', shirt: 0x8a4439, pants: 0x35383c, skin: 0xd09a74, hair: 0x493326 },
  { kind: 'electronics', name: 'Theo Park', shirt: 0x3c7771, pants: 0x333b48, skin: 0xe0b18d, hair: 0x241e1b },
  { kind: 'grocery', name: 'Imani Brooks', shirt: 0x588349, pants: 0x37423b, skin: 0x6f4939, hair: 0x181717 },
  { kind: 'pharmacy', name: 'Sofia Bennett', shirt: 0x4b8c92, pants: 0x3b4149, skin: 0xc18d6b, hair: 0x5a4032 },
  { kind: 'pawn', name: 'Marcus Bell', shirt: 0x9a7541, pants: 0x393431, skin: 0x94644b, hair: 0x282321 }
];
for (const [index, profile] of storeWorkerProfiles.entries()) {
  const building = specialBuildings.get(profile.kind);
  const rig = createHumanoid({ ...profile, appearance: index + 31 });
  const worker = {
    mesh: rig.mesh,
    rig,
    name: profile.name,
    heading: 0,
    speed: 0,
    health: 100,
    phase: index * 1.8,
    hostile: false,
    attackTimer: 1,
    swingTimer: 0,
    knockback: new THREE.Vector3(),
    downTimer: 0,
    vehicleImpactCooldown: 0,
    fallDirection: 1,
    storeWorker: true
  };
  worker.mesh.position.set(building.x + 2.2, 0, building.z - building.d / 2 + 1.2);
  worker.mesh.rotation.y = 0;
  world.add(worker.mesh);
  pedestrians.push(worker);
}

const officeWorkerNames = [
  'Taylor Brooks', 'Jamie Nguyen', 'Cameron Ellis', 'Robin Patel',
  'Drew Bennett', 'Skyler Chen', 'Alex Morgan', 'Reese Walker'
];
let officeWorkerIndex = 0;
for (const building of officeBuildings) {
  const staffCount = officeWorkerIndex % 4 === 0 ? 2 : 1;
  for (let deskIndex = 0; deskIndex < staffCount; deskIndex++) {
    const rig = createHumanoid({
      shirt: [0x476879, 0x536e62, 0x765d77, 0x8c6f4a][officeWorkerIndex % 4],
      pants: 0x343b45,
      skin: pedestrianSkins[officeWorkerIndex % pedestrianSkins.length],
      hair: pedestrianHair[officeWorkerIndex % pedestrianHair.length],
      appearance: officeWorkerIndex + 120
    });
    const worker = {
      mesh: rig.mesh,
      rig,
      name: officeWorkerNames[officeWorkerIndex % officeWorkerNames.length],
      heading: -Math.PI / 2,
      speed: 0,
      health: 100,
      phase: officeWorkerIndex * 1.4,
      hostile: false,
      attackTimer: 1,
      swingTimer: 0,
      knockback: new THREE.Vector3(),
      downTimer: 0,
      vehicleImpactCooldown: 0,
      fallDirection: 1,
      officeWorker: true
    };
    worker.mesh.position.copy(building.officeDesks[deskIndex]);
    worker.mesh.rotation.y = Math.PI;
    world.add(worker.mesh);
    pedestrians.push(worker);
    officeWorkerIndex++;
  }
}

const commuterAgents = [];
const commuterAssignments = officeBuildings.length >= 4
  ? [officeBuildings[0], officeBuildings[0], officeBuildings[0], officeBuildings[3], officeBuildings[3], officeBuildings[3]]
  : officeBuildings.slice(0, 6);
for (let index = 0; index < commuterAssignments.length; index++) {
  const building = commuterAssignments[index];
  if (!building?.officeParking) continue;
  const curbSpace = building.officeParking.curbSpaces.find(space => !space.occupiedBy);
  const undergroundSpace = curbSpace ? null : building.officeParking.undergroundSpaces.find(space => !space.occupiedBy);
  const parkingSpace = curbSpace ?? undergroundSpace;
  if (!parkingSpace) continue;

  const roadZ = Math.round(building.officeParking.entrance.z / 31) * 31;
  const roadX = Math.round(building.x / 31) * 31;
  const startZ = THREE.MathUtils.clamp(roadZ + (index % 2 === 0 ? -62 : 62), -150, 150);
  const routeEnd = curbSpace ? curbSpace.position : building.officeParking.entrance;
  const route = [
    new THREE.Vector3(roadX, 0, startZ),
    new THREE.Vector3(roadX, 0, roadZ),
    new THREE.Vector3(routeEnd.x, 0, roadZ),
    routeEnd.clone()
  ];
  const carMesh = makeCar([0x3c7183, 0x8c6750, 0x556b57, 0x95764e, 0x53657b, 0x815b61][index], false);
  carMesh.position.copy(route[0]);
  carMesh.rotation.y = startZ < roadZ ? 0 : Math.PI;
  world.add(carMesh);
  const commuterRig = createHumanoid({
    shirt: [0x497e75, 0x7d596b, 0x546f98, 0x9a704a, 0x526e64, 0x845d4c][index],
    pants: pedestrianPants[index % pedestrianPants.length],
    skin: pedestrianSkins[index % pedestrianSkins.length],
    hair: pedestrianHair[index % pedestrianHair.length],
    appearance: index + 200
  });
  const person = {
    mesh: commuterRig.mesh,
    rig: commuterRig,
    name: `Office Commuter ${index + 1}`,
    heading: 0,
    speed: 1.5,
    health: 100,
    phase: index * 2.1,
    hostile: false,
    attackTimer: 1,
    swingTimer: 0,
    knockback: new THREE.Vector3(),
    downTimer: 0,
    vehicleImpactCooldown: 0,
    fallDirection: 1,
    commuter: true
  };
  person.mesh.visible = false;
  world.add(person.mesh);
  pedestrians.push(person);
  const agent = {
    index,
    building,
    car: carMesh,
    person,
    route,
    waypointIndex: 1,
    state: 'driving-to-work',
    parkingSpace,
    parkingType: curbSpace ? 'curb' : 'underground',
    delay: index * 1.4,
    timer: 0,
    walkRoute: [],
    walkIndex: 0
  };
  parkingSpace.occupiedBy = agent;
  commuterAgents.push(agent);
}

const contractMarker = makeMarker(mac.mesh.position.x, mac.mesh.position.z, 0xffc857);
contractMarker.visible = true;
const contractRing = contractMarker.children[0];
contractRing.scale.setScalar(0.56);
contractMarker.children[1].scale.setScalar(0.55);
contractMarker.children[1].material.opacity = 0.2;
contractMarker.position.y = 0;
contractMarker.visible = false;

const policeCars = [];
const muzzleFlash = new THREE.PointLight(0xffc16b, 0, 18);
scene.add(muzzleFlash);

const mini = document.getElementById('minimap');
const mctx = mini.getContext('2d');
const fullMapCanvas = document.getElementById('fullMap');
const fullMapContext = fullMapCanvas.getContext('2d');
const mapScreen = document.getElementById('mapScreen');
let mapOpen = false;
const injuryParticles = [];
const policeShotEffects = [];
const injuryParticleMaterial = new THREE.MeshBasicMaterial({ color: 0xa6404c, transparent: true, opacity: 0.75 });

function ejectCarOccupant(vehicle) {
  const occupant = vehicle.occupant;
  if (!occupant) return false;
  const position = occupant.mesh.getWorldPosition(new THREE.Vector3());
  const rotation = occupant.mesh.getWorldQuaternion(new THREE.Quaternion());
  vehicle.mesh.remove(occupant.mesh);
  world.add(occupant.mesh);
  occupant.mesh.position.copy(position);
  occupant.mesh.quaternion.copy(rotation);
  occupant.mesh.position.y = 0.12;
  occupant.mesh.scale.setScalar(0.54);
  occupant.heading = Math.PI / 2 - vehicle.mesh.rotation.y;
  occupant.speed = 0;
  occupant.downTimer = 3;
  occupant.fallDirection = 1;
  occupant.mesh.rotation.z = 1.25;
  occupant.knockback.set(
    Math.sin(vehicle.mesh.rotation.y) * 2.8,
    0,
    Math.cos(vehicle.mesh.rotation.y) * 2.8
  );
  pedestrians.push(occupant);
  vehicle.occupant = null;
  return true;
}

function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

function toggleCar() {
  if (!started) return;
  if (inCar) {
    const sideOffsets = [
      new THREE.Vector3(2.9, 0, 0),
      new THREE.Vector3(-2.9, 0, 0),
      new THREE.Vector3(0, 0, -3.6)
    ];
    let exitPosition = null;
    for (const localOffset of sideOffsets) {
      const offset = localOffset.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), car.rotation.y);
      const candidate = car.position.clone().add(offset);
      if (!isBlockedAt(candidate.x, candidate.z, 0.4) &&
          !isVehicleBlockedAt(candidate.x, candidate.z, 0.4)) {
        exitPosition = candidate;
        break;
      }
    }
    if (!exitPosition) {
      toast('NO ROOM TO EXIT');
      return;
    }
    inCar = false;
    carVelocity.set(0, 0, 0);
    carSpeed = 0;
    player.position.copy(exitPosition);
    player.rotation.y = car.rotation.y;
    yaw = car.rotation.y;
    player.visible = true;
    firstPersonArms.visible = false;
    document.getElementById('speedometer').style.display = 'none';
    updateStatus();
    toast('EXITED VEHICLE');
  } else {
    let nearest = null;
    let nearestDistance = 9;
    for (const trafficCar of traffic) {
      if (!trafficCar.mesh.visible) continue;
      const distance = player.position.distanceTo(trafficCar.mesh.position);
      if (distance < nearestDistance) {
        nearest = trafficCar;
        nearestDistance = distance;
      }
    }
    const personalDistance = car.visible ? player.position.distanceTo(car.position) : Infinity;
    if (personalDistance < nearestDistance) {
      nearest = null;
      nearestDistance = personalDistance;
    }
    if (nearestDistance >= 9) {
      toast('MOVE CLOSER TO A VEHICLE');
      return;
    }
    if (nearest) {
      const ejectedDriver = ejectCarOccupant(nearest);
      car.position.copy(nearest.mesh.position);
      car.rotation.copy(nearest.mesh.rotation);
      carSpeed = nearest.speed;
      carVelocity.set(Math.sin(car.rotation.y) * carSpeed, 0, Math.cos(car.rotation.y) * carSpeed);
      nearest.mesh.visible = false;
      addWanted(1);
      toast(ejectedDriver ? 'DRIVER THROWN OUT — VEHICLE STOLEN' : 'VEHICLE STOLEN');
    } else {
      if (playerCarWrecked) {
        toast('VEHICLE WRECKED — WAIT FOR A REPLACEMENT');
        return;
      }
      toast('SUNDOWNER GT');
    }
    yaw = car.rotation.y;
    inCar = true;
    player.visible = false;
    firstPersonArms.visible = false;
    document.getElementById('speedometer').style.display = 'block';
    updateStatus();
  }
}

function nearbyStoreDoor(position) {
  let closest = null;
  let closestDistance = 3.8;
  for (const door of storeDoors) {
    const distance = Math.hypot(position.x - door.x, position.z - door.z);
    if (distance < closestDistance) {
      closest = door;
      closestDistance = distance;
    }
  }
  return closest;
}

function nearbyHome(position, distanceLimit = 5.2) {
  let nearest = null;
  let nearestDistance = distanceLimit;
  for (const home of homes) {
    const distance = Math.hypot(position.x - home.door.x, position.z - home.door.z);
    if (distance < nearestDistance) {
      nearest = home;
      nearestDistance = distance;
    }
  }
  return nearest;
}

function purchaseHome(home) {
  if (!home?.forSale) return false;
  if (cash < home.price) {
    toast(`NEED $${home.price.toLocaleString()} TO BUY THIS HOME`);
    return true;
  }
  cash -= home.price;
  home.forSale = false;
  home.playerOwned = true;
  const mapBuilding = cityBuildings.find(building => building.index === home.index);
  if (mapBuilding) mapBuilding.kind = 'home';
  document.getElementById('cash').textContent = '$' + cash.toLocaleString();
  home.door.open = true;
  home.door.target = 1;
  toast(`${home.label} PURCHASED`);
  return true;
}

function toggleStoreDoor() {
  const door = nearbyStoreDoor(player.position);
  if (!door) return false;
  door.open = !door.open;
  door.target = door.open ? 1 : 0;
  toast(door.kind === 'home'
    ? (door.open ? 'HOME DOOR OPEN' : 'HOME DOOR CLOSED')
    : (door.open ? 'STORE DOOR OPEN' : 'STORE DOOR CLOSED'));
  return true;
}

function isNearCameroon(position) {
  return position.distanceTo(gunShopMarker.position) < 3.6;
}

const retailStock = {
  grocery: [
    { name: 'FRESH MEAL', description: 'Restore 20 health', price: 120, healing: 20 },
    { name: 'BOTTLED WATER', description: 'Restore 12 health', price: 65, healing: 12 }
  ],
  pharmacy: [
    { name: 'FIRST-AID KIT', description: 'Restore 50 health', price: 320, healing: 50 },
    { name: 'TRAUMA DRESSING', description: 'Restore 25 health', price: 180, healing: 25 }
  ],
  pawn: [
    { name: 'AMMO BUNDLE', description: 'Add 24 rounds to equipped weapon', price: 350, ammunition: 24 }
  ]
};

function nearbyRetailShop(position) {
  for (const door of storeDoors) {
    if (!retailStock[door.kind] || !door.open) continue;
    if (Math.hypot(position.x - door.x, position.z - door.z) < 4.2) return door.kind;
  }
  return null;
}

function isNearMac(position) {
  return mac.mesh.visible && mac.health > 0 && position.distanceTo(mac.mesh.position) < 5;
}

function offerMacContract() {
  if (activeContract) {
    if (activeContract.status === 'return') {
      cash += activeContract.reward;
      document.getElementById('cash').textContent = '$' + cash.toLocaleString();
      document.getElementById('missionTitle').textContent = 'MAC’S CONTRACT PAID';
      document.getElementById('missionText').textContent = `${activeContract.name} — $${activeContract.reward.toLocaleString()} collected`;
      toast(`MAC PAID YOU $${activeContract.reward.toLocaleString()}`);
      activeContract = null;
      contractMarker.visible = false;
      return;
    }
    toast(`TAKE OUT ${activeContract.name} — $${activeContract.reward.toLocaleString()}`);
    return;
  }
  const candidates = pedestrians.filter(person =>
    person !== mac &&
    person !== cameroon &&
    person.mesh.visible &&
    person.health > 0 &&
    !person.contractName
  );
  if (!candidates.length) {
    toast('MAC: NO TARGETS IN TOWN RIGHT NOW');
    return;
  }

  const target = candidates[Math.floor(Math.random() * candidates.length)];
  const firstNames = ['RICO', 'MARCUS', 'DANTE', 'VIC', 'LEON', 'TONY', 'JAX', 'NICO'];
  const lastNames = ['VEGA', 'MORENO', 'COSTA', 'REYES', 'MERCER', 'NAVARRO', 'SANTOS', 'BLAKE'];
  const name = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
  const reward = 900 + Math.floor(Math.random() * 7) * 150;
  target.contractName = name;
  activeContract = { target, name, reward, status: 'active' };
  contractMarker.position.copy(target.mesh.position);
  contractMarker.visible = true;
  document.getElementById('missionTitle').textContent = `MAC'S CONTRACT: ${name}`;
  document.getElementById('missionText').textContent = `Eliminate the marked target — $${reward.toLocaleString()}`;
  toast(`MAC: FIND ${name} — $${reward.toLocaleString()}`);
}

function updateMacContract() {
  if (!activeContract) {
    contractMarker.visible = false;
    return;
  }
  const { target, name, reward } = activeContract;
  if (activeContract.status === 'return') {
    contractMarker.position.copy(mac.mesh.position);
    contractMarker.visible = true;
    contractRing.rotation.z += 0.025;
    return;
  }
  contractMarker.position.copy(target.mesh.position);
  contractMarker.visible = target.mesh.visible && target.health > 0;
  contractRing.rotation.z += 0.025;
  if (target.mesh.visible && target.health > 0) return;

  activeContract.status = 'return';
  document.getElementById('missionTitle').textContent = 'RETURN TO MAC';
  document.getElementById('missionText').textContent = `${name} eliminated — collect $${reward.toLocaleString()} from Mac`;
  toast(`TARGET DOWN — RETURN TO MAC FOR $${reward.toLocaleString()}`);
}

function setGunShopOpen(open, kind = 'armory') {
  if (open && inventoryOpen) setInventoryOpen(false);
  gunShopOpen = open;
  if (open) shopKind = kind;
  const panel = document.getElementById('gunShopPanel');
  panel.classList.toggle('open', open);
  panel.setAttribute('aria-hidden', String(!open));
  if (open) {
    document.exitPointerLock?.();
    const shopNames = {
      armory: ['HARBOR ARMS', 'Cameroon’s Gun Shop', 'Choose a weapon to buy or equip. Press E or Escape to close.'],
      grocery: ['MANGROVE MARKET', 'Neighborhood Grocer', 'Pick up food and water to restore health.'],
      pharmacy: ['BAYFRONT PHARMACY', 'First Aid & Supplies', 'Choose medical supplies to restore health.'],
      pawn: ['SECOND CHANCE PAWN', 'Pawn & Ammunition', 'Buy an ammunition bundle for your equipped weapon.']
    };
    const [eyebrow, title, hint] = shopNames[kind];
    panel.querySelector('.eyebrow').textContent = eyebrow;
    document.getElementById('gunShopTitle').textContent = title;
    panel.querySelector('.gunShopHint').textContent = hint;
    renderGunShop();
  }
}

document.getElementById('closeGunShop').addEventListener('click', () => setGunShopOpen(false));

function setInventoryOpen(open) {
  if (open && gunShopOpen) setGunShopOpen(false);
  inventoryOpen = open;
  const panel = document.getElementById('inventoryPanel');
  panel.classList.toggle('open', open);
  panel.setAttribute('aria-hidden', String(!open));
  if (open) {
    document.exitPointerLock?.();
    renderInventory();
  }
}

document.getElementById('closeInventory').addEventListener('click', () => setInventoryOpen(false));
document.getElementById('inventoryToggle').addEventListener('click', () => setInventoryOpen(!inventoryOpen));

function renderInventory() {
  const list = document.getElementById('inventoryList');
  list.replaceChildren();
  const fists = document.createElement('div');
  fists.className = 'gunOption';
  const fistsInfo = document.createElement('div');
  const fistsTitle = document.createElement('h3');
  fistsTitle.textContent = 'FISTS';
  const fistsDescription = document.createElement('p');
  fistsDescription.textContent = 'Unarmed';
  fistsInfo.append(fistsTitle, fistsDescription);
  const fistsButton = document.createElement('button');
  fistsButton.textContent = currentWeapon ? 'EQUIP' : 'EQUIPPED';
  fistsButton.disabled = !currentWeapon;
  fistsButton.addEventListener('click', () => equipInventoryWeapon(null));
  fists.append(fistsInfo, fistsButton);
  list.append(fists);
  for (const weapon of weaponCatalog.filter(item => ownedWeapons.has(item.name))) {
    const option = document.createElement('div');
    option.className = 'gunOption';
    const info = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = weapon.name;
    const ammunition = weaponAmmo.get(weapon.name) ?? { ammo: 0, reserveAmmo: 0 };
    const description = document.createElement('p');
    description.textContent = `${ammunition.ammo}/${ammunition.reserveAmmo} ammo`;
    info.append(title, description);
    const button = document.createElement('button');
    const equipped = currentWeapon === weapon.name;
    button.textContent = equipped ? 'EQUIPPED' : 'EQUIP';
    button.disabled = equipped;
    button.addEventListener('click', () => equipInventoryWeapon(weapon.name));
    option.append(info, button);
    list.append(option);
  }
}

function equipInventoryWeapon(name) {
  if (currentWeapon && ownedWeapons.has(currentWeapon)) {
    weaponAmmo.set(currentWeapon, { ammo, reserveAmmo });
  }
  currentWeapon = name;
  if (name) {
    const ammunition = weaponAmmo.get(name);
    ammo = ammunition.ammo;
    reserveAmmo = ammunition.reserveAmmo;
  } else {
    ammo = 0;
    reserveAmmo = 0;
    aiming = false;
    aimBlend = 0;
  }
  updateHeldWeapons();
  updateAimCrosshair();
  updateStatus();
  renderInventory();
  toast(name ? `${name} EQUIPPED` : 'FISTS EQUIPPED');
}

function renderGunShop() {
  const list = document.getElementById('gunList');
  list.replaceChildren();
  if (shopKind !== 'armory') {
    for (const product of retailStock[shopKind]) {
      const option = document.createElement('div');
      option.className = 'gunOption';
      const info = document.createElement('div');
      const title = document.createElement('h3');
      title.textContent = product.name;
      const description = document.createElement('p');
      description.textContent = product.description;
      info.append(title, description);
      const button = document.createElement('button');
      button.textContent = `BUY $${product.price.toLocaleString()}`;
      button.addEventListener('click', () => purchaseRetailItem(product));
      option.append(info, button);
      list.append(option);
    }
    document.getElementById('gunShopCash').textContent = '$' + cash.toLocaleString();
    return;
  }
  for (const weapon of weaponCatalog) {
    const option = document.createElement('div');
    option.className = 'gunOption';
    const info = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = weapon.name;
    const description = document.createElement('p');
    description.textContent = weapon.description;
    info.append(title, description);
    const button = document.createElement('button');
    const owned = ownedWeapons.has(weapon.name);
    const equipped = currentWeapon === weapon.name;
    button.textContent = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY $${weapon.price.toLocaleString()}`;
    button.disabled = equipped;
    button.addEventListener('click', () => purchaseOrEquipWeapon(weapon));
    option.append(info, button);
    list.append(option);
  }
  document.getElementById('gunShopCash').textContent = '$' + cash.toLocaleString();
}

function purchaseRetailItem(product) {
  if (cash < product.price) {
    toast(`NEED $${product.price.toLocaleString()}`);
    return;
  }
  if (product.healing && health >= 100) {
    toast('HEALTH IS ALREADY FULL');
    return;
  }
  if (product.ammunition && !currentWeapon) {
    toast('EQUIP A WEAPON BEFORE BUYING AMMO');
    return;
  }
  cash -= product.price;
  if (product.healing) {
    health = Math.min(100, health + product.healing);
    updateStatus();
  }
  if (product.ammunition && currentWeapon) {
    reserveAmmo += product.ammunition;
    weaponAmmo.set(currentWeapon, { ammo, reserveAmmo });
    updateStatus();
  }
  document.getElementById('cash').textContent = '$' + cash.toLocaleString();
  document.getElementById('gunShopCash').textContent = '$' + cash.toLocaleString();
  toast(`${product.name} PURCHASED`);
}

function purchaseOrEquipWeapon(weapon) {
  if (!ownedWeapons.has(weapon.name)) {
    if (cash < weapon.price) {
      toast(`NEED $${weapon.price.toLocaleString()}`);
      return;
    }
    cash -= weapon.price;
    ownedWeapons.add(weapon.name);
    weaponAmmo.set(weapon.name, { ammo: weapon.magazine, reserveAmmo: weapon.reserve });
    document.getElementById('cash').textContent = '$' + cash.toLocaleString();
    toast(`${weapon.name} PURCHASED`);
  } else {
    toast(`${weapon.name} EQUIPPED`);
  }
  if (currentWeapon && ownedWeapons.has(currentWeapon)) {
    weaponAmmo.set(currentWeapon, { ammo, reserveAmmo });
  }
  currentWeapon = weapon.name;
  const ammunition = weaponAmmo.get(weapon.name);
  ammo = ammunition.ammo;
  reserveAmmo = ammunition.reserveAmmo;
  updateHeldWeapons();
  updateAimCrosshair();
  updateStatus();
  renderGunShop();
}

function performEAction() {
  if (inventoryOpen) {
    setInventoryOpen(false);
    return;
  }
  if (gunShopOpen) {
    setGunShopOpen(false);
    return;
  }
  if (!inCar && isNearMac(player.position)) {
    offerMacContract();
    return;
  }
  if (!inCar && isNearCameroon(player.position)) {
    setGunShopOpen(true);
    return;
  }
  if (!inCar) {
    const home = nearbyHome(player.position);
    if (home?.forSale) {
      purchaseHome(home);
      return;
    }
  }
  const retailShop = !inCar && nearbyRetailShop(player.position);
  if (retailShop) {
    setGunShopOpen(true, retailShop);
    return;
  }
  if (!inCar && toggleStoreDoor()) return;
  if (openLootTarget()) return;
  toggleCar();
}

function canWitnessCrime(observerPosition, observerHeading, crimePosition, maxDistance) {
  const observerEye = observerPosition.clone();
  observerEye.y += 1.45;
  const crimePoint = crimePosition.clone();
  crimePoint.y += 1.1;
  const toCrime = crimePoint.clone().sub(observerEye);
  const distance = toCrime.length();
  if (distance > maxDistance || distance < 0.01) return false;

  const forward = new THREE.Vector3(Math.sin(observerHeading), 0, Math.cos(observerHeading));
  const direction = toCrime.clone().setY(0).normalize();
  if (forward.dot(direction) < -0.15) return false;

  cameraRaycaster.set(observerEye, toCrime.normalize());
  cameraRaycaster.far = distance;
  return cameraRaycaster.intersectObjects(buildingColliders.map(building => building.mesh), false).length === 0;
}

function updatePoliceAwareness(actor) {
  if (wanted <= 0) {
    policeHasVisual = false;
    return;
  }
  policeHasVisual = policeCars.some(police =>
    police.active && police.mesh.visible &&
    canWitnessCrime(police.mesh.position, police.mesh.rotation.y, actor, 82)
  ) || pedestrians.some(officer =>
    officer.isPolice && officer.hostile && officer.mesh.visible && officer.health > 0 &&
    canWitnessCrime(officer.mesh.position, officer.mesh.rotation.y, actor, 42)
  );
  if (policeHasVisual) policeLastKnownPosition.copy(actor);
}

function crimeWasWitnessed(crimePosition) {
  for (const person of pedestrians) {
    if (!person.mesh.visible || person.health <= 0 || person.downTimer > 0) continue;
    if (canWitnessCrime(person.mesh.position, person.mesh.rotation.y, crimePosition, person.storeWorker ? 38 : 30)) {
      return true;
    }
  }
  for (const police of policeCars) {
    if (!police.active || !police.mesh.visible) continue;
    if (canWitnessCrime(police.mesh.position, police.mesh.rotation.y, crimePosition, 48)) return true;
  }
  return false;
}

function addWanted(amount, crimePosition = inCar ? car.position : player.position) {
  if (!crimeWasWitnessed(crimePosition)) return false;
  wanted = Math.min(5, wanted + Math.max(1, Math.round(amount)));
  policeLastKnownPosition.copy(crimePosition);
  policeHasVisual = false;
  updateStatus();
  if (wanted >= 1) spawnPolice();
  return true;
}

function updateStatus() {
  document.getElementById('healthBar').style.width = `${health}%`;
  document.getElementById('weaponName').textContent = currentWeapon ? currentWeapon : 'FISTS';
  document.getElementById('ammo').textContent = currentWeapon ? `${ammo}/${reserveAmmo}` : '--';
  const vehicleCondition = document.getElementById('vehicleCondition');
  vehicleCondition.style.display = inCar ? 'block' : 'none';
  document.getElementById('vehicleHealthBar').style.width = `${playerCarHealth}%`;
  document.getElementById('vehicleHealthValue').textContent = `${Math.ceil(playerCarHealth)}%`;
  const filled = '★'.repeat(wanted);
  const empty = '☆'.repeat(5 - wanted);
  document.getElementById('wanted').textContent = filled + empty;
}

function updateAimCrosshair() {
  const crosshair = document.getElementById('crosshair');
  const aimingWeapon = weaponCatalog.find(weapon => weapon.name === currentWeapon);
  crosshair.classList.toggle('show', !!aimingWeapon && !inCar);
  crosshair.classList.toggle('aiming', aimBlend > 0.85);
  const spread = aimingWeapon
    ? aimingWeapon.aim.hipSpread + (aimingWeapon.aim.aimedSpread - aimingWeapon.aim.hipSpread) * aimBlend
    : 0;
  crosshair.style.setProperty('--spread-size', `${Math.round(8 + spread * 500)}px`);
}

function stealNearestVehicle() {
  toggleCar();
}

function smashJewelryDisplay(displayTarget = null) {
  if (inCar || jewelryRobbery.robbed) return false;
  const display = displayTarget ?? jewelryStore.jewelryDisplays.find(item =>
    !item.broken && player.position.distanceTo(item.position) < 3.2
  );
  if (!display) return false;
  display.broken = true;
  display.mesh.visible = false;
  display.gems.material.emissiveIntensity = 0.8;
  display.gems.scale.setScalar(1.35);
  for (let i = 0; i < 7; i++) {
    const shard = new THREE.Mesh(new THREE.TetrahedronGeometry(0.13 + Math.random() * 0.1), glassShardMaterial);
    shard.position.set(
      display.position.x + (Math.random() - 0.5) * 1.3,
      0.75 + Math.random() * 0.65,
      display.position.z + (Math.random() - 0.5) * 0.65
    );
    world.add(shard);
    glassShards.push({
      mesh: shard,
      velocity: new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3),
      life: 0.75
    });
  }
  beginStoreRobbery(jewelryRobbery);
  toast('DISPLAY GLASS SMASHED — TAKE THE ITEMS INSIDE');
  return true;
}

function beginStoreRobbery(target) {
  if (target.lootStarted) return;
  target.lootStarted = true;
  target.marker.visible = false;
  target.name = displayName(target.name, 'STORE');
  document.getElementById('missionTitle').textContent = `${target.name} ROBBERY`;
  document.getElementById('missionText').textContent = 'Collect the valuables, then escape the police';
  addWanted(target.heat);
}

function finishLootItem(target, item, message) {
  if (item.state.looted) return;
  item.state.looted = true;
  if (item.hideOnLoot && item.state.mesh) item.state.mesh.visible = false;
  beginStoreRobbery(target);
  cash += item.reward;
  document.getElementById('cash').textContent = '$' + cash.toLocaleString();
  target.name = displayName(target.name, 'STORE');
  document.getElementById('missionTitle').textContent = `${target.name} ROBBERY`;
  document.getElementById('missionText').textContent = `$${cash.toLocaleString()} cash · Escape the police`;
  toast(`$${item.reward.toLocaleString()} — ${message}`);
  if (target.lootItems.every(loot => loot.state.looted || loot.state.opened)) {
    target.robbed = true;
    target.marker.visible = false;
    if (target === robberyTargets[0]) bankRobbed = true;
    toast(`${displayName(target.name, 'STORE')} CLEANED OUT`);
  }
}

function nearbyLootInteraction(position, distanceLimit = 3.2) {
  let closest = null;
  let closestDistance = distanceLimit;
  for (const target of robberyTargets) {
    if (target.robbed || !target.lootItems) continue;
    for (const item of target.lootItems) {
      if (item.state.looted || item.state.opened) continue;
      const distance = position.distanceTo(item.position);
      if (distance < closestDistance) {
        closest = { target, item };
        closestDistance = distance;
      }
    }
  }
  for (const item of [...liquorLootItems, ...storeLootItems]) {
    if (item.state.looted) continue;
    const distance = position.distanceTo(item.position);
    if (distance < closestDistance) {
      closest = { target: null, item };
      closestDistance = distance;
    }
  }
  for (const item of homeLootItems) {
    if (item.state.looted || item.home.playerOwned || item.home.forSale || !item.home.door.open) continue;
    const distance = position.distanceTo(item.position);
    if (distance < closestDistance) {
      closest = { target: null, item };
      closestDistance = distance;
    }
  }
  for (const item of buildingLootItems) {
    if (item.state.looted || !item.door.open) continue;
    const distance = position.distanceTo(item.position);
    if (distance < closestDistance) {
      closest = { target: null, item };
      closestDistance = distance;
    }
  }
  return closest;
}

function openLootTarget() {
  if (!started || inCar) return false;
  const loot = nearbyLootInteraction(player.position);
  if (!loot) return false;
  const { target, item } = loot;
  const itemName = displayName(item.name, 'VALUABLE');
  if (item.type === 'storeBottle' || item.type === 'storeItem') {
    item.state.looted = true;
    item.state.mesh.visible = false;
    const carried = item.type === 'storeBottle' ? ++stolenWineBottles : ++stolenStoreItems;
    addWanted(1);
    toast(`${itemName} TAKEN · ${carried} CARRIED`);
    return true;
  }
  if (item.type === 'homeItem') {
    if (item.home.playerOwned) {
      toast('THIS IS YOUR HOME');
      return true;
    }
    item.state.looted = true;
    item.state.mesh.visible = false;
    cash += item.reward;
    document.getElementById('cash').textContent = '$' + cash.toLocaleString();
    item.home.robbed = item.home.loot.every(lootItem => lootItem.looted);
    addWanted(1, player.position);
    toast(`${itemName} TAKEN · $${item.reward}`);
    return true;
  }
  if (item.type === 'buildingItem') {
    item.state.looted = true;
    item.state.mesh.visible = false;
    cash += item.state.reward;
    document.getElementById('cash').textContent = '$' + cash.toLocaleString();
    addWanted(1, player.position);
    toast(`${itemName} TAKEN · $${item.state.reward}`);
    return true;
  }
  if (item.type === 'jewelryObject') {
    if (!item.state.display.broken) return smashJewelryDisplay(item.state.display);
    finishLootItem(target, item, `${itemName} TAKEN`);
    return true;
  }
  if (item.type === 'cashBundle') {
    finishLootItem(target, item, `${itemName} TAKEN`);
    return true;
  }
  if (item.type === 'register') {
    finishLootItem(target, item, 'CASH REGISTER EMPTIED');
    return true;
  }
  if (item.type === 'jewelrySafe') {
    if (item.state.opening) {
      toast('SAFE IS ALREADY BEING OPENED');
    } else {
      item.state.opening = true;
      beginStoreRobbery(target);
      toast('OPENING SAFE...');
    }
    return true;
  }
  if (item.type === 'bankVault') {
    if (item.state.opening) {
      toast('VAULT IS ALREADY BEING OPENED');
    } else {
      item.state.opening = true;
      beginStoreRobbery(target);
      toast('OPENING VAULT...');
    }
    return true;
  }
  return false;
}

function interact() {
  if (inCar) {
    toggleCar();
    return;
  }
  if (isNearCameroon(player.position)) {
    setGunShopOpen(true);
    return;
  }
  if (isNearMac(player.position)) {
    offerMacContract();
    return;
  }
  const home = nearbyHome(player.position);
  if (home?.forSale) {
    purchaseHome(home);
    return;
  }
  const retailShop = nearbyRetailShop(player.position);
  if (retailShop) {
    setGunShopOpen(true, retailShop);
    return;
  }
  if (toggleStoreDoor()) return;
  if (openLootTarget()) return;
  toast('MOVE CLOSER TO A STORE DOOR OR LOOT');
}

function updateActionPrompt() {
  const prompt = document.getElementById('actionPrompt');
  if (mapOpen || gunShopOpen || inventoryOpen) {
    prompt.classList.remove('show');
    return;
  }
  if (!started) {
    prompt.classList.remove('show');
    return;
  }
  if (inCar) {
    prompt.textContent = 'E  EXIT VEHICLE';
    prompt.classList.add('show');
    return;
  }
  if (isNearCameroon(player.position)) {
    prompt.textContent = 'E  BROWSE CAMEROON’S GUNS';
    prompt.classList.add('show');
    return;
  }
  if (isNearMac(player.position)) {
    prompt.textContent = activeContract?.status === 'return'
      ? 'E  REDEEM CONTRACT WITH MAC'
      : activeContract
        ? `MAC  CONTRACT ACTIVE: ${activeContract.name}`
        : 'E  GET A CONTRACT FROM MAC';
    prompt.classList.add('show');
    return;
  }
  const home = nearbyHome(player.position);
  if (home?.forSale) {
    prompt.textContent = `E  BUY HOME $${home.price.toLocaleString()}`;
    prompt.classList.add('show');
    return;
  }
  const retailShop = nearbyRetailShop(player.position);
  if (retailShop) {
    const shopName = {
      grocery: 'MANGROVE MARKET',
      pharmacy: 'BAYFRONT PHARMACY',
      pawn: 'SECOND CHANCE PAWN'
    }[retailShop] ?? 'LOCAL STORE';
    prompt.textContent = `E  BROWSE ${shopName}`;
    prompt.classList.add('show');
    return;
  }
  const door = nearbyStoreDoor(player.position);
  if (door) {
    prompt.textContent = door.kind === 'home'
      ? `E  ${door.open ? 'CLOSE HOME DOOR' : 'OPEN HOME DOOR'}`
      : door.kind === 'building'
        ? `E  ${door.open ? `CLOSE ${displayName(door.label, 'BUILDING')} DOOR` : `ENTER ${displayName(door.label, 'BUILDING')}`}`
        : `E  ${door.open ? (retailStock[door.kind] ? 'ENTER STORE' : 'CLOSE STORE DOOR') : 'OPEN STORE DOOR'}`;
    prompt.classList.add('show');
    return;
  }
  const loot = nearbyLootInteraction(player.position, 4);
  if (loot) {
    const { item } = loot;
    if (item.type === 'storeBottle' || item.type === 'storeItem') prompt.textContent = `E  TAKE ${displayName(item.name)}`;
    else if (item.type === 'homeItem' || item.type === 'buildingItem') prompt.textContent = `E  TAKE ${displayName(item.name)}`;
    else if (item.type === 'register') prompt.textContent = 'E  EMPTY CASH REGISTER';
    else if (item.type === 'cashBundle') prompt.textContent = `E  TAKE ${displayName(item.name)}`;
    else if (item.type === 'bankVault') prompt.textContent = item.state.opening ? 'VAULT  OPENING...' : 'E  OPEN THE VAULT';
    else if (item.type === 'jewelrySafe') prompt.textContent = item.state.opening ? 'SAFE  OPENING...' : 'E  OPEN THE SAFE';
    else if (item.type === 'jewelryObject') {
      const itemName = displayName(item.name, 'VALUABLE');
      prompt.textContent = item.state.display.broken ? `E  TAKE ${itemName}` : `E  BREAK GLASS FOR ${itemName}`;
    }
    prompt.classList.add('show');
    return;
  }
  const target = robberyTargets.find(item => !item.robbed && player.position.distanceTo(item.marker.position) < 7);
  if (target) {
    prompt.textContent = `E  OPEN ${displayName(target.name, 'STORE')} DOOR`;
    prompt.classList.add('show');
    return;
  }
  const nearbyVehicle = traffic.some(item => item.mesh.visible && player.position.distanceTo(item.mesh.position) < 9)
    || (car.visible && player.position.distanceTo(car.position) < 9);
  if (nearbyVehicle) {
    prompt.textContent = 'E  ENTER VEHICLE';
    prompt.classList.add('show');
    return;
  }
  prompt.classList.remove('show');
}

function reload() {
  const magazineSize = weaponCatalog.find(weapon => weapon.name === currentWeapon)?.magazine;
  if (!magazineSize || reloading || ammo >= magazineSize || reserveAmmo <= 0) return;
  reloading = true;
  toast('RELOADING...');
  setTimeout(() => {
    const needed = magazineSize - ammo;
    const loaded = Math.min(needed, reserveAmmo);
    ammo += loaded;
    reserveAmmo -= loaded;
    weaponAmmo.set(currentWeapon, { ammo, reserveAmmo });
    reloading = false;
    updateStatus();
  }, 1100);
}

function damagePlayer(amount, source, knockback = 5.5) {
  if (playerHitCooldown > 0) return;
  playerHitCooldown = 0.65;
  playerStaggerTimer = 0.5;
  health = Math.max(0, health - amount);
  damageFlash = 0.65;
  document.getElementById('damageFlash').style.opacity = '1';
  updateStatus();
  const away = player.position.clone().sub(source);
  away.y = 0;
  if (away.lengthSq() > 0) playerMomentum.addScaledVector(away.normalize(), knockback);
  toast('YOU WERE HIT');
}

function injurePedestrian(pedestrian, damage, attackedByPlayer = false) {
  pedestrian.health -= damage;
  if (attackedByPlayer) {
    pedestrian.hostile = true;
    pedestrian.anger = Math.min(1, (pedestrian.anger ?? 0) + damage / 100);
  }
  const marks = pedestrian.rig.injuryMarks;
  if (marks?.length) {
    marks[Math.min(pedestrian.injuryCount ?? 0, marks.length - 1)].visible = true;
    pedestrian.injuryCount = (pedestrian.injuryCount ?? 0) + 1;
  }
  const origin = pedestrian.mesh.localToWorld(new THREE.Vector3(0, 2.25, 0.3));
  for (let i = 0; i < 4; i++) {
    const mote = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), injuryParticleMaterial);
    mote.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.45, 0));
    world.add(mote);
    injuryParticles.push({
      mesh: mote,
      velocity: new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.5 + Math.random() * 1.1, (Math.random() - 0.5) * 1.5),
      life: 0.4 + Math.random() * 0.25
    });
  }
  return pedestrian.health;
}

function addVehicleExplosion(position) {
  const effect = new THREE.Group();
  const flameMaterial = new THREE.MeshBasicMaterial({
    color: 0xff762e,
    transparent: true,
    opacity: 0.88,
    depthWrite: false
  });
  const innerFlameMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd26a,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  });
  const smokeMaterial = new THREE.MeshStandardMaterial({
    color: 0x34363a,
    transparent: true,
    opacity: 0.62,
    roughness: 1,
    depthWrite: false
  });
  const flames = [];
  for (const [x, z, scale] of [[0, 0, 1.4], [1.15, 0.2, 0.82], [-1.1, -0.5, 0.76]]) {
    const flame = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), flames.length ? flameMaterial : innerFlameMaterial);
    flame.position.set(x, 0.9, z);
    flame.scale.set(scale, scale * 1.35, scale);
    effect.add(flame);
    flames.push(flame);
  }
  const smoke = [];
  for (let i = 0; i < 4; i++) {
    const cloud = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 7), smokeMaterial);
    cloud.position.set((i - 1.5) * 0.5, 2.4 + i * 0.35, (i % 2 ? 0.6 : -0.6));
    cloud.scale.setScalar(0.7 + i * 0.12);
    effect.add(cloud);
    smoke.push(cloud);
  }
  const light = new THREE.PointLight(0xff7138, 24, 24, 1.8);
  light.position.set(0, 2.1, 0);
  effect.add(light);
  effect.position.copy(position);
  world.add(effect);
  vehicleEffects.push({ group: effect, flames, smoke, light, life: 0, duration: 7 });
}

function damagePlayerCar(amount) {
  if (playerCarWrecked || amount <= 0) return;
  playerCarHealth = Math.max(0, playerCarHealth - amount);
  const damageRatio = 1 - playerCarHealth / 100;
  car.userData.body.material.color.copy(car.userData.originalBodyColor).lerp(new THREE.Color(0x28272a), damageRatio * 0.72);
  car.userData.body.material.roughness = 0.22 + damageRatio * 0.55;
  updateStatus();
  if (playerCarHealth <= 0) wreckPlayerCar();
}

function wreckPlayerCar() {
  if (playerCarWrecked) return;
  playerCarWrecked = true;
  playerCarWreckTimer = 7;
  const explosionPosition = car.position.clone();
  carSpeed = 0;
  carVelocity.set(0, 0, 0);
  car.visible = false;
  addVehicleExplosion(explosionPosition);
  if (inCar) {
    inCar = false;
    player.position.copy(explosionPosition).add(new THREE.Vector3(3.2, 0, 0));
    player.rotation.y = car.rotation.y;
    yaw = car.rotation.y;
    player.visible = true;
    document.getElementById('speedometer').style.display = 'none';
  }
  for (const pedestrian of pedestrians) {
    if (!pedestrian.mesh.visible) continue;
    const distance = pedestrian.mesh.position.distanceTo(explosionPosition);
    if (distance > 5.5) continue;
    const direction = pedestrian.mesh.position.clone().sub(explosionPosition);
    direction.y = 0;
    if (direction.lengthSq() > 0) pedestrian.knockback.addScaledVector(direction.normalize(), 5);
    injurePedestrian(pedestrian, 22, true);
    pedestrian.downTimer = Math.max(pedestrian.downTimer, 1.1);
    pedestrian.fallDirection = 1;
    if (pedestrian.health <= 0) pedestrian.mesh.visible = false;
  }
  updateStatus();
  toast('VEHICLE WRECKED — REPLACEMENT ARRIVING');
}

function updateVehicleEffects(dt) {
  for (let i = vehicleEffects.length - 1; i >= 0; i--) {
    const effect = vehicleEffects[i];
    effect.life += dt;
    const fade = Math.max(0, 1 - effect.life / effect.duration);
    effect.light.intensity = effect.life < 1 ? 24 * (1 - effect.life * 0.65) : fade * 4;
    effect.light.distance = 24 * fade;
    for (let flameIndex = 0; flameIndex < effect.flames.length; flameIndex++) {
      const flame = effect.flames[flameIndex];
      const pulse = 0.84 + Math.sin(effect.life * 15 + flameIndex * 1.8) * 0.16;
      const strength = effect.life < 2.2 ? pulse * Math.max(0.12, 1 - effect.life / 2.5) : 0;
      flame.visible = strength > 0.03;
      flame.scale.set(1.4 * strength, 1.9 * strength, 1.4 * strength);
    }
    for (let cloudIndex = 0; cloudIndex < effect.smoke.length; cloudIndex++) {
      const cloud = effect.smoke[cloudIndex];
      cloud.position.y += dt * (0.25 + cloudIndex * 0.04);
      cloud.material.opacity = 0.62 * fade;
      cloud.scale.addScalar(dt * 0.045);
    }
    if (effect.life < effect.duration) continue;
    world.remove(effect.group);
    effect.group.traverse(object => {
      object.geometry?.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
        else object.material.dispose();
      }
    });
    vehicleEffects.splice(i, 1);
  }
}

function fireWeapon() {
  if (!started || !currentWeapon) {
    toast('BUY A WEAPON');
    return;
  }
  if (ammo <= 0) {
    toast('EMPTY — PRESS R');
    return;
  }
  ammo--;
  weaponAmmo.set(currentWeapon, { ammo, reserveAmmo });
  updateStatus();
  muzzleFlash.intensity = 8;
  muzzleFlash.position.copy(camera.position);
  setTimeout(() => { muzzleFlash.intensity = 0; }, 45);

  const raycaster = new THREE.Raycaster();
  const targets = [...pedestrians.map(p => p.mesh), ...policeCars.filter(p => p.active).map(p => p.mesh)];
  const definition = weaponCatalog.find(weapon => weapon.name === currentWeapon);
  const spreadAngle = definition.aim.hipSpread +
    (definition.aim.aimedSpread - definition.aim.hipSpread) * aimBlend;
  const spreadNdc = Math.tan(spreadAngle) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const pelletCount = currentWeapon === 'PUMP SHOTGUN' ? 5 : 1;
  const pelletDamage = 100 / pelletCount;
  const damageByPedestrian = new Map();
  let hitPolice = false;
  for (let pellet = 0; pellet < pelletCount; pellet++) {
    const radius = Math.sqrt(Math.random()) * spreadNdc;
    const angle = Math.random() * Math.PI * 2;
    const sample = new THREE.Vector2(
      Math.cos(angle) * radius * camera.aspect,
      Math.sin(angle) * radius
    );
    raycaster.setFromCamera(sample, camera);
    const hits = raycaster.intersectObjects(targets, true);
    if (!hits.length || hits[0].distance >= 90) continue;
    let hitMesh = hits[0].object;
    while (hitMesh.parent && !targets.includes(hitMesh)) hitMesh = hitMesh.parent;
    const pedestrian = pedestrians.find(person => person.mesh === hitMesh);
    if (pedestrian) {
      damageByPedestrian.set(pedestrian, (damageByPedestrian.get(pedestrian) ?? 0) + pelletDamage);
    } else if (policeCars.some(police => police.active && police.mesh === hitMesh)) {
      hitPolice = true;
    }
  }
  for (const [pedestrian, damage] of damageByPedestrian) {
    injurePedestrian(pedestrian, damage, true);
    if (pedestrian.health <= 0) pedestrian.mesh.visible = false;
    addWanted(1);
  }
  if (hitPolice) addWanted(1);
  recoilKick = Math.min(0.16, recoilKick + definition.aim.recoil);

  const origin = (inCar ? car.position : player.position).clone();
  origin.y += inCar ? 2 : 1.8;
  const direction = new THREE.Vector3();
  camera.getWorldDirection(direction);
  const end = origin.clone().addScaledVector(direction, 80);
  const geometry = new THREE.BufferGeometry().setFromPoints([origin, end]);
  const tracer = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.9 }));
  world.add(tracer);
  setTimeout(() => { world.remove(tracer); geometry.dispose(); tracer.material.dispose(); }, 55);
}

function punch() {
  if (!started || inCar || attackCooldown > 0) return;
  attackCooldown = 0.55;
  punchTimer = 0.38;

  const actor = player.position;
  const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  let target = null;
  let targetDistance = 4.25;
  for (const pedestrian of pedestrians) {
    if (!pedestrian.mesh.visible) continue;
    const toTarget = pedestrian.mesh.position.clone().sub(actor);
    const distance = toTarget.length();
    if (distance > targetDistance || distance < 0.001) continue;
    toTarget.normalize();
    if (toTarget.dot(forward) < -0.15) continue;
    target = pedestrian;
    targetDistance = distance;
  }
  if (!target) {
    toast('PUNCH MISSED');
    return;
  }
  injurePedestrian(target, 42, true);
  target.attackTimer = Math.min(target.attackTimer, 0.45);
  target.swingTimer = 0.28;
  target.knockback.addScaledVector(forward, 4.5);
  target.downTimer = Math.max(target.downTimer, 0.38);
  target.fallDirection = Math.sign(forward.x || forward.z) || 1;
  target.rig.torso.rotation.x = -0.28;
  if (target.health <= 0) {
    target.mesh.visible = false;
    toast('TARGET DOWN');
  } else {
    toast(target === cameroon ? 'CAMEROON IS ANGRY' : 'NPC INJURED — THEY ARE ANGRY');
  }
  addWanted(1);
}

function attack() {
  if (inCar && !currentWeapon) {
    toast('EXIT VEHICLE TO FIGHT');
    return;
  }
  if (smashJewelryDisplay()) return;
  if (currentWeapon) fireWeapon();
  else punch();
}

document.getElementById('play').onclick = () => {
  document.getElementById('start').classList.add('hidden');
  started = true;
  canvas.focus({ preventScroll: true });
  if (!matchMedia('(pointer: coarse)').matches) {
    const pointerLock = canvas.requestPointerLock?.();
    pointerLock?.catch?.(() => toast('MOUSE LOOK ACTIVE — CLICK AND DRAG TO LOOK'));
  }
};
canvas.addEventListener('mousedown', e => {
  if (matchMedia('(pointer: coarse)').matches) return;
  if (e.button === 2) {
    mouseAiming = true;
    aiming = !!currentWeapon;
  }
  draggingLook = true;
  if (document.pointerLockElement !== canvas) {
    const pointerLock = canvas.requestPointerLock?.();
    pointerLock?.catch?.(() => toast('MOUSE LOOK ACTIVE — CLICK AND DRAG TO LOOK'));
  }
});
canvas.addEventListener('mouseup', e => {
  if (e.button === 2) {
    mouseAiming = false;
    aiming = mouseAiming || touchAimPointers.size > 0;
  }
  draggingLook = false;
});
canvas.addEventListener('mouseleave', () => {
  draggingLook = false;
  mouseAiming = false;
  aiming = touchAimPointers.size > 0;
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (document.pointerLockElement === canvas || draggingLook) {
    yaw -= e.movementX * 0.0025;
    pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0015, -0.1, 0.12);
  }
});
let touchLookPointer = null;
let touchLookPosition = null;
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' || !started) return;
  touchLookPointer = e.pointerId;
  touchLookPosition = { x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== touchLookPointer || !touchLookPosition) return;
  yaw -= (e.clientX - touchLookPosition.x) * 0.006;
  pitch = THREE.MathUtils.clamp(pitch - (e.clientY - touchLookPosition.y) * 0.004, -0.1, 0.12);
  touchLookPosition = { x: e.clientX, y: e.clientY };
});
function releaseTouchLook(e) {
  if (e.pointerId !== touchLookPointer) return;
  touchLookPointer = null;
  touchLookPosition = null;
}
canvas.addEventListener('pointerup', releaseTouchLook);
canvas.addEventListener('pointercancel', releaseTouchLook);
canvas.addEventListener('lostpointercapture', releaseTouchLook);

function toggleMap() {
  mapOpen = !mapOpen;
  mapScreen.classList.toggle('open', mapOpen);
  mapScreen.setAttribute('aria-hidden', String(!mapOpen));
  document.getElementById('mapToggle').textContent = mapOpen ? 'CLOSE MAP' : 'MAP';
  if (mapOpen) drawCityMap(fullMapContext, fullMapCanvas.width, fullMapCanvas.height, true);
}
document.getElementById('mapToggle').addEventListener('click', toggleMap);
const fullscreenButton = document.getElementById('fullscreen');
fullscreenButton.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch (error) {
    toast(`FULLSCREEN UNAVAILABLE: ${error.message}`);
  }
});
document.addEventListener('fullscreenchange', () => {
  fullscreenButton.textContent = document.fullscreenElement ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});
const movementKeysByCode = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd' };
addEventListener('keydown', e => {
  if (gunShopOpen) {
    if ((e.key.toLowerCase() === 'e' || e.key === 'Escape') && !e.repeat) setGunShopOpen(false);
    e.preventDefault();
    return;
  }
  if (inventoryOpen) {
    if ((e.key === '1' || e.key === 'Escape' || e.key.toLowerCase() === 'e') && !e.repeat) {
      setInventoryOpen(false);
    }
    e.preventDefault();
    return;
  }
  if (e.key === '8' && !e.repeat) {
    toggleMap();
    return;
  }
  const movementKey = movementKeysByCode[e.code] ?? e.key.toLowerCase();
  keys[movementKey] = true;
  if (e.key === '1' && !e.repeat) {
    setInventoryOpen(!inventoryOpen);
    return;
  }
  if (e.key.toLowerCase() === 'e') performEAction();
  if (e.key.toLowerCase() === 'f') interact();
  if (e.key.toLowerCase() === 'r') reload();
  if (e.code === 'Backslash' && !e.repeat) attack();
});
addEventListener('keyup', e => {
  const movementKey = movementKeysByCode[e.code] ?? e.key.toLowerCase();
  keys[movementKey] = false;
});
addEventListener('blur', () => {
  for (const key of Object.keys(keys)) keys[key] = false;
  for (const pointers of touchKeyPointers.values()) pointers.clear();
  mouseAiming = false;
  touchAimPointers.clear();
  aiming = false;
});

const touchKeyPointers = new Map();
for (const button of document.querySelectorAll('#touchControls [data-key]')) {
  const key = button.dataset.key;
  button.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (!touchKeyPointers.has(key)) touchKeyPointers.set(key, new Set());
    touchKeyPointers.get(key).add(e.pointerId);
    keys[key] = true;
  });
}
function releaseTouchKey(e) {
  for (const [key, pointers] of touchKeyPointers) {
    pointers.delete(e.pointerId);
    keys[key] = pointers.size > 0;
  }
}
addEventListener('pointerup', releaseTouchKey);
addEventListener('pointercancel', releaseTouchKey);
for (const button of document.querySelectorAll('#touchControls [data-action]')) {
  button.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (button.dataset.action === 'attack') attack();
    if (button.dataset.action === 'interact') performEAction();
    if (button.dataset.action === 'vehicle') performEAction();
    if (button.dataset.action === 'map') toggleMap();
    if (button.dataset.action === 'inventory') setInventoryOpen(!inventoryOpen);
    if (button.dataset.action === 'aim' && currentWeapon) {
      touchAimPointers.add(e.pointerId);
      aiming = true;
      button.setPointerCapture(e.pointerId);
    }
  });
  if (button.dataset.action === 'aim') {
    const stopAiming = e => {
      touchAimPointers.delete(e.pointerId);
      aiming = mouseAiming || touchAimPointers.size > 0;
    };
    button.addEventListener('pointerup', stopAiming);
    button.addEventListener('pointercancel', stopAiming);
    button.addEventListener('lostpointercapture', stopAiming);
  }
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

const clock = new THREE.Clock();
let carSpeed = 0;
const carVelocity = new THREE.Vector3();
let smoothedSteering = 0;

function isBlockedAt(x, z, radius) {
  const hitsBuilding = buildingColliders.some(building =>
    building.bottom < 1.8 &&
    x + radius > building.x - building.w / 2 &&
    x - radius < building.x + building.w / 2 &&
    z + radius > building.z - building.d / 2 &&
    z - radius < building.z + building.d / 2
  );
  const hitsClosedStoreDoor = storeDoors.some(door =>
    !door.leaves.every(leaf => Math.abs(leaf.rotation.y) > 0.9) &&
    Math.abs(x - door.x) < 1.65 + radius &&
    Math.abs(z - door.z) < 0.6 + radius
  );
  return hitsBuilding || hitsClosedStoreDoor;
}

function isVehicleBlockedAt(x, z, radius) {
  const vehicles = [];
  if (car.visible) vehicles.push(car);
  for (const item of traffic) {
    if (item.mesh.visible) vehicles.push(item.mesh);
  }
  for (const item of policeCars) {
    if (item.active && item.mesh.visible) vehicles.push(item.mesh);
  }

  return vehicles.some(vehicle => {
    const dx = x - vehicle.position.x;
    const dz = z - vehicle.position.z;
    const cos = Math.cos(vehicle.rotation.y);
    const sin = Math.sin(vehicle.rotation.y);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;
    return Math.abs(localX) < 1.55 + radius && Math.abs(localZ) < 2.85 + radius;
  });
}

function isRoadPosition(x, z) {
  const roadDistance = value => Math.abs(value - Math.round(value / 31) * 31);
  const inNeighborhood = x >= 134 && x <= 286 && neighborhoodRoads.some(road => Math.abs(z - road.z) < 9);
  return inNeighborhood || ((roadDistance(x) < 9 || roadDistance(z) < 9) && Math.abs(x) <= 150 && Math.abs(z) <= 150);
}

function startCommuterArrival(agent) {
  const parking = agent.building.officeParking;
  const curbSpace = parking.curbSpaces.find(space => !space.occupiedBy);
  const undergroundSpace = curbSpace ? null : parking.undergroundSpaces.find(space => !space.occupiedBy);
  const space = curbSpace ?? undergroundSpace;
  if (!space) {
    agent.state = 'waiting-for-parking';
    agent.timer = 12;
    return;
  }
  space.occupiedBy = agent;
  agent.parkingSpace = space;
  agent.parkingType = curbSpace ? 'curb' : 'underground';

  const roadZ = Math.round(parking.entrance.z / 31) * 31;
  const roadX = Math.round(agent.building.x / 31) * 31;
  const startZ = THREE.MathUtils.clamp(roadZ + (agent.index % 2 === 0 ? -62 : 62), -150, 150);
  const end = curbSpace ? space.position : parking.entrance;
  agent.route = [
    new THREE.Vector3(roadX, 0, startZ),
    new THREE.Vector3(roadX, 0, roadZ),
    new THREE.Vector3(end.x, 0, roadZ),
    end.clone()
  ];
  agent.waypointIndex = 1;
  agent.car.position.copy(agent.route[0]);
  agent.car.visible = true;
  agent.car.rotation.y = startZ < roadZ ? 0 : Math.PI;
  agent.state = 'driving-to-work';
}

function setCommuterWalkingRoute(agent, points, nextState) {
  agent.walkRoute = points.map(point => point.clone());
  agent.walkIndex = 1;
  agent.state = nextState;
  agent.person.mesh.visible = true;
  agent.person.mesh.position.copy(agent.walkRoute[0]);
}

function updateCommuters(dt) {
  for (const agent of commuterAgents) {
    if (agent.delay > 0) {
      agent.delay = Math.max(0, agent.delay - dt);
      continue;
    }
    if (agent.state === 'waiting-for-parking') {
      agent.timer -= dt;
      if (agent.timer <= 0) startCommuterArrival(agent);
      continue;
    }
    if (agent.state === 'driving-to-work' || agent.state === 'driving-home') {
      const target = agent.route[agent.waypointIndex];
      if (!target) {
        if (agent.state === 'driving-to-work') {
          if (agent.parkingType === 'underground') {
            agent.state = 'garage-entering';
            agent.timer = 0;
          } else {
            const space = agent.parkingSpace.position;
            agent.car.position.set(space.x, 0, space.z);
            agent.car.rotation.y = Math.PI / 2;
            const frontZ = agent.building.z + agent.building.d / 2 - 0.24;
            const walkStart = new THREE.Vector3(space.x, 0, space.z - 1.65);
            const door = new THREE.Vector3(agent.building.x, 0, frontZ + 0.8);
            setCommuterWalkingRoute(agent, [walkStart, door, agent.building.officeDesks[0]], 'walking-to-work');
          }
        } else {
          agent.car.visible = false;
          agent.person.mesh.visible = false;
          agent.state = 'off-duty';
          agent.timer = 38 + (agent.index % 4) * 13;
        }
        continue;
      }

      const toTarget = target.clone().sub(agent.car.position);
      toTarget.y = 0;
      const distance = toTarget.length();
      if (distance < 1) {
        agent.waypointIndex++;
        continue;
      }
      const direction = toTarget.normalize();
      const trafficNear = traffic.some(item => item.mesh.visible && item.mesh.position.distanceTo(agent.car.position) < 5.1);
      if (!trafficNear) {
        const step = Math.min(distance, 6.5 * dt);
        agent.car.position.addScaledVector(direction, step);
        agent.car.rotation.y = Math.atan2(direction.x, direction.z);
        for (const wheel of agent.car.userData.wheels ?? []) wheel.rotation.x += step / 0.78;
      }
      continue;
    }
    if (agent.state === 'garage-entering' || agent.state === 'garage-exiting') {
      agent.timer += dt;
      const progress = THREE.MathUtils.clamp(agent.timer / 2.4, 0, 1);
      const entrance = agent.building.officeParking.entrance;
      const rampDepth = 13.4;
      if (agent.state === 'garage-entering') {
        agent.car.position.set(entrance.x, -4.1 * progress, entrance.z - rampDepth * progress);
        if (progress >= 1) {
          agent.car.position.copy(agent.parkingSpace.position);
          agent.car.rotation.y = 0;
          const frontZ = agent.building.z + agent.building.d / 2 - 0.24;
          const walkStart = entrance.clone();
          const door = new THREE.Vector3(agent.building.x, 0, frontZ + 0.8);
          setCommuterWalkingRoute(agent, [walkStart, door, agent.building.officeDesks[0]], 'walking-to-work');
        }
      } else {
        agent.car.position.set(entrance.x, -4.1 * (1 - progress), entrance.z - rampDepth * (1 - progress));
        if (progress >= 1) {
          agent.car.position.copy(entrance);
          agent.building.officeParking.undergroundSpaces.forEach(space => {
            if (space.occupiedBy === agent) space.occupiedBy = null;
          });
          agent.route = agent.route.slice(0, -1).reverse();
          agent.waypointIndex = 0;
          agent.state = 'driving-home';
          agent.car.rotation.y = 0;
        }
      }
      continue;
    }
    if (agent.state === 'walking-to-work' || agent.state === 'walking-to-car') {
      const target = agent.walkRoute[agent.walkIndex];
      if (!target) {
        if (agent.state === 'walking-to-work') {
          agent.state = 'working';
          agent.timer = 44 + (agent.index % 4) * 16;
        } else if (agent.parkingType === 'underground') {
          agent.car.position.set(
            agent.building.officeParking.entrance.x,
            -4.1,
            agent.building.officeParking.entrance.z - 13.4
          );
          agent.car.rotation.y = 0;
          agent.car.visible = true;
          agent.state = 'garage-exiting';
          agent.timer = 0;
        } else {
          agent.building.officeParking.curbSpaces.forEach(space => {
            if (space.occupiedBy === agent) space.occupiedBy = null;
          });
          agent.car.position.copy(agent.parkingSpace.position);
          agent.car.position.y = 0;
          agent.car.rotation.y = Math.PI / 2;
          agent.route = agent.route.slice(0, -1).reverse();
          agent.waypointIndex = 0;
          agent.car.visible = true;
          agent.person.mesh.visible = false;
          agent.state = 'driving-home';
        }
        continue;
      }
      const toTarget = target.clone().sub(agent.person.mesh.position);
      toTarget.y = 0;
      const distance = toTarget.length();
      if (distance < 0.72) {
        agent.walkIndex++;
        continue;
      }
      const direction = toTarget.normalize();
      const speed = 1.65;
      const nextX = agent.person.mesh.position.x + direction.x * speed * dt;
      const nextZ = agent.person.mesh.position.z + direction.z * speed * dt;
      if (!isBlockedAt(nextX, nextZ, 0.32)) {
        agent.person.mesh.position.set(nextX, 0, nextZ);
        agent.person.heading = Math.atan2(direction.z, direction.x);
        agent.person.mesh.rotation.y = Math.atan2(Math.cos(agent.person.heading), Math.sin(agent.person.heading));
        const gait = Math.sin(clock.elapsedTime * 7 + agent.person.phase) * 0.4;
        agent.person.rig.legs[0].rotation.x = gait;
        agent.person.rig.legs[1].rotation.x = -gait;
        agent.person.rig.arms[0].rotation.x = -gait * 0.4;
        agent.person.rig.arms[1].rotation.x = gait * 0.4;
      }
      continue;
    }
    if (agent.state === 'working') {
      agent.timer -= dt;
      if (agent.timer <= 0) {
        const frontZ = agent.building.z + agent.building.d / 2 - 0.24;
        const door = new THREE.Vector3(agent.building.x, 0, frontZ + 0.8);
        const end = agent.parkingType === 'curb'
          ? new THREE.Vector3(agent.parkingSpace.position.x, 0, agent.parkingSpace.position.z - 1.65)
          : agent.building.officeParking.entrance;
        setCommuterWalkingRoute(agent, [agent.person.mesh.position, door, end], 'walking-to-car');
      }
    }
    if (agent.state === 'off-duty') {
      agent.timer -= dt;
      if (agent.timer <= 0) startCommuterArrival(agent);
    }
  }
}

function replacementVehicleSpot(position) {
  if (position.x >= 134 && position.x <= 286) {
    const nearestRoad = neighborhoodRoads.reduce((best, road) =>
      Math.abs(position.z - road.z) < Math.abs(position.z - best.z) ? road : best
    );
    return {
      x: THREE.MathUtils.clamp(position.x, 138, 282),
      z: nearestRoad.z,
      heading: Math.PI / 2
    };
  }
  return {
    x: THREE.MathUtils.clamp(Math.round(position.x / 31) * 31 + 3, -137, 137),
    z: THREE.MathUtils.clamp(Math.round(position.z / 31) * 31, -137, 137),
    heading: yaw
  };
}

function spawnPolice() {
  const dispatchLimit = wanted > 0 ? 3 : 0;
  while (policeCars.filter(police => police.active).length < dispatchLimit) {
    const actor = inCar ? car.position : player.position;
    const facing = inCar ? car.rotation.y : yaw;
    const forward = new THREE.Vector2(Math.sin(facing), Math.cos(facing));
    const candidates = [];
    for (let road = -4; road <= 4; road++) {
      for (const lane of [-3, 3]) {
        for (let step = -9; step <= 9; step++) {
          const along = step * 15.5;
          candidates.push(new THREE.Vector3(along, 0, road * 31 + lane));
          candidates.push(new THREE.Vector3(road * 31 + lane, 0, along));
        }
      }
    }
    let spawnPoint = null;
    let bestScore = Infinity;
    for (const candidate of candidates) {
      const distance = actor.distanceTo(candidate);
      if (distance < 58 || distance > 112 || isBlockedAt(candidate.x, candidate.z, 1.55)) continue;
      if (policeCars.some(police => police.active && police.mesh.position.distanceTo(candidate) < 22)) continue;
      const relative = new THREE.Vector2(candidate.x - actor.x, candidate.z - actor.z);
      const ahead = relative.dot(forward) / Math.max(distance, 1);
      const score = Math.abs(distance - 82) + Math.max(0, ahead) * 70 + Math.random() * 5;
      if (score < bestScore) {
        bestScore = score;
        spawnPoint = candidate;
      }
    }
    if (!spawnPoint) {
      const backward = new THREE.Vector3(-Math.sin(facing), 0, -Math.cos(facing));
      spawnPoint = actor.clone().addScaledVector(backward, 62);
      spawnPoint.x = THREE.MathUtils.clamp(Math.round(spawnPoint.x / 31) * 31 + 3, -137, 137);
      spawnPoint.z = THREE.MathUtils.clamp(Math.round(spawnPoint.z / 31) * 31, -137, 137);
    }
    let police = policeCars.find(item => !item.active);
    if (!police) {
      const carMesh = makeCar(0xd9edf3);
      const lights = makePoliceLight();
      carMesh.add(lights);
      world.add(carMesh);
      police = {
        mesh: carMesh,
        lights,
        active: false,
        speed: 0,
        cruiseSpeed: 0,
        collisionTimer: 0,
        occupant: createCarOccupant(carMesh, policeCars.length + 20),
        phase: 0,
        officer: null,
        deployTimer: 0
      };
      policeCars.push(police);
    }
    police.mesh.position.copy(spawnPoint);
    const direction = actor.clone().sub(spawnPoint);
    police.mesh.rotation.y = Math.abs(direction.x) > Math.abs(direction.z)
      ? (direction.x > 0 ? Math.PI / 2 : -Math.PI / 2)
      : (direction.z > 0 ? 0 : Math.PI);
    police.mesh.visible = true;
    police.active = true;
    if (police.occupant.mesh.parent !== police.mesh) {
      police.occupant = createCarOccupant(police.mesh, policeCars.indexOf(police) + 20);
      police.mesh.add(police.occupant.mesh);
    }
    police.speed = 8 + policeCars.filter(item => item.active).length * 0.8;
    police.cruiseSpeed = police.speed;
    police.collisionTimer = 0;
    police.phase = Math.random() * Math.PI * 2;
    police.deployTimer = 0;
    police.officer = null;
  }
}

function deployPoliceOfficer(police, actor) {
  if (police.officer) return;
  police.mesh.remove(police.occupant.mesh);
  const rig = createHumanoid({
    shirt: 0x293d54,
    pants: 0x202832,
    skin: 0x936b52,
    hair: 0x29221e,
    shoes: 0x171a20
  });
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.4, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0x1e2d40, roughness: 0.78 })
  );
  cap.position.set(0, 3.62, 0);
  rig.mesh.add(cap);
  const badge = new THREE.Mesh(
    new THREE.CircleGeometry(0.095, 8),
    new THREE.MeshStandardMaterial({ color: 0xd7b44c, metalness: 0.72, roughness: 0.3 })
  );
  badge.position.set(0.2, 2.43, 0.36);
  rig.mesh.add(badge);
  rig.arms[0].rotation.x = -0.75;
  rig.arms[0].rotation.z = -0.18;
  rig.arms[1].rotation.x = -1.02;
  rig.arms[1].rotation.z = 0.2;
  rig.elbows[0].rotation.x = -0.5;
  rig.elbows[1].rotation.x = -0.55;
  const sidearm = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.18, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x171a1d, roughness: 0.35, metalness: 0.78 })
  );
  sidearm.position.set(0.28, 1.65, 0.66);
  rig.mesh.add(sidearm);
  const position = police.mesh.localToWorld(new THREE.Vector3(-3.3, 0, 0));
  rig.mesh.position.set(position.x, 0, position.z);
  const direction = actor.clone().sub(rig.mesh.position);
  const officer = {
    mesh: rig.mesh,
    rig,
    name: `Officer ${policeCars.indexOf(police) + 1}`,
    heading: Math.atan2(direction.z, direction.x),
    speed: 0,
    health: 100,
    phase: Math.random() * Math.PI * 2,
    hostile: true,
    isPolice: true,
    attackTimer: 1.3,
    swingTimer: 0,
    knockback: new THREE.Vector3(),
    downTimer: 0,
    vehicleImpactCooldown: 0,
    fallDirection: 1,
    policeUnit: police
  };
  rig.mesh.rotation.y = Math.atan2(direction.x, direction.z);
  world.add(rig.mesh);
  pedestrians.push(officer);
  police.officer = officer;
}

function showPoliceShot(officer, target) {
  const origin = officer.mesh.localToWorld(new THREE.Vector3(0.25, 1.55, 0.72));
  const impact = target.clone();
  impact.y += 1.1;
  const geometry = new THREE.BufferGeometry().setFromPoints([origin, impact]);
  const material = new THREE.LineBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.9 });
  const tracer = new THREE.Line(geometry, material);
  world.add(tracer);
  policeShotEffects.push({ mesh: tracer, life: 0.11 });
}

function clearPolicePursuit() {
  for (const police of policeCars) {
    police.active = false;
    police.mesh.visible = false;
    if (police.officer) {
      police.officer.hostile = false;
      police.officer.mesh.visible = false;
      police.officer = null;
    }
  }
  policeHasVisual = false;
}

function makePoliceLight() {
  const light = new THREE.Group();
  const red = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.22, 0.45),
    new THREE.MeshBasicMaterial({ color: 0xff4b5f })
  );
  red.position.set(-0.7, 2.9, 0);
  const blue = red.clone();
  blue.material = new THREE.MeshBasicMaterial({ color: 0x54aaff });
  blue.position.x = 0.7;
  light.add(red, blue);
  light.userData.red = red;
  light.userData.blue = blue;
  return light;
}

function resolveVehicleCollisions() {
  const vehicles = traffic
    .filter(item => item.mesh.visible)
    .map(entry => ({ mesh: entry.mesh, kind: 'traffic', entry }));
  if (car.visible) vehicles.push({ mesh: car, kind: 'player', entry: null });
  for (const entry of policeCars) {
    if (entry.active && entry.mesh.visible) vehicles.push({ mesh: entry.mesh, kind: 'police', entry });
  }

  for (let i = 0; i < vehicles.length; i++) {
    for (let j = i + 1; j < vehicles.length; j++) {
      const a = vehicles[i];
      const b = vehicles[j];
      let dx = b.mesh.position.x - a.mesh.position.x;
      let dz = b.mesh.position.z - a.mesh.position.z;
      const aRight = [Math.cos(a.mesh.rotation.y), -Math.sin(a.mesh.rotation.y)];
      const aForward = [Math.sin(a.mesh.rotation.y), Math.cos(a.mesh.rotation.y)];
      const bRight = [Math.cos(b.mesh.rotation.y), -Math.sin(b.mesh.rotation.y)];
      const bForward = [Math.sin(b.mesh.rotation.y), Math.cos(b.mesh.rotation.y)];
      let minimumOverlap = Infinity;
      let pushX = 0;
      let pushZ = 0;
      let overlapping = true;
      for (const [axisX, axisZ] of [aRight, aForward, bRight, bForward]) {
          const extentA = 1.65 * Math.abs(axisX * aRight[0] + axisZ * aRight[1]) +
            2.85 * Math.abs(axisX * aForward[0] + axisZ * aForward[1]);
          const extentB = 1.65 * Math.abs(axisX * bRight[0] + axisZ * bRight[1]) +
            2.85 * Math.abs(axisX * bForward[0] + axisZ * bForward[1]);
        const projection = dx * axisX + dz * axisZ;
        const overlap = extentA + extentB - Math.abs(projection);
        if (overlap <= 0) {
          overlapping = false;
          break;
        }
        if (overlap < minimumOverlap) {
          minimumOverlap = overlap;
          const direction = projection >= 0 ? 1 : -1;
          pushX = axisX * direction;
          pushZ = axisZ * direction;
        }
      }
      if (!overlapping) continue;

      const weightA = a.kind === 'player' && !inCar ? 0 : 1;
      const weightB = b.kind === 'player' && !inCar ? 0 : 1;
      const totalWeight = weightA + weightB;
      if (!totalWeight) continue;
      minimumOverlap += 0.01;
      a.mesh.position.x -= pushX * minimumOverlap * (weightA / totalWeight);
      a.mesh.position.z -= pushZ * minimumOverlap * (weightA / totalWeight);
      b.mesh.position.x += pushX * minimumOverlap * (weightB / totalWeight);
      b.mesh.position.z += pushZ * minimumOverlap * (weightB / totalWeight);

      for (const vehicle of [a, b]) {
        if (vehicle.kind === 'traffic' || vehicle.kind === 'police') {
          vehicle.entry.collisionTimer = Math.max(vehicle.entry.collisionTimer, 0.25);
          vehicle.entry.speed *= 0.72;
        } else if (inCar) {
          carSpeed *= 0.68;
          carVelocity.multiplyScalar(0.68);
        }
      }
      if (inCar && carCollisionCooldown <= 0 &&
          (a.kind === 'player' || b.kind === 'player') && Math.abs(carSpeed) > 4) {
        damagePlayerCar(2 + Math.abs(carSpeed) * 0.22);
        carSpeed *= 0.68;
        carVelocity.multiplyScalar(0.68);
        carCollisionCooldown = 0.9;
      }
    }
  }
}

function update(dt) {
  if (!started || mapOpen || gunShopOpen || inventoryOpen) return;
  updateTrafficSignals(clock.elapsedTime);
  playerCarImpactCooldown = Math.max(0, playerCarImpactCooldown - dt);
  carCollisionCooldown = Math.max(0, carCollisionCooldown - dt);
  updateVehicleEffects(dt);
  if (playerCarWrecked) {
    playerCarWreckTimer = Math.max(0, playerCarWreckTimer - dt);
    if (playerCarWreckTimer === 0) {
      const spawn = replacementVehicleSpot(player.position);
      car.position.set(spawn.x, 0, spawn.z);
      car.rotation.y = spawn.heading;
      car.visible = true;
      car.userData.body.material.color.copy(car.userData.originalBodyColor);
      car.userData.body.material.roughness = 0.22;
      playerCarHealth = 100;
      playerCarWrecked = false;
      updateStatus();
      toast('REPLACEMENT VEHICLE READY');
    }
  }
  const activeWeapon = weaponCatalog.find(weapon => weapon.name === currentWeapon);
  aimBlend = THREE.MathUtils.damp(
    aimBlend,
    aiming && activeWeapon && !inCar ? 1 : 0,
    activeWeapon?.aim.aimSpeed ?? 10,
    dt
  );
  recoilKick = Math.max(0, recoilKick - dt * 2.7);
  updateHeldWeapons();
  firstPersonArms.position.y = -recoilKick * 0.45;
  updateAimCrosshair();
  attackCooldown = Math.max(0, attackCooldown - dt);
  playerHitCooldown = Math.max(0, playerHitCooldown - dt);
  damageFlash = Math.max(0, damageFlash - dt);
  playerStaggerTimer = Math.max(0, playerStaggerTimer - dt);
  document.getElementById('damageFlash').style.opacity = String(damageFlash);
  for (let i = glassShards.length - 1; i >= 0; i--) {
    const shard = glassShards[i];
    shard.life -= dt;
    shard.velocity.y -= 9.8 * dt;
    shard.mesh.position.addScaledVector(shard.velocity, dt);
    shard.mesh.rotation.x += dt * 7;
    shard.mesh.rotation.y += dt * 9;
    if (shard.life <= 0) {
      world.remove(shard.mesh);
      shard.mesh.geometry.dispose();
      glassShards.splice(i, 1);
    }
  }
  for (let i = injuryParticles.length - 1; i >= 0; i--) {
    const particle = injuryParticles[i];
    particle.life -= dt;
    particle.velocity.y -= 5 * dt;
    particle.mesh.position.addScaledVector(particle.velocity, dt);
    if (particle.life <= 0) {
      world.remove(particle.mesh);
      particle.mesh.geometry.dispose();
      injuryParticles.splice(i, 1);
    }
  }
  for (let i = policeShotEffects.length - 1; i >= 0; i--) {
    const effect = policeShotEffects[i];
    effect.life -= dt;
    effect.mesh.material.opacity = Math.max(0, effect.life / 0.11);
    if (effect.life <= 0) {
      world.remove(effect.mesh);
      effect.mesh.geometry.dispose();
      effect.mesh.material.dispose();
      policeShotEffects.splice(i, 1);
    }
  }
  for (const door of storeDoors) {
    for (const leaf of door.leaves) {
      const desiredAngle = leaf.userData.side * (door.target ? 1.35 : 0);
      leaf.rotation.y = THREE.MathUtils.damp(leaf.rotation.y, desiredAngle, 9, dt);
    }
  }
  if (jewelryStore.jewelrySafe.opening) {
    const safe = jewelryStore.jewelrySafe;
    safe.progress = Math.min(1, safe.progress + dt / 1.8);
    safe.door.rotation.y = -Math.PI * 0.5 * safe.progress;
    if (safe.progress >= 1) {
      safe.opening = false;
      safe.opened = true;
      const target = jewelryRobbery.lootItems.find(item => item.type === 'jewelrySafe');
      finishLootItem(jewelryRobbery, target, 'JEWELRY SAFE EMPTIED');
    }
  }
  const bankTarget = robberyTargetByKind.get('bank');
  const bankVault = specialBuildings.get('bank').bankVault;
  if (bankVault.opening) {
    bankVault.progress = Math.min(1, bankVault.progress + dt / 2.8);
    bankVault.mesh.rotation.y = Math.PI * 0.5 * bankVault.progress;
    if (bankVault.progress >= 1) {
      bankVault.opening = false;
      bankVault.opened = true;
      const target = bankTarget.lootItems.find(item => item.type === 'bankVault');
      finishLootItem(bankTarget, target, 'BANK VAULT EMPTIED');
    }
  }
  if (!inCar) {
    const momentumX = player.position.x + playerMomentum.x * dt;
    const momentumZ = player.position.z + playerMomentum.z * dt;
    if (!isBlockedAt(momentumX, player.position.z, 0.45) &&
        !isVehicleBlockedAt(momentumX, player.position.z, 0.45)) player.position.x = momentumX;
    else playerMomentum.x = 0;
    if (!isBlockedAt(player.position.x, momentumZ, 0.45) &&
        !isVehicleBlockedAt(player.position.x, momentumZ, 0.45)) player.position.z = momentumZ;
    else playerMomentum.z = 0;
    player.position.x = THREE.MathUtils.clamp(player.position.x, -174, 296);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -300, 300);
    playerMomentum.multiplyScalar(Math.exp(-5 * dt));
    const forward = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
    const strafe = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
    if (forward || strafe) {
      const dir = new THREE.Vector3();
      dir.set(Math.sin(yaw), 0, Math.cos(yaw)).normalize();
      const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const move = dir.multiplyScalar(forward).add(right.multiplyScalar(strafe).normalize()).normalize();
      const speed = 5.5 * (playerStaggerTimer > 0 ? 0.45 : 1) * dt;
      const nextX = player.position.x + move.x * speed;
      const nextZ = player.position.z + move.z * speed;
      if (!isBlockedAt(nextX, player.position.z, 0.45) &&
          !isVehicleBlockedAt(nextX, player.position.z, 0.45)) player.position.x = nextX;
      if (!isBlockedAt(player.position.x, nextZ, 0.45) &&
          !isVehicleBlockedAt(player.position.x, nextZ, 0.45)) player.position.z = nextZ;
      player.rotation.y = Math.atan2(move.x, move.z);
      player.position.x = THREE.MathUtils.clamp(player.position.x, -174, 296);
      player.position.z = THREE.MathUtils.clamp(player.position.z, -300, 300);
    }
    const moving = !!(forward || strafe);
    const gait = moving ? Math.sin(clock.elapsedTime * 10) * 0.48 : 0;
    playerRig.legs[0].rotation.x = gait;
    playerRig.legs[1].rotation.x = -gait;
    playerRig.knees[0].rotation.x = Math.max(0, -gait) * 0.65;
    playerRig.knees[1].rotation.x = Math.max(0, gait) * 0.65;
    playerRig.arms[0].rotation.x = THREE.MathUtils.lerp(-gait * 0.65, -0.5, aimBlend);
    playerRig.arms[1].rotation.x = THREE.MathUtils.lerp(gait * 0.65, -0.88, aimBlend);
    playerRig.elbows[0].rotation.x = 0.08;
    playerRig.elbows[1].rotation.x = THREE.MathUtils.lerp(0.08, -0.3, aimBlend);
    playerRig.torso.position.y = moving ? Math.abs(Math.sin(clock.elapsedTime * 10)) * 0.045 : 0;
    playerRig.torso.rotation.z = moving ? Math.sin(clock.elapsedTime * 10) * 0.025 : 0;
    if (playerStaggerTimer > 0) {
      const stagger = playerStaggerTimer / 0.5;
      playerRig.torso.rotation.x = -0.5 * stagger;
      playerRig.arms[0].rotation.z = 0.35 * stagger;
      playerRig.arms[1].rotation.z = -0.35 * stagger;
    } else {
      playerRig.torso.rotation.x = 0;
      playerRig.arms[0].rotation.z = 0;
      playerRig.arms[1].rotation.z = 0;
    }
    playerRig.head.rotation.y = Math.sin(clock.elapsedTime * 0.7) * 0.035;
    if (aiming) player.rotation.y = yaw;
    if (punchTimer > 0) {
      punchTimer = Math.max(0, punchTimer - dt);
      const punchArc = Math.sin((1 - punchTimer / 0.38) * Math.PI);
      playerRig.arms[1].rotation.x -= punchArc * 1.45;
      playerRig.elbows[1].rotation.x = -punchArc * 0.95;
    } else if (currentWeapon) {
      playerRig.arms[0].rotation.x = -0.75;
      playerRig.arms[1].rotation.x = -0.75;
    }
    const punchProgress = punchTimer > 0 ? 1 - punchTimer / 0.38 : 0;
    const punchArc = Math.sin(punchProgress * Math.PI);
    firstPersonPunchArm.position.set(
      0.42 - punchArc * 0.2,
      -0.5 + punchArc * 0.07,
      -0.88 - punchArc * 0.48
    );
    firstPersonPunchArm.rotation.set(-0.32 * punchArc, -0.08 * punchArc, -0.3 * punchArc);
  } else {
    const onRoad = isRoadPosition(car.position.x, car.position.z);
    const throttle = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
    let forward = new THREE.Vector3(Math.sin(car.rotation.y), 0, Math.cos(car.rotation.y));
    let forwardSpeed = carVelocity.dot(forward);
    if (throttle && forwardSpeed * throttle < -0.2) {
      const braking = 17 * dt;
      if (Math.abs(forwardSpeed) <= braking) forwardSpeed = 0;
      else forwardSpeed -= Math.sign(forwardSpeed) * braking;
      const lateral = carVelocity.clone().addScaledVector(forward, -carVelocity.dot(forward));
      carVelocity.copy(lateral).addScaledVector(forward, forwardSpeed);
    } else {
      carVelocity.addScaledVector(forward, throttle * (throttle > 0 ? 8.5 : 4.5) * dt);
    }
    if (!throttle) carVelocity.multiplyScalar(Math.exp(-(onRoad ? 0.38 : 1.55) * dt));
    forwardSpeed = carVelocity.dot(forward);
    const maxSpeed = onRoad ? 26 : 12;
    if (forwardSpeed > maxSpeed) carVelocity.addScaledVector(forward, maxSpeed - forwardSpeed);
    if (forwardSpeed < -7) carVelocity.addScaledVector(forward, -7 - forwardSpeed);
    carSpeed = carVelocity.dot(forward);
    smoothedSteering = THREE.MathUtils.damp(
      smoothedSteering,
      (keys.d ? 1 : 0) - (keys.a ? 1 : 0),
      7,
      dt
    );
    const steeringInput = smoothedSteering;
    const speedGrip = THREE.MathUtils.clamp(Math.abs(carSpeed) / 8, 0.3, 1);
    if (Math.abs(carSpeed) > 0.25) {
      const steeringGrip = onRoad ? 1 : 0.78;
      const turnRate = (0.22 + speedGrip * 0.72) * steeringGrip;
      car.rotation.y -= steeringInput * turnRate * dt * Math.sign(carSpeed);
    }
    forward = new THREE.Vector3(Math.sin(car.rotation.y), 0, Math.cos(car.rotation.y));
    const right = new THREE.Vector3(Math.cos(car.rotation.y), 0, -Math.sin(car.rotation.y));
    const longitudinalSpeed = carVelocity.dot(forward);
    const lateralSpeed = carVelocity.dot(right) * Math.exp(-(onRoad ? 5.2 : 2.1) * dt);
    carVelocity.copy(forward).multiplyScalar(longitudinalSpeed).addScaledVector(right, lateralSpeed);
    carSpeed = longitudinalSpeed;
    const frontSteer = steeringInput * 0.52 * (onRoad ? 1 : 0.84);
    for (const wheel of car.userData.wheels ?? []) {
      wheel.rotation.y = wheel.userData.front ? frontSteer : 0;
    }
    car.userData.body.rotation.z = THREE.MathUtils.damp(
      car.userData.body.rotation.z,
      -steeringInput * speedGrip * 0.075,
      5,
      dt
    );
    car.userData.body.rotation.x = THREE.MathUtils.damp(
      car.userData.body.rotation.x,
      throttle < 0 && carSpeed > 1 ? 0.045 : throttle > 0 && carSpeed < -1 ? -0.035 : 0,
      4,
      dt
    );
    const nextX = car.position.x + carVelocity.x * dt;
    const nextZ = car.position.z + carVelocity.z * dt;
    if (!isBlockedAt(nextX, nextZ, 1.55)) {
      car.position.set(
        THREE.MathUtils.clamp(nextX, -174, 296),
        0,
        THREE.MathUtils.clamp(nextZ, -300, 300)
      );
    } else {
      if (Math.abs(carSpeed) > 4 && carCollisionCooldown <= 0) {
        damagePlayerCar(1.5 + Math.abs(carSpeed) * 0.2);
        carCollisionCooldown = 0.9;
      }
      carVelocity.multiplyScalar(0.18);
      carSpeed = carVelocity.dot(forward);
    }
    document.getElementById('speed').textContent = Math.round(Math.abs(carSpeed) * 3.4);
    for (const wheel of car.userData.wheels ?? []) wheel.rotation.x += carSpeed * dt / 0.78;
  }

  for (const t of traffic) {
    if (t.collisionTimer > 0) {
      t.collisionTimer = Math.max(0, t.collisionTimer - dt);
    }
    const approachingSignal = nextTrafficLight(t);
    t.signalStop = !!approachingSignal && approachingSignal.color !== 'green';
    const safeSpeed = trafficSafeSpeed(t);
    if (t.speed > safeSpeed) t.speed = Math.max(safeSpeed, t.speed - 12 * dt);
    else t.speed = Math.min(safeSpeed, t.speed + 7 * dt);
    if (t.speed > 0.05) {
      t.mesh.position.x += Math.sin(t.mesh.rotation.y) * t.speed * dt;
      t.mesh.position.z += Math.cos(t.mesh.rotation.y) * t.speed * dt;
    }
    for (const wheel of t.mesh.userData.wheels ?? []) wheel.rotation.x += t.speed * dt / 0.78;
    if (t.axis === 'x') {
      if (t.mesh.position.x > 150) t.mesh.position.x = -150;
      if (t.mesh.position.x < -150) t.mesh.position.x = 150;
    } else {
      if (t.mesh.position.z > 150) t.mesh.position.z = -150;
      if (t.mesh.position.z < -150) t.mesh.position.z = 150;
    }
  }

  updateCommuters(dt);
  const actor = inCar ? car.position : player.position;
  updatePoliceAwareness(actor);
  if (!inCar) {
    for (const trafficCar of traffic) {
      if (trafficCar.mesh.visible && trafficCar.speed > 4 &&
          player.position.distanceTo(trafficCar.mesh.position) < 2.7) {
        damagePlayer(18 + trafficCar.speed * 1.6, trafficCar.mesh.position, 7 + trafficCar.speed * 0.2);
      }
    }
  }
  const movingVehicles = traffic
    .filter(item => item.mesh.visible && item.speed > 3.5)
    .map(item => ({ mesh: item.mesh, speed: item.speed, playerDriven: false }));
  if (inCar && Math.abs(carSpeed) > 3.5) movingVehicles.push({ mesh: car, speed: Math.abs(carSpeed), playerDriven: true });
  for (const p of pedestrians) {
    if (!p.mesh.visible) continue;
    if (p.commuter) continue;
    p.vehicleImpactCooldown = Math.max(0, p.vehicleImpactCooldown - dt);
    if (p.vehicleImpactCooldown <= 0) {
      for (const vehicle of movingVehicles) {
        if (vehicle.playerDriven && playerCarWrecked) continue;
        if (p.mesh.position.distanceTo(vehicle.mesh.position) >= 3.4) continue;
        const heading = vehicle.mesh.rotation.y + (vehicle.speed < 0 ? Math.PI : 0);
        const impactDirection = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
        p.knockback.addScaledVector(impactDirection, 2.5 + vehicle.speed * 0.75);
        injurePedestrian(p, Math.min(70, 18 + vehicle.speed * 3), vehicle.playerDriven);
        p.downTimer = Math.max(p.downTimer, Math.min(2.2, 0.65 + vehicle.speed * 0.07));
        p.fallDirection = Math.sign(impactDirection.x || impactDirection.z) || 1;
        p.vehicleImpactCooldown = 1.2;
        p.swingTimer = 0;
        if (vehicle.playerDriven) {
          addWanted(1);
          if (playerCarImpactCooldown <= 0) {
            damagePlayerCar(2 + vehicle.speed * 0.22);
            carSpeed *= 0.82;
            carVelocity.multiplyScalar(0.82);
            playerCarImpactCooldown = 0.72;
          }
        }
        if (p.health <= 0) p.mesh.visible = false;
        break;
      }
    }
    const targetPosition = p.isPolice
      ? (policeHasVisual ? actor : policeLastKnownPosition)
      : player.position;
    const toPlayer = targetPosition.clone().sub(p.mesh.position);
    const playerDistance = toPlayer.length();
    let walkingSpeed = p.speed;
    if (p.downTimer > 0) {
      p.downTimer = Math.max(0, p.downTimer - dt);
      walkingSpeed = 0;
    } else if (p.isPolice && p.hostile) {
      p.heading = Math.atan2(toPlayer.z, toPlayer.x);
      if (playerDistance > 10) {
        walkingSpeed = 3.2;
      } else if (actor.distanceTo(p.mesh.position) < 19 &&
          canWitnessCrime(p.mesh.position, p.mesh.rotation.y, actor, 19)) {
        walkingSpeed = 0;
        p.attackTimer -= dt;
        if (p.attackTimer <= 0) {
          p.attackTimer = 1.45;
          p.swingTimer = 0.18;
          showPoliceShot(p, actor);
          damagePlayer(7, p.mesh.position, 2.8);
        }
      } else {
        walkingSpeed = 0;
      }
    } else if (p.hostile && !inCar && playerDistance < 22) {
      if (playerDistance > 1.65) {
        p.heading = Math.atan2(toPlayer.z, toPlayer.x);
        walkingSpeed = 2.6;
      } else {
        walkingSpeed = 0;
        p.attackTimer -= dt;
        if (p.attackTimer <= 0) {
          p.attackTimer = 1.05;
          p.swingTimer = 0.28;
          damagePlayer(12, p.mesh.position, 6);
        }
      }
    } else if (p.walkRoute?.length) {
      p.walkPause = Math.max(0, p.walkPause - dt);
      const walkTarget = p.walkRoute[p.walkRouteIndex];
      const toWalkTarget = walkTarget.clone().sub(p.mesh.position);
      if (toWalkTarget.length() < 0.9) {
        walkingSpeed = 0;
        if (p.walkPause <= 0) {
          p.walkRouteIndex = p.walkRouteIndex >= p.walkRoute.length - 1 ? 1 : p.walkRouteIndex + 1;
          p.walkPause = 1.2 + (p.phase % 2);
        }
      } else {
        p.heading = Math.atan2(toWalkTarget.z, toWalkTarget.x);
        walkingSpeed = p.speed;
      }
      p.attackTimer = Math.min(p.attackTimer + dt, 0.5);
    } else {
      p.heading += Math.sin(clock.elapsedTime * 0.3 + p.speed) * dt * 0.08;
      p.attackTimer = Math.min(p.attackTimer + dt, 0.5);
    }
    const nextX = p.mesh.position.x + Math.cos(p.heading) * walkingSpeed * dt + p.knockback.x * dt;
    const nextZ = p.mesh.position.z + Math.sin(p.heading) * walkingSpeed * dt + p.knockback.z * dt;
    p.knockback.multiplyScalar(Math.max(0, 1 - dt * 5));
    if (!isBlockedAt(nextX, nextZ, 0.35) && !isVehicleBlockedAt(nextX, nextZ, 0.35)) {
      p.mesh.position.x = nextX;
      p.mesh.position.z = nextZ;
    } else {
      if (!p.hostile) p.heading += Math.PI * (0.65 + Math.random() * 0.7);
    }
    p.mesh.rotation.y = Math.atan2(Math.cos(p.heading), Math.sin(p.heading));
    const gait = walkingSpeed > 0 ? Math.sin(clock.elapsedTime * (5 + walkingSpeed) + p.phase) * 0.42 : 0;
    p.rig.legs[0].rotation.x = gait;
    p.rig.legs[1].rotation.x = -gait;
    p.rig.knees[0].rotation.x = Math.max(0, -gait) * 0.55;
    p.rig.knees[1].rotation.x = Math.max(0, gait) * 0.55;
    p.rig.arms[0].rotation.x = p.isPolice && p.hostile
      ? -0.75 - (p.swingTimer > 0 ? 0.08 : 0)
      : -gait * 0.7;
    p.rig.arms[1].rotation.x = p.isPolice && p.hostile ? -1.02 : gait * 0.7;
    p.rig.arms[0].rotation.z = p.isPolice && p.hostile ? -0.18 : 0;
    p.rig.arms[1].rotation.z = p.isPolice && p.hostile ? 0.2 : 0;
    p.rig.elbows[0].rotation.x = p.isPolice && p.hostile ? -0.5 : 0.08 + Math.max(0, gait) * 0.18;
    p.rig.elbows[1].rotation.x = p.isPolice && p.hostile ? -0.55 : 0.08 + Math.max(0, -gait) * 0.18;
    p.swingTimer = Math.max(0, p.swingTimer - dt);
    if (p.swingTimer > 0) {
      const swingArc = Math.sin((1 - p.swingTimer / 0.28) * Math.PI);
      if (!p.isPolice) {
        p.rig.arms[0].rotation.x -= swingArc * 1.2;
        p.rig.elbows[0].rotation.x -= swingArc * 0.8;
      }
    }
    p.rig.torso.position.y = Math.abs(gait) * 0.05;
    p.rig.torso.rotation.x = walkingSpeed > 0 ? Math.max(0, gait) * 0.07 : p.rig.torso.rotation.x * Math.max(0, 1 - dt * 4);
    p.rig.torso.rotation.z = p.downTimer > 0
      ? Math.sin((p.downTimer * 12) + p.phase) * 0.22
      : (walkingSpeed > 0 ? Math.sin(clock.elapsedTime * 2.5 + p.phase) * 0.035 : p.rig.torso.rotation.z * Math.max(0, 1 - dt * 3));
    p.rig.head.rotation.y = p.isPolice && p.hostile
      ? 0
      : Math.sin(clock.elapsedTime * 0.8 + p.phase) * 0.08;
    p.mesh.position.y = p.downTimer > 0 ? 0.12 : 0;
    p.mesh.rotation.z = p.fallDirection * Math.min(1.25, p.downTimer * 2.8);
    if (p.mesh.position.x < -174 || p.mesh.position.x > 295) p.heading = Math.PI - p.heading;
    if (Math.abs(p.mesh.position.z) > 295) p.heading = -p.heading;
  }

  macAura.rotation.z += dt * 0.45;
  updateMacContract();

  if (wanted > 0) {
    for (const police of policeCars) {
      if (!police.active) continue;
      const pursuitTarget = policeHasVisual ? actor : policeLastKnownPosition;
      const toPlayer = pursuitTarget.clone().sub(police.mesh.position);
      const distance = toPlayer.length();
      const lightPhase = Math.floor((clock.elapsedTime + police.phase) * 7) % 2 === 0;
      police.lights.userData.red.visible = lightPhase;
      police.lights.userData.blue.visible = !lightPhase;
      if (police.collisionTimer > 0) {
        police.collisionTimer = Math.max(0, police.collisionTimer - dt);
        if (police.collisionTimer === 0) police.speed = police.cruiseSpeed;
      }
      if (distance <= 15) {
        police.deployTimer += dt;
        if (police.deployTimer >= 0.8) {
          deployPoliceOfficer(police, pursuitTarget);
          police.speed = 0;
        }
      } else if (distance > 0.1 && police.collisionTimer === 0 && !police.officer) {
        police.deployTimer = 0;
        const dxToTarget = pursuitTarget.x - police.mesh.position.x;
        const dz = pursuitTarget.z - police.mesh.position.z;
        if (Math.abs(dxToTarget) > Math.abs(dz)) {
          const direction = Math.sign(dxToTarget);
          const lane = Math.round(pursuitTarget.z / 31) * 31 + (direction > 0 ? -3 : 3);
          police.mesh.position.z += THREE.MathUtils.clamp(lane - police.mesh.position.z, -police.speed * dt, police.speed * dt);
          police.mesh.rotation.y = direction > 0 ? Math.PI / 2 : -Math.PI / 2;
          police.mesh.position.x += direction * police.speed * dt;
        } else {
          const direction = Math.sign(dz);
          const lane = Math.round(pursuitTarget.x / 31) * 31 + (direction > 0 ? 3 : -3);
          police.mesh.position.x += THREE.MathUtils.clamp(lane - police.mesh.position.x, -police.speed * dt, police.speed * dt);
          police.mesh.rotation.y = direction > 0 ? 0 : Math.PI;
          police.mesh.position.z += direction * police.speed * dt;
        }
      }
    }
    const policeUnits = [
      ...policeCars.filter(police => police.active && police.mesh.visible).map(police => police.mesh.position),
      ...pedestrians.filter(officer => officer.isPolice && officer.hostile && officer.mesh.visible && officer.health > 0)
        .map(officer => officer.mesh.position)
    ];
    const closestPoliceDistance = policeUnits.reduce(
      (closest, position) => Math.min(closest, actor.distanceTo(position)),
      Infinity
    );
    if (!policeHasVisual &&
        actor.distanceTo(policeLastKnownPosition) > 38 &&
        closestPoliceDistance > 38) {
      wanted = 0;
      clearPolicePursuit();
      updateStatus();
      toast('YOU LOST THE COPS — THEY LOST YOUR TRAIL');
    }
  }
  resolveVehicleCollisions();
  if (health <= 0) {
    health = 100;
    cash = Math.max(0, cash - 500);
    wanted = 0;
    clearPolicePursuit();
    playerMomentum.set(0, 0, 0);
    playerStaggerTimer = 0;
    player.position.set(-14, 0, 5);
    car.position.set(-25.5, 0, -1);
    car.rotation.y = Math.PI / 2;
    carSpeed = 0;
    carVelocity.set(0, 0, 0);
    inCar = false;
    player.visible = true;
    document.getElementById('cash').textContent = '$' + cash.toLocaleString();
    document.getElementById('speedometer').style.display = 'none';
    updateStatus();
    toast('WASTED — $500 HOSPITAL FEE');
  }

  ring.rotation.z += dt * 0.9;
  beam.material.opacity = 0.13 + Math.sin(clock.elapsedTime * 3) * 0.04;
  if (!missionDone && actor.distanceTo(marker.position) < 7) {
    if (missionStage === 0) {
      missionStage = 1;
      marker.position.set(-78, 0, 72);
      ring.material.color.set(0x67e6c1);
      beam.material.color.set(0x67e6c1);
      document.getElementById('missionTitle').textContent = 'HARBOR RELAY';
      document.getElementById('missionText').textContent = 'Package secured — deliver it to Marina Vista';
      toast('PACKAGE SECURED — HEAD TO MARINA VISTA');
    } else {
      missionDone = true;
      cash += 2400;
      marker.visible = false;
      document.getElementById('cash').textContent = '$' + cash.toLocaleString();
      document.getElementById('missionTitle').textContent = 'HARBOR RELAY COMPLETE';
      document.getElementById('missionText').textContent = '$2,400 earned — the city is yours';
      toast('DELIVERY COMPLETE — $2,400');
    }
  }
}

function updateCamera(dt) {
  const activeWeapon = weaponCatalog.find(weapon => weapon.name === currentWeapon);
  const targetFov = 66 - (activeWeapon?.aim.zoom ?? 0) * aimBlend;
  if (Math.abs(camera.fov - targetFov) > 0.02) {
    camera.fov = targetFov;
    camera.updateProjectionMatrix();
  }
  const actor = inCar ? car : player;
  const target = actor.position.clone();
  target.y += inCar ? 1.45 : 1.35 + aimBlend * 0.12;

  if (inCar) {
    player.visible = false;
    firstPersonArms.visible = false;
    const distance = 10.5;
    const desired = target.clone().add(new THREE.Vector3(
      -Math.sin(car.rotation.y) * distance,
      4.8,
      -Math.cos(car.rotation.y) * distance
    ));
    const cameraRay = desired.clone().sub(target);
    cameraRaycaster.set(target, cameraRay.clone().normalize());
    cameraRaycaster.far = cameraRay.length();
    const cameraHits = cameraRaycaster.intersectObjects(buildingColliders.map(building => building.mesh), false);
    if (cameraHits.length) {
      desired.copy(cameraHits[0].point).addScaledVector(cameraRay.normalize(), -0.55);
    }
    camera.position.lerp(desired, 1 - Math.pow(0.001, dt));
    camera.lookAt(target);
    return;
  }

  player.visible = false;
  firstPersonArms.visible = true;
  const eye = target.clone();
  eye.y = player.position.y + 1.88;
  const forward = new THREE.Vector3(Math.sin(yaw), pitch, Math.cos(yaw)).normalize();
  camera.position.lerp(eye, 1 - Math.pow(0.0001, dt));
  camera.lookAt(eye.clone().add(forward.multiplyScalar(60)));
}

function drawCityMap(ctx, w, h, fullScreen = false) {
  const actor = inCar ? car.position : player.position;
  const scale = fullScreen ? Math.min(w, h) / 660 : Math.min(w, h) / 560;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.fillStyle = '#778b71';
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  if (!fullScreen) ctx.translate(-actor.x * scale, -actor.z * scale);

  const mapX = x => x * scale;
  const mapZ = z => z * scale;
  ctx.fillStyle = '#27808b';
  ctx.fillRect(mapX(-262), mapZ(-320), 110 * scale, 640 * scale);
  ctx.fillStyle = '#ceb77f';
  ctx.fillRect(mapX(-172), mapZ(-320), 32 * scale, 640 * scale);

  ctx.fillStyle = '#353a40';
  for (let n = -4; n <= 4; n++) {
    const road = n * 31;
    ctx.fillRect(mapX(road - 9), mapZ(-150), 18 * scale, 300 * scale);
    ctx.fillRect(mapX(-150), mapZ(road - 9), 300 * scale, 18 * scale);
  }
  ctx.strokeStyle = 'rgba(230,216,169,.78)';
  ctx.lineWidth = fullScreen ? 1.5 : 0.7;
  ctx.setLineDash(fullScreen ? [6, 5] : [3, 3]);
  for (let n = -4; n <= 4; n++) {
    const road = n * 31;
    ctx.beginPath();
    ctx.moveTo(mapX(road), mapZ(-148));
    ctx.lineTo(mapX(road), mapZ(148));
    ctx.moveTo(mapX(-148), mapZ(road));
    ctx.lineTo(mapX(148), mapZ(road));
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.fillStyle = '#353a40';
  for (const road of neighborhoodRoads) {
    ctx.fillRect(mapX(134), mapZ(road.z - 4.5), 152 * scale, 9 * scale);
    ctx.strokeStyle = 'rgba(230,216,169,.78)';
    ctx.lineWidth = fullScreen ? 1.5 : 0.7;
    ctx.setLineDash(fullScreen ? [6, 5] : [3, 3]);
    ctx.beginPath();
    ctx.moveTo(mapX(136), mapZ(road.z));
    ctx.lineTo(mapX(284), mapZ(road.z));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = '#597a4f';
  ctx.beginPath();
  ctx.arc(mapX(-32), mapZ(222), 92 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#328c9c';
  ctx.beginPath();
  ctx.arc(mapX(-25), mapZ(226), 19 * scale, 0, Math.PI * 2);
  ctx.fill();

  for (const building of cityBuildings) {
    const footprintColors = {
      bank: '#c18b5c',
      armory: '#657980',
      jewelry: '#c8b36e',
      liquor: '#70946e',
      electronics: '#6895c2',
      grocery: '#7fa55a',
      pharmacy: '#5d9c8b',
      pawn: '#a7895e',
      home: '#c9b894',
      forSaleHome: '#6aa987'
    };
    ctx.fillStyle = footprintColors[building.kind] ?? '#a59c87';
    ctx.fillRect(
      mapX(building.x - building.w / 2) + (building.kind ? 1 : 0),
      mapZ(building.z - building.d / 2) + (building.kind ? 1 : 0),
      building.w * scale - (building.kind ? 2 : 0),
      building.d * scale - (building.kind ? 2 : 0)
    );
    ctx.strokeStyle = building.kind ? '#d9c58f' : 'rgba(35,42,45,.8)';
    ctx.lineWidth = fullScreen ? 1.4 : 0.8;
    ctx.strokeRect(
      mapX(building.x - building.w / 2),
      mapZ(building.z - building.d / 2),
      building.w * scale,
      building.d * scale
    );
    if (building.kind && building.kind !== 'home' && building.kind !== 'building') {
      const buildingNames = {
        bank: 'BANK',
        armory: 'GUN',
        jewelry: 'JEWEL',
        liquor: 'LIQ',
        electronics: 'TECH',
        grocery: 'MKT',
        pharmacy: 'RX',
        pawn: 'PAWN',
        forSaleHome: 'BUY'
      };
      if (!buildingNames[building.kind]) continue;
      const centerX = mapX(building.x);
      const centerZ = mapZ(building.z);
      ctx.font = `700 ${fullScreen ? 11 : 7}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = fullScreen ? 3 : 2;
      ctx.strokeStyle = 'rgba(10,15,20,.9)';
      ctx.strokeText(buildingNames[building.kind], centerX, centerZ);
      ctx.fillStyle = '#fff3d4';
      ctx.fillText(buildingNames[building.kind], centerX, centerZ);
    }
  }

  for (const vehicle of traffic) {
    const x = mapX(vehicle.mesh.position.x), z = mapZ(vehicle.mesh.position.z);
    ctx.fillStyle = '#c9d2d7';
    const length = fullScreen ? 10 : 4;
    const width = fullScreen ? 6 : 2.4;
    ctx.save();
    ctx.translate(x, z);
    ctx.rotate(-vehicle.mesh.rotation.y);
    ctx.fillRect(-width / 2, -length / 2, width, length);
    ctx.restore();
  }
  for (const police of policeCars) {
    if (!police.active) continue;
    const x = mapX(police.mesh.position.x), z = mapZ(police.mesh.position.z);
    ctx.fillStyle = '#ff465b';
    ctx.beginPath();
    ctx.arc(x, z, fullScreen ? 7 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!missionDone) {
    ctx.fillStyle = '#ff59be';
    ctx.beginPath();
    ctx.arc(mapX(marker.position.x), mapZ(marker.position.z), fullScreen ? 9 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const target of robberyTargets) {
    if (target.robbed) continue;
    ctx.fillStyle = target.color;
    ctx.beginPath();
    ctx.arc(mapX(target.marker.position.x), mapZ(target.marker.position.z), fullScreen ? 7 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const macX = mapX(mac.mesh.position.x);
  const macZ = mapZ(mac.mesh.position.z);
  ctx.fillStyle = '#d7b04f';
  ctx.strokeStyle = '#18232b';
  ctx.lineWidth = fullScreen ? 3 : 2;
  ctx.beginPath();
  ctx.arc(macX, macZ, fullScreen ? 8 : 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#18232b';
  ctx.font = `700 ${fullScreen ? 10 : 7}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M', macX, macZ);
  if (activeContract?.status === 'active' && activeContract.target.mesh.visible) {
    const targetX = mapX(activeContract.target.mesh.position.x);
    const targetZ = mapZ(activeContract.target.mesh.position.z);
    ctx.beginPath();
    ctx.arc(targetX, targetZ, fullScreen ? 11 : 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,45,73,.28)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(targetX, targetZ, fullScreen ? 6 : 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ff304f';
    ctx.fill();
    ctx.strokeStyle = '#fff0f1';
    ctx.lineWidth = fullScreen ? 2 : 1;
    ctx.stroke();
  } else if (activeContract?.status === 'return') {
    const returnX = mapX(mac.mesh.position.x);
    const returnZ = mapZ(mac.mesh.position.z);
    ctx.beginPath();
    ctx.arc(returnX, returnZ, fullScreen ? 12 : 8, 0, Math.PI * 2);
    ctx.strokeStyle = '#fff0a5';
    ctx.lineWidth = fullScreen ? 3 : 2;
    ctx.stroke();
  }
  const cameroonX = mapX(gunShopMarker.position.x);
  const cameroonZ = mapZ(gunShopMarker.position.z);
  ctx.fillStyle = '#ffd46a';
  ctx.strokeStyle = '#18232b';
  ctx.lineWidth = fullScreen ? 3 : 2;
  ctx.beginPath();
  ctx.arc(cameroonX, cameroonZ, fullScreen ? 8 : 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#18232b';
  ctx.font = `700 ${fullScreen ? 10 : 7}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', cameroonX, cameroonZ);
  ctx.font = `700 ${fullScreen ? 11 : 7}px Arial`;
  ctx.lineWidth = fullScreen ? 3 : 2;
  ctx.strokeStyle = 'rgba(10,15,20,.9)';
  const cameroonLabelX = cameroonX + (fullScreen ? 0 : 12);
  const cameroonLabelZ = cameroonZ - (fullScreen ? 14 : 9);
  ctx.strokeText(fullScreen ? 'CAMEROON' : 'CAM', cameroonLabelX, cameroonLabelZ);
  ctx.fillStyle = '#fff3d4';
  ctx.fillText(fullScreen ? 'CAMEROON' : 'CAM', cameroonLabelX, cameroonLabelZ);
  ctx.fillStyle = '#c3b27e';
  ctx.fillRect(mapX(289.5), mapZ(-320), 7 * scale, 640 * scale);
  ctx.fillStyle = '#347e8d';
  ctx.fillRect(mapX(296.5), mapZ(-320), 27 * scale, 640 * scale);
  ctx.fillStyle = '#355f40';
  ctx.fillRect(mapX(-132), mapZ(-314), 424 * scale, 10 * scale);
  for (let treeX = -128; treeX <= 288; treeX += 8.5) {
    ctx.beginPath();
    ctx.arc(mapX(treeX), mapZ(-309), fullScreen ? 3.1 : 1.6, 0, Math.PI * 2);
    ctx.fillStyle = '#47784b';
    ctx.fill();
  }
  ctx.restore();

  if (fullScreen) {
    const playerX = w / 2 + actor.x * scale;
    const playerZ = h / 2 + actor.z * scale;
    ctx.fillStyle = '#69e8ff';
    ctx.beginPath();
    ctx.arc(playerX, playerZ, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#10212b';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    ctx.save();
    ctx.fillStyle = '#69e8ff';
    ctx.beginPath();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(Math.PI - yaw);
    ctx.moveTo(0, -8);
    ctx.lineTo(-5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(235,245,250,.92)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  }
}

function drawMini() {
  drawCityMap(mctx, mini.width, mini.height);
}

let mapRefreshTimer = 0;
const targetFrameDuration = 1000 / 30;
let lastFrameTime = 0;
function animate(timestamp = performance.now()) {
  requestAnimationFrame(animate);
  if (timestamp - lastFrameTime < targetFrameDuration) return;
  lastFrameTime = timestamp;
  const dt = Math.min(clock.getDelta(), 0.05);
  mapRefreshTimer += dt;
  update(dt);
  updateActionPrompt();
  updateCamera(dt);
  const districtX = inCar ? car.position.x : player.position.x;
  const neighborhoodBlend = THREE.MathUtils.smoothstep(districtX, 112, 158);
  const desiredSky = neighborhoodBlend > 0.5 ? daytimeSkyTexture : skyTexture;
  if (skyDome.material.map !== desiredSky) {
    skyDome.material.map = desiredSky;
    skyDome.material.needsUpdate = true;
  }
  scene.fog.color.lerpColors(cityFogColor, neighborhoodFogColor, neighborhoodBlend);
  hemi.color.lerpColors(cityHemisphereColor, neighborhoodHemisphereColor, neighborhoodBlend);
  hemi.intensity = THREE.MathUtils.lerp(1.55, 2.3, neighborhoodBlend);
  sun.intensity = THREE.MathUtils.lerp(2.7, 3.8, neighborhoodBlend);
  sun.color.setRGB(1, 0.76 + neighborhoodBlend * 0.16, 0.61 + neighborhoodBlend * 0.23);
  skyDome.position.copy(camera.position);
  ocean.position.y = -0.03 + Math.sin(clock.elapsedTime * 0.7) * 0.05;
  ocean.rotation.z = Math.sin(clock.elapsedTime * 0.2) * 0.001;
  river.position.y = -0.018 + Math.sin(clock.elapsedTime * 0.52 + 1.2) * 0.025;
  river.rotation.z = Math.sin(clock.elapsedTime * 0.16) * 0.0007;
  if (mapRefreshTimer >= 0.1) {
    mapRefreshTimer = 0;
    drawMini();
    if (mapOpen) drawCityMap(fullMapContext, fullMapCanvas.width, fullMapCanvas.height, true);
  }
  renderer.render(scene, camera);
}

updateStatus();
requestAnimationFrame(animate);
