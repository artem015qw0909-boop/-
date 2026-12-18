export type VehicleClass = 'truck' | 'car';

export type TruckModelId =
  | 'zil_5423'
  | 'kamaz_54115'
  | 'maz_6422'
  | 'kraz_255'
  | 'kraz_6443'
  | 'kamaz_5490'
  | 'daf_xf'
  | 'man_tgx'
  | 'volvo_fh'
  | 'actros_mp4'
  | 'scania_r730'
  | 'scania_s770'
  | 'peterbilt_379'
  | 'freightliner_coronado'
  | 'kenworth_w900l'
  | 'car_lada_sport'
  | 'car_volga_v8'
  | 'car_bmw_m5'
  | 'car_gelandewagen';

export type CargoType =
  | 'fuel'
  | 'timber'
  | 'machinery'
  | 'food'
  | 'electronics'
  | 'ore'
  | 'parcel';

export type TrailerKind = 'curtain' | 'reefer' | 'tanker' | 'timber' | 'lowboy';
export type CouplingState = 'none' | 'unhitched' | 'coupled';

export type WeatherType = 'clear' | 'rain' | 'fog_ice';
export type CameraMode = 'chase' | 'cockpit' | 'orbit';
export type EmblemId = 'eagle' | 'wheel' | 'star' | 'bear' | 'shield';
export type TransmissionMode = 'auto' | 'manual';
export type BreakdownType = 'none' | 'tire' | 'overheat';
export type TurnSignalMode = 'off' | 'left' | 'right' | 'hazard';
export type GraphicsQuality = 'high' | 'medium' | 'low';

export interface TruckModelSpec {
  id: TruckModelId;
  name: string;
  subtitle: string;
  vehicleClass: VehicleClass;
  price: number;
  donatePriceUsd?: number;
  baseHp: number;
  baseMassKg: number;
  maxSpeedKmh: number;
  cabStyle: 'cabover' | 'longnose' | 'sedan' | 'suv' | 'coupe';
  cabVariant?: 'standard' | 'aero' | 'heavy' | 'chrome';
  defaultColor: string;
  tankBaseLiters: number;
  canLease?: boolean;
}

export interface TruckTuning {
  engineLevel: number; // 1..4
  gearboxLevel: number; // 1..3
  suspensionLevel: number; // 1..3
  tiresLevel: number; // 1..3
  tankLevel: number; // 1..3
  cabColor: string;
  liveryEnabled: boolean;
  bullbar: boolean;
  lightbar: boolean;
  chromeExhaust: boolean;
  spoiler: boolean;
}

export interface LeaseState {
  modelId: TruckModelId;
  totalPriceUah: number;
  remainingDebtUah: number;
  repayRatePercent: number; // % deducted per delivery
}

export interface PlayerSettings {
  engineVolume: number; // 0..1
  sfxVolume: number; // 0..1
  radioVolume: number; // 0..1
  pedalScale: number; // 0.75..1.35
  steerSensitivity: number; // 0.6..1.6
  gyroSensitivity: number; // 0.6..1.8
  hapticsEnabled: boolean;
}

export interface WorldLocation {
  id: string;
  name: string;
  type: 'city' | 'parking' | 'sto' | 'gas';
  x: number;
  z: number;
  y: number;
  radius: number;
  description: string;
  roadNodeId: string;
  parkingAngle?: number;
  basePriceUah?: number;
  dockOffsetX?: number;
  dockOffsetZ?: number;
  dockYaw?: number;
}

export interface DpsCheckpoint {
  id: string;
  name: string;
  x: number;
  z: number;
  y: number;
  yaw: number;
  speedLimitKmh: number;
}

export interface WeighStation {
  id: string;
  name: string;
  x: number;
  z: number;
  y: number;
  yaw: number;
  maxAllowedTons: number;
}

export interface BanditZone {
  id: string;
  name: string;
  x: number;
  z: number;
  yaw: number;
}

export interface HighwaySignSpec {
  id: string;
  x: number;
  z: number;
  yaw: number;
  title: string;
  subtitle: string;
}

export interface CargoContract {
  id: string;
  cargoName: string;
  cargoType: CargoType;
  trailerKind?: TrailerKind;
  weightTons: number;
  fromCityId: string;
  toCityId: string;
  reward: number;
  bonusReward: number;
  bonusTimeLimitSec: number;
  bonusTimeLeftSec: number;
  distanceMeters: number;
  trailerColor: string;
  isShadow?: boolean;
  isCupStage?: boolean;
  isUrgentCb?: boolean;
  isCarExpress?: boolean;
}

export interface RivalRacerInfo {
  id: string;
  name: string;
  companyName: string;
  truckModel: TruckModelId;
  color: string;
  progress: number; // 0..1
  speedKmh: number;
  x: number;
  z: number;
  delayedSec: number;
}

