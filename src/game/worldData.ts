import { BenchSpot, BuildingDef, NamedSpot3D, VehicleCategory, VehicleKind } from './types';

// Expanded 800m x 700m Open-World Global City (India, Dubai, Canada, USA, Russia)
export const WORLD_HALF_X = 400;
export const WORLD_HALF_Z = 350;
export const BEACH_START_X = 310;
export const OCEAN_START_X = 356;

export const ROAD_WIDTH = 18;

// Scenic River flowing East-West into the Ocean
export const RIVER_Z = 45;
export const RIVER_HALF_W = 14; // River spans Z = 31..59

// 7 North-South Boulevards & 7 East-West Avenues
export const V_ROADS = [-320, -215, -110, -5, 100, 200, 290];
export const H_ROADS = [-275, -180, -90, 0, 90, 180, 275];

// All 7 North-South Boulevards cross the River via real 3D Bridges
export const BRIDGE_XS = [...V_ROADS];
export const BRIDGE_HALF_W = 9.5;
export const BRIDGE_DECK_Y = 2.1;

const STYLES: BuildingDef['style'][] = [
  'tower',
  'glassTower',
  'hotel',
  'bank',
  'mall',
  'club',
  'diner',
  'warehouse',
  'safehouse',
  'gas',
  'arena',
  'policehq',
];

const LABELS = [
  'MAZE TOWER USA',
  'DUBAI PLAZA',
  'DIAMOND CASINO',
  'GLOBAL BANK',
  'VINEWOOD USA',
  'ROCKFORD MALL',
  'TORONTO SUITES',
  'MOSCOW HALL',
  'LSPD HQ',
  'CLUB BAHAMA',
  'BURGER SHOT',
  'LTD GAS 24/7',
  'SAFEHOUSE',
  'MAZE ARENA',
  'LS CUSTOMS',
  'PORT CARGO',
  'OCEAN SUITES',
  'LEONIDA PLAZA',
];

const PALETTE = [0x64748b, 0x475569, 0x52525b, 0x78716c, 0x57534e, 0x3f4e5c];
const ACCENTS = [0xf59e0b, 0x38bdf8, 0xfb7185, 0x22c55e, 0xfbbf24, 0xa78bfa];

