import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createBuildingMesh,
  createChopper3D,
  createHumanRig,
  createPalmTree3D,
  createVehicleRig,
  CharacterRig,
  VehicleRig,
} from './models3d';
import { sound } from './sound';
import {
  ActivityEntry,
  HudSnapshot,
  InputState,
  LossReason,
  TaskObjective,
  TaskType,
  VehicleCategory,
  VehicleKind,
} from './types';
import {
  BEACH_START_X,
  BUILDINGS_3D,
  H_ROADS,
  INITIAL_VEHICLE_SPECS,
  MISSION_SPOTS_3D,
  OCEAN_START_X,
  PALM_COORDS,
  ROAD_WIDTH,
  SAFEHOUSE_SPOTS_3D,
  V_ROADS,
  WORLD_HALF_X,
  WORLD_HALF_Z,
} from './worldData';

const BEST_SCORE_KEY = 'gta5_by_abhi_best_score';

const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

interface SimVehicle {
  id: string;
  category: VehicleCategory;
  kind: VehicleKind;
  name: string;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  maxSpeed: number;
  accel: number;
  turnRate: number;
  radius: number;
  occupiedByPlayer: boolean;
  isPolicePatrol: boolean;
  sirenPhase: number;
  ramCooldown: number;
  aiAxis?: 'x' | 'z';
  aiDir?: 1 | -1;
  rig: VehicleRig;
}

interface SimPedestrian {
  id: string;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  walkPhase: number;
  hp: number;
  alive: boolean;
  respawnTimer: number;
  fleeTimer: number;
  axis: 'x' | 'z';
  minBound: number;
  maxBound: number;
  dir: 1 | -1;
  rig: CharacterRig;
}

interface SimPickup {
  id: string;
  kind: 'cash' | 'medkit';
  x: number;
  z: number;
  value: number;
  phase: number;
  mesh: THREE.Group;
}

interface SimBullet {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  mesh: THREE.Mesh;
}

interface SimParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function distXZ(x1: number, z1: number, x2: number, z2: number) {
  return Math.hypot(x2 - x1, z2 - z1);
}

