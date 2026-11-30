import * as THREE from 'three';
import { BuildingDef, VehicleKind } from './types';
import { BRIDGE_DECK_Y, BRIDGE_HALF_W, RIVER_HALF_W } from './worldData';

export interface CharacterRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  gunMesh?: THREE.Object3D;
  muzzleFlash?: THREE.Mesh;
}

export interface VehicleRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  leftDoorPivot?: THREE.Group;
  rightDoorPivot?: THREE.Group;
  mainRotor?: THREE.Object3D;
  tailRotor?: THREE.Object3D;
  riderMesh?: THREE.Object3D;
  redBar?: THREE.Mesh;
  blueBar?: THREE.Mesh;
}

const facadeTextureCache = new Map<string, THREE.CanvasTexture>();

export function createBuildingFacadeTexture(
  baseHex: number,
  accentHex: number,
  isGlass: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const key = `${baseHex.toString(16)}-${accentHex.toString(16)}-${isGlass ? 'g' : 's'}`;
  const existing = facadeTextureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const baseColor = `#${baseHex.toString(16).padStart(6, '0')}`;
  const accentColor = `#${accentHex.toString(16).padStart(6, '0')}`;

  ctx.fillStyle = isGlass ? '#263547' : baseColor;
  ctx.fillRect(0, 0, 256, 512);

  // Solid concrete horizontal floor slabs
  ctx.fillStyle = isGlass ? '#475569' : 'rgba(15, 23, 42, 0.35)';
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(0, y, 256, 6);
  }

  // Solid vertical pillars
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  for (let x = 0; x < 256; x += 42) {
    ctx.fillRect(x, 0, 5, 512);
  }

  // Crisp architectural windows (solid, non-watery)
  for (let row = 0; row < 15; row++) {
    for (let col = 0; col < 6; col++) {
      const wx = 10 + col * 42;
      const wy = 9 + row * 32;
      const lit = (row * 7 + col * 11) % 4 !== 0;
      const warm = (row + col) % 3 === 0;
      if (isGlass) {
        ctx.fillStyle = lit ? '#60a5fa' : '#334155';
        ctx.fillRect(wx, wy, 30, 22);
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fillRect(wx + 2, wy + 2, 8, 18);
      } else {
        ctx.fillStyle = lit ? (warm ? '#fde68a' : '#bae6fd') : '#1e293b';
        ctx.fillRect(wx, wy, 26, 19);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.strokeRect(wx, wy, 26, 19);
      }
    }
  }

  // Street-level trim
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 482, 256, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  facadeTextureCache.set(key, tex);
  return tex;
}

export function createSignSprite(text: string, color = '#F8FAFC', bg = 'rgba(11, 15, 23, 0.88)'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 96);

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 72, 12);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = 'bold 36px Oswald, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(11, 2.1, 1);
  return sprite;
}

export function createNameSprite(text: string, color = '#4ADE80'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  ctx.fillStyle = 'rgba(11, 15, 23, 0.84)';
  ctx.beginPath();
  ctx.roundRect(54, 10, 148, 42, 10);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = 'bold 28px Oswald, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 128, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.3, 0.58, 1);
  return sprite;
}

// Detailed GTA 5-style Assault Rifle (very clear in Abhi's hand!)
function createDetailedGun(): { gunGroup: THREE.Group; muzzleFlash: THREE.Mesh } {
  const gunGroup = new THREE.Group();
  const gunSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
  const gunGripMat = new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.7, metalness: 0.1 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
  const goldAccentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.3 });

  // Receiver body
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.17, 0.56), gunSteel);
  receiver.position.set(0, -0.54, 0.28);

  // Stock
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.28), gunGripMat);
  stock.position.set(0, -0.55, -0.08);

  // Long barrel + suppressor shroud
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.52, 10), chromeMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, -0.51, 0.78);

  const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.22, 10), gunGripMat);
  suppressor.rotation.x = Math.PI / 2;
  suppressor.position.set(0, -0.51, 1.02);

  // Curved Magazine + Foregrip + Pistol Grip
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.26, 0.11), goldAccentMat);
  mag.position.set(0, -0.71, 0.36);
  mag.rotation.x = 0.22;

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.09), gunGripMat);
  grip.position.set(0, -0.65, 0.16);
  grip.rotation.x = -0.22;

  // Holographic Red-Dot Optic Scope
  const scopeBase = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.16), gunGripMat);
  scopeBase.position.set(0, -0.43, 0.28);
  const redDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  );
  redDot.position.set(0, -0.42, 0.32);

  // Muzzle Flash Cone (flashes brightly on every gunshot!)
  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.42, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 }),
  );
  muzzleFlash.rotation.x = Math.PI / 2;
  muzzleFlash.position.set(0, -0.51, 1.28);
  muzzleFlash.visible = false;

  gunGroup.add(receiver, stock, barrel, suppressor, mag, grip, scopeBase, redDot, muzzleFlash);
  return { gunGroup, muzzleFlash };
}

