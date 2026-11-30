import * as THREE from 'three';
import { BuildingDef, VehicleKind } from './types';

export interface CharacterRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  gunMesh?: THREE.Object3D;
}

export interface VehicleRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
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

  ctx.fillStyle = isGlass ? '#1E293B' : baseColor;
  ctx.fillRect(0, 0, 256, 512);

  // Horizontal concrete slab bands
  ctx.fillStyle = isGlass ? 'rgba(148, 163, 184, 0.35)' : 'rgba(0,0,0,0.24)';
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(0, y, 256, 4);
  }

  // Architectural windows
  for (let row = 0; row < 15; row++) {
    for (let col = 0; col < 6; col++) {
      const wx = 12 + col * 40;
      const wy = 9 + row * 32;
      const lit = (row * 7 + col * 11) % 4 !== 0;
      const warm = (row + col) % 3 === 0;
      if (isGlass) {
        ctx.fillStyle = lit ? 'rgba(125, 211, 252, 0.72)' : 'rgba(56, 189, 248, 0.38)';
        ctx.fillRect(wx - 3, wy - 2, 34, 24);
      } else {
        ctx.fillStyle = lit
          ? warm
            ? 'rgba(253, 224, 130, 0.78)'
            : 'rgba(148, 210, 255, 0.65)'
          : 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(wx, wy, 26, 20);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 2;
        ctx.strokeRect(wx, wy, 26, 20);
      }
    }
  }

  // Storefront awning band
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 480, 256, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  facadeTextureCache.set(key, tex);
  return tex;
}

export function createNameSprite(text: string, color = '#4ADE80'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  ctx.fillStyle = 'rgba(11, 15, 23, 0.82)';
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

// Smooth organic human rig (no boxy robot cubes!)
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

  const skinMat = new THREE.MeshStandardMaterial({ color: options.skinColor, roughness: 0.7 });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: options.jacketColor,
    roughness: 0.52,
    metalness: 0.08,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: options.pantsColor, roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  const whiteSoleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: options.hairColor, roughness: 0.85 });

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.6, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Smooth organic legs (Capsule thighs/calves + rounded sneakers)
  const makeLeg = (offsetX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(offsetX, 0.92, 0);

    const legCapsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.58, 6, 10), pantsMat);
    legCapsule.position.y = -0.38;
    legCapsule.castShadow = true;
    pivot.add(legCapsule);

    const sneaker = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 4, 8), shoeMat);
    sneaker.rotation.x = Math.PI / 2;
    sneaker.position.set(0, -0.8, 0.06);
    sneaker.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.34), whiteSoleMat);
    sole.position.set(0, -0.87, 0.06);
    pivot.add(sneaker, sole);
    return pivot;
  };

  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  bodyPivot.add(leftLeg, rightLeg);

  // Pelvis / Waist belt
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.2, 6, 12), pantsMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.position.y = 0.96;
  bodyPivot.add(pelvis);

  // Contoured Human Torso (Tapered cylinder + rounded shoulders)
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.68, 12), jacketMat);
  chest.position.y = 1.32;
  chest.scale.set(1.08, 1, 0.72);
  chest.castShadow = true;
  bodyPivot.add(chest);

  // Rounded shoulders
  [-0.31, 0.31].forEach((sx) => {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 10), jacketMat);
    sh.position.set(sx, 1.58, 0);
    bodyPivot.add(sh);
  });

  if (options.isAbhi) {
    // Inner white shirt + stylish jacket collar
    const innerTee = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.1, 0.44, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 }),
    );
    innerTee.position.set(0, 1.39, 0.12);
    bodyPivot.add(innerTee);

    // Subtle sporty backpack for Free Fire / Spider-Man action vibe
    const pack = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.18, 0.28, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }),
    );
    pack.position.set(0, 1.38, -0.24);
    pack.scale.set(1.15, 1, 0.65);
    bodyPivot.add(pack);
  }

  // Smooth organic arms (Capsule sleeves + spherical hands)
  const makeArm = (offsetX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(offsetX, 1.58, 0);

    const armCapsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.44, 6, 10), jacketMat);
    armCapsule.position.y = -0.26;
    armCapsule.castShadow = true;
    pivot.add(armCapsule);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), skinMat);
    hand.position.y = -0.56;
    pivot.add(hand);
    return pivot;
  };

  const leftArm = makeArm(-0.37);
  const rightArm = makeArm(0.37);
  bodyPivot.add(leftArm, rightArm);

  // Neck + Smooth Rounded Human Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 10), skinMat);
  neck.position.y = 1.7;
  bodyPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), skinMat);
  head.position.y = 1.92;
  head.scale.set(0.94, 1.06, 0.98);
  head.castShadow = true;
  bodyPivot.add(head);

  // Sculpted Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hair.position.set(0, 1.96, -0.02);
  hair.rotation.x = -0.24;
  bodyPivot.add(hair);

  let gunMesh: THREE.Object3D | undefined;
  if (options.isAbhi) {
    // Sleek dark aviator sunglasses
    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.08, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.85, roughness: 0.12 }),
    );
    shades.position.set(0, 1.95, 0.19);
    bodyPivot.add(shades);

    // 3D Assault Carbine attached to right hand
    const gun = new THREE.Group();
    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.65), gunMetal);
    body.position.set(0, -0.56, 0.28);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, -0.53, 0.72);
    const mag = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.22, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.5 }),
    );
    mag.position.set(0, -0.68, 0.32);
    gun.add(body, barrel, mag);
    gun.visible = false;
    rightArm.add(gun);
    gunMesh = gun;

    // Overhead ABHI label
    const tag = createNameSprite('ABHI', '#4ADE80');
    tag.position.set(0, 2.75, 0);
    group.add(tag);
  }

  return { group, bodyPivot, leftArm, rightArm, leftLeg, rightLeg, gunMesh };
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
    group.add(frame);

    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.72, 6, 10), bodyMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.96, 0.2);
    tank.castShadow = true;
    group.add(tank);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.72), darkTrimMat);
    seat.position.set(0, 0.94, -0.52);
    group.add(seat);

    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 8), rimMat);
    fork.position.set(0, 0.85, 0.86);
    fork.rotation.x = -0.3;
    group.add(fork);

    const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), rimMat);
    bars.rotation.z = Math.PI / 2;
    bars.position.set(0, 1.25, 0.72);
    group.add(bars);

    const headLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), headlightMat);
    headLamp.position.set(0, 1.06, 1.04);
    group.add(headLamp);

    // Smooth organic Abhi rider seated on bike
    const rider = new THREE.Group();
    const riderJacket = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
    const riderSkin = new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.7 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.62, 10), riderJacket);
    torso.position.set(0, 1.38, -0.22);
    torso.rotation.x = 0.34;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), riderSkin);
    head.position.set(0, 1.84, -0.02);
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      darkTrimMat,
    );
    hair.position.set(0, 1.88, -0.04);
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.08), darkTrimMat);
    shades.position.set(0, 1.86, 0.16);
    rider.add(torso, head, hair, shades);
    rider.visible = false;
    group.add(rider);

    return { group, wheels, riderMesh: rider };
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

    return { group, wheels };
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

    [-0.85, 0.85].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.1), headlightMat);
      hl.position.set(lx, 0.95, 2.76);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.1), tailLightMat);
      tl.position.set(lx, 0.95, -2.76);
      group.add(hl, tl);
    });

    return { group, wheels };
  }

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

  if (isPolice) {
    const whiteDoors = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.04, 0.68, 2.1),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }),
    );
    whiteDoors.position.set(0, 0.73, -0.1);
    group.add(whiteDoors);
  } else if (stripeHex !== undefined) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.04, length - 0.1),
      new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.35 }),
    );
    stripe.position.set(0, 1.09, 0);
    group.add(stripe);
  }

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

    return { group, wheels, redBar, blueBar };
  }

  return { group, wheels };
}

