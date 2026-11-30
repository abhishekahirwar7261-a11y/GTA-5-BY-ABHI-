import { BuildingDef, NamedSpot3D, VehicleCategory, VehicleKind } from './types';

// Expanded 800m x 700m Open-World Los Santos x Leonida Map
export const WORLD_HALF_X = 400;
export const WORLD_HALF_Z = 350;
export const BEACH_START_X = 310;
export const OCEAN_START_X = 356;

export const ROAD_WIDTH = 18;

// 7 North-South Boulevards & 7 East-West Avenues
export const V_ROADS = [-320, -215, -110, -5, 100, 200, 290];
export const H_ROADS = [-275, -180, -90, 0, 90, 180, 275];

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
  'MAZE TOWER',
  'ARCADE',
  'DIAMOND CASINO',
  'LS BANK',
  'VINEWOOD',
  'ROCKFORD MALL',
  'LIFEINVADER',
  'VICE HOTEL',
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

const PALETTE = [0x3b4859, 0x475569, 0x334155, 0x3f3a52, 0x4c3f37, 0x2f414d];
const ACCENTS = [0xf59e0b, 0x38bdf8, 0xfb7185, 0x22c55e, 0xfbbf24, 0xa78bfa];

// Procedurally populate every city block cleanly between V_ROADS and H_ROADS
export const BUILDINGS_3D: BuildingDef[] = (() => {
  const list: BuildingDef[] = [];
  const xCols = [-365, ...V_ROADS];
  const zRows = [-320, ...H_ROADS];

  let idx = 0;
  for (let r = 0; r < zRows.length; r++) {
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
        ? 34 + (idx % 4) * 9
        : style === 'hotel' || style === 'arena'
        ? 22 + (idx % 3) * 6
        : style === 'gas' || style === 'safehouse'
        ? 11 + (idx % 2) * 3
        : 16 + (idx % 4) * 5;

      // Split wide blocks occasionally into two crisp adjacent buildings for realistic skyline
      if (!isPark && blockW > 74) {
        const subW = blockW / 2 - 3;
        list.push({
          id: `b-${r}-${c}-a`,
          x: cx - subW / 2 - 2,
          z: cz,
          w: subW,
          d: blockD - 4,
          h: height,
          color: PALETTE[idx % PALETTE.length],
          accentColor: ACCENTS[idx % ACCENTS.length],
          style,
          isPark: false,
          isSafehouse,
          label: LABELS[idx % LABELS.length],
        });
        list.push({
          id: `b-${r}-${c}-b`,
          x: cx + subW / 2 + 2,
          z: cz,
          w: subW,
          d: blockD - 4,
          h: Math.max(12, height - 8 + ((idx % 3) * 6)),
          color: PALETTE[(idx + 2) % PALETTE.length],
          accentColor: ACCENTS[(idx + 1) % ACCENTS.length],
          style: STYLES[(idx + 2) % (STYLES.length - 1)],
          isPark: false,
          isSafehouse: false,
          label: LABELS[(idx + 5) % LABELS.length],
        });
      } else {
        list.push({
          id: `b-${r}-${c}`,
          x: cx,
          z: cz,
          w: blockW - 4,
          d: blockD - 4,
          h: height,
          color: isPark ? 0x1e5638 : PALETTE[idx % PALETTE.length],
          accentColor: isPark ? 0x22c55e : ACCENTS[idx % ACCENTS.length],
          style,
          isPark,
          isSafehouse,
          label: isPark ? 'CENTRAL PARK' : LABELS[idx % LABELS.length],
        });
      }
    }
  }
  return list;
})();

export const PALM_COORDS: Array<{ x: number; z: number; scale: number }> = (() => {
  const palms: Array<{ x: number; z: number; scale: number }> = [];
  for (let z = -310; z <= 310; z += 44) {
    palms.push({ x: 302, z, scale: 1.05 + ((Math.abs(z) % 3) * 0.1) });
    palms.push({ x: 332, z: z + 20, scale: 0.95 + ((Math.abs(z) % 4) * 0.08) });
  }
  for (const b of BUILDINGS_3D) {
    if (b.isPark) {
      palms.push({ x: b.x - b.w * 0.25, z: b.z - b.d * 0.22, scale: 0.95 });
      palms.push({ x: b.x + b.w * 0.25, z: b.z + b.d * 0.22, scale: 1.0 });
    }
  }
  return palms;
})();

export const MISSION_SPOTS_3D: NamedSpot3D[] = [
  { name: 'Vice Pier Boardwalk', x: 325, z: 0 },
  { name: 'Leonida South Beach', x: 326, z: 180 },
  { name: 'North Beach Club', x: 324, z: -180 },
  { name: 'Maze Bank Tower', x: -215, z: -90 },
  { name: 'Diamond Casino Strip', x: 100, z: -90 },
  { name: 'LSPD Central HQ', x: 200, z: -180 },
  { name: 'Maze Bank Arena', x: -5, z: 180 },
  { name: 'Vinewood Boulevard', x: -110, z: -275 },
  { name: 'Rockford Mall Plaza', x: -110, z: 0 },
  { name: 'Docks Cargo Terminal', x: -320, z: 275 },
  { name: 'West Hills Highway', x: -320, z: -180 },
  { name: 'Ocean Suites Strip', x: 200, z: 275 },
];