// Realistic GTA 5 style Human Anatomy (articulated upper/lower limbs, facial features, realistic clothes)
export function createHumanRig(options: {
  jacketColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  isAbhi?: boolean;
}): CharacterRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: options.skinColor, roughness: 0.65 });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: options.jacketColor,
    roughness: 0.5,
    metalness: 0.08,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: options.isAbhi ? 0xf8fafc : 0xe2e8f0, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: options.pantsColor, roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  const whiteSoleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: options.hairColor, roughness: 0.85 });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090d14 });

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Realistic articulated legs (thigh + knee + shin + sneakers)
  const makeLeg = (offsetX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(offsetX, 0.94, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.28, 6, 12), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.3, 6, 12), pantsMat);
    shin.position.y = -0.58;
    shin.castShadow = true;

    const sneaker = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.17, 6, 10), shoeMat);
    sneaker.rotation.x = Math.PI / 2;
    sneaker.position.set(0, -0.82, 0.07);
    sneaker.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.35), whiteSoleMat);
    sole.position.set(0, -0.89, 0.07);
    pivot.add(thigh, shin, sneaker, sole);
    return pivot;
  };

  const leftLeg = makeLeg(-0.165);
  const rightLeg = makeLeg(0.165);
  bodyPivot.add(leftLeg, rightLeg);

  // Pelvis + Leather Belt & Buckle
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.22, 6, 12), pantsMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.position.y = 0.98;
  bodyPivot.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.255, 0.255, 0.09, 14),
    new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.5 }),
  );
  belt.scale.set(1.06, 1, 0.74);
  belt.position.y = 1.04;
  bodyPivot.add(belt);

  // Anatomical V-tapered Human Torso + Jacket Lapels + Inner Tee
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.245, 0.66, 14), jacketMat);
  chest.position.y = 1.35;
  chest.scale.set(1.08, 1, 0.72);
  chest.castShadow = true;
  bodyPivot.add(chest);

  const innerShirt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.52, 12), shirtMat);
  innerShirt.position.set(0, 1.38, 0.13);
  bodyPivot.add(innerShirt);

  // Rounded anatomical shoulders
  [-0.32, 0.32].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 12), jacketMat);
    sh.position.set(sx, 1.6, 0);
    bodyPivot.add(sh);
  });

  if (options.isAbhi) {
    // Stylish gold chain + tactical watch + sporty backpack
    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.08, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 }),
    );
    buckle.position.set(0, 1.04, 0.2);
    bodyPivot.add(buckle);

    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.016, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.15 }),
    );
    chain.rotation.x = Math.PI / 2.4;
    chain.position.set(0, 1.63, 0.06);
    bodyPivot.add(chain);

    const pack = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.18, 0.26, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }),
    );
    pack.position.set(0, 1.38, -0.25);
    pack.scale.set(1.15, 1, 0.62);
    bodyPivot.add(pack);
  }

  // Articulated Arms (Jacket upper sleeve + skin forearm + anatomical hand)
  const makeArm = (offsetX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(offsetX, 1.59, 0);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 6, 10), jacketMat);
    upperArm.position.y = -0.15;
    upperArm.castShadow = true;

    const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.22, 6, 10), options.isAbhi ? skinMat : jacketMat);
    foreArm.position.y = -0.38;
    foreArm.castShadow = true;

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
    hand.position.y = -0.56;
    hand.scale.set(0.9, 1.1, 0.85);
    pivot.add(upperArm, foreArm, hand);
    return pivot;
  };

  const leftArm = makeArm(-0.37);
  const rightArm = makeArm(0.37);
  bodyPivot.add(leftArm, rightArm);

  // Neck + Sculpted Realistic Human Head + Face Features
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.18, 12), skinMat);
  neck.position.y = 1.72;
  bodyPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), skinMat);
  head.position.y = 1.94;
  head.scale.set(0.92, 1.07, 0.98);
  head.castShadow = true;
  bodyPivot.add(head);

  // Ears
  [-0.2, 0.2].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    ear.position.set(ex, 1.93, -0.01);
    ear.scale.set(0.55, 1.1, 0.8);
    bodyPivot.add(ear);
  });

  // Nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.08, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.92, 0.22);
  bodyPivot.add(nose);

  // Realistic Eyes & Eyebrows
  [-0.075, 0.075].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeWhiteMat);
    sclera.position.set(ex, 1.965, 0.185);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), pupilMat);
    pupil.position.set(ex, 1.965, 0.208);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.022), hairMat);
    brow.position.set(ex, 2.005, 0.195);
    bodyPivot.add(sclera, pupil, brow);
  });

  // Sculpted Hair + Jawline Stubble
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.232, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairTop.position.set(0, 1.98, -0.02);
  hairTop.rotation.x = -0.25;
  bodyPivot.add(hairTop);

  let gunMesh: THREE.Object3D | undefined;
  let muzzleFlash: THREE.Mesh | undefined;

  if (options.isAbhi) {
    // Stylish cropped beard/stubble
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.35),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 }),
    );
    beard.position.set(0, 1.9, 0.04);
    beard.scale.set(0.92, 1.0, 0.98);
    bodyPivot.add(beard);

    // Dark Aviator Shades
    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.075, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.85, roughness: 0.12 }),
    );
    shades.position.set(0, 1.97, 0.2);
    bodyPivot.add(shades);

    const { gunGroup, muzzleFlash: flash } = createDetailedGun();
    gunGroup.visible = false;
    rightArm.add(gunGroup);
    gunMesh = gunGroup;
    muzzleFlash = flash;

    const tag = createNameSprite('ABHI', '#4ADE80');
    tag.position.set(0, 2.8, 0);
    group.add(tag);
  }

  return { group, bodyPivot, leftArm, rightArm, leftLeg, rightLeg, gunMesh, muzzleFlash };
}