// Procedurally populate every city block cleanly between V_ROADS and H_ROADS (keeping Z = 13..77 open for River & Riverfront Parks)
export const BUILDINGS_3D: BuildingDef[] = (() => {
  const list: BuildingDef[] = [];
  const xCols = [-365, ...V_ROADS];
  const zRows = [-320, ...H_ROADS];

  let idx = 0;
  for (let r = 0; r < zRows.length; r++) {
    // Row 4 spans Z = 0..90 where the River (Z=31..59) and Riverfront Promenades sit
    if (r === 4) continue;

    const zStart = r === 0 ? -335 : zRows[r] + ROAD_WIDTH / 2 + 4;
    const zEnd = r === zRows.length - 1 ? 335 : zRows[r + 1] - ROAD_WIDTH / 2 - 4;
    const blockD = zEnd - zStart;
    if (blockD < 24) continue;
    const cz = (zStart + zEnd) / 2;

    for (let c = 0; c < xCols.length; c++) {
      const xStart = c === 0 ? -385 : xCols[c] + ROAD_WIDTH / 2 + 4;
      const xEnd = c === xCols.length - 1 ? BEACH_START_X - 18 : xCols[c + 1] - ROAD_WIDTH / 2 - 4;
      const blockW = xEnd - xStart;
      if (blockW < 26) continue;
      const cx = (xStart + xEnd) / 2;

      idx += 1;

      // Dedicated Signature Landmarks (India, Dubai, Canada, USA, Russia + Market, School, Park, Safehouse)
      if (r === 3 && c === 3) {
        list.push({
          id: 'landmark-market',
          x: cx,
          z: cz,
          w: Math.min(48, blockW - 6),
          d: Math.min(44, blockD - 6),
          h: 11,
          color: 0xd97706,
          accentColor: 0x22c55e,
          style: 'market',
          label: 'DESI BAZAAR MARKET',
          district: 'India Market',
          walkInDoor: true,
          doorWidth: 8,
        });
        continue;
      }

      if (r === 3 && c === 4) {
        list.push({
          id: 'landmark-park',
          x: cx,
          z: cz,
          w: blockW - 4,
          d: blockD - 4,
          h: 0,
          color: 0x1e5638,
          accentColor: 0x22c55e,
          style: 'park',
          label: 'CENTRAL GREEN PARK',
          district: 'Central Park',
          isPark: true,
        });
        continue;
      }

      if (r === 3 && c === 5) {
        list.push({
          id: 'landmark-school',
          x: cx,
          z: cz,
          w: Math.min(54, blockW - 6),
          d: Math.min(44, blockD - 6),
          h: 12,
          color: 0xb45309,
          accentColor: 0x38bdf8,
          style: 'school',
          label: 'CITY PUBLIC SCHOOL',
          district: 'School Campus',
          walkInDoor: true,
          doorWidth: 8,
        });
        continue;
      }

      if (r === 2 && c === 4) {
        list.push({
          id: 'landmark-burj',
          x: cx,
          z: cz,
          w: Math.min(46, blockW - 8),
          d: Math.min(46, blockD - 8),
          h: 72,
          color: 0x38bdf8,
          accentColor: 0xfef08a,
          style: 'burjDubai',
          label: 'BURJ DUBAI TOWER',
          district: 'Dubai Marina',
          walkInDoor: true,
          doorWidth: 7,
        });
        continue;
      }

      if (r === 2 && c === 3) {
        list.push({
          id: 'landmark-indiagate',
          x: cx,
          z: cz,
          w: Math.min(46, blockW - 8),
          d: Math.min(40, blockD - 8),
          h: 22,
          color: 0xd6b07c,
          accentColor: 0xf97316,
          style: 'indiaGate',
          label: 'INDIA GATE PLAZA',
          district: 'New Delhi Square',
        });
        continue;
      }

      if (r === 2 && c === 5) {
        list.push({
          id: 'landmark-cntower',
          x: cx,
          z: cz,
          w: Math.min(42, blockW - 8),
          d: Math.min(42, blockD - 8),
          h: 64,
          color: 0x94a3b8,
          accentColor: 0xef4444,
          style: 'cnTower',
          label: 'CN TOWER CANADA',
          district: 'Toronto Canada',
        });
        continue;
      }

      if (r === 5 && c === 4) {
        list.push({
          id: 'landmark-kremlin',
          x: cx,
          z: cz,
          w: Math.min(48, blockW - 8),
          d: Math.min(44, blockD - 8),
          h: 26,
          color: 0x991b1b,
          accentColor: 0xfacc15,
          style: 'kremlin',
          label: 'KREMLIN RUSSIA',
          district: 'Moscow Russia',
          walkInDoor: true,
          doorWidth: 7,
        });
        continue;
      }

      if (r === 5 && c === 3) {
        list.push({
          id: 'landmark-safehouse',
          x: cx,
          z: cz,
          w: Math.min(42, blockW - 8),
          d: Math.min(38, blockD - 8),
          h: 11,
          color: 0x475569,
          accentColor: 0x22c55e,
          style: 'safehouse',
          label: 'ABHI SAFEHOUSE',
          district: 'Abhi Villa',
          isSafehouse: true,
          walkInDoor: true,
          doorWidth: 7,
        });
        continue;
      }

      if (r === 2 && c === 2) {
        list.push({
          id: 'landmark-usabank',
          x: cx,
          z: cz,
          w: Math.min(48, blockW - 8),
          d: Math.min(46, blockD - 8),
          h: 54,
          color: 0x475569,
          accentColor: 0xf59e0b,
          style: 'tower',
          label: 'MAZE TOWER USA',
          district: 'Los Santos USA',
          walkInDoor: true,
          doorWidth: 7,
        });
        continue;
      }

      const isPark = idx % 7 === 3;
      const isSafehouse = !isPark && idx % 9 === 5;
      const style = isPark
        ? 'park'
        : isSafehouse
        ? 'safehouse'
        : STYLES[(idx * 3 + r) % (STYLES.length - 1)];

      const height = isPark
        ? 0
        : style === 'tower' || style === 'glassTower'
        ? 34 + (idx % 4) * 8
        : style === 'hotel' || style === 'arena'
        ? 22 + (idx % 3) * 6
        : style === 'gas' || style === 'safehouse'
        ? 11 + (idx % 2) * 3
        : 16 + (idx % 4) * 5;

      const walkIn = !isPark && (style === 'mall' || style === 'bank' || style === 'safehouse' || idx % 5 === 0);

      if (!isPark && blockW > 76) {
        const subW = blockW / 2 - 4;
        list.push({
          id: `b-${r}-${c}-a`,
          x: cx - subW / 2 - 2,
          z: cz,
          w: subW,
          d: blockD - 6,
          h: height,
          color: PALETTE[idx % PALETTE.length],
          accentColor: ACCENTS[idx % ACCENTS.length],
          style,
          isPark: false,
          isSafehouse,
          walkInDoor: walkIn,
          doorWidth: 6.5,
          label: LABELS[idx % LABELS.length],
        });
        list.push({
          id: `b-${r}-${c}-b`,
          x: cx + subW / 2 + 2,
          z: cz,
          w: subW,
          d: blockD - 6,
          h: Math.max(12, height - 8 + ((idx % 3) * 6)),
          color: PALETTE[(idx + 2) % PALETTE.length],
          accentColor: ACCENTS[(idx + 1) % ACCENTS.length],
          style: STYLES[(idx + 2) % (STYLES.length - 1)],
          isPark: false,
          isSafehouse: false,
          walkInDoor: false,
          label: LABELS[(idx + 5) % LABELS.length],
        });
      } else {
        list.push({
          id: `b-${r}-${c}`,
          x: cx,
          z: cz,
          w: blockW - 6,
          d: blockD - 6,
          h: height,
          color: isPark ? 0x1e5638 : PALETTE[idx % PALETTE.length],
          accentColor: isPark ? 0x22c55e : ACCENTS[idx % ACCENTS.length],
          style,
          isPark,
          isSafehouse,
          walkInDoor: walkIn,
          doorWidth: 6.5,
          label: isPark ? 'GREEN PARK' : LABELS[idx % LABELS.length],
        });
      }
    }
  }
  return list;
})();