export const SAFEHOUSE_SPOTS_3D: NamedSpot3D[] = [
  { name: 'North Safehouse', x: -5, z: -275 },
  { name: 'Midtown Safehouse', x: -110, z: 90 },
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
  // Right around Abhi's spawn (-5, 0): Car, Bike, Truck, AND Police Car!
  { id: 'v-car-muscle', category: 'car', kind: 'muscle', name: 'Dominator GT', x: -12, z: -5, yaw: 0, color: 0xf59e0b, stripeColor: 0x111827, maxSpeed: 64, accel: 52, turnRate: 3.3 },
  { id: 'v-bike-bati', category: 'bike', kind: 'sportbike', name: 'Bati 801RR Bike', x: 2, z: -5, yaw: Math.PI / 2, color: 0xef4444, stripeColor: 0xf8fafc, maxSpeed: 76, accel: 68, turnRate: 4.8 },
  { id: 'v-truck-pickup', category: 'truck', kind: 'pickup', name: 'Sandking 4x4 Truck', x: 4, z: 6, yaw: Math.PI, color: 0x2563eb, stripeColor: 0xe2e8f0, maxSpeed: 54, accel: 40, turnRate: 2.8 },
  { id: 'v-police-parked', category: 'police', kind: 'police', name: 'LSPD Interceptor', x: -14, z: 6, yaw: -Math.PI / 2, color: 0x0f172a, maxSpeed: 68, accel: 56, turnRate: 3.5 },

  // Across the expanded 800m x 700m map
  { id: 'v-super-red', category: 'car', kind: 'super', name: 'Zentorno Super', x: 100, z: -90, yaw: 0, color: 0xe11d48, stripeColor: 0xf8fafc, maxSpeed: 74, accel: 60, turnRate: 3.6 },
  { id: 'v-semi-1', category: 'truck', kind: 'semi', name: 'Phantom Heavy Semi', x: -215, z: 90, yaw: Math.PI / 2, color: 0xdc2626, maxSpeed: 46, accel: 30, turnRate: 2.1 },
  { id: 'v-bike-cruiser', category: 'bike', kind: 'cruiserbike', name: 'Zombie Bobber Bike', x: 290, z: 0, yaw: 0, color: 0x10b981, maxSpeed: 70, accel: 62, turnRate: 4.5 },
  { id: 'v-cabrio-coral', category: 'car', kind: 'convertible', name: 'Leonida Cabrio', x: 290, z: 180, yaw: Math.PI, color: 0xfb7185, maxSpeed: 64, accel: 52, turnRate: 3.4 },
  { id: 'v-suv-black', category: 'car', kind: 'suv', name: 'Baller LE SUV', x: -110, z: -180, yaw: 0, color: 0x334155, maxSpeed: 58, accel: 46, turnRate: 3.0 },
  { id: 'v-police-hq', category: 'police', kind: 'police', name: 'LSPD Interceptor', x: 200, z: -180, yaw: Math.PI, color: 0x0f172a, maxSpeed: 68, accel: 56, turnRate: 3.5 },
  { id: 'v-semi-2', category: 'truck', kind: 'semi', name: 'Packer Freight Truck', x: -320, z: 275, yaw: 0, color: 0x0284c7, maxSpeed: 46, accel: 30, turnRate: 2.1 },
  { id: 'v-super-gold', category: 'car', kind: 'super', name: 'Adder Supercar', x: -320, z: -90, yaw: Math.PI / 2, color: 0xfacc15, stripeColor: 0x111827, maxSpeed: 75, accel: 62, turnRate: 3.6 },

  // Live cruising traffic across the city
  { id: 'v-t1', category: 'car', kind: 'suv', name: 'Kuruma Sedan', x: -180, z: -184, yaw: Math.PI / 2, color: 0x38bdf8, maxSpeed: 60, accel: 48, turnRate: 3.2, aiAxis: 'x', aiDir: 1 },
  { id: 'v-t2', category: 'bike', kind: 'sportbike', name: 'Akuma Sportbike', x: 60, z: 4, yaw: -Math.PI / 2, color: 0x22c55e, maxSpeed: 74, accel: 64, turnRate: 4.6, aiAxis: 'x', aiDir: -1 },
  { id: 'v-t3', category: 'truck', kind: 'semi', name: 'Hauler Semi-Truck', x: -114, z: -60, yaw: 0, color: 0xf97316, maxSpeed: 46, accel: 30, turnRate: 2.1, aiAxis: 'z', aiDir: 1 },
  { id: 'v-t4', category: 'truck', kind: 'pickup', name: 'Rebel 4x4 Pickup', x: 204, z: 80, yaw: Math.PI, color: 0xeab308, maxSpeed: 54, accel: 40, turnRate: 2.8, aiAxis: 'z', aiDir: -1 },
  { id: 'v-t5', category: 'car', kind: 'super', name: 'Banshee Sport', x: 30, z: 94, yaw: Math.PI / 2, color: 0xa855f7, stripeColor: 0xfde047, maxSpeed: 72, accel: 58, turnRate: 3.6, aiAxis: 'x', aiDir: 1 },
  { id: 'v-t6', category: 'car', kind: 'muscle', name: 'Gauntlet Coupe', x: -219, z: 120, yaw: Math.PI, color: 0xef4444, stripeColor: 0xffffff, maxSpeed: 64, accel: 52, turnRate: 3.3, aiAxis: 'z', aiDir: -1 },
  { id: 'v-t7', category: 'bike', kind: 'cruiserbike', name: 'Vader Streetbike', x: 140, z: -271, yaw: Math.PI / 2, color: 0x06b6d4, maxSpeed: 72, accel: 62, turnRate: 4.5, aiAxis: 'x', aiDir: 1 },
  { id: 'v-t8', category: 'car', kind: 'convertible', name: 'Carbonizzare', x: 286, z: -120, yaw: 0, color: 0xf43f5e, maxSpeed: 66, accel: 54, turnRate: 3.4, aiAxis: 'z', aiDir: 1 },
];