export interface DealsState {
  policeImmunitySec: number;
  banditImmunitySec: number;
}

export interface DriverCandidate {
  id: string;
  name: string;
  experience: number; // 1..5 stars
  salaryPercent: number; // % taken from each cargo
  shiftSalaryUah: number; // fixed wage per shift cycle
  hireCost: number;
  truckModel: TruckModelId;
  truckColor: string;
  parkingId: string;
  bayIndex: number;
  quote: string;
}

export interface HiredDriver {
  id: string;
  name: string;
  experience: number;
  salaryPercent: number;
  shiftSalaryUah: number;
  isVip?: boolean;
  truckModel: TruckModelId;
  status: 'driving' | 'resting';
  fromCityId: string;
  toCityId: string;
  assignedDestCityId?: string | null;
  cargoName: string;
  routeNodes: string[];
  routeSegmentIndex: number;
  segmentProgress: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speedKmh: number;
  earningsTotal: number;
  salariesPaidTotal: number;
  tripsCompleted: number;
}

export interface CompanyState {
  created: boolean;
  name: string;
  emblemId: EmblemId;
  primaryColor: string;
  accentColor: string;
  foundedDay: number;
  totalRevenue: number;
  totalSalariesPaid: number;
  totalDeliveries: number;
  ownedBases: string[];
  driverLicenseUnlocked: boolean;
  diamondCupWins: number;
}

export interface AiCompetitorCompany {
  id: string;
  name: string;
  callsign: string;
  truckModel: TruckModelId;
  primaryColor: string;
  totalRevenue: number;
  totalDeliveries: number;
  ownedBasesCount: number;
}

export interface CBRadioEntry {
  id: string;
  speaker: string;
  company: string;
  text: string;
  kind: 'rival' | 'warning' | 'player' | 'convoy' | 'system';
  timeLabel: string;
}

export interface ConvoyState {
  convoyId: string;
  leaderId: string;
  leaderName: string;
  targetCityId: string;
  bonusPercent: number;
  members: Array<{ id: string; name: string; truckName: string }>;
}

export interface OnlineRaceParticipant {
  id: string;
  name: string;
}

export interface OnlineRaceState {
  raceId: string;
  creatorId: string;
  fromCityId: string;
  toCityId: string;
  stakeUah: number;
  potUah: number;
  status: 'active' | 'finished';
  winnerId: string | null;
  winnerName: string | null;
  participants: OnlineRaceParticipant[];
}

export interface LeaderboardEntry {
  companyName: string;
  callsign: string;
  moneyUah: number;
  totalRevenue: number;
  totalDeliveries: number;
  ownedBasesCount: number;
  truckName: string;
  isAi?: boolean;
  updatedAt: number;
}

export interface GameHUDState {
  money: number;
  usdBalance: number;
  speedKmh: number;
  rpm: number;
  maxRpm: number;
  gear: number; // -1=R, 0=N, 1..8
  transmissionMode: TransmissionMode;
  fuel: number;
  maxFuel: number;
  damage: number; // 0..100
  fatigue: number; // 0..100
  breakdown: BreakdownType;
  cruiseControlSpeedKmh: number | null;
  turnSignal: TurnSignalMode;
  gpsPathIds: string[];
  isOffroad: boolean;
  isSecretTrail: boolean;
  headlightsOn: boolean;
  wipersOn: boolean;
  handbrakeOn: boolean;
  cameraMode: CameraMode;
  weather: WeatherType;
  timeOfDay: number;
  dayCount: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  nearbyLocation: WorldLocation | null;
  dockingDistanceMeters: number | null;
  dockingAligned: boolean;
  couplingState: CouplingState;
  hitchDistanceMeters: number | null;
  trailerKind: TrailerKind | null;
  reeferTempC: number;
  activeCargo: CargoContract | null;
  rivalProgress: number;
  playerRaceRank: number;
  totalRacers: number;
  rivalRacers: RivalRacerInfo[];
  policeChaseActive: boolean;
  policeFineUah: number;
  policeEscapeProgress: number;
  banditChaseActive: boolean;
  banditRansomUah: number;
  banditEscapeProgress: number;
  policeImmunitySec: number;
  banditImmunitySec: number;
  lastNotification: string | null;
}

export interface SaveGameData {
  money: number;
  usdBalance: number;
  radarDetectorOwned: boolean;
  company: CompanyState;
  ownedTruckModel: TruckModelId;
  unlockedTrucks: TruckModelId[];
  tuning: TruckTuning;
  hiredDrivers: HiredDriver[];
  hiredCandidateIds: string[];
  playerX: number;
  playerZ: number;
  playerYaw: number;
  fuel: number;
  damage: number;
  fatigue: number;
  timeOfDay: number;
  dayCount: number;
}