export const PALM_COORDS: Array<{ x: number; z: number; scale: number }> = (() => {
  const palms: Array<{ x: number; z: number; scale: number }> = [];
  for (let z = -310; z <= 310; z += 42) {
    if (Math.abs(z - RIVER_Z) < 22) continue;
    palms.push({ x: 302, z, scale: 1.05 + ((Math.abs(z) % 3) * 0.1) });
    palms.push({ x: 332, z: z + 18, scale: 0.95 + ((Math.abs(z) % 4) * 0.08) });
  }
  return palms;
})();

// Lush green street, park, school & riverbank oak/banyan trees
export const TREE_COORDS: Array<{ x: number; z: number; scale: number }> = (() => {
  const trees: Array<{ x: number; z: number; scale: number }> = [];

  // Riverbank trees along North (Z=24) and South (Z=66) river promenades
  for (let x = -355; x <= 275; x += 28) {
    if (V_ROADS.some((vr) => Math.abs(vr - x) < 16)) continue;
    trees.push({ x, z: 22, scale: 0.95 + (Math.abs(x) % 3) * 0.14 });
    trees.push({ x: x + 12, z: 68, scale: 1.0 + (Math.abs(x) % 4) * 0.1 });
  }

  // Park trees + School courtyard trees
  for (const b of BUILDINGS_3D) {
    if (b.isPark) {
      trees.push({ x: b.x - b.w * 0.3, z: b.z - b.d * 0.28, scale: 1.15 });
      trees.push({ x: b.x + b.w * 0.3, z: b.z - b.d * 0.28, scale: 1.05 });
      trees.push({ x: b.x - b.w * 0.28, z: b.z + b.d * 0.28, scale: 1.1 });
      trees.push({ x: b.x + b.w * 0.28, z: b.z + b.d * 0.28, scale: 1.2 });
    } else if (b.style === 'school') {
      trees.push({ x: b.x - b.w * 0.56, z: b.z + b.d * 0.42, scale: 1.05 });
      trees.push({ x: b.x + b.w * 0.56, z: b.z + b.d * 0.42, scale: 1.05 });
    }
  }

  // Sidewalk boulevard trees every ~65m
  for (const vx of [-215, -110, -5, 100, 200]) {
    for (let z = -230; z <= 230; z += 75) {
      if (H_ROADS.some((hz) => Math.abs(hz - z) < 22)) continue;
      if (Math.abs(z - RIVER_Z) < 24) continue;
      trees.push({ x: vx + ROAD_WIDTH / 2 + 2.2, z, scale: 0.85 });
    }
  }

  return trees;
})();

// Sittable Park & Riverfront Benches
export const BENCH_SPOTS: BenchSpot[] = (() => {
  const benches: BenchSpot[] = [];
  // Central Green Park benches
  benches.push({ x: 35, z: -45, yaw: Math.PI / 2 });
  benches.push({ x: 60, z: -45, yaw: -Math.PI / 2 });
  benches.push({ x: 47.5, z: -32, yaw: Math.PI });
  benches.push({ x: 47.5, z: -58, yaw: 0 });
  // Riverfront Promenade benches
  benches.push({ x: -35, z: 24, yaw: 0 });
  benches.push({ x: 35, z: 24, yaw: 0 });
  benches.push({ x: -35, z: 66, yaw: Math.PI });
  benches.push({ x: 35, z: 66, yaw: Math.PI });
  // Market & School benches
  benches.push({ x: -57.5, z: -14, yaw: 0 });
  benches.push({ x: 150, z: -14, yaw: 0 });
  return benches;
})();