export function createBuildingMesh(
  b: BuildingDef,
  maxAnisotropy: number,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(b.x, 0, b.z);

  if (b.isPark) {
    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, 0.18, b.d),
      new THREE.MeshStandardMaterial({ color: 0x1e603c, roughness: 0.92 }),
    );
    lawn.position.y = 0.09;
    lawn.receiveShadow = true;
    group.add(lawn);

    const pathMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const pathX = new THREE.Mesh(new THREE.BoxGeometry(b.w - 2, 0.22, 3.6), pathMat);
    pathX.position.y = 0.11;
    const pathZ = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, b.d - 2), pathMat);
    pathZ.position.y = 0.11;
    group.add(pathX, pathZ);

    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(4.8, 5.2, 0.9, 18),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55 }),
    );
    basin.position.y = 0.45;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.2, 0.95, 18),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.1, metalness: 0.35 }),
    );
    water.position.y = 0.48;
    group.add(basin, water);
    return group;
  }

  const isGlass = b.style === 'glassTower';
  const facadeTex = createBuildingFacadeTexture(b.color, b.accentColor, isGlass, maxAnisotropy);
  facadeTex.repeat.set(Math.max(1, Math.round(b.w / 14)), Math.max(1, Math.round(b.h / 14)));

  const wallMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: isGlass ? 0.2 : 0.55,
    metalness: isGlass ? 0.55 : 0.18,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x1e2530,
    roughness: 0.85,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: b.accentColor,
    emissive: b.accentColor,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  // Main tower/building volume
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

  // Street-level lobby awning / canopy around building base
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(b.w + 1.8, 0.5, b.d + 1.8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }),
  );
  awning.position.y = 3.6;
  group.add(awning);

  // Rooftop parapet trim
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 0.7, b.d + 0.6), trimMat);
  parapet.position.y = b.h + 0.35;
  group.add(parapet);

  if (b.style === 'tower' || b.style === 'glassTower') {
    // Stepped upper penthouse setback tier
    const tierH = 7;
    const tier = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.65, tierH, b.d * 0.65),
      [wallMat, wallMat, roofMat, roofMat, wallMat, wallMat],
    );
    tier.position.y = b.h + tierH / 2;
    tier.castShadow = true;
    group.add(tier);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(5.5, 5.5, 0.25, 20),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }),
    );
    pad.position.y = b.h + tierH + 0.15;
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.42, 9.5, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
    );
    spire.position.set(b.w * 0.22, b.h + tierH + 4.8, b.d * 0.2);
    group.add(pad, spire);
  } else if (b.style === 'hotel') {
    const pool = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.48, 0.32, b.d * 0.4),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.1, metalness: 0.45 }),
    );
    pool.position.y = b.h + 0.82;
    group.add(pool);
  } else if (b.style === 'gas') {
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.78, 0.9, 10),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 }),
    );
    canopy.position.set(0, 5.2, b.d / 2 + 6);
    canopy.castShadow = true;
    group.add(canopy);
    [-10, 10].forEach((px) => {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 5.2, 0.9),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
      );
      pillar.position.set(px, 2.6, b.d / 2 + 6);
      group.add(pillar);
    });
  } else if (b.style === 'safehouse') {
    const bay = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4.5, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 }),
    );
    bay.position.set(0, 2.25, b.d / 2 + 0.2);
    group.add(bay);
  } else {
    const hvac = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 1.8, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 }),
    );
    hvac.position.set(-b.w * 0.2, b.h + 1.4, -b.d * 0.15);
    group.add(hvac);
  }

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