function lerpAngle(a: number, b: number, t: number) {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

export class GameEngine3D {
  public readonly isSoftwareGl: boolean;
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private oceanMesh!: THREE.Mesh;
  private objectiveBeam!: THREE.Group;
  private chopperObj!: { group: THREE.Group; rotor: THREE.Object3D };
  private chopperSpot!: THREE.Mesh;
  private webLine!: THREE.Line;
  private webAnchor = new THREE.Vector3(0, 36, 0);
  private webTimer = 0;

  private abhiRig!: CharacterRig;
  public playerX = -5;
  public playerY = 0;
  public playerZ = 0;
  public playerYaw = 0;
  public playerSpeed = 0;
  public walkPhase = 0;
  public hp = 1000;
  public maxHp = 1000;
  public stamina = 100;
  public maxStamina = 100;
  public hasGun = false;
  public ammo = 0;
  public isFlying = false;
  public vehicleId: string | null = null;
  private invulnTimer = 0;
  private attackCooldown = 0;

  public vehicles: SimVehicle[] = [];
  public pedestrians: SimPedestrian[] = [];
  public pickups: SimPickup[] = [];
  public bullets: SimBullet[] = [];
  public particles: SimParticle[] = [];

  public task: TaskObjective | null = null;
  private taskCounter = 0;
  public score = 0;
  public bestScore = 0;
  public tasksCompleted = 0;
  public kills = 0;
  public wantedLevel = 1;
  public wantedDecayTimer = 0;
  public repMultiplier = 1;
  public repTimer = 0;
  public bustedProgress = 0;
  public lossReason: LossReason = null;
  public activities: ActivityEntry[] = [];
  private activitySeq = 0;

  public worldTime = 12;
  private screenShake = 0;
  private boostSfxCooldown = 0;
  private hitSfxCooldown = 0;
  private spawnSeq = 0;

  private container: HTMLElement;
  private disposed = false;
  private frameId = 0;
  private onContextLostCb?: () => void;

  private bulletGeo = new THREE.SphereGeometry(0.22, 6, 6);
  private bulletMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  private particleGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);

  constructor(container: HTMLElement, onContextLost?: () => void) {
    this.container = container;
    this.onContextLostCb = onContextLost;
    this.bestScore = this.loadBestScore();

    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7cc4fa);
    this.scene.fog = new THREE.FogExp2(0x93c5fd, 0.0022);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.4, 750);
    this.camera.position.set(-5, 11, -18);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7e6, 1.75);
    this.sunLight.position.set(70, 120, -60);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 320;
    const d = 110;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.buildStaticWorld();

    this.abhiRig = createHumanRig({
      jacketColor: 0x111827,
      pantsColor: 0x1e293b,
      skinColor: 0xd99b66,
      hairColor: 0x090d14,
      isAbhi: true,
    });
    this.scene.add(this.abhiRig.group);

    // Spider-Man Web Line
    const webGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 1.6, 0),
      new THREE.Vector3(0, 30, 10),
    ]);
    this.webLine = new THREE.Line(
      webGeo,
      new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.9 }),
    );
    this.webLine.visible = false;
    this.webLine.frustumCulled = false;
    this.scene.add(this.webLine);

    this.chopperObj = createChopper3D();
    this.chopperObj.group.visible = false;
    this.scene.add(this.chopperObj.group);

    this.chopperSpot = new THREE.Mesh(
      new THREE.CircleGeometry(15, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.24, depthWrite: false }),
    );
    this.chopperSpot.rotation.x = -Math.PI / 2;
    this.chopperSpot.position.y = 0.08;
    this.chopperSpot.visible = false;
    this.scene.add(this.chopperSpot);

    this.buildObjectiveBeacon();
    this.reset();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLostCb?.();
  };

  private loadBestScore(): number {
    try {
      const saved = localStorage.getItem(BEST_SCORE_KEY);
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(score: number) {
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(score));
    } catch {
      // ignore
    }
  }

  private buildStaticWorld() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Horizon Ground Skirt
    const groundSkirt = new THREE.Mesh(
      new THREE.PlaneGeometry(2200, 2200),
      new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.95 }),
    );
    groundSkirt.rotation.x = -Math.PI / 2;
    groundSkirt.position.y = -0.15;
    groundSkirt.receiveShadow = true;
    this.scene.add(groundSkirt);

    // City Concrete Slab
    const citySlab = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF_X + BEACH_START_X, WORLD_HALF_Z * 2),
      new THREE.MeshStandardMaterial({ color: 0x333c4a, roughness: 0.9 }),
    );
    citySlab.rotation.x = -Math.PI / 2;
    citySlab.position.set((-WORLD_HALF_X + BEACH_START_X) / 2, 0, 0);
    citySlab.receiveShadow = true;
    this.scene.add(citySlab);

    // Sandy Leonida / Vice Beach
    const beachWidth = OCEAN_START_X - BEACH_START_X;
    const beachMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(beachWidth, WORLD_HALF_Z * 2.6),
      new THREE.MeshStandardMaterial({ color: 0xe2c389, roughness: 0.95 }),
    );
    beachMesh.rotation.x = -Math.PI / 2;
    beachMesh.position.set(BEACH_START_X + beachWidth / 2, 0.02, 0);
    beachMesh.receiveShadow = true;
    this.scene.add(beachMesh);

    // Boardwalk strip
    const boardwalk = new THREE.Mesh(
      new THREE.BoxGeometry(4, 0.3, WORLD_HALF_Z * 2),
      new THREE.MeshStandardMaterial({ color: 0x7c5e3c, roughness: 0.85 }),
    );
    boardwalk.position.set(BEACH_START_X - 1.5, 0.14, 0);
    boardwalk.receiveShadow = true;
    this.scene.add(boardwalk);

    // Extended Ocean
    this.oceanMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 2200),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.18, metalness: 0.35 }),
    );
    this.oceanMesh.rotation.x = -Math.PI / 2;
    this.oceanMesh.position.set(OCEAN_START_X + 350, -0.05, 0);
    this.scene.add(this.oceanMesh);

    // Vice Pier extending into Ocean
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(52, 0.7, 14),
      new THREE.MeshStandardMaterial({ color: 0x6d4c2f, roughness: 0.85 }),
    );
    pier.position.set(OCEAN_START_X + 20, 0.38, 0);
    pier.receiveShadow = true;
    pier.castShadow = true;
    this.scene.add(pier);

    // Offshore Yachts
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.6 });
    [-160, 120, 240].forEach((yz, idx) => {
      const yacht = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(6, 2.2, 18), hullMat);
      hull.position.y = 1;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.8, 7), cabinMat);
      cab.position.set(0, 2.6, -1);
      yacht.add(hull, cab);
      yacht.position.set(OCEAN_START_X + 46 + idx * 14, 0, yz);
      yacht.rotation.y = idx % 2 === 0 ? 0.2 : -0.35;
      this.scene.add(yacht);
    });

    // Distant Hills along West Horizon
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x334139, roughness: 0.95 });
    for (let i = 0; i < 18; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(55 + (i % 3) * 16, 64 + (i % 4) * 18, 6), hillMat);
      cone.position.set(-465 - (i % 2) * 40, 30, -380 + i * 48);
      this.scene.add(cone);
    }

    // Asphalt Boulevards + Centerlines
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x141a23, roughness: 0.85 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

    const cityLengthX = BEACH_START_X + WORLD_HALF_X - 4;
    const roadCenterX = (-WORLD_HALF_X + BEACH_START_X - 4) / 2;

    for (const vx of V_ROADS) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, WORLD_HALF_Z * 2), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(vx, 0.04, 0);
      road.receiveShadow = true;
      this.scene.add(road);

      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.45, WORLD_HALF_Z * 2), stripeMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(vx, 0.055, 0);
      this.scene.add(line);
    }

    for (const hz of H_ROADS) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(cityLengthX, ROAD_WIDTH), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(roadCenterX, 0.045, hz);
      road.receiveShadow = true;
      this.scene.add(road);

      const line = new THREE.Mesh(new THREE.PlaneGeometry(cityLengthX, 0.45), stripeMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(roadCenterX, 0.06, hz);
      this.scene.add(line);
    }

    // Instanced Zebra Crosswalks at every intersection
    const barGeo = new THREE.PlaneGeometry(1.1, 3.2);
    const barMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const crossTransforms: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    for (const vx of V_ROADS) {
      for (const hz of H_ROADS) {
        for (let off = -6; off <= 6; off += 3) {
          // North & South bars
          dummy.position.set(vx + off, 0.065, hz - ROAD_WIDTH / 2 - 2.2);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.updateMatrix();
          crossTransforms.push(dummy.matrix.clone());

          dummy.position.set(vx + off, 0.065, hz + ROAD_WIDTH / 2 + 2.2);
          dummy.updateMatrix();
          crossTransforms.push(dummy.matrix.clone());
        }
      }
    }
    const crosswalks = new THREE.InstancedMesh(barGeo, barMat, crossTransforms.length);
    crossTransforms.forEach((m, i) => crosswalks.setMatrixAt(i, m));
    crosswalks.instanceMatrix.needsUpdate = true;
    crosswalks.computeBoundingSphere();
    this.scene.add(crosswalks);

    // 45+ Buildings
    for (const b of BUILDINGS_3D) {
      this.scene.add(createBuildingMesh(b, maxAniso));
    }

    // Palm Trees
    for (const p of PALM_COORDS) {
      const palm = createPalmTree3D(p.scale);
      palm.position.set(p.x, 0, p.z);
      this.scene.add(palm);
    }

    // Instanced Streetlamps + Traffic Signal Posts
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.2, 6.4, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 });
    const bulbGeo = new THREE.SphereGeometry(0.32, 6, 6);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const lampPositions: Array<{ x: number; z: number }> = [];
    for (const vx of V_ROADS) {
      for (let z = -310; z <= 310; z += 56) {
        lampPositions.push({ x: vx - ROAD_WIDTH / 2 - 1.4, z });
      }
    }
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampPositions.length);
    lampPositions.forEach((lp, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(lp.x, 3.2, lp.z);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(lp.x, 6.5, lp.z);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
    });
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere();
    bulbs.computeBoundingSphere();
    this.scene.add(poles, bulbs);
  }

  private buildObjectiveBeacon() {
    this.objectiveBeam = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.4, 4.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.88 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.12;

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 2.0, 48, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    pillar.position.y = 24;
    this.objectiveBeam.add(ring, pillar);
    this.scene.add(this.objectiveBeam);
  }

  public reset() {
    for (const v of this.vehicles) this.scene.remove(v.rig.group);
    for (const p of this.pedestrians) this.scene.remove(p.rig.group);
    for (const pk of this.pickups) this.scene.remove(pk.mesh);
    for (const b of this.bullets) this.scene.remove(b.mesh);
    for (const pt of this.particles) this.scene.remove(pt.mesh);

    this.vehicles = [];
    this.pedestrians = [];
    this.pickups = [];
    this.bullets = [];
    this.particles = [];

    this.playerX = -5;
    this.playerY = 0;
    this.playerZ = 0;
    this.playerYaw = 0;
    this.playerSpeed = 0;
    this.walkPhase = 0;
    this.hp = 1000;
    this.maxHp = 1000;
    this.stamina = 100;
    this.hasGun = false;
    this.ammo = 0;
    this.isFlying = false;
    this.vehicleId = null;
    this.invulnTimer = 0;
    this.attackCooldown = 0;

    if (this.abhiRig.gunMesh) this.abhiRig.gunMesh.visible = false;
    this.abhiRig.group.visible = true;
    this.abhiRig.bodyPivot.rotation.set(0, 0, 0);
    this.webLine.visible = false;

    this.score = 0;
    this.tasksCompleted = 0;
    this.kills = 0;
    this.wantedLevel = 1;
    this.wantedDecayTimer = 0;
    this.repMultiplier = 1;
    this.repTimer = 0;
    this.bustedProgress = 0;
    this.lossReason = null;
    this.taskCounter = 0;
    this.activities = [];
    this.worldTime = 12;

    for (const spec of INITIAL_VEHICLE_SPECS) {
      this.spawnVehicle(spec);
    }
    this.spawnInitialPedestrians();
    this.spawnInitialPickups();
    this.syncPoliceCount();
    this.spawnNextTask();

    this.pushActivity('Abhi ready (1000 HP) · 1-Click Gun, Spider-Man Fly & Phone active!', 'info');
    this.camera.position.set(this.playerX, 11, this.playerZ - 16);
    this.camera.lookAt(this.playerX, 1.5, this.playerZ);
  }

  private pushActivity(text: string, tone: ActivityEntry['tone']) {
    this.activitySeq += 1;
    this.activities = [{ id: this.activitySeq, text, tone }, ...this.activities].slice(0, 3);
  }

  // 1-Click Gun Equip / Reload!
  public toggleGun() {
    if (this.vehicleId) {
      // Exit vehicle if clicking Gun? No, just equip gun right away so when Abhi steps out or stands on foot it's ready
      this.hasGun = true;
      this.ammo = Math.max(this.ammo, 90);
    } else if (!this.hasGun || this.ammo < 20) {
      this.hasGun = true;
      this.ammo = 90;
    } else {
      this.hasGun = false;
    }

    if (this.abhiRig.gunMesh) {
      this.abhiRig.gunMesh.visible = this.hasGun;
    }
    sound.playPickup();
    this.pushActivity(this.hasGun ? 'Gun drawn (90 Ammo)!' : 'Gun holstered.', 'info');
  }

  // Spider-Man Web-Swing & Flight Toggle!
  public toggleFly() {
    if (this.vehicleId) {
      // Auto-exit vehicle into mid-air Spider-Man launch!
      const ride = this.vehicles.find((v) => v.id === this.vehicleId);
      if (ride) {
        ride.occupiedByPlayer = false;
        ride.speed *= 0.4;
        if (ride.rig.riderMesh) ride.rig.riderMesh.visible = false;
      }
      this.vehicleId = null;
      this.abhiRig.group.visible = true;
    }

    this.isFlying = !this.isFlying;
    if (this.isFlying) {
      this.playerY = Math.max(this.playerY, 4);
      this.pickWebAnchor();
      sound.playBoost();
      this.spawnBurst(this.playerX, this.playerY + 1, this.playerZ, 0xf8fafc, 12);
      this.pushActivity('Spider-Man Web-Swing Flight ON!', 'info');
    } else {
      this.webLine.visible = false;
      this.abhiRig.bodyPivot.rotation.set(0, 0, 0);
      this.pushActivity('Abhi landing back on street.', 'info');
    }
  }

  private pickWebAnchor() {
    // Pick nearest tall building corner ahead of Abhi to latch Spider-Man web line!
    let bestD = Infinity;
    let ax = this.playerX + Math.sin(this.playerYaw) * 28;
    let az = this.playerZ + Math.cos(this.playerYaw) * 28;
    let ay = 34;

    for (const b of BUILDINGS_3D) {
      if (b.isPark || b.h < 14) continue;
      const d = distXZ(this.playerX, this.playerZ, b.x, b.z);
      if (d > 10 && d < 95 && d < bestD) {
        bestD = d;
        ax = b.x;
        az = b.z;
        ay = b.h + 4;
      }
    }
    this.webAnchor.set(ax, ay, az);
  }

  private spawnVehicle(spec: {
    id: string;
    category: VehicleCategory;
    kind: VehicleKind;
    name: string;
    x: number;
    z: number;
    yaw: number;
    color: number;
    stripeColor?: number;
    maxSpeed: number;
    accel: number;
    turnRate: number;
    aiAxis?: 'x' | 'z';
    aiDir?: 1 | -1;
    isPolicePatrol?: boolean;
  }): SimVehicle {
    const rig = createVehicleRig(spec.kind, spec.color, spec.stripeColor);
    rig.group.position.set(spec.x, 0, spec.z);
    rig.group.rotation.y = spec.yaw;
    this.scene.add(rig.group);

    const radius = spec.kind === 'semi' ? 3.8 : spec.category === 'bike' ? 1.4 : 2.3;

    const v: SimVehicle = {
      id: spec.id,
      category: spec.category,
      kind: spec.kind,
      name: spec.name,
      x: spec.x,
      z: spec.z,
      yaw: spec.yaw,
      speed: spec.aiAxis ? 20 : 0,
      maxSpeed: spec.maxSpeed,
      accel: spec.accel,
      turnRate: spec.turnRate,
      radius,
      occupiedByPlayer: false,
      isPolicePatrol: Boolean(spec.isPolicePatrol),
      sirenPhase: Math.random() * Math.PI * 2,
      ramCooldown: 0,
      aiAxis: spec.aiAxis,
      aiDir: spec.aiDir,
      rig,
    };
    this.vehicles.push(v);
    return v;
  }

  private spawnInitialPedestrians() {
    const shirts = [0x38bdf8, 0xfb7185, 0xfbbf24, 0x34d399, 0xa78bfa, 0xf8fafc, 0xf97316];
    const pants = [0x1e293b, 0x334155, 0x475569, 0x3f3f46];
    const skins = [0xd99b66, 0xc68642, 0x8d5524, 0xf1c27d];
    const hairs = [0x111827, 0x451a03, 0x78350f, 0xd97706];

    for (let i = 0; i < 46; i++) {
      const onBeach = i >= 38;
      const axis: 'x' | 'z' = onBeach ? 'z' : i % 2 === 0 ? 'x' : 'z';
      let x = 0;
      let z = 0;
      let minB = -300;
      let maxB = 300;

      if (onBeach) {
        x = 320 + (i % 4) * 6;
        z = -260 + (i - 38) * 72;
        minB = -310;
        maxB = 310;
      } else if (axis === 'x') {
        const hz = H_ROADS[i % H_ROADS.length];
        z = hz + (i % 2 === 0 ? 11 : -11);
        x = -310 + ((i * 37) % 580);
        minB = -340;
        maxB = 290;
      } else {
        const vx = V_ROADS[i % V_ROADS.length];
        x = vx + (i % 2 === 0 ? 11 : -11);
        z = -290 + ((i * 41) % 580);
        minB = -310;
        maxB = 310;
      }

      const rig = createHumanRig({
        jacketColor: shirts[i % shirts.length],
        pantsColor: pants[i % pants.length],
        skinColor: skins[i % skins.length],
        hairColor: hairs[i % hairs.length],
        isAbhi: false,
      });
      rig.group.position.set(x, 0, z);
      this.scene.add(rig.group);

      this.pedestrians.push({
        id: `ped-${i}`,
        x,
        z,
        yaw: axis === 'x' ? Math.PI / 2 : 0,
        speed: 4.2 + (i % 3) * 0.7,
        walkPhase: Math.random() * Math.PI * 2,
        hp: 30,
        alive: true,
        respawnTimer: 0,
        fleeTimer: 0,
        axis,
        minBound: minB,
        maxBound: maxB,
        dir: i % 2 === 0 ? 1 : -1,
        rig,
      });
    }
  }

  private spawnInitialPickups() {
    for (let i = 0; i < 22; i++) {
      const x = -320 + ((i * 67) % 610);
      const z = -275 + ((i * 83) % 550);
      this.spawnPickup('cash', x, z, 40);
    }
    this.spawnPickup('medkit', -110, -90, 200);
    this.spawnPickup('medkit', -5, 90, 200);
    this.spawnPickup('medkit', 320, 0, 200);
  }

  private spawnPickup(kind: 'cash' | 'medkit', x: number, z: number, value: number) {
    const group = new THREE.Group();
    if (kind === 'cash') {
      const bill = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.38, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.45, roughness: 0.4 }),
      );
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.42, 0.74),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.5 }),
      );
      group.add(bill, band);
    } else {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.65, 0.9),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
      );
      const cross1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.7, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x16a34a }),
      );
      const cross2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.7, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x16a34a }),
      );
      group.add(box, cross1, cross2);
    }
    group.position.set(x, 0.7, z);
    this.scene.add(group);
    this.pickups.push({
      id: `pk-${Date.now()}-${Math.random()}`,
      kind,
      x,
      z,
      value,
      phase: Math.random() * Math.PI * 2,
      mesh: group,
    });
  }

  public dialPhoneCode(rawCode: string): { ok: boolean; message: string } {
    const code = rawCode.trim();
    const spawnDist = 7.0;
    const sx = clamp(this.playerX + Math.sin(this.playerYaw) * spawnDist, -WORLD_HALF_X + 12, OCEAN_START_X - 8);
    const sz = clamp(this.playerZ + Math.cos(this.playerYaw) * spawnDist, -WORLD_HALF_Z + 12, WORLD_HALF_Z - 12);
    this.spawnSeq += 1;

    if (code === '110') {
      const v = this.spawnVehicle({
        id: `phone-car-${this.spawnSeq}`,
        category: 'car',
        kind: 'super',
        name: 'Zentorno Super (110)',
        x: sx,
        z: sz,
        yaw: this.playerYaw + Math.PI / 2,
        color: 0xf59e0b,
        stripeColor: 0x0f172a,
        maxSpeed: 76,
        accel: 64,
        turnRate: 3.7,
      });
      this.spawnBurst(v.x, 1, v.z, 0xf59e0b, 14);
      sound.playSpawnDrop();
      this.pushActivity('Phone 110: Sports Car delivered!', 'info');
      return { ok: true, message: '110: Sports Car spawned ahead!' };
    }

    if (code === '10') {
      const v = this.spawnVehicle({
        id: `phone-bike-${this.spawnSeq}`,
        category: 'bike',
        kind: 'sportbike',
        name: 'Bati 801RR (10)',
        x: sx,
        z: sz,
        yaw: this.playerYaw + Math.PI / 2,
        color: 0xef4444,
        stripeColor: 0xf8fafc,
        maxSpeed: 80,
        accel: 72,
        turnRate: 4.8,
      });
      this.spawnBurst(v.x, 1, v.z, 0xef4444, 14);
      sound.playSpawnDrop();
      this.pushActivity('Phone 10: Super Bike delivered!', 'info');
      return { ok: true, message: '10: Super Bike spawned ahead!' };
    }

    if (code === '1000') {
      const v = this.spawnVehicle({
        id: `phone-truck-${this.spawnSeq}`,
        category: 'truck',
        kind: 'semi',
        name: 'Phantom Heavy Truck (1000)',
        x: sx,
        z: sz,
        yaw: this.playerYaw + Math.PI / 2,
        color: 0x2563eb,
        maxSpeed: 50,
        accel: 34,
        turnRate: 2.2,
      });
      this.spawnBurst(v.x, 1.5, v.z, 0x38bdf8, 16);
      sound.playSpawnDrop();
      this.pushActivity('Phone 1000: Heavy Truck delivered!', 'info');
      return { ok: true, message: '1000: Heavy Truck spawned ahead!' };
    }

    if (code === '500') {
      this.hasGun = true;
      this.ammo += 90;
      if (this.abhiRig.gunMesh) this.abhiRig.gunMesh.visible = true;
      this.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, 0x22c55e, 14);
      sound.playSpawnDrop();
      this.pushActivity('Phone 500: Assault Gun +90 Ammo equipped!', 'cash');
      return { ok: true, message: '500: Gun & +90 Ammo equipped!' };
    }

    if (code === '911') {
      const v = this.spawnVehicle({
        id: `phone-cop-${this.spawnSeq}`,
        category: 'police',
        kind: 'police',
        name: 'LSPD Interceptor (911)',
        x: sx,
        z: sz,
        yaw: this.playerYaw + Math.PI / 2,
        color: 0x0f172a,
        maxSpeed: 72,
        accel: 60,
        turnRate: 3.6,
      });
      this.spawnBurst(v.x, 1, v.z, 0x3b82f6, 14);
      sound.playSirenChirp();
      this.pushActivity('Phone 911: LSPD Police Car arrived nearby!', 'warn');
      return { ok: true, message: '911: Police Car arrived ahead!' };
    }

    if (code === '100') {
      this.hp = Math.min(this.maxHp, this.hp + 400);
      sound.playPickup();
      this.pushActivity('Phone 100: Abhi healed +400 HP!', 'cash');
      return { ok: true, message: '100: +400 Health restored!' };
    }

    sound.playPhoneBeep(320);
    return { ok: false, message: 'Try: 10 Bike, 110 Car, 500 Gun, 1000 Truck' };
  }

  private spawnNextTask() {
    this.taskCounter += 1;
    const types: TaskType[] = ['CASH_DROP', 'GETAWAY', 'STUNT_RUN', 'HEIST_BAG'];
    const type = types[(this.taskCounter - 1) % types.length];

    const farSpots = MISSION_SPOTS_3D.filter((s) => distXZ(s.x, s.z, this.playerX, this.playerZ) > 140);
    const pool = farSpots.length ? farSpots : MISSION_SPOTS_3D;
    const spot = pool[Math.floor(Math.random() * pool.length)];

    if (type === 'CASH_DROP') {
      this.task = {
        id: this.taskCounter,
        type,
        title: `Abhi: Grab Dead Drop at ${spot.name}`,
        callout: `Fly like Spider-Man or drive to ${spot.name}!`,
        targetX: spot.x,
        targetY: spot.z,
        radius: 7,
        requiresVehicle: false,
        timeLeft: 65,
        maxTime: 65,
        reward: 150,
        stage: 1,
        totalStages: 1,
      };
    } else if (type === 'GETAWAY') {
      const safeSpots = SAFEHOUSE_SPOTS_3D.filter((s) => distXZ(s.x, s.z, this.playerX, this.playerZ) > 130);
      const safe = (safeSpots.length ? safeSpots : SAFEHOUSE_SPOTS_3D)[0];
      this.task = {
        id: this.taskCounter,
        type,
        title: `Drive Car/Truck/Bike/Police to ${safe.name}`,
        callout: `Take any ride (or Police Car!) to ${safe.name}.`,
        targetX: safe.x,
        targetY: safe.z,
        radius: 8,
        requiresVehicle: true,
        timeLeft: 75,
        maxTime: 75,
        reward: 220,
        stage: 1,
        totalStages: 1,
      };
    } else if (type === 'STUNT_RUN') {
      this.task = {
        id: this.taskCounter,
        type,
        title: `Leonida Viral Run: Hit ${spot.name}`,
        callout: `Boost or Web-Swing through both checkpoints!`,
        targetX: spot.x,
        targetY: spot.z,
        radius: 8,
        requiresVehicle: false,
        timeLeft: 60,
        maxTime: 60,
        reward: 250,
        stage: 1,
        totalStages: 2,
      };
    } else {
      this.task = {
        id: this.taskCounter,
        type,
        title: `Heist Bag Pickup at ${spot.name}`,
        callout: `Grab the armored bag at ${spot.name} and watch the cops!`,
        targetX: spot.x,
        targetY: spot.z,
        radius: 7,
        requiresVehicle: false,
        timeLeft: 65,
        maxTime: 65,
        reward: 180,
        stage: 1,
        totalStages: 1,
      };
    }
  }

  private syncPoliceCount() {
    const desired = clamp(this.wantedLevel, 0, 5);
    const activePatrols = this.vehicles.filter((v) => v.isPolicePatrol && !v.occupiedByPlayer);
    const targetCount = desired === 0 ? 1 : Math.min(6, desired + 1);

    if (activePatrols.length < targetCount) {
      const needed = targetCount - activePatrols.length;
      for (let i = 0; i < needed; i++) {
        const vx = V_ROADS[Math.floor(Math.random() * V_ROADS.length)];
        const hz = H_ROADS[Math.floor(Math.random() * H_ROADS.length)];
        const spawnX = distXZ(vx, hz, this.playerX, this.playerZ) > 100 ? vx : -320;
        const spawnZ = distXZ(vx, hz, this.playerX, this.playerZ) > 100 ? hz : -275;
        this.spawnVehicle({
          id: `cop-patrol-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          category: 'police',
          kind: 'police',
          name: 'LSPD Patrol Car',
          x: spawnX,
          z: spawnZ,
          yaw: 0,
          color: 0x0f172a,
          maxSpeed: 68,
          accel: 54,
          turnRate: 3.5,
          isPolicePatrol: true,
        });
      }
    } else if (activePatrols.length > targetCount) {
      let toRemove = activePatrols.length - targetCount;
      for (let i = this.vehicles.length - 1; i >= 0 && toRemove > 0; i--) {
        const v = this.vehicles[i];
        if (v.isPolicePatrol && !v.occupiedByPlayer) {
          this.scene.remove(v.rig.group);
          this.vehicles.splice(i, 1);
          toRemove--;
        }
      }
    }

    const showChopper = this.wantedLevel >= 3;
    this.chopperObj.group.visible = showChopper;
    this.chopperSpot.visible = showChopper;
  }

  public getNearestAvailableVehicle(): SimVehicle | null {
    let best: SimVehicle | null = null;
    let bestD = 7.8;
    for (const v of this.vehicles) {
      if (v.occupiedByPlayer) continue;
      const d = distXZ(this.playerX, this.playerZ, v.x, v.z);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private handleVehicleToggle() {
    if (this.vehicleId) {
      const ride = this.vehicles.find((v) => v.id === this.vehicleId);
      if (ride) {
        ride.occupiedByPlayer = false;
        ride.speed *= 0.25;
        if (ride.rig.riderMesh) ride.rig.riderMesh.visible = false;
        const sideYaw = ride.yaw + Math.PI / 2;
        this.playerX = clamp(ride.x + Math.sin(sideYaw) * 3.2, -WORLD_HALF_X + 4, OCEAN_START_X - 3);
        this.playerZ = clamp(ride.z + Math.cos(sideYaw) * 3.2, -WORLD_HALF_Z + 4, WORLD_HALF_Z - 4);
        this.resolveBuildingCollision(this.playerX, this.playerZ, 0.8, (nx, nz) => {
          this.playerX = nx;
          this.playerZ = nz;
        });
      }
      this.vehicleId = null;
      this.abhiRig.group.visible = true;
      sound.playCarEnter();
      return;
    }

    const near = this.getNearestAvailableVehicle();
    if (near) {
      this.isFlying = false;
      this.playerY = 0;
      this.webLine.visible = false;
      this.abhiRig.bodyPivot.rotation.set(0, 0, 0);

      near.occupiedByPlayer = true;
      near.aiAxis = undefined;
      near.aiDir = undefined;
      if (near.isPolicePatrol) {
        near.isPolicePatrol = false;
        this.pushActivity('Abhi hijacked a Police Car! Escape the LSPD!', 'warn');
        if (this.wantedLevel < 2) this.setWantedLevel(2);
      } else {
        this.pushActivity(`Abhi driving ${near.name}`, 'info');
        if (this.wantedLevel < 1) this.setWantedLevel(1);
      }
      if (near.rig.riderMesh) near.rig.riderMesh.visible = true;
      this.vehicleId = near.id;
      this.abhiRig.group.visible = false;
      this.playerX = near.x;
      this.playerZ = near.z;
      sound.playCarEnter();
    }
  }

  private handleAttack() {
    if (this.attackCooldown > 0 || this.vehicleId) return;

    if (this.hasGun && this.ammo > 0) {
      this.attackCooldown = 0.18;
      this.ammo -= 1;
      sound.playGunshot();

      let dirX = Math.sin(this.playerYaw);
      let dirZ = Math.cos(this.playerYaw);
      let bestScore = Infinity;

      for (const ped of this.pedestrians) {
        if (!ped.alive) continue;
        const dx = ped.x - this.playerX;
        const dz = ped.z - this.playerZ;
        const d = Math.hypot(dx, dz);
        if (d < 48 && d > 0.5) {
          const dot = (dx * dirX + dz * dirZ) / d;
          if (dot > 0.5 && d < bestScore) {
            bestScore = d;
            dirX = dx / d;
            dirZ = dz / d;
          }
        }
      }

      const bulletMesh = new THREE.Mesh(this.bulletGeo, this.bulletMat);
      const bx = this.playerX + dirX * 0.9;
      const by = this.playerY + 1.35;
      const bz = this.playerZ + dirZ * 0.9;
      bulletMesh.position.set(bx, by, bz);
      this.scene.add(bulletMesh);

      this.bullets.push({
        x: bx,
        y: by,
        z: bz,
        vx: dirX * 92,
        vz: dirZ * 92,
        life: 0.75,
        mesh: bulletMesh,
      });

      this.abhiRig.rightArm.rotation.x = -Math.PI / 2;
      if (this.ammo === 0) {
        this.hasGun = false;
        if (this.abhiRig.gunMesh) this.abhiRig.gunMesh.visible = false;
        this.pushActivity('Out of ammo! Click Gun button or dial 500.', 'warn');
      }
    } else {
      this.attackCooldown = 0.32;
      this.abhiRig.rightArm.rotation.x = -1.7;
      sound.playHit();

      for (const ped of this.pedestrians) {
        if (!ped.alive) continue;
        if (distXZ(this.playerX, this.playerZ, ped.x, ped.z) < 3.8 && this.playerY < 4) {
          this.eliminatePedestrian(ped, 'Abhi knocked out pedestrian');
          break;
        }
      }
    }
  }

  private eliminatePedestrian(ped: SimPedestrian, reason: string) {
    ped.alive = false;
    ped.respawnTimer = 14;
    ped.rig.group.visible = false;
    this.kills += 1;
    this.addScore(40 * this.repMultiplier);
    this.spawnBurst(ped.x, 1.1, ped.z, 0xef4444, 10);

    const cashVal = 45 + Math.floor(Math.random() * 5) * 10;
    this.spawnPickup('cash', ped.x, ped.z, cashVal);
    if (this.kills % 3 === 0) {
      this.spawnPickup('medkit', ped.x + 1.5, ped.z + 1.2, 200);
    }

    for (const other of this.pedestrians) {
      if (other.alive && distXZ(other.x, other.z, ped.x, ped.z) < 32) {
        other.fleeTimer = 5;
      }
    }

    this.pushActivity(`${reason} · Loot $${cashVal} dropped!`, 'cash');
    if (this.wantedLevel < 2) {
      this.setWantedLevel(this.wantedLevel + 1);
    }
  }

  private setWantedLevel(level: number) {
    const clamped = clamp(level, 0, 5);
    if (clamped > this.wantedLevel) {
      sound.playSirenChirp();
    }
    this.wantedLevel = clamped;
    this.wantedDecayTimer = 15;
    this.syncPoliceCount();
  }

  private addScore(points: number) {
    this.score += Math.round(points);
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.saveBestScore(this.bestScore);
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count = 10) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 10;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: 3 + Math.random() * 6,
        vz: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        mesh: m,
      });
    }
  }

  private resolveBuildingCollision(
    x: number,
    z: number,
    radius: number,
    apply: (nx: number, nz: number) => void,
  ): boolean {
    let hit = false;
    let cx = x;
    let cz = z;
    for (const b of BUILDINGS_3D) {
      if (b.isPark) continue;
      const halfW = b.w / 2;
      const halfD = b.d / 2;
      const closestX = clamp(cx, b.x - halfW, b.x + halfW);
      const closestZ = clamp(cz, b.z - halfD, b.z + halfD);
      const dx = cx - closestX;
      const dz = cz - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        hit = true;
        const d = Math.sqrt(dSq) || 0.001;
        const overlap = radius - d;
        cx += (dx / d) * overlap;
        cz += (dz / d) * overlap;
      }
    }
    if (hit) apply(cx, cz);
    return hit;
  }

  public update(dt: number, input: InputState, isPlaying: boolean) {
    const clampedDt = Math.min(dt, 0.05);
    this.worldTime += clampedDt;
    this.oceanMesh.position.y = -0.08 + Math.sin(this.worldTime * 1.6) * 0.06;

    this.updateAtmosphere();

    if (!isPlaying || this.lossReason) {
      const orbitA = this.worldTime * 0.18;
      this.camera.position.set(
        this.playerX + Math.sin(orbitA) * 32,
        16,
        this.playerZ + Math.cos(orbitA) * 32,
      );
      this.camera.lookAt(this.playerX, 3.5, this.playerZ);
      return;
    }

    this.boostSfxCooldown = Math.max(0, this.boostSfxCooldown - clampedDt);
    this.hitSfxCooldown = Math.max(0, this.hitSfxCooldown - clampedDt);
    this.invulnTimer = Math.max(0, this.invulnTimer - clampedDt);
    this.attackCooldown = Math.max(0, this.attackCooldown - clampedDt);
    this.screenShake = Math.max(0, this.screenShake - clampedDt * 8);

    if (input.interactPressed) this.handleVehicleToggle();
    if (input.attackPressed) this.handleAttack();

    if (this.repMultiplier > 1) {
      this.repTimer -= clampedDt;
      if (this.repTimer <= 0) this.repMultiplier = 1;
    }

    this.updatePlayerAndVehicles(clampedDt, input);
    this.updatePedestrians(clampedDt);
    this.updateBullets(clampedDt);
    this.updatePickupsAndTask(clampedDt);
    this.updatePoliceAndChopper(clampedDt);
    this.updateParticles(clampedDt);
    this.updateChaseCamera(clampedDt, input.boost);

    if (this.hp <= 0) {
      this.hp = 0;
      this.lossReason = 'WASTED';
      sound.playWasted();
    } else if (this.bustedProgress >= 1) {
      this.lossReason = 'BUSTED';
      sound.playWasted();
    }
  }

  private updateAtmosphere() {
    const phase = (this.worldTime % 110) / 110;
    if (phase < 0.45) {
      // Crisp Sunny Los Santos Day
      (this.scene.background as THREE.Color).setHex(0x7cc4fa);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x93c5fd);
      this.sunLight.intensity = 1.75;
      this.hemiLight.intensity = 1.0;
    } else if (phase < 0.78) {
      // Leonida Golden Sunset
      (this.scene.background as THREE.Color).setHex(0xf2a774);
      (this.scene.fog as THREE.FogExp2).color.setHex(0xf2a774);
      this.sunLight.intensity = 1.55;
      this.hemiLight.intensity = 0.88;
    } else {
      // Clear Twilight
      (this.scene.background as THREE.Color).setHex(0x1e293b);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x1e293b);
      this.sunLight.intensity = 0.8;
      this.hemiLight.intensity = 0.65;
    }
  }

  private updatePlayerAndVehicles(dt: number, input: InputState) {
    const ix = -input.moveX;
    const iz = -input.moveY;
    const mag = Math.hypot(ix, iz);
    const hasInput = mag > 0.08;
    const nx = hasInput ? ix / Math.max(1, mag) : 0;
    const nz = hasInput ? iz / Math.max(1, mag) : 0;

    const currentRide = this.vehicleId
      ? this.vehicles.find((v) => v.id === this.vehicleId) || null
      : null;

    if (currentRide) {
      this.playerY = 0;
      const boosting = input.boost && this.stamina > 4 && hasInput;
      if (boosting) {
        this.stamina = Math.max(0, this.stamina - dt * 28);
        if (this.boostSfxCooldown <= 0) {
          sound.playBoost();
          this.boostSfxCooldown = 0.45;
        }
      } else {
        this.stamina = Math.min(this.maxStamina, this.stamina + dt * 22);
      }

      const maxSpd = currentRide.maxSpeed * (boosting ? 1.35 : 1);
      if (hasInput) {
        const targetYaw = Math.atan2(nx, nz);
        currentRide.yaw = lerpAngle(currentRide.yaw, targetYaw, Math.min(1, dt * currentRide.turnRate * 2));
        currentRide.speed = Math.min(maxSpd, currentRide.speed + currentRide.accel * (boosting ? 1.7 : 1) * dt);
      } else {
        currentRide.speed = Math.max(0, currentRide.speed - 52 * dt);
      }

      const sandMul = currentRide.x > BEACH_START_X && currentRide.category !== 'truck' ? 0.8 : 1;
      const vx = Math.sin(currentRide.yaw) * currentRide.speed * sandMul;
      const vz = Math.cos(currentRide.yaw) * currentRide.speed * sandMul;

      currentRide.x = clamp(currentRide.x + vx * dt, -WORLD_HALF_X + 6, OCEAN_START_X - 4);
      currentRide.z = clamp(currentRide.z + vz * dt, -WORLD_HALF_Z + 6, WORLD_HALF_Z - 6);

      const hitB = this.resolveBuildingCollision(currentRide.x, currentRide.z, currentRide.radius, (rx, rz) => {
        currentRide.x = rx;
        currentRide.z = rz;
      });
      if (hitB && currentRide.speed > 34) {
        currentRide.speed *= 0.45;
        this.screenShake = 0.4;
        if (this.hitSfxCooldown <= 0) {
          sound.playHit();
          this.hitSfxCooldown = 0.25;
        }
      }

      this.playerX = currentRide.x;
      this.playerZ = currentRide.z;
      this.playerYaw = currentRide.yaw;
      this.playerSpeed = currentRide.speed;

      for (const w of currentRide.rig.wheels) {
        w.rotation.x += currentRide.speed * dt * 0.95;
      }
    } else if (this.isFlying) {
      // Spider-Man Web-Swing & Flight Physics!
      const boosting = input.boost;
      const flySpeed = boosting ? 76 : 56;
      const targetHeight = (boosting ? 32 : 24) + Math.sin(this.worldTime * 3.5) * 2.2;
      this.playerY = THREE.MathUtils.damp(this.playerY, targetHeight, 4.2, dt);

      if (hasInput) {
        const targetYaw = Math.atan2(nx, nz);
        this.playerYaw = lerpAngle(this.playerYaw, targetYaw, Math.min(1, dt * 10));
        this.playerX = clamp(this.playerX + nx * flySpeed * dt, -WORLD_HALF_X + 4, OCEAN_START_X - 3);
        this.playerZ = clamp(this.playerZ + nz * flySpeed * dt, -WORLD_HALF_Z + 4, WORLD_HALF_Z - 4);
        this.playerSpeed = flySpeed;
      } else {
        this.playerSpeed = 0;
      }

      // Dynamic Web-Line Anchor Swinging
      this.webTimer -= dt;
      if (this.webTimer <= 0 || distXZ(this.playerX, this.playerZ, this.webAnchor.x, this.webAnchor.z) > 105) {
        this.pickWebAnchor();
        this.webTimer = 1.6;
      }

      // Heroic Spider-Man forward glide lean & arm pose
      this.abhiRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.abhiRig.group.rotation.y = this.playerYaw;
      this.abhiRig.bodyPivot.rotation.x = hasInput ? 0.58 : 0.15;
      this.abhiRig.leftArm.rotation.x = -2.4;
      this.abhiRig.rightArm.rotation.x = this.hasGun ? -Math.PI / 2 : -1.2;
      this.abhiRig.leftLeg.rotation.x = 0.4;
      this.abhiRig.rightLeg.rotation.x = -0.35;

      // Update Web-Line geometry endpoints (Abhi's extended left hand -> Building roof anchor)
      const handX = this.playerX + Math.sin(this.playerYaw) * 0.8;
      const handY = this.playerY + 1.8;
      const handZ = this.playerZ + Math.cos(this.playerYaw) * 0.8;
      const posAttr = this.webLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      posAttr.setXYZ(0, handX, handY, handZ);
      posAttr.setXYZ(1, this.webAnchor.x, this.webAnchor.y, this.webAnchor.z);
      posAttr.needsUpdate = true;
      this.webLine.visible = hasInput || this.playerY > 3;
    } else {
      // Smooth landing back to street level
      this.webLine.visible = false;
      this.playerY = THREE.MathUtils.damp(this.playerY, 0, 8, dt);
      if (this.playerY < 0.05) this.playerY = 0;
      this.abhiRig.bodyPivot.rotation.x = THREE.MathUtils.damp(this.abhiRig.bodyPivot.rotation.x, 0, 10, dt);

      const sprinting = input.boost && this.stamina > 4 && hasInput;
      if (sprinting) {
        this.stamina = Math.max(0, this.stamina - dt * 22);
      } else {
        this.stamina = Math.min(this.maxStamina, this.stamina + dt * 26);
      }

      const moveSpd = sprinting ? 38 : 24;
      if (hasInput) {
        const targetYaw = Math.atan2(nx, nz);
        this.playerYaw = lerpAngle(this.playerYaw, targetYaw, Math.min(1, dt * 14));
        this.playerX = clamp(this.playerX + nx * moveSpd * dt, -WORLD_HALF_X + 4, OCEAN_START_X - 3);
        this.playerZ = clamp(this.playerZ + nz * moveSpd * dt, -WORLD_HALF_Z + 4, WORLD_HALF_Z - 4);
        this.playerSpeed = moveSpd;
        this.walkPhase += dt * (sprinting ? 17 : 12);
      } else {
        this.playerSpeed = 0;
      }

      if (this.playerY < 2) {
        this.resolveBuildingCollision(this.playerX, this.playerZ, 0.85, (rx, rz) => {
          this.playerX = rx;
          this.playerZ = rz;
        });
      }

      this.abhiRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.abhiRig.group.rotation.y = this.playerYaw;
      const swing = this.playerSpeed > 0.5 ? Math.sin(this.walkPhase) * 0.72 : 0;
      this.abhiRig.leftLeg.rotation.x = swing;
      this.abhiRig.rightLeg.rotation.x = -swing;
      this.abhiRig.leftArm.rotation.x = -swing * 0.85;
      if (this.attackCooldown <= 0.1) {
        this.abhiRig.rightArm.rotation.x = this.hasGun ? -Math.PI / 2.6 : swing * 0.85;
      }
    }

    // Update ambient AI traffic & vehicle transforms
    for (const v of this.vehicles) {
      if (!v.occupiedByPlayer && !v.isPolicePatrol && v.aiAxis && v.aiDir) {
        if (v.aiAxis === 'x') {
          v.x += v.aiDir * v.speed * dt;
          if (v.x > BEACH_START_X - 8) v.x = -WORLD_HALF_X + 10;
          if (v.x < -WORLD_HALF_X + 8) v.x = BEACH_START_X - 10;
          v.yaw = v.aiDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          v.z += v.aiDir * v.speed * dt;
          if (v.z > WORLD_HALF_Z - 8) v.z = -WORLD_HALF_Z + 10;
          if (v.z < -WORLD_HALF_Z + 8) v.z = WORLD_HALF_Z - 10;
          v.yaw = v.aiDir > 0 ? 0 : Math.PI;
        }
        for (const w of v.rig.wheels) w.rotation.x += v.speed * dt * 0.9;
      }

      if (v.category === 'police' && v.rig.redBar && v.rig.blueBar) {
        v.sirenPhase += dt * 12;
        const flashRed = Math.sin(v.sirenPhase) > 0;
        (v.rig.redBar.material as THREE.MeshStandardMaterial).emissiveIntensity = flashRed ? 2.2 : 0.2;
        (v.rig.blueBar.material as THREE.MeshStandardMaterial).emissiveIntensity = flashRed ? 0.2 : 2.2;
      }

      v.rig.group.position.set(v.x, 0, v.z);
      v.rig.group.rotation.y = v.yaw;
    }
  }

  private updatePedestrians(dt: number) {
    for (const ped of this.pedestrians) {
      if (!ped.alive) {
        ped.respawnTimer -= dt;
        if (ped.respawnTimer <= 0) {
          ped.alive = true;
          ped.hp = 30;
          ped.rig.group.visible = true;
        }
        continue;
      }

      if (this.vehicleId && this.playerSpeed > 18) {
        if (distXZ(this.playerX, this.playerZ, ped.x, ped.z) < 2.6) {
          this.eliminatePedestrian(ped, 'Abhi ran down target');
          continue;
        }
      }

      if (ped.fleeTimer > 0) {
        ped.fleeTimer -= dt;
        const fYaw = Math.atan2(ped.x - this.playerX, ped.z - this.playerZ);
        ped.yaw = fYaw;
        ped.x = clamp(ped.x + Math.sin(fYaw) * 11 * dt, -WORLD_HALF_X + 6, OCEAN_START_X - 4);
        ped.z = clamp(ped.z + Math.cos(fYaw) * 11 * dt, -WORLD_HALF_Z + 6, WORLD_HALF_Z - 6);
        ped.walkPhase += dt * 13;
      } else {
        if (ped.axis === 'x') {
          ped.x += ped.dir * ped.speed * dt;
          if (ped.x >= ped.maxBound) {
            ped.x = ped.maxBound;
            ped.dir = -1;
          } else if (ped.x <= ped.minBound) {
            ped.x = ped.minBound;
            ped.dir = 1;
          }
          ped.yaw = ped.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          ped.z += ped.dir * ped.speed * dt;
          if (ped.z >= ped.maxBound) {
            ped.z = ped.maxBound;
            ped.dir = -1;
          } else if (ped.z <= ped.minBound) {
            ped.z = ped.minBound;
            ped.dir = 1;
          }
          ped.yaw = ped.dir > 0 ? 0 : Math.PI;
        }
        ped.walkPhase += dt * 6.5;
      }

      this.resolveBuildingCollision(ped.x, ped.z, 0.7, (rx, rz) => {
        ped.x = rx;
        ped.z = rz;
      });

      ped.rig.group.position.set(ped.x, 0, ped.z);
      ped.rig.group.rotation.y = ped.yaw;
      const swing = Math.sin(ped.walkPhase) * 0.58;
      ped.rig.leftLeg.rotation.x = swing;
      ped.rig.rightLeg.rotation.x = -swing;
      ped.rig.leftArm.rotation.x = -swing * 0.7;
      ped.rig.rightArm.rotation.x = swing * 0.7;
    }
  }

  private updateBullets(dt: number) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      b.mesh.position.set(b.x, b.y, b.z);

      let hit = b.life <= 0;

      if (!hit) {
        for (const ped of this.pedestrians) {
          if (!ped.alive) continue;
          if (distXZ(b.x, b.z, ped.x, ped.z) < 1.55) {
            hit = true;
            ped.hp -= 30;
            this.spawnBurst(b.x, 1.3, b.z, 0xef4444, 6);
            if (ped.hp <= 0) {
              this.eliminatePedestrian(ped, 'Abhi shot target');
            }
            break;
          }
        }
      }

      if (!hit) {
        for (const v of this.vehicles) {
          if (v.occupiedByPlayer || !v.isPolicePatrol) continue;
          if (distXZ(b.x, b.z, v.x, v.z) < 2.8) {
            hit = true;
            this.spawnBurst(b.x, 1.1, b.z, 0xfbbf24, 8);
            v.speed = -10;
            this.addScore(25 * this.repMultiplier);
            if (this.wantedLevel < 4) this.setWantedLevel(this.wantedLevel + 1);
            break;
          }
        }
      }

      if (hit) {
        this.scene.remove(b.mesh);
        this.bullets.splice(i, 1);
      }
    }
  }

  private updatePickupsAndTask(dt: number) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.phase += dt * 3.5;
      pk.mesh.position.y = 0.7 + Math.sin(pk.phase) * 0.22;
      pk.mesh.rotation.y += dt * 2.2;

      if (this.playerY < 4.5 && distXZ(this.playerX, this.playerZ, pk.x, pk.z) < 3.6) {
        if (pk.kind === 'cash') {
          const val = pk.value * this.repMultiplier;
          this.addScore(val);
          sound.playPickup();
          this.spawnBurst(pk.x, 1.0, pk.z, 0x22c55e, 10);
          this.pushActivity(`Abhi looted $${val} cash!`, 'cash');
          this.scene.remove(pk.mesh);
          this.pickups.splice(i, 1);

          const rx = -310 + Math.random() * 610;
          const rz = -270 + Math.random() * 540;
          this.spawnPickup('cash', rx, rz, 40);
        } else if (this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + pk.value);
          sound.playPickup();
          this.spawnBurst(pk.x, 1.0, pk.z, 0x4ade80, 10);
          this.pushActivity(`Abhi picked up +${pk.value} HP Medkit`, 'cash');
          this.scene.remove(pk.mesh);
          this.pickups.splice(i, 1);
        }
      }
    }

    if (this.task) {
      this.task.timeLeft -= dt;
      this.objectiveBeam.position.set(this.task.targetX, 0, this.task.targetY);
      this.objectiveBeam.rotation.y += dt * 1.5;

      const d = distXZ(this.playerX, this.playerZ, this.task.targetX, this.task.targetY);
      const vehicleOk = !this.task.requiresVehicle || Boolean(this.vehicleId);

      if (d <= this.task.radius && vehicleOk) {
        if (this.task.stage < this.task.totalStages) {
          const farSpots = MISSION_SPOTS_3D.filter((s) => distXZ(s.x, s.z, this.playerX, this.playerZ) > 130);
          const nextSpot = (farSpots.length ? farSpots : MISSION_SPOTS_3D)[
            Math.floor(Math.random() * (farSpots.length || MISSION_SPOTS_3D.length))
          ];
          this.task.stage += 1;
          this.task.targetX = nextSpot.x;
          this.task.targetY = nextSpot.z;
          this.task.title = `Viral Run (${this.task.stage}/${this.task.totalStages}): ${nextSpot.name}`;
          this.task.timeLeft = Math.min(this.task.maxTime, this.task.timeLeft + 25);
          sound.playPickup();
          this.spawnBurst(this.playerX, this.playerY + 1.5, this.playerZ, 0x38bdf8, 16);
          this.pushActivity('Viral Checkpoint cleared! Keep going!', 'info');
        } else {
          const bonus = Math.round(this.task.timeLeft * 1.5);
          const total = (this.task.reward + bonus) * this.repMultiplier;
          this.addScore(total);
          this.tasksCompleted += 1;
          this.repMultiplier = Math.min(5, this.repMultiplier + 1);
          this.repTimer = 32;
          this.hp = Math.min(this.maxHp, this.hp + 150);
          sound.playTaskComplete();
          this.spawnBurst(this.task.targetX, 1.5, this.task.targetY, 0x22c55e, 22);
          this.pushActivity(`Task Completed! +$${total} & +150 HP`, 'cash');

          const targetWanted = clamp(1 + Math.floor(this.tasksCompleted / 2), 1, 5);
          if (this.wantedLevel < targetWanted) this.setWantedLevel(targetWanted);
          this.spawnNextTask();
        }
      } else if (this.task.timeLeft <= 0) {
        this.repMultiplier = 1;
        this.pushActivity('Task time expired · New task assigned!', 'warn');
        this.setWantedLevel(Math.min(5, this.wantedLevel + 1));
        this.spawnNextTask();
      }
    }
  }

  private updatePoliceAndChopper(dt: number) {
    let closestCop = Infinity;
    const currentRide = this.vehicleId
      ? this.vehicles.find((v) => v.id === this.vehicleId) || null
      : null;

    for (const cop of this.vehicles) {
      if (!cop.isPolicePatrol || cop.occupiedByPlayer) continue;
      cop.ramCooldown = Math.max(0, cop.ramCooldown - dt);

      const dx = this.playerX - cop.x;
      const dz = this.playerZ - cop.z;
      const d = Math.hypot(dx, dz) || 1;
      closestCop = Math.min(closestCop, d);

      const targetSpd = this.wantedLevel === 0 ? 22 : 30 + this.wantedLevel * 6.5;
      const desiredYaw = Math.atan2(dx, dz);
      cop.yaw = lerpAngle(cop.yaw, desiredYaw, Math.min(1, dt * 4.0));
      cop.speed += (targetSpd - cop.speed) * Math.min(1, dt * 3.2);

      cop.x = clamp(cop.x + Math.sin(cop.yaw) * cop.speed * dt, -WORLD_HALF_X + 6, BEACH_START_X - 4);
      cop.z = clamp(cop.z + Math.cos(cop.yaw) * cop.speed * dt, -WORLD_HALF_Z + 6, WORLD_HALF_Z - 6);
      this.resolveBuildingCollision(cop.x, cop.z, cop.radius, (rx, rz) => {
        cop.x = rx;
        cop.z = rz;
      });
      for (const w of cop.rig.wheels) w.rotation.x += cop.speed * dt * 0.95;

      const hitDist = currentRide ? (currentRide.category === 'truck' ? 5.2 : 4.2) : 3.2;
      if (this.playerY < 3 && d < hitDist && cop.ramCooldown <= 0) {
        cop.ramCooldown = 0.85;
        const smashThreshold = currentRide?.category === 'truck' ? 24 : 38;
        if (currentRide && this.playerSpeed > smashThreshold) {
          this.spawnBurst(cop.x, 1.2, cop.z, 0xfbbf24, 14);
          cop.speed = -15;
          const bonus = (currentRide.category === 'truck' ? 40 : 25) * this.repMultiplier;
          this.addScore(bonus);
          this.screenShake = 0.45;
          sound.playHit();
          this.pushActivity(`Abhi smashed LSPD cruiser! +$${bonus}`, 'cash');
        } else if (this.invulnTimer <= 0) {
          const dmg = currentRide ? (currentRide.category === 'truck' ? 12 : 18) : 25;
          this.hp = Math.max(0, this.hp - dmg);
          this.invulnTimer = 0.6;
          this.screenShake = 0.55;
          this.spawnBurst(this.playerX, 1.2, this.playerZ, 0xef4444, 10);
          sound.playHit();
        }
      }
    }

    if (this.playerY < 3 && this.wantedLevel >= 1 && closestCop < 7.8 && this.playerSpeed < 8) {
      this.bustedProgress = Math.min(1, this.bustedProgress + dt * 0.4);
    } else {
      this.bustedProgress = Math.max(0, this.bustedProgress - dt * 0.65);
    }

    if (this.wantedLevel > 1 && closestCop > 95) {
      this.wantedDecayTimer -= dt;
      if (this.wantedDecayTimer <= 0) {
        this.wantedLevel -= 1;
        this.wantedDecayTimer = 11;
        this.syncPoliceCount();
      }
    }

    if (this.wantedLevel >= 3) {
      this.chopperObj.rotor.rotation.y += dt * 22;
      const cx = this.playerX + Math.cos(this.worldTime * 0.55) * 28;
      const cz = this.playerZ + Math.sin(this.worldTime * 0.55) * 28;
      this.chopperObj.group.position.x = THREE.MathUtils.damp(this.chopperObj.group.position.x, cx, 2.2, dt);
      this.chopperObj.group.position.y = 46;
      this.chopperObj.group.position.z = THREE.MathUtils.damp(this.chopperObj.group.position.z, cz, 2.2, dt);
      this.chopperObj.group.lookAt(this.playerX, 46, this.playerZ);

      this.chopperSpot.position.x = THREE.MathUtils.damp(
        this.chopperSpot.position.x,
        this.playerX + Math.sin(this.worldTime * 1.4) * 9,
        2.5,
        dt,
      );
      this.chopperSpot.position.z = THREE.MathUtils.damp(
        this.chopperSpot.position.z,
        this.playerZ + Math.cos(this.worldTime * 1.2) * 9,
        2.5,
        dt,
      );
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y = Math.max(0.15, p.y + p.vy * dt);
      p.z += p.vz * dt;
      p.vy -= 18 * dt;
      p.life -= dt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.scale.setScalar(Math.max(0.1, p.life / p.maxLife));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private updateChaseCamera(dt: number, boosting: boolean) {
    const distBack = this.isFlying ? 15 : this.vehicleId ? 17 : 10.5;
    const heightUp = this.isFlying ? this.playerY + 7.5 : this.vehicleId ? 8 : 5.4;

    const desiredX = this.playerX - Math.sin(this.playerYaw) * distBack;
    const desiredZ = this.playerZ - Math.cos(this.playerYaw) * distBack;

    _camDesired.set(desiredX, heightUp, desiredZ);
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 6.0, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 6.0, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 6.0, dt);

    if (this.screenShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.screenShake;
      this.camera.position.y += (Math.random() - 0.5) * this.screenShake * 0.6;
    }

    _camTarget.set(
      this.playerX + Math.sin(this.playerYaw) * 5,
      this.playerY + (this.vehicleId ? 1.8 : 2.1),
      this.playerZ + Math.cos(this.playerYaw) * 5,
    );
    this.camera.lookAt(_camTarget);

    const targetFov = (boosting || this.isFlying) && this.playerSpeed > 26 ? 70 : 60;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    this.sunLight.position.set(this.playerX + 70, 120, this.playerZ - 60);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);
  }

  public getHudSnapshot(): HudSnapshot {
    const activeRide = this.vehicleId
      ? this.vehicles.find((v) => v.id === this.vehicleId) || null
      : null;
    const nearbyRide = !activeRide ? this.getNearestAvailableVehicle() : null;
    const phase = (this.worldTime % 110) / 110;
    const todLabel = phase < 0.45 ? 'Day' : phase < 0.78 ? 'Sunset' : 'Night';

    return {
      playerName: 'Abhi',
      score: this.score,
      bestScore: this.bestScore,
      tasksCompleted: this.tasksCompleted,
      kills: this.kills,
      wantedLevel: this.wantedLevel,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      stamina: Math.round(this.stamina),
      hasGun: this.hasGun,
      ammo: this.ammo,
      isFlying: this.isFlying,
      repMultiplier: this.repMultiplier,
      bustedProgress: this.bustedProgress,
      inVehicle: Boolean(activeRide),
      vehicleName: activeRide ? activeRide.name : null,
      vehicleCategory: activeRide ? activeRide.category : null,
      canEnterVehicle: Boolean(nearbyRide),
      nearbyVehicleName: nearbyRide ? nearbyRide.name : null,
      nearbyVehicleCategory: nearbyRide ? nearbyRide.category : null,
      activeTask: this.task
        ? {
            title: this.task.title,
            callout: this.task.callout,
            timeLeft: Math.ceil(this.task.timeLeft),
            distanceMeters: Math.round(distXZ(this.playerX, this.playerZ, this.task.targetX, this.task.targetY)),
            requiresVehicle: this.task.requiresVehicle,
            stage: this.task.stage,
            totalStages: this.task.totalStages,
          }
        : null,
      activities: this.activities,
      timeOfDayLabel: todLabel,
      lossReason: this.lossReason,
    };
  }

  public renderMinimap(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0D131D';
    ctx.fillRect(0, 0, w, h);

    const mapW = WORLD_HALF_X * 2;
    const mapH = WORLD_HALF_Z * 2;
    const toX = (x: number) => ((x + WORLD_HALF_X) / mapW) * w;
    const toY = (z: number) => ((z + WORLD_HALF_Z) / mapH) * h;

    ctx.fillStyle = '#786240';
    ctx.fillRect(toX(BEACH_START_X), 0, toX(OCEAN_START_X) - toX(BEACH_START_X), h);
    ctx.fillStyle = '#075985';
    ctx.fillRect(toX(OCEAN_START_X), 0, w - toX(OCEAN_START_X), h);

    ctx.fillStyle = '#334155';
    for (const vx of V_ROADS) {
      ctx.fillRect(toX(vx - ROAD_WIDTH / 2), 0, (ROAD_WIDTH / mapW) * w, h);
    }
    for (const hz of H_ROADS) {
      ctx.fillRect(0, toY(hz - ROAD_WIDTH / 2), toX(BEACH_START_X), (ROAD_WIDTH / mapH) * h);
    }

    ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
    for (const ped of this.pedestrians) {
      if (!ped.alive) continue;
      ctx.fillRect(toX(ped.x) - 1, toY(ped.z) - 1, 2, 2);
    }

    for (const v of this.vehicles) {
      if (v.occupiedByPlayer) continue;
      ctx.fillStyle = v.isPolicePatrol
        ? Math.sin(v.sirenPhase) > 0
          ? '#EF4444'
          : '#3B82F6'
        : '#38BDF8';
      ctx.beginPath();
      ctx.arc(toX(v.x), toY(v.z), v.isPolicePatrol ? 2.4 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.task) {
      ctx.fillStyle = this.task.type === 'GETAWAY' ? '#22C55E' : '#F59E0B';
      ctx.beginPath();
      ctx.arc(toX(this.task.targetX), toY(this.task.targetY), 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(toX(this.playerX), toY(this.playerZ), 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.isFlying ? '#38BDF8' : '#22C55E';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  public renderFrame() {
    this.renderer.render(this.scene, this.camera);
  }

  public scheduleNextFrame(tick: () => void) {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(tick, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public resize(width: number, height: number) {
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.bulletGeo.dispose();
    this.bulletMat.dispose();
    this.particleGeo.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