export const MISSION_SPOTS_3D: NamedSpot3D[] = [
  { name: 'Desi Bazaar Market', x: -57.5, z: -12 },
  { name: 'City Public School', x: 150, z: -12 },
  { name: 'Central Green Park', x: 47.5, z: -45 },
  { name: 'Burj Dubai Plaza', x: 47.5, z: -90 },
  { name: 'India Gate Square', x: -57.5, z: -90 },
  { name: 'CN Tower Canada', x: 150, z: -90 },
  { name: 'Kremlin Russia Square', x: 47.5, z: 90 },
  { name: 'Central River Bridge', x: -5, z: 45 },
  { name: 'Vice Pier Boardwalk', x: 325, z: 0 },
  { name: 'Maze Bank USA', x: -162.5, z: -90 },
  { name: 'LSPD Central HQ', x: 200, z: -180 },
  { name: 'Ocean Suites Strip', x: 200, z: 275 },
];

export const SAFEHOUSE_SPOTS_3D: NamedSpot3D[] = [
  { name: 'Abhi Safehouse Villa', x: -57.5, z: 96 },
  { name: 'North Safehouse', x: -5, z: -275 },
  { name: 'Docks Depot Hideout', x: -215, z: 180 },
  { name: 'South Coastal Safehouse', x: 200, z: 275 },
];

export interface VehicleSpawnSpec {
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
}

