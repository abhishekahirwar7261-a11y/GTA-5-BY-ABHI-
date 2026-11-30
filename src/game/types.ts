export type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

export type LossReason = 'WASTED' | 'BUSTED' | null;

export type TaskType = 'CASH_DROP' | 'GETAWAY' | 'STUNT_RUN' | 'HEIST_BAG';

export type VehicleCategory = 'car' | 'truck' | 'bike' | 'police' | 'helicopter' | 'tank';

export type VehicleKind =
  | 'muscle'
  | 'super'
  | 'suv'
  | 'convertible'
  | 'pickup'
  | 'semi'
  | 'sportbike'
  | 'cruiserbike'
  | 'police'
  | 'helicopter'
  | 'tank';

export type BuildingStyle =
  | 'tower'
  | 'glassTower'
  | 'bank'
  | 'hotel'
  | 'gas'
  | 'safehouse'
  | 'diner'
  | 'mall'
  | 'arena'
  | 'club'
  | 'warehouse'
  | 'policehq'
  | 'park'
  | 'market'
  | 'school'
  | 'indiaGate'
  | 'burjDubai'
  | 'cnTower'
  | 'kremlin';

export interface BuildingDef {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: number;
  accentColor: number;
  style: BuildingStyle;
  label?: string;
  district?: string;
  isPark?: boolean;
  isSafehouse?: boolean;
  walkInDoor?: boolean;
  doorWidth?: number;
}

export interface NamedSpot3D {
  name: string;
  x: number;
  z: number;
}

export interface BenchSpot {
  x: number;
  z: number;
  yaw: number;
}

export interface TaskObjective {
  id: number;
  type: TaskType;
  title: string;
  callout: string;
  targetX: number;
  targetY: number;
  radius: number;
  requiresVehicle: boolean;
  timeLeft: number;
  maxTime: number;
  reward: number;
  stage: number;
  totalStages: number;
}

export interface ActivityEntry {
  id: number;
  text: string;
  tone: 'cash' | 'warn' | 'info';
}

export interface HudSnapshot {
  playerName: string;
  score: number;
  bestScore: number;
  tasksCompleted: number;
  kills: number;
  wantedLevel: number;
  hp: number;
  maxHp: number;
  stamina: number;
  hasGun: boolean;
  ammo: number;
  isScoped: boolean;
  aimTargetLocked: boolean;
  isFlying: boolean;
  isSitting: boolean;
  isClimbing: boolean;
  onRoof: boolean;
  canClimbBuilding: boolean;
  inVehicle: boolean;
  inHelicopter: boolean;
  inTank: boolean;
  vehicleName: string | null;
  vehicleCategory: VehicleCategory | null;
  canEnterVehicle: boolean;
  nearbyVehicleName: string | null;
  nearbyVehicleCategory: VehicleCategory | null;
  nearestPoliceDist: number | null;
  districtName: string;
  repMultiplier: number;
  bustedProgress: number;
  activeTask: {
    title: string;
    callout: string;
    timeLeft: number;
    distanceMeters: number;
    requiresVehicle: boolean;
    stage: number;
    totalStages: number;
  } | null;
  activities: ActivityEntry[];
  timeOfDayLabel: string;
  lossReason: LossReason;
}

export interface InputState {
  moveX: number;
  moveY: number;
  turnX: number;
  boost: boolean;
  interactPressed: boolean;
  attackPressed: boolean;
}