export function createVehicleRig(
  kind: VehicleKind,
  colorHex: number,
  stripeHex?: number,
): VehicleRig {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.22,
    metalness: 0.45,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7, metalness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.1,
    metalness: 0.75,
    transparent: true,
    opacity: 0.55,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.9, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 1.2,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.9,
  });

  // Reusable seated Abhi driver silhouette (visible inside vehicles & helicopter!)
  const makeSeatedDriver = (yOffset: number, zOffset: number) => {
    const rider = new THREE.Group();
    const riderJacket = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
    const riderSkin = new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.7 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.55, 10), riderJacket);
    torso.position.set(0, yOffset, zOffset);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), riderSkin);
    head.position.set(0, yOffset + 0.44, zOffset + 0.03);
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      darkTrimMat,
    );
    hair.position.set(0, yOffset + 0.48, zOffset + 0.01);
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.08), darkTrimMat);
    shades.position.set(0, yOffset + 0.46, zOffset + 0.2);
    rider.add(torso, head, hair, shades);
    rider.visible = false;
    group.add(rider);
    return rider;
  };

  const makeWheel = (wx: number, wy: number, wz: number, radius: number, width: number) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.03, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    wGroup.add(tire, rim);
    wheels.push(wGroup);
    group.add(wGroup);
  };

  // Military Tank (Armored Tracks + Turret + 120mm Cannon!)
  if (kind === 'tank') {
    const armorMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.72, metalness: 0.35 });
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9, metalness: 0.2 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.75 });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 6.8),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);

    // Armored Left & Right Treads + 8 Road Wheels
    [-1.48, 1.48].forEach((tx) => {
      const trackHousing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.85, 5.6), trackMat);
      trackHousing.position.set(tx, 0.52, 0);
      trackHousing.castShadow = true;
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.38, 5.75), armorMat);
      skirt.position.set(tx, 0.94, 0);
      group.add(trackHousing, skirt);
    });
    for (const wz of [2.1, 0.7, -0.7, -2.1]) {
      makeWheel(-1.48, 0.44, wz, 0.44, 0.8);
      makeWheel(1.48, 0.44, wz, 0.44, 0.8);
    }

    // Main Armored Hull + Sloped Front Glacis
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.95, 5.35), armorMat);
    hull.position.set(0, 1.05, 0);
    hull.castShadow = true;
    hull.receiveShadow = true;

    const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.55, 1.1), armorMat);
    frontSlope.position.set(0, 1.12, 2.5);
    frontSlope.rotation.x = 0.42;

    const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.32, 1.35), trackMat);
    rearDeck.position.set(0, 1.56, -1.75);
    group.add(hull, frontSlope, rearDeck);

    // Rotating Turret + Commander Cupola + 120mm Cannon Barrel
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.38, 0.78, 8), armorMat);
    turret.position.set(0, 1.88, 0.25);
    turret.castShadow = true;

    const turretCheek = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.65, 2.35), armorMat);
    turretCheek.position.set(0, 1.86, 0.15);
    turretCheek.castShadow = true;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 3.85, 12), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 1.92, 2.75);
    barrel.castShadow = true;

    const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.42, 12), trackMat);
    muzzleBrake.rotation.x = Math.PI / 2;
    muzzleBrake.position.set(0, 1.92, 4.65);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.6, 6), steelMat);
    antenna.position.set(-0.75, 2.95, -0.75);

    // Commander Hatch (hinged open/close)
    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-0.45, 2.26, 0.1);
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 10), steelMat);
    hatch.position.set(0.45, 0, 0);
    leftDoorPivot.add(hatch);

    // Dual Armored Headlights + Taillights
    [-0.9, 0.9].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.1), headlightMat);
      hl.position.set(lx, 1.24, 2.75);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.1), tailLightMat);
      tl.position.set(lx, 1.22, -2.7);
      group.add(hl, tl);
    });

    group.add(turret, turretCheek, barrel, muzzleBrake, antenna, leftDoorPivot);
    const riderMesh = makeSeatedDriver(2.25, 0.1);
    return { group, wheels, leftDoorPivot, riderMesh };
  }

  // Flyable 3D Helicopter!
  if (kind === 'helicopter') {
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    group.add(shadow);

    // Landing skids
    [-1.25, 1.25].forEach((sx) => {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 8), rimMat);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, 0.14, 0.2);
      const strut1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), rimMat);
      strut1.position.set(sx * 0.85, 0.52, 1.1);
      strut1.rotation.z = sx > 0 ? 0.35 : -0.35;
      const strut2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), rimMat);
      strut2.position.set(sx * 0.85, 0.52, -0.8);
      strut2.rotation.z = sx > 0 ? 0.35 : -0.35;
      group.add(skid, strut1, strut2);
    });

    // Main Cabin Hull + Open Doorway Cockpit
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 3.8), bodyMat);
    hull.position.set(0, 1.55, 0);
    hull.castShadow = true;
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.18, 16, 12), glassMat);
    canopy.scale.set(0.95, 0.72, 1.25);
    canopy.position.set(0, 1.62, 1.4);
    const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 4.4), bodyMat);
    tailBoom.position.set(0, 1.85, -3.7);
    tailBoom.castShadow = true;
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 0.9), bodyMat);
    tailFin.position.set(0, 2.35, -5.6);
    group.add(hull, canopy, tailBoom, tailFin);

    // Side Doors (hinged open/close!)
    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-1.18, 1.55, 1.35);
    const lDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 1.5), bodyMat);
    lDoor.position.set(0, 0, -0.75);
    leftDoorPivot.add(lDoor);

    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(1.18, 1.55, 1.35);
    const rDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 1.5), bodyMat);
    rDoor.position.set(0, 0, -0.75);
    rightDoorPivot.add(rDoor);
    group.add(leftDoorPivot, rightDoorPivot);

    // Twin side minigun pods
    [-1.4, 1.4].forEach((gx) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.5, 8), darkTrimMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(gx, 1.05, 0.6);
      group.add(pod);
    });

    // Overhead Main Rotor
    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 2.55, 0.1);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.45, 8), rimMat);
    mast.position.y = -0.15;
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.06, 0.34), darkTrimMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 10.5), darkTrimMat);
    mainRotor.add(mast, blade1, blade2);
    group.add(mainRotor);

    // Tail Rotor
    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.24, 2.55, -5.65);
    const tBlade1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.6, 0.16), rimMat);
    const tBlade2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 1.6), rimMat);
    tailRotor.add(tBlade1, tBlade2);
    group.add(tailRotor);

    const riderMesh = makeSeatedDriver(1.5, 0.8);
    return { group, wheels, leftDoorPivot, rightDoorPivot, mainRotor, tailRotor, riderMesh };
  }

  if (kind === 'sportbike' || kind === 'cruiserbike') {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 3.2),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);

    makeWheel(0, 0.42, 1.05, 0.42, 0.24);
    makeWheel(0, 0.42, -1.05, 0.42, 0.26);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 1.65), darkTrimMat);
    frame.position.set(0, 0.62, 0);
    frame.castShadow = true;
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.72, 6, 10), bodyMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.96, 0.2);
    tank.castShadow = true;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.72), darkTrimMat);
    seat.position.set(0, 0.94, -0.52);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 8), rimMat);
    fork.position.set(0, 0.85, 0.86);
    fork.rotation.x = -0.3;
    const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), rimMat);
    bars.rotation.z = Math.PI / 2;
    bars.position.set(0, 1.25, 0.72);
    const headLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), headlightMat);
    headLamp.position.set(0, 1.06, 1.04);
    group.add(frame, tank, seat, fork, bars, headLamp);

    const riderMesh = makeSeatedDriver(1.38, -0.2);
    return { group, wheels, riderMesh };
  }

  if (kind === 'semi') {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 9.6),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);

    makeWheel(-1.42, 0.56, 3.2, 0.56, 0.38);
    makeWheel(1.42, 0.56, 3.2, 0.56, 0.38);
    makeWheel(-1.42, 0.56, 0.5, 0.56, 0.38);
    makeWheel(1.42, 0.56, 0.5, 0.56, 0.38);
    makeWheel(-1.42, 0.56, -3.2, 0.56, 0.38);
    makeWheel(1.42, 0.56, -3.2, 0.56, 0.38);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 1.8), bodyMat);
    hood.position.set(0, 1.25, 3.3);
    hood.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.35, 2.1), bodyMat);
    cab.position.set(0, 1.8, 1.55);
    cab.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.82, 0.12), glassMat);
    windshield.position.set(0, 2.2, 2.62);
    group.add(hood, cab, windshield);

    // Hinged Semi Doors
    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-1.39, 1.5, 2.2);
    const lDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 1.3), bodyMat);
    lDoor.position.set(0, 0, -0.65);
    leftDoorPivot.add(lDoor);

    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(1.39, 1.5, 2.2);
    const rDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 1.3), bodyMat);
    rDoor.position.set(0, 0, -0.65);
    rightDoorPivot.add(rDoor);
    group.add(leftDoorPivot, rightDoorPivot);

    [-1.28, 1.28].forEach((sx) => {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8), rimMat);
      stack.position.set(sx, 2.2, 0.65);
      group.add(stack);
    });

    const trailerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.15 });
    const trailer = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.65, 5.4), trailerMat);
    trailer.position.set(0, 2.0, -2.1);
    trailer.castShadow = true;
    trailer.receiveShadow = true;
    group.add(trailer);

    [-0.95, 0.95].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.1), headlightMat);
      hl.position.set(lx, 0.95, 4.21);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.1), tailLightMat);
      tl.position.set(lx, 0.95, -4.81);
      group.add(hl, tl);
    });

    return { group, wheels, leftDoorPivot, rightDoorPivot };
  }

  if (kind === 'pickup') {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 6.2),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);

    makeWheel(-1.26, 0.52, 1.85, 0.52, 0.36);
    makeWheel(1.26, 0.52, 1.85, 0.52, 0.36);
    makeWheel(-1.26, 0.52, -1.75, 0.52, 0.36);
    makeWheel(1.26, 0.52, -1.75, 0.52, 0.36);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.9, 5.5), bodyMat);
    chassis.position.set(0, 0.98, 0);
    chassis.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.85, 2.1), bodyMat);
    cab.position.set(0, 1.82, 0.55);
    cab.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.65, 0.12), glassMat);
    windshield.position.set(0, 1.8, 1.6);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 2.2), darkTrimMat);
    bed.position.set(0, 1.32, -1.55);
    group.add(chassis, cab, windshield, bed);

    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-1.24, 1.25, 1.25);
    const lDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 1.35), bodyMat);
    lDoor.position.set(0, 0, -0.68);
    leftDoorPivot.add(lDoor);

    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(1.24, 1.25, 1.25);
    const rDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 1.35), bodyMat);
    rDoor.position.set(0, 0, -0.68);
    rightDoorPivot.add(rDoor);
    group.add(leftDoorPivot, rightDoorPivot);

    [-0.85, 0.85].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.1), headlightMat);
      hl.position.set(lx, 0.95, 2.76);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.1), tailLightMat);
      tl.position.set(lx, 0.95, -2.76);
      group.add(hl, tl);
    });

    return { group, wheels, leftDoorPivot, rightDoorPivot };
  }

  // Cars, SUVs, Convertibles, Police Cruisers (with hinged Doors!)
  const isPolice = kind === 'police';
  const isSuv = kind === 'suv';
  const isConvertible = kind === 'convertible';
  const length = isSuv ? 5.2 : 4.9;
  const width = isSuv ? 2.45 : 2.3;

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.5, length + 0.6),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  makeWheel(-width / 2 - 0.02, 0.42, length * 0.32, 0.42, 0.3);
  makeWheel(width / 2 + 0.02, 0.42, length * 0.32, 0.42, 0.3);
  makeWheel(-width / 2 - 0.02, 0.42, -length * 0.32, 0.42, 0.3);
  makeWheel(width / 2 + 0.02, 0.42, -length * 0.32, 0.42, 0.3);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(width, 0.72, length), bodyMat);
  hull.position.set(0, 0.72, 0);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  const doorColorMat = isPolice
    ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    : bodyMat;

  // Hinged Left & Right Doors (swing open smoothly when Abhi enters or exits!)
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-width / 2 - 0.02, 0.82, 0.75);
  const lDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 1.55), doorColorMat);
  lDoorPanel.position.set(0, 0, -0.78);
  const lDoorWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.2), glassMat);
  lDoorWin.position.set(0, 0.52, -0.82);
  leftDoorPivot.add(lDoorPanel);
  if (!isConvertible) leftDoorPivot.add(lDoorWin);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(width / 2 + 0.02, 0.82, 0.75);
  const rDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 1.55), doorColorMat);
  rDoorPanel.position.set(0, 0, -0.78);
  const rDoorWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.2), glassMat);
  rDoorWin.position.set(0, 0.52, -0.82);
  rightDoorPivot.add(rDoorPanel);
  if (!isConvertible) rightDoorPivot.add(rDoorWin);
  group.add(leftDoorPivot, rightDoorPivot);

  if (stripeHex !== undefined && !isPolice) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.04, length - 0.1),
      new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.35 }),
    );
    stripe.position.set(0, 1.09, 0);
    group.add(stripe);
  }

  let riderMesh: THREE.Object3D | undefined;
  if (!isConvertible) {
    const cabinMat = isPolice
      ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
      : bodyMat;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.84, isSuv ? 0.76 : 0.6, length * 0.48),
      cabinMat,
    );
    cabin.position.set(0, isSuv ? 1.44 : 1.36, -0.2);
    cabin.castShadow = true;
    group.add(cabin);
  } else {
    const seats = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.78, 0.35, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }),
    );
    seats.position.set(0, 1.12, -0.25);
    group.add(seats);
    riderMesh = makeSeatedDriver(1.25, -0.15);
  }

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, 0.48, 0.12), glassMat);
  windshield.position.set(0, 1.32, length * 0.22);
  windshield.rotation.x = -0.35;
  group.add(windshield);

  [-width * 0.34, width * 0.34].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.1), headlightMat);
    hl.position.set(lx, 0.76, length / 2 + 0.02);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.1), tailLightMat);
    tl.position.set(lx, 0.76, -length / 2 - 0.02);
    group.add(hl, tl);
  });

  if (isPolice) {
    const pushbar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, 0.42, 0.22), darkTrimMat);
    pushbar.position.set(0, 0.68, length / 2 + 0.12);
    group.add(pushbar);

    const redBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.18, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 }),
    );
    redBar.position.set(-0.36, 1.75, -0.15);
    const blueBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.18, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1.5 }),
    );
    blueBar.position.set(0.36, 1.75, -0.15);
    group.add(redBar, blueBar);

    return { group, wheels, leftDoorPivot, rightDoorPivot, redBar, blueBar };
  }

  return { group, wheels, leftDoorPivot, rightDoorPivot, riderMesh };
}