export const INITIAL_VEHICLE_SPECS: VehicleSpawnSpec[] = [
  // Right around Abhi's spawn (-5, 0): Car, Bike, Truck, Police Car, AND Flyable Helicopter!
  { id: 'v-car-muscle', category: 'car', kind: 'muscle', name: 'Dominator GT', x: -13, z: -5, yaw: 0, color: 0xf59e0b, stripeColor: 0x111827, maxSpeed: 68, accel: 54, turnRate: 3.4 },
  { id: 'v-bike-bati', category: 'bike', kind: 'sportbike', name: 'Bati 801RR Bike', x: 2, z: -5, yaw: Math.PI / 2, color: 0xef4444, stripeColor: 0xf8fafc, maxSpeed: 78, accel: 68, turnRate: 4.8 },
  { id: 'v-truck-pickup', category: 'truck', kind: 'pickup', name: 'Sandking 4x4 Truck', x: 4, z: 6, yaw: Math.PI, color: 0x2563eb, stripeColor: 0xe2e8f0, maxSpeed: 56, accel: 42, turnRate: 2.8 },
  { id: 'v-police-parked', category: 'police', kind: 'police', name: 'LSPD Interceptor', x: -14, z: 6, yaw: -Math.PI / 2, color: 0x0f172a, maxSpeed: 70, accel: 58, turnRate: 3.6 },
  { id: 'v-heli-spawn', category: 'helicopter', kind: 'helicopter', name: 'Buzzard Helicopter', x: 16, z: -12, yaw: 0, color: 0x1e293b, stripeColor: 0xf59e0b, maxSpeed: 84, accel: 58, turnRate: 3.0 },

  // Across the 800m x 700m map
  { id: 'v-heli-park', category: 'helicopter', kind: 'helicopter', name: 'Maverick Chopper', x: 47.5, z: -45, yaw: Math.PI / 2, color: 0x0284c7, stripeColor: 0xf8fafc, maxSpeed: 84, accel: 58, turnRate: 3.0 },
  { id: 'v-super-red', category: 'car', kind: 'super', name: 'Zentorno Super', x: 100, z: -90, yaw: 0, color: 0xe11d48, stripeColor: 0xf8fafc, maxSpeed: 78, accel: 62, turnRate: 3.6 },
  { id: 'v-semi-1', category: 'truck', kind: 'semi', name: 'Phantom Heavy Semi', x: -215, z: 90, yaw: Math.PI / 2, color: 0xdc2626, maxSpeed: 48, accel: 32, turnRate: 2.1 },
  { id: 'v-bike-cruiser', category: 'bike', kind: 'cruiserbike', name: 'Zombie Bobber Bike', x: 290, z: 0, yaw: 0, color: 0x10b981, maxSpeed: 72, accel: 62, turnRate: 4.5 },
  { id: 'v-cabrio-coral', category: 'car', kind: 'convertible', name: 'Leonida Cabrio', x: 290, z: 180, yaw: Math.PI, color: 0xfb7185, maxSpeed: 68, accel: 54, turnRate: 3.4 },
  { id: 'v-suv-black', category: 'car', kind: 'suv', name: 'Baller LE SUV', x: -110, z: -180, yaw: 0, color: 0x334155, maxSpeed: 60, accel: 48, turnRate: 3.0 },
  { id: 'v-police-hq', category: 'police', kind: 'police', name: 'LSPD Interceptor', x: 200, z: -180, yaw: Math.PI, color: 0x0f172a, maxSpeed: 70, accel: 58, turnRate: 3.6 },
  { id: 'v-semi-2', category: 'truck', kind: 'semi', name: 'Packer Freight Truck', x: -320, z: 275, yaw: 0, color: 0x0284c7, maxSpeed: 48, accel: 32, turnRate: 2.1 },
  { id: 'v-super-gold', category: 'car', kind: 'super', name: 'Adder Supercar', x: -320, z: -90, yaw: Math.PI / 2, color: 0xfacc15, stripeColor: 0x111827, maxSpeed: 78, accel: 64, turnRate: 3.6 },

  // Live cruising traffic across avenues & bridges
  { id: 'v-t1', category: 'car', kind: 'suv', name: 'Kuruma Sedan', x: -180, z: -184, yaw: Math.PI / 2, color: 0x38bdf8, maxSpeed: 62, accel: 50, turnRate: 3.2, aiAxis: 'x', aiDir: 1 },
  { id: 'v-t2', category: 'bike', kind: 'sportbike', name: 'Akuma Sportbike', x: 60, z: 4, yaw: -Math.PI / 2, color: 0x22c55e, maxSpeed: 74, accel: 64, turnRate: 4.6, aiAxis: 'x', aiDir: -1 },
  { id: 'v-t3', category: 'truck', kind: 'semi', name: 'Hauler Semi-Truck', x: -114, z: -60, yaw: 0, color: 0xf97316, maxSpeed: 46, accel: 30, turnRate: 2.1, aiAxis: 'z', aiDir: 1 },
  { id: 'v-t4', category: 'truck', kind: 'pickup', name: 'Rebel 4x4 Pickup', x: 204, z: 120, yaw: Math.PI, color: 0xeab308, maxSpeed: 54, accel: 40, turnRate: 2.8, aiAxis: 'z', aiDir: -1 },
  { id: 'v-t5', category: 'car', kind: 'super', name: 'Banshee Sport', x: 30, z: 94, yaw: Math.PI / 2, color: 0xa855f7, stripeColor: 0xfde047, maxSpeed: 72, accel: 58, turnRate: 3.6, aiAxis: 'x', aiDir: 1 },
  { id: 'v-t6', category: 'car', kind: 'muscle', name: 'Gauntlet Coupe', x: -219, z: 120, yaw: Math.PI, color: 0xef4444, stripeColor: 0xffffff, maxSpeed: 66, accel: 52, turnRate: 3.3, aiAxis: 'z', aiDir: -1 },
  { id: 'v-t7', category: 'bike', kind: 'cruiserbike', name: 'Vader Streetbike', x: 140, z: -271, yaw: Math.PI / 2, color: 0x06b6d4, maxSpeed: 72, accel: 62, turnRate: 4.5, aiAxis: 'x', aiDir: 1 },
  { id: 'v-t8', category: 'car', kind: 'convertible', name: 'Carbonizzare', x: 286, z: -120, yaw: 0, color: 0xf43f5e, maxSpeed: 68, accel: 54, turnRate: 3.4, aiAxis: 'z', aiDir: 1 },
];

export function getDistrictNameAt(x: number, z: number): string {
  if (x > BEACH_START_X) return 'Leonida Vice Beach';
  if (Math.abs(z - RIVER_Z) <= RIVER_HALF_W + 6) return 'Grand River & Bridges';
  if (z < -60 && x > 0 && x < 100) return 'Dubai Marina (Burj)';
  if (z < -60 && x >= -105 && x <= 0) return 'New Delhi Square (India)';
  if (z < -60 && x >= 100 && x < 210) return 'Toronto Plaza (Canada)';
  if (z > 70 && x > 0 && x < 105) return 'Moscow Square (Russia)';
  if (z >= -85 && z <= 10 && x >= -105 && x <= 0) return 'Desi Bazaar Market';
  if (z >= -85 && z <= 10 && x > 0 && x < 100) return 'Central Green Park';
  if (z >= -85 && z <= 10 && x >= 100 && x < 200) return 'City Public School';
  return 'Los Santos USA';
}