// Helper: Exterior Steel Climb Ladder so Abhi can visibly climb onto roofs!
function addClimbLadder(group: THREE.Group, x: number, z: number, height: number) {
  const railMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.4 });
  [-0.38, 0.38].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, height + 0.6, 6), railMat);
    rail.position.set(x + rx, (height + 0.6) / 2, z);
    group.add(rail);
  });
  const rungCount = Math.floor(height / 1.1);
  for (let i = 1; i <= rungCount; i++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.78, 6), railMat);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(x, i * 1.1, z);
    group.add(rung);
  }
}

export function createBuildingMesh(
  b: BuildingDef,
  maxAnisotropy: number,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(b.x, 0, b.z);

  if (b.isPark) {
    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, 0.22, b.d),
      new THREE.MeshStandardMaterial({ color: 0x1e6b3e, roughness: 0.92 }),
    );
    lawn.position.y = 0.11;
    lawn.receiveShadow = true;
    group.add(lawn);

    const pathMat = new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.85 });
    const pathX = new THREE.Mesh(new THREE.BoxGeometry(b.w - 2, 0.26, 4.2), pathMat);
    pathX.position.y = 0.13;
    const pathZ = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.26, b.d - 2), pathMat);
    pathZ.position.y = 0.13;
    group.add(pathX, pathZ);

    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(5.2, 5.6, 1.0, 20),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.6 }),
    );
    basin.position.y = 0.5;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(4.5, 4.5, 1.05, 20),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.1, metalness: 0.35 }),
    );
    water.position.y = 0.52;
    group.add(basin, water);

    if (b.label) {
      const sign = createSignSprite(b.label, '#4ADE80');
      sign.position.set(0, 7, 0);
      group.add(sign);
    }
    return group;
  }

  // Signature India Gate Arch Monument (New Delhi Square) — solid pillars, open center arch!
  if (b.style === 'indiaGate') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6b07c, roughness: 0.8 });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x9a6b3d, roughness: 0.75 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.6, b.d), darkStoneMat);
    base.position.y = 0.3;
    base.receiveShadow = true;
    group.add(base);

    // Two massive sandstone piers forming an open central ceremonial arch
    [-b.w * 0.28, b.w * 0.28].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.28, b.h - 4, b.d * 0.55), stoneMat);
      pier.position.set(px, (b.h - 4) / 2 + 0.6, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      group.add(pier);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.86, 5.2, b.d * 0.6), stoneMat);
    lintel.position.y = b.h - 1.5;
    lintel.castShadow = true;
    const dome = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.62, 2.2, b.d * 0.42), darkStoneMat);
    dome.position.y = b.h + 1.9;
    // Amar Jawan Flame
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.7, 1.8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 }),
    );
    flame.position.set(0, 2.1, 0);
    const sign = createSignSprite('INDIA GATE', '#FDBA74');
    sign.position.set(0, b.h + 6, b.d * 0.35);
    addClimbLadder(group, b.w * 0.42, b.d * 0.28 + 0.2, b.h);
    group.add(lintel, dome, flame, sign);
    return group;
  }

  // Signature Burj Khalifa (Dubai Marina) — Towering stepped glass supertall!
  if (b.style === 'burjDubai') {
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.72, roughness: 0.18 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.25 });

    // Walk-in Lobby Base + Tall Stepped Tiers
    const lobby = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), glassMat);
    lobby.position.y = b.h / 2;
    lobby.castShadow = true;
    lobby.receiveShadow = true;
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.34, b.w * 0.44, 34, 8), glassMat);
    tier1.position.y = b.h + 17;
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.2, b.w * 0.3, 28, 8), steelMat);
    tier2.position.y = b.h + 48;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 1.8, 26, 8), steelMat);
    spire.position.y = b.h + 74;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    beacon.position.y = b.h + 87;
    const sign = createSignSprite('BURJ DUBAI', '#38BDF8');
    sign.position.set(0, 12, b.d / 2 + 2);
    addClimbLadder(group, b.w / 2 - 2, b.d / 2 + 0.3, b.h);
    group.add(lobby, tier1, tier2, spire, beacon, sign);
    return group;
  }

  // Signature CN Tower (Toronto Canada)
  if (b.style === 'cnTower') {
    const concMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 });
    const podMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.25 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.35 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(b.w, 8, b.d), concMat);
    base.position.y = 4;
    base.castShadow = true;
    base.receiveShadow = true;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.2, b.h - 8, 12), concMat);
    shaft.position.y = 8 + (b.h - 8) / 2;
    shaft.castShadow = true;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 8.2, 6.5, 18), podMat);
    pod.position.y = b.h - 6;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.45, 8, 24), redMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = b.h - 6;
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 1.4, 24, 8), concMat);
    needle.position.y = b.h + 10;
    const sign = createSignSprite('CN TOWER CANADA', '#F87171');
    sign.position.set(0, 11, b.d / 2 + 2);
    addClimbLadder(group, b.w / 2 - 2, b.d / 2 + 0.3, 8);
    group.add(base, shaft, pod, ring, needle, sign);
    return group;
  }

  // Signature Kremlin / St. Basil Cathedral (Moscow Russia)
  if (b.style === 'kremlin') {
    const brickMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 });

    const wall = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), brickMat);
    wall.position.y = b.h / 2;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // 5 colorful Russian Onion Domes on roof
    const domeSpecs = [
      { dx: 0, dz: 0, r: 5.5, h: 12, mat: goldMat },
      { dx: -11, dz: -8, r: 3.8, h: 8, mat: blueMat },
      { dx: 11, dz: -8, r: 3.8, h: 8, mat: greenMat },
      { dx: -11, dz: 8, r: 3.8, h: 8, mat: greenMat },
      { dx: 11, dz: 8, r: 3.8, h: 8, mat: blueMat },
    ];
    for (const ds of domeSpecs) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(ds.r * 0.72, ds.r * 0.8, ds.h, 12), brickMat);
      tower.position.set(ds.dx, b.h + ds.h / 2, ds.dz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(ds.r, 14, 12), ds.mat);
      bulb.position.set(ds.dx, b.h + ds.h + ds.r * 0.6, ds.dz);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(ds.r * 0.45, ds.r * 1.4, 10), goldMat);
      tip.position.set(ds.dx, b.h + ds.h + ds.r * 1.5, ds.dz);
      group.add(tower, bulb, tip);
    }
    const sign = createSignSprite('KREMLIN RUSSIA', '#FACC15');
    sign.position.set(0, 10, b.d / 2 + 2);
    addClimbLadder(group, b.w / 2 - 2, b.d / 2 + 0.3, b.h);
    group.add(sign);
    return group;
  }

  const isGlass = b.style === 'glassTower';
  const facadeTex = createBuildingFacadeTexture(b.color, b.accentColor, isGlass, maxAnisotropy);
  facadeTex.repeat.set(Math.max(1, Math.round(b.w / 14)), Math.max(1, Math.round(b.h / 14)));

  const wallMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: isGlass ? 0.35 : 0.7,
    metalness: isGlass ? 0.45 : 0.12,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.85,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: b.accentColor,
    emissive: b.accentColor,
    emissiveIntensity: 0.38,
    roughness: 0.35,
  });

  if (b.walkInDoor) {
    // REAL WALK-IN BUILDING WITH OPEN FRONT GATE + TILED INTERIOR + SOLID ROOF!
    const wallThick = 1.6;
    const doorW = b.doorWidth ?? 7;
    const doorH = 5.2;
    const sideFrontW = Math.max(2, (b.w - doorW) / 2);

    // Interior Tiled Floor
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(b.w - 0.6, 0.24, b.d - 0.6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }),
    );
    floor.position.y = 0.12;
    floor.receiveShadow = true;
    group.add(floor);

    // Back wall
    const backW = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, wallThick), wallMat);
    backW.position.set(0, b.h / 2, -b.d / 2 + wallThick / 2);
    backW.castShadow = true;
    backW.receiveShadow = true;

    // Left & Right walls
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(wallThick, b.h, b.d), wallMat);
    leftW.position.set(-b.w / 2 + wallThick / 2, b.h / 2, 0);
    leftW.castShadow = true;
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(wallThick, b.h, b.d), wallMat);
    rightW.position.set(b.w / 2 - wallThick / 2, b.h / 2, 0);
    rightW.castShadow = true;

    // Front wall split around the open GATE!
    const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(sideFrontW, b.h, wallThick), wallMat);
    frontLeft.position.set(-b.w / 2 + sideFrontW / 2, b.h / 2, b.d / 2 - wallThick / 2);
    frontLeft.castShadow = true;
    const frontRight = new THREE.Mesh(new THREE.BoxGeometry(sideFrontW, b.h, wallThick), wallMat);
    frontRight.position.set(b.w / 2 - sideFrontW / 2, b.h / 2, b.d / 2 - wallThick / 2);
    frontRight.castShadow = true;

    // Lintel above the open Gate
    const lintelH = Math.max(2, b.h - doorH);
    const frontLintel = new THREE.Mesh(new THREE.BoxGeometry(doorW, lintelH, wallThick), wallMat);
    frontLintel.position.set(0, doorH + lintelH / 2, b.d / 2 - wallThick / 2);

    // Glowing Gate Arch Frame
    const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.6, 0.45, wallThick + 0.6), trimMat);
    gateFrame.position.set(0, doorH, b.d / 2 - wallThick / 2);

    // Solid Walkable Roof Slab at y = b.h
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.8, b.d), roofMat);
    roofSlab.position.y = b.h - 0.4;
    roofSlab.receiveShadow = true;
    roofSlab.castShadow = true;

    // Interior Furniture (Counter / Desks / Warm Interior Lamp)
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.45, 1.3, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 }),
    );
    counter.position.set(0, 0.75, -b.d * 0.22);
    const warmLamp = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.3, 3),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    warmLamp.position.set(0, b.h - 1.1, 0);

    group.add(backW, leftW, rightW, frontLeft, frontRight, frontLintel, gateFrame, roofSlab, counter, warmLamp);
  } else {
    // Solid Non-Walk-in Building
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), [
      wallMat,
      wallMat,
      roofMat,
      roofMat,
      wallMat,
      wallMat,
    ]);
    body.position.y = b.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);
  }

  // Exterior Ladder on front-right corner so Abhi can climb up & down!
  addClimbLadder(group, b.w / 2 - 2.2, b.d / 2 + 0.25, b.h);

  // Rooftop Parapet Trim
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.5, 0.6, b.d + 0.5), trimMat);
  parapet.position.y = b.h + 0.3;
  group.add(parapet);

  if (b.label) {
    const sign = createSignSprite(b.label, b.style === 'market' ? '#4ADE80' : b.style === 'school' ? '#38BDF8' : '#FBBF24');
    sign.position.set(0, Math.min(b.h + 2.5, 10.5), b.d / 2 + 1.4);
    group.add(sign);
  }

  // Market stalls & colorful awnings outside Market
  if (b.style === 'market') {
    const awningMat1 = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 });
    const awningMat2 = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
    [-12, 12].forEach((mx, idx) => {
      const stall = new THREE.Mesh(
        new THREE.BoxGeometry(7, 1.4, 3.2),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }),
      );
      stall.position.set(mx, 0.7, b.d / 2 + 3.2);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.35, 3.8), idx === 0 ? awningMat1 : awningMat2);
      canopy.position.set(mx, 3.2, b.d / 2 + 3.2);
      group.add(stall, canopy);
    });
  } else if (b.style === 'school') {
    // School Flagpole & Courtyard Basketball Hoop
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.16, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 }),
    );
    pole.position.set(-b.w * 0.35, 5, b.d / 2 + 3.5);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.5, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xf97316 }),
    );
    flag.position.set(-b.w * 0.35 + 1.3, 9.0, b.d / 2 + 3.5);
    group.add(pole, flag);
  } else if (b.style === 'tower' || b.style === 'glassTower') {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(5.5, 5.5, 0.25, 20),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }),
    );
    pad.position.y = b.h + 0.18;
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.45, 9, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
    );
    spire.position.set(b.w * 0.22, b.h + 4.5, b.d * 0.2);
    group.add(pad, spire);
  }

  return group;
}

// Steel & Concrete River Bridge with Approach Ramps & Guardrails
export function createBridge3D(bridgeX: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(bridgeX, 0, 0);

  const deckMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.3 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5, roughness: 0.4 });

  const spanLen = RIVER_HALF_W * 2 + 4; // Z = 29..61
  const centerZ = 45;

  // Main elevated bridge road deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_HALF_W * 2, 0.7, spanLen), deckMat);
  deck.position.set(0, BRIDGE_DECK_Y - 0.35, centerZ);
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  // North & South inclined approach ramps (Z = 20..30 and Z = 60..70)
  const rampGeo = new THREE.BoxGeometry(BRIDGE_HALF_W * 2, 0.55, 11);
  const rampN = new THREE.Mesh(rampGeo, deckMat);
  rampN.position.set(0, BRIDGE_DECK_Y * 0.5 - 0.15, centerZ - spanLen / 2 - 4.8);
  rampN.rotation.x = -Math.atan2(BRIDGE_DECK_Y, 10.5);
  rampN.receiveShadow = true;

  const rampS = new THREE.Mesh(rampGeo, deckMat);
  rampS.position.set(0, BRIDGE_DECK_Y * 0.5 - 0.15, centerZ + spanLen / 2 + 4.8);
  rampS.rotation.x = Math.atan2(BRIDGE_DECK_Y, 10.5);
  rampS.receiveShadow = true;
  group.add(rampN, rampS);

  // Guardrails & Suspension Arches along both sides
  [-BRIDGE_HALF_W + 0.4, BRIDGE_HALF_W - 0.4].forEach((gx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.3, spanLen), railMat);
    rail.position.set(gx, BRIDGE_DECK_Y + 0.65, centerZ);
    group.add(rail);

    // Bridge Pillars in water
    [-10, 10].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10.5, 1.1), steelMat);
      pillar.position.set(gx, 4.2, centerZ + pz);
      pillar.castShadow = true;
      group.add(pillar);
    });

    // Overhead Top Chord Beam
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 22), steelMat);
    topBeam.position.set(gx, 9.2, centerZ);
    group.add(topBeam);
  });

  // Cross struts overhead
  [-10, 0, 10].forEach((sz) => {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_HALF_W * 2, 0.6, 0.7), steelMat);
    cross.position.set(0, 9.2, centerZ + sz);
    group.add(cross);
  });

  return group;
}

export function createBench3D(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.4 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.75), woodMat);
  seat.position.y = 0.55;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 0.12), woodMat);
  back.position.set(0, 0.92, -0.32);
  back.rotation.x = -0.15;
  [-1.05, 1.05].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.68), ironMat);
    leg.position.set(lx, 0.275, 0);
    group.add(leg);
  });
  group.add(seat, back);
  return group;
}

export function createDeciduousTree3D(scale = 1): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 4.4, 8), trunkMat);
  trunk.position.y = 2.2;
  trunk.castShadow = true;

  const crown1 = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), leafDark);
  crown1.position.set(0, 5.4, 0);
  crown1.castShadow = true;
  const crown2 = new THREE.Mesh(new THREE.SphereGeometry(1.75, 10, 8), leafLight);
  crown2.position.set(1.1, 4.9, 0.7);
  const crown3 = new THREE.Mesh(new THREE.SphereGeometry(1.65, 10, 8), leafLight);
  crown3.position.set(-1.1, 5.1, -0.6);

  group.add(trunk, crown1, crown2, crown3);
  group.scale.setScalar(scale);
  return group;
}

export function createPalmTree3D(scale = 1): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 7.5, 8), trunkMat);
  trunk.position.y = 3.75;
  trunk.castShadow = true;
  group.add(trunk);

  for (let i = 0; i < 6; i++) {
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 3.6), leafMat);
    const angle = (i * Math.PI) / 3;
    frond.position.set(Math.sin(angle) * 1.6, 7.4, Math.cos(angle) * 1.6);
    frond.rotation.y = angle;
    frond.rotation.x = 0.28;
    frond.castShadow = true;
    group.add(frond);
  }

  group.scale.setScalar(scale);
  return group;
}

export function createChopper3D(): { group: THREE.Group; rotor: THREE.Object3D } {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.8 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 5.2), hullMat);
  body.castShadow = true;
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.3, 1.8), glassMat);
  cockpit.position.set(0, -0.1, 2.1);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 4.6), hullMat);
  tail.position.set(0, 0.25, -4.4);
  group.add(body, cockpit, tail);

  const rotor = new THREE.Group();
  rotor.position.set(0, 1.15, 0);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(11, 0.08, 0.36), bladeMat);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 11), bladeMat);
  rotor.add(b1, b2);
  group.add(rotor);

  return { group, rotor };
}
