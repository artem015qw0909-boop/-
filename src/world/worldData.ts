import {
  AiCompetitorCompany,
  BanditZone,
  CargoContract,
  CargoType,
  DpsCheckpoint,
  DriverCandidate,
  HighwaySignSpec,
  TrailerKind,
  TruckModelId,
  TruckModelSpec,
  VehicleClass,
  WeighStation,
  WorldLocation,
} from '../types/game';

export const WORLD_HALF_SIZE = 2200;
export const WATER_LEVEL = -3.8;

export const TRUCK_CATALOG: Record<TruckModelId, TruckModelSpec> = {
  zil_5423: {
    id: 'zil_5423',
    name: 'ЗИЛ-5423 «Бычок»',
    subtitle: 'Классический стартовый тягач для украинских трасс и первых рейсов',
    vehicleClass: 'truck',
    price: 0,
    baseHp: 280,
    baseMassKg: 7400,
    maxSpeedKmh: 96,
    cabStyle: 'longnose',
    cabVariant: 'standard',
    defaultColor: '#2563eb',
    tankBaseLiters: 420,
  },
  kamaz_54115: {
    id: 'kamaz_54115',
    name: 'КамАЗ-54115 «Работяга»',
    subtitle: 'Надёжный бескапотный тягач 6×4 с уверенным моментом на подъёмах',
    vehicleClass: 'truck',
    price: 68000,
    baseHp: 340,
    baseMassKg: 8100,
    maxSpeedKmh: 108,
    cabStyle: 'cabover',
    cabVariant: 'standard',
    defaultColor: '#d97706',
    tankBaseLiters: 500,
    canLease: true,
  },
  maz_6422: {
    id: 'maz_6422',
    name: 'МАЗ-6422 «Простор»',
    subtitle: 'Выносливый магистральный трудяга со спальником и усиленной рамой',
    vehicleClass: 'truck',
    price: 92000,
    baseHp: 400,
    baseMassKg: 8600,
    maxSpeedKmh: 112,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#dc2626',
    tankBaseLiters: 580,
    canLease: true,
  },
  kraz_255: {
    id: 'kraz_255',
    name: 'КрАЗ-255Б «Карпатец»',
    subtitle: 'Легендарный украинский вездеход 6×6 — король лесных срезок и грязи',
    vehicleClass: 'truck',
    price: 118000,
    baseHp: 440,
    baseMassKg: 9800,
    maxSpeedKmh: 114,
    cabStyle: 'longnose',
    cabVariant: 'heavy',
    defaultColor: '#3f6212',
    tankBaseLiters: 640,
    canLease: true,
  },
  kraz_6443: {
    id: 'kraz_6443',
    name: 'КрАЗ-6443 «Тайга»',
    subtitle: 'Тяжёлый кременчугский монстр 6×6 для руды, леса и горных перевалов',
    vehicleClass: 'truck',
    price: 145000,
    baseHp: 470,
    baseMassKg: 9600,
    maxSpeedKmh: 118,
    cabStyle: 'longnose',
    cabVariant: 'heavy',
    defaultColor: '#15803d',
    tankBaseLiters: 660,
    canLease: true,
  },
  kamaz_5490: {
    id: 'kamaz_5490',
    name: 'КамАЗ-54901 «Магистраль»',
    subtitle: 'Аэродинамическая высокая кабина, мягкая подвеска и тихий ход',
    vehicleClass: 'truck',
    price: 185000,
    baseHp: 510,
    baseMassKg: 8700,
    maxSpeedKmh: 126,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#0284c7',
    tankBaseLiters: 720,
    canLease: true,
  },
  daf_xf: {
    id: 'daf_xf',
    name: 'DAF XF 105 SpaceCab',
    subtitle: 'Голландская плавность хода, вместительные баки и отличная динамика',
    vehicleClass: 'truck',
    price: 225000,
    baseHp: 540,
    baseMassKg: 8800,
    maxSpeedKmh: 132,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#ea580c',
    tankBaseLiters: 780,
    canLease: true,
  },
  man_tgx: {
    id: 'man_tgx',
    name: 'MAN TGX XXL 18.640',
    subtitle: 'Немецкий дизель D38 — баланс скорости и тяги для дальних рейсов',
    vehicleClass: 'truck',
    price: 268000,
    baseHp: 640,
    baseMassKg: 8950,
    maxSpeedKmh: 138,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#1d4ed8',
    tankBaseLiters: 820,
    canLease: true,
  },
  volvo_fh: {
    id: 'volvo_fh',
    name: 'Volvo FH16 Globetrotter',
    subtitle: 'Шведский магистральный лайнер: мягкая пневма и турбо-тяга',
    vehicleClass: 'truck',
    price: 315000,
    baseHp: 680,
    baseMassKg: 9000,
    maxSpeedKmh: 142,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#059669',
    tankBaseLiters: 860,
    canLease: true,
  },
  actros_mp4: {
    id: 'actros_mp4',
    name: 'Mercedes Actros GigaSpace',
    subtitle: 'Флагман европейских магистралей с премиум-эргономикой',
    vehicleClass: 'truck',
    price: 365000,
    baseHp: 710,
    baseMassKg: 9100,
    maxSpeedKmh: 146,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#334155',
    tankBaseLiters: 880,
    canLease: true,
  },
  scania_r730: {
    id: 'scania_r730',
    name: 'Scania R730 V8 Streamline',
    subtitle: 'Легендарный 16-литровый V8 с агрессивным обвесом и быстрым разгоном',
    vehicleClass: 'truck',
    price: 420000,
    baseHp: 750,
    baseMassKg: 9200,
    maxSpeedKmh: 152,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#7c3aed',
    tankBaseLiters: 900,
    canLease: true,
  },
  scania_s770: {
    id: 'scania_s770',
    name: 'Scania S770 V8 «Гетьман»',
    subtitle: 'Король украинских автобанов: 770 л.с. и мгновенный обгон колонн',
    vehicleClass: 'truck',
    price: 490000,
    baseHp: 790,
    baseMassKg: 9250,
    maxSpeedKmh: 158,
    cabStyle: 'cabover',
    cabVariant: 'aero',
    defaultColor: '#1e3a8a',
    tankBaseLiters: 940,
    canLease: true,
  },
  peterbilt_379: {
    id: 'peterbilt_379',
    name: 'Peterbilt 379 «Шторм»',
    subtitle: 'Американский капотный хром-тягач со спальником и длинной рамой',
    vehicleClass: 'truck',
    price: 530000,
    baseHp: 820,
    baseMassKg: 9600,
    maxSpeedKmh: 162,
    cabStyle: 'longnose',
    cabVariant: 'chrome',
    defaultColor: '#be123c',
    tankBaseLiters: 980,
    canLease: true,
  },
  freightliner_coronado: {
    id: 'freightliner_coronado',
    name: 'Freightliner Coronado XL',
    subtitle: 'Скоростной американский суперлайнер с огромным баком и хром-трубами',
    vehicleClass: 'truck',
    price: 620000,
    baseHp: 880,
    baseMassKg: 9500,
    maxSpeedKmh: 168,
    cabStyle: 'longnose',
    cabVariant: 'chrome',
    defaultColor: '#0f172a',
    tankBaseLiters: 1050,
    canLease: true,
  },
  kenworth_w900l: {
    id: 'kenworth_w900l',
    name: 'Kenworth W900L «Титан-VIP»',
    subtitle: 'Эксклюзивный донат-флагман 1050 л.с.: золотой хром, полный обвес и 184 км/ч',
    vehicleClass: 'truck',
    price: 999999,
    donatePriceUsd: 19.99,
    baseHp: 1050,
    baseMassKg: 9400,
    maxSpeedKmh: 184,
    cabStyle: 'longnose',
    cabVariant: 'chrome',
    defaultColor: '#111827',
    tankBaseLiters: 1350,
  },
  car_lada_sport: {
    id: 'car_lada_sport',
    name: 'ВАЗ-21099 «Трасса-Спорт»',
    subtitle: 'Манёвренная легковушка для разведки дорог и курьерских пакетов',
    vehicleClass: 'car',
    price: 45000,
    baseHp: 145,
    baseMassKg: 1120,
    maxSpeedKmh: 174,
    cabStyle: 'sedan',
    defaultColor: '#b91c1c',
    tankBaseLiters: 65,
  },
  car_volga_v8: {
    id: 'car_volga_v8',
    name: 'ГАЗ-31105 «КГБ V8»',
    subtitle: 'Классический седан с мотором V8 — уверенно держит шоссе и обходит фуры',
    vehicleClass: 'car',
    price: 88000,
    baseHp: 230,
    baseMassKg: 1460,
    maxSpeedKmh: 196,
    cabStyle: 'sedan',
    defaultColor: '#0f172a',
    tankBaseLiters: 80,
  },
  car_bmw_m5: {
    id: 'car_bmw_m5',
    name: 'BMW M5 E39 «Бумер»',
    subtitle: 'Спортивный бизнес-седан 400 л.с. — уйдёт от любой погони ДПС и бандитов',
    vehicleClass: 'car',
    price: 165000,
    baseHp: 400,
    baseMassKg: 1680,
    maxSpeedKmh: 242,
    cabStyle: 'coupe',
    defaultColor: '#1e293b',
    tankBaseLiters: 90,
  },
  car_gelandewagen: {
    id: 'car_gelandewagen',
    name: 'Mercedes G63 AMG «Кубик»',
    subtitle: 'Бронированный внедорожник 4×4 — не боится горных перевалов и бездорожья',
    vehicleClass: 'car',
    price: 255000,
    baseHp: 585,
    baseMassKg: 2350,
    maxSpeedKmh: 224,
    cabStyle: 'suv',
    defaultColor: '#18181b',
    tankBaseLiters: 110,
  },
};

export interface RoadNode {
  id: string;
  x: number;
  z: number;
}

export interface RoadEdge {
  from: string;
  to: string;
  surface: 'asphalt' | 'dirt';
  width: number;
  isSecretShortcut?: boolean;
}

// Ukrainian Road Graph across 4400 x 4400 m map
export const ROAD_NODES: Record<string, RoadNode> = {
  kyiv: { id: 'kyiv', x: 0, z: -1020 },
  zhytomyr: { id: 'zhytomyr', x: -720, z: -920 },
  rivne: { id: 'rivne', x: -1220, z: -760 },
  lviv: { id: 'lviv', x: -1560, z: -840 },
  ternopil: { id: 'ternopil', x: -1380, z: -120 },
  vinnytsia: { id: 'vinnytsia', x: -940, z: 60 },
  yaremche: { id: 'yaremche', x: -1200, z: 540 },
  bukovel: { id: 'bukovel', x: -1500, z: 980 },
  uman_n: { id: 'uman_n', x: -340, z: -360 },
  uman_s: { id: 'uman_s', x: -360, z: 420 },
  odesa: { id: 'odesa', x: -240, z: 1520 },
  mykolaiv: { id: 'mykolaiv', x: 340, z: 1320 },
  poltava: { id: 'poltava', x: 680, z: -560 },
  kremenchuk: { id: 'kremenchuk', x: 520, z: 120 },
  dnipro: { id: 'dnipro', x: 960, z: 420 },
  zaporizhzhia: { id: 'zaporizhzhia', x: 1120, z: 1080 },
  kharkiv: { id: 'kharkiv', x: 1540, z: -1120 },
  sumy_jct: { id: 'sumy_jct', x: 940, z: -1060 },
  pavlohrad: { id: 'pavlohrad', x: 1420, z: -120 },
};

export const ROAD_EDGES: RoadEdge[] = [
  // Northern M06 / M03 corridor: Lviv -> Rivne -> Zhytomyr -> Kyiv -> Sumy -> Kharkiv
  { from: 'lviv', to: 'rivne', surface: 'asphalt', width: 22 },
  { from: 'rivne', to: 'zhytomyr', surface: 'asphalt', width: 22 },
  { from: 'zhytomyr', to: 'kyiv', surface: 'asphalt', width: 24 },
  { from: 'kyiv', to: 'sumy_jct', surface: 'asphalt', width: 22 },
  { from: 'sumy_jct', to: 'kharkiv', surface: 'asphalt', width: 22 },

  // Central M05 corridor: Kyiv -> Uman_n -> Uman_s -> Odesa
  { from: 'kyiv', to: 'uman_n', surface: 'asphalt', width: 24 },
  { from: 'uman_n', to: 'uman_s', surface: 'asphalt', width: 24 },
  { from: 'uman_s', to: 'odesa', surface: 'asphalt', width: 24 },

  // Western Carpathian highway: Lviv -> Ternopil -> Vinnytsia -> Yaremche -> Bukovel
  { from: 'lviv', to: 'ternopil', surface: 'asphalt', width: 20 },
  { from: 'ternopil', to: 'vinnytsia', surface: 'asphalt', width: 20 },
  { from: 'vinnytsia', to: 'zhytomyr', surface: 'asphalt', width: 19 },
  { from: 'vinnytsia', to: 'uman_n', surface: 'asphalt', width: 19 },
  { from: 'vinnytsia', to: 'yaremche', surface: 'asphalt', width: 19 },
  { from: 'yaremche', to: 'bukovel', surface: 'dirt', width: 17 },

  // Central-East & Dnipro Bridges: Kyiv -> Poltava -> Kremenchuk -> Dnipro -> Zaporizhzhia
  { from: 'kyiv', to: 'poltava', surface: 'asphalt', width: 22 },
  { from: 'poltava', to: 'kharkiv', surface: 'asphalt', width: 22 },
  { from: 'poltava', to: 'kremenchuk', surface: 'asphalt', width: 20 },
  { from: 'uman_n', to: 'kremenchuk', surface: 'asphalt', width: 19 },
  { from: 'kremenchuk', to: 'dnipro', surface: 'asphalt', width: 22 },
  { from: 'dnipro', to: 'zaporizhzhia', surface: 'asphalt', width: 22 },
  { from: 'dnipro', to: 'pavlohrad', surface: 'asphalt', width: 20 },
  { from: 'pavlohrad', to: 'kharkiv', surface: 'asphalt', width: 20 },

  // Southern coast highway: Odesa -> Mykolaiv -> Zaporizhzhia
  { from: 'odesa', to: 'mykolaiv', surface: 'asphalt', width: 22 },
  { from: 'mykolaiv', to: 'zaporizhzhia', surface: 'asphalt', width: 20 },
  { from: 'mykolaiv', to: 'uman_s', surface: 'asphalt', width: 18 },

  // Secret Forest & Steppe Shortcuts (bypassing DPS / Weigh stations!)
  { from: 'ternopil', to: 'yaremche', surface: 'dirt', width: 13, isSecretShortcut: true },
  { from: 'bukovel', to: 'odesa', surface: 'dirt', width: 13, isSecretShortcut: true },
  { from: 'uman_s', to: 'kremenchuk', surface: 'dirt', width: 13, isSecretShortcut: true },
  { from: 'poltava', to: 'pavlohrad', surface: 'dirt', width: 13, isSecretShortcut: true },
];

export function isPointNearRiverBridge(x: number, z: number): boolean {
  // Highway bridge corridors stay elevated above water
  const corridors: Array<[number, number, number, number]> = [
    [-20, -1020, 680, -560], // Kyiv -> Poltava
    [-340, -360, 520, 120], // Uman -> Kremenchuk
    [520, 120, 960, 420], // Kremenchuk -> Dnipro
    [-240, 1520, 340, 1320], // Odesa -> Mykolaiv
  ];
  for (const [ax, az, bx, bz] of corridors) {
    const abx = bx - ax;
    const abz = bz - az;
    const len2 = abx * abx + abz * abz;
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (z - az) * abz) / len2));
    const dx = x - (ax + abx * t);
    const dz = z - (az + abz * t);
    if (dx * dx + dz * dz < 65 * 65) return true;
  }
  return false;
}

export function getTerrainHeight(x: number, z: number): number {
  let h = 0;
  // Gentle Ukrainian steppe & Polissia hills
  h += Math.sin(x * 0.0028) * Math.cos(z * 0.0028) * 3.8;
  h += Math.sin((x + z) * 0.0065) * 1.4;

  // Carpathian mountains in the southwest (around Bukovel / Yaremche)
  const dxCarpath = x + 1580;
  const dzCarpath = z - 980;
  const dCarpath2 = dxCarpath * dxCarpath + dzCarpath * dzCarpath;
  if (dCarpath2 < 780 * 780) {
    const ridge = Math.exp(-dCarpath2 / (420 * 420)) * 28;
    h += ridge;
  }

  // Northern Polissia ridge
  const dxPol = x + 850;
  const dzPol = z + 1550;
  h += Math.exp(-(dxPol * dxPol + dzPol * dzPol) / (360 * 360)) * 14;

  // Dnipro Reservoir basin (central-east between Kyiv and Dnipro)
  const dxLake = x - 180;
  const dzLake = z + 220;
  const lakeDist = Math.hypot(dxLake * 1.25, dzLake * 0.65);
  if (lakeDist < 240 && !isPointNearRiverBridge(x, z)) {
    const depth = (1 - lakeDist / 240) * 9.5;
    h -= depth;
  }

  // Black Sea Gulf near Odesa south edge
  if (z > 1700 && x > -520 && x < 720) {
    const seaDepth = Math.min(1, (z - 1700) / 260) * 9.0;
    h -= seaDepth;
  }

  // Flatten main cities for clean dockyards and buildings
  const cityPads: Array<[number, number, number]> = [
    [0, -1020, 125], // Kyiv
    [-1560, -840, 115], // Lviv
    [-1500, 980, 110], // Bukovel
    [-240, 1520, 120], // Odesa
    [960, 420, 120], // Dnipro
    [680, -560, 115], // Poltava
    [1540, -1120, 120], // Kharkiv
  ];
  for (const [cx, cz, rad] of cityPads) {
    const dist = Math.hypot(x - cx, z - cz);
    if (dist < rad) {
      const flatten = Math.max(0, 1 - dist / rad);
      const baseH = cx < -1200 && cz > 500 ? 18.0 : 1.4;
      h = h * (1 - flatten * 0.88) + baseH * (flatten * 0.88);
    }
  }

  return h;
}

export function getRoadSurfaceAt(
  x: number,
  z: number
): { onRoad: boolean; surface: 'asphalt' | 'dirt' | 'offroad'; isSecret: boolean; distToRoad: number } {
  let minDist = Infinity;
  let closestSurface: 'asphalt' | 'dirt' = 'asphalt';
  let closestWidth = 20;
  let closestSecret = false;

  for (const edge of ROAD_EDGES) {
    const a = ROAD_NODES[edge.from];
    const b = ROAD_NODES[edge.to];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    if (lenSq === 0) continue;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / lenSq));
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < minDist) {
      minDist = d;
      closestSurface = edge.surface;
      closestWidth = edge.width;
      closestSecret = Boolean(edge.isSecretShortcut);
    }
  }

  const onRoad = minDist <= closestWidth * 0.62;
  return {
    onRoad,
    surface: onRoad ? closestSurface : 'offroad',
    isSecret: onRoad && closestSecret,
    distToRoad: minDist,
  };
}

export function sampleRoadAt(x: number, z: number): {
  surfaceType: 'asphalt' | 'dirt' | 'offroad';
  isSecretTrail: boolean;
  distToRoad: number;
  distanceToRoad: number;
  roadHalfWidth: number;
} {
  const r = getRoadSurfaceAt(x, z);
  return {
    surfaceType: r.surface,
    isSecretTrail: r.isSecret,
    distToRoad: r.distToRoad,
    distanceToRoad: r.distToRoad,
    roadHalfWidth: 11,
  };
}

export const WORLD_LOCATIONS: WorldLocation[] = [
  {
    id: 'city_kyiv',
    name: 'Київ',
    type: 'city',
    x: 0,
    z: -1020,
    y: getTerrainHeight(0, -1020),
    radius: 42,
    description: 'Столиця та центральний логістичний хаб на Дніпрі. Найбільший вибір контрактів.',
    roadNodeId: 'kyiv',
    basePriceUah: 190000,
    dockOffsetX: -36,
    dockOffsetZ: 34,
    dockYaw: Math.PI / 2,
  },
  {
    id: 'city_lviv',
    name: 'Львів',
    type: 'city',
    x: -1560,
    z: -840,
    y: getTerrainHeight(-1560, -840),
    radius: 40,
    description: 'Західний транспортний центр. Електроніка, техніка та швидкі траси.',
    roadNodeId: 'lviv',
    basePriceUah: 155000,
    dockOffsetX: 38,
    dockOffsetZ: 28,
    dockYaw: 0,
  },
  {
    id: 'city_bukovel',
    name: 'Буковель',
    type: 'city',
    x: -1500,
    z: 980,
    y: getTerrainHeight(-1500, 980),
    radius: 40,
    description: 'Гірський перевал у Карпатах. Лісові вантажі, спецтехніка та високі ставки.',
    roadNodeId: 'bukovel',
    basePriceUah: 145000,
    dockOffsetX: 34,
    dockOffsetZ: -32,
    dockYaw: 0,
  },
  {
    id: 'city_odesa',
    name: 'Одеса',
    type: 'city',
    x: -240,
    z: 1520,
    y: getTerrainHeight(-240, 1520),
    radius: 42,
    description: 'Чорноморський порт. Пальне, контейнери, рефрижератори та морські вантажі.',
    roadNodeId: 'odesa',
    basePriceUah: 185000,
    dockOffsetX: 40,
    dockOffsetZ: -30,
    dockYaw: Math.PI,
  },
  {
    id: 'city_dnipro',
    name: 'Дніпро',
    type: 'city',
    x: 960,
    z: 420,
    y: getTerrainHeight(960, 420),
    radius: 40,
    description: 'Промисловий гігант на Дніпрі. Метал, руда, паливо та важкі рейси.',
    roadNodeId: 'dnipro',
    basePriceUah: 170000,
    dockOffsetX: -36,
    dockOffsetZ: -32,
    dockYaw: Math.PI / 2,
  },
  {
    id: 'city_poltava',
    name: 'Полтава',
    type: 'city',
    x: 680,
    z: -560,
    y: getTerrainHeight(680, -560),
    radius: 38,
    description: 'Серце агрологістики України. Продовольство, рефрижератори та траса М03.',
    roadNodeId: 'poltava',
    basePriceUah: 135000,
    dockOffsetX: -34,
    dockOffsetZ: 30,
    dockYaw: 0,
  },
  {
    id: 'city_kharkiv',
    name: 'Харків',
    type: 'city',
    x: 1540,
    z: -1120,
    y: getTerrainHeight(1540, -1120),
    radius: 42,
    description: 'Східний машинобудівний вузол. Дальні високооплачувані рейси.',
    roadNodeId: 'kharkiv',
    basePriceUah: 195000,
    dockOffsetX: -38,
    dockOffsetZ: 34,
    dockYaw: Math.PI / 2,
  },

  // Parkings & Driver Hiring Motels (Ukrainian cities/towns)
  {
    id: 'park_zhytomyr',
    name: 'Стоянка «Житомир-М06»',
    type: 'parking',
    x: -720,
    z: -865,
    y: getTerrainHeight(-720, -865),
    radius: 30,
    description: 'Трасова стоянка під Житомиром: найм водіїв, відпочинок та нічна біржа.',
    roadNodeId: 'zhytomyr',
    parkingAngle: 0,
  },
  {
    id: 'park_uman',
    name: 'Стоянка «Умань-М05»',
    type: 'parking',
    x: -360,
    z: 475,
    y: getTerrainHeight(-360, 475),
    radius: 30,
    description: 'Головний мотель на Одеській трасі: водії, відпочинок і тіньові замовлення.',
    roadNodeId: 'uman_s',
    parkingAngle: Math.PI / 2,
  },
  {
    id: 'park_yaremche',
    name: 'Стоянка «Яремче (Карпати)»',
    type: 'parking',
    x: -1185,
    z: 590,
    y: getTerrainHeight(-1185, 590),
    radius: 30,
    description: 'Гірська база відпочинку перед Карпатським перевалом.',
    roadNodeId: 'yaremche',
    parkingAngle: -0.4,
  },
  {
    id: 'park_zaporizhzhia',
    name: 'Стоянка «Запоріжжя-Степ»',
    type: 'parking',
    x: 1120,
    z: 1135,
    y: getTerrainHeight(1120, 1135),
    radius: 30,
    description: 'Південно-східна стоянка на шляху до морів і портів.',
    roadNodeId: 'zaporizhzhia',
    parkingAngle: 0.3,
  },

  // Repair & Tuning STOs
  {
    id: 'sto_kyiv',
    name: 'СТО «Київ-Трак»',
    type: 'sto',
    x: 115,
    z: -985,
    y: getTerrainHeight(115, -985),
    radius: 26,
    description: 'Головний автосервіс, капремонт, автосалон тягачів і легкових авто.',
    roadNodeId: 'kyiv',
  },
  {
    id: 'sto_vinnytsia',
    name: 'СТО «Вінниця-Дизель»',
    type: 'sto',
    x: -940,
    z: 120,
    y: getTerrainHeight(-940, 120),
    radius: 26,
    description: 'Ремонт ходової, шиномонтаж, тюнінг двигуна й заміна машин.',
    roadNodeId: 'vinnytsia',
  },
  {
    id: 'sto_kremenchuk',
    name: 'СТО «Кременчук-Мотор»',
    type: 'sto',
    x: 520,
    z: 185,
    y: getTerrainHeight(520, 185),
    radius: 26,
    description: 'Ремзона біля Дніпра: обслуговування КрАЗ, Scania, Volvo та автопарку.',
    roadNodeId: 'kremenchuk',
  },

  // Fuel Stations
  {
    id: 'gas_rivne',
    name: 'АЗС «Рівне-Нафта»',
    type: 'gas',
    x: -1220,
    z: -700,
    y: getTerrainHeight(-1220, -700),
    radius: 24,
    description: 'Дизель, Євро-Дизель і А-95/98 на трасі Львів — Київ.',
    roadNodeId: 'rivne',
  },
  {
    id: 'gas_uman',
    name: 'АЗС «Умань-Ойл»',
    type: 'gas',
    x: -310,
    z: -320,
    y: getTerrainHeight(-310, -320),
    radius: 24,
    description: 'Цілодобова заправка посеред України на трасі М05.',
    roadNodeId: 'uman_n',
  },
  {
    id: 'gas_odesa',
    name: 'АЗС «Одеса-Порт»',
    type: 'gas',
    x: 295,
    z: 1365,
    y: getTerrainHeight(295, 1365),
    radius: 24,
    description: 'Припортова АЗС на трасі Одеса — Миколаїв.',
    roadNodeId: 'mykolaiv',
  },
  {
    id: 'gas_kharkiv',
    name: 'АЗС «Полтава-Схід»',
    type: 'gas',
    x: 1380,
    z: -165,
    y: getTerrainHeight(1380, -165),
    radius: 24,
    description: 'Пальне на східній магістралі Дніпро — Харків.',
    roadNodeId: 'pavlohrad',
  },
];

export const DPS_CHECKPOINTS: DpsCheckpoint[] = [
  {
    id: 'dps_korets',
    name: 'Пост ДПС «Корець (М06)»',
    x: -970,
    z: -840,
    y: getTerrainHeight(-970, -840),
    yaw: 1.4,
    speedLimitKmh: 75,
  },
  {
    id: 'dps_uman',
    name: 'Пост ДПС «Умань (М05)»',
    x: -350,
    z: 30,
    y: getTerrainHeight(-350, 30),
    yaw: 0.03,
    speedLimitKmh: 70,
  },
  {
    id: 'dps_poltava',
    name: 'Пост ДПС «Полтава (М03)»',
    x: 1110,
    z: -840,
    y: getTerrainHeight(1110, -840),
    yaw: 1.0,
    speedLimitKmh: 75,
  },
  {
    id: 'dps_karpaty',
    name: 'Пост ДПС «Карпатський перевал»',
    x: -1350,
    z: 760,
    y: getTerrainHeight(-1350, 760),
    yaw: 0.6,
    speedLimitKmh: 60,
  },
  {
    id: 'dps_zaporizhzhia',
    name: 'Пост ДПС «Запоріжжя-Міст»',
    x: 1040,
    z: 750,
    y: getTerrainHeight(1040, 750),
    yaw: 0.24,
    speedLimitKmh: 70,
  },
];

export const WEIGH_STATIONS: WeighStation[] = [
  {
    id: 'weigh_zhytomyr',
    name: 'Ваговий контроль «Житомир-Схід»',
    x: -360,
    z: -970,
    y: getTerrainHeight(-360, -970),
    yaw: 1.44,
    maxAllowedTons: 20,
  },
  {
    id: 'weigh_odesa',
    name: 'Ваговий контроль «Одеса-М05»',
    x: -300,
    z: 970,
    y: getTerrainHeight(-300, 970),
    yaw: 0.11,
    maxAllowedTons: 22,
  },
  {
    id: 'weigh_dnipro',
    name: 'Ваговий контроль «Дніпро-Кременчук»',
    x: 740,
    z: 270,
    y: getTerrainHeight(740, 270),
    yaw: 0.96,
    maxAllowedTons: 21,
  },
];

export const BANDIT_ZONES: BanditZone[] = [
  {
    id: 'bandit_karpaty',
    name: 'Засідка «Карпатський ліс»',
    x: -1330,
    z: 210,
    yaw: 0.4,
  },
  {
    id: 'bandit_steppe',
    name: 'Банда «Степовий кордон»',
    x: 100,
    z: 1410,
    yaw: 1.2,
  },
  {
    id: 'bandit_east',
    name: 'Рекет «Східний обʼїзд»',
    x: 1480,
    z: -620,
    yaw: 0.15,
  },
  {
    id: 'bandit_polissia',
    name: 'Блокпост «Чорний шлях»',
    x: -880,
    z: 1180,
    yaw: 0.95,
  },
];

export const HIGHWAY_SIGNS: HighwaySignSpec[] = [
  {
    id: 'sign_kyiv_south',
    x: -18,
    z: -880,
    yaw: 0,
    title: 'ТРАСА М05',
    subtitle: 'Умань · Одеса ↑ | Київ ↓',
  },
  {
    id: 'sign_kyiv_west',
    x: -140,
    z: -990,
    yaw: Math.PI / 2,
    title: 'ТРАСА М06',
    subtitle: 'Житомир · Львів ↑',
  },
  {
    id: 'sign_uman_fork',
    x: -365,
    z: -240,
    yaw: 0.2,
    title: 'УМАНЬ · М05',
    subtitle: 'Одеса ↑ | Вінниця ← | Кременчук →',
  },
  {
    id: 'sign_karpaty',
    x: -1240,
    z: 620,
    yaw: 0.65,
    title: 'КАРПАТИ · Н09',
    subtitle: 'Буковель 300м ↑ (Гірський серпантин)',
  },
  {
    id: 'sign_dnipro_east',
    x: 840,
    z: 360,
    yaw: -0.9,
    title: 'М04 · ДНІПРО',
    subtitle: 'Дніпро · Харків ↑ | Запоріжжя →',
  },
  {
    id: 'sign_poltava',
    x: 560,
    z: -640,
    yaw: 1.1,
    title: 'ТРАСА М03',
    subtitle: 'Полтава · Харків ↑ | Київ ↓',
  },
];

export const AI_COMPETITOR_COMPANIES: AiCompetitorCompany[] = [
  {
    id: 'ai_1',
    name: 'ТК «Карпат-Експрес»',
    callsign: 'Богдан «Карпат»',
    truckModel: 'scania_s770',
    primaryColor: '#dc2626',
    totalRevenue: 440000,
    totalDeliveries: 15,
    ownedBasesCount: 2,
  },
  {
    id: 'ai_2',
    name: 'Транс-Дніпро Логістик',
    callsign: 'Олег «Дніпро»',
    truckModel: 'volvo_fh',
    primaryColor: '#2563eb',
    totalRevenue: 365000,
    totalDeliveries: 12,
    ownedBasesCount: 2,
  },
  {
    id: 'ai_3',
    name: 'Чорномор-Карго Одеса',
    callsign: 'Сергій «Одеса»',
    truckModel: 'peterbilt_379',
    primaryColor: '#d97706',
    totalRevenue: 310000,
    totalDeliveries: 10,
    ownedBasesCount: 1,
  },
  {
    id: 'ai_4',
    name: 'Слобожанщина Транзит',
    callsign: 'Максим «Харків»',
    truckModel: 'man_tgx',
    primaryColor: '#059669',
    totalRevenue: 245000,
    totalDeliveries: 8,
    ownedBasesCount: 1,
  },
];

export const DRIVER_CANDIDATES: DriverCandidate[] = [
  {
    id: 'cand_taras',
    name: 'Тарас Мельник',
    experience: 3,
    salaryPercent: 18,
    shiftSalaryUah: 1900,
    hireCost: 22000,
    truckModel: 'kamaz_54115',
    truckColor: '#d97706',
    parkingId: 'park_zhytomyr',
    bayIndex: 0,
    quote: 'Пройду трасу Київ — Львів у будь-яку зливу без запізнень!',
  },
  {
    id: 'cand_bohdan',
    name: 'Богдан Савченко',
    experience: 4,
    salaryPercent: 22,
    shiftSalaryUah: 2400,
    hireCost: 34000,
    truckModel: 'daf_xf',
    truckColor: '#ea580c',
    parkingId: 'park_zhytomyr',
    bayIndex: 1,
    quote: 'Знаю кожну лісову срезку в обхід ДПС і вагових рамок.',
  },
  {
    id: 'cand_andriy',
    name: 'Андрій Кравчук',
    experience: 4,
    salaryPercent: 21,
    shiftSalaryUah: 2300,
    hireCost: 32000,
    truckModel: 'volvo_fh',
    truckColor: '#059669',
    parkingId: 'park_uman',
    bayIndex: 0,
    quote: 'Одеська траса для мене як рідний дім — вожу рефрижератори чисто.',
  },
  {
    id: 'cand_vasyl',
    name: 'Василь Коваленко',
    experience: 2,
    salaryPercent: 15,
    shiftSalaryUah: 1500,
    hireCost: 17000,
    truckModel: 'maz_6422',
    truckColor: '#dc2626',
    parkingId: 'park_uman',
    bayIndex: 1,
    quote: 'Працюю чесно за помірний відсоток, доберусь вчасно.',
  },
  {
    id: 'cand_ostap',
    name: 'Остап Романюк',
    experience: 5,
    salaryPercent: 26,
    shiftSalaryUah: 3100,
    hireCost: 46000,
    truckModel: 'kraz_6443',
    truckColor: '#15803d',
    parkingId: 'park_yaremche',
    bayIndex: 0,
    quote: 'Карпатські серпантини на КрАЗі проходжу швидше за конкурентів.',
  },
  {
    id: 'cand_dmytro',
    name: 'Дмитро Пономаренко',
    experience: 5,
    salaryPercent: 27,
    shiftSalaryUah: 3300,
    hireCost: 52000,
    truckModel: 'scania_r730',
    truckColor: '#7c3aed',
    parkingId: 'park_zaporizhzhia',
    bayIndex: 0,
    quote: '730 коней під кабіною — конкуренти ковтають пил на М04!',
  },
];

export const VIP_DRIVER_TEMPLATES: Array<{
  id: string;
  name: string;
  experience: number;
  salaryPercent: number;
  shiftSalaryUah: number;
  truckModel: TruckModelId;
}> = [
  {
    id: 'vip_hetman',
    name: 'Степан «Гетьман» VIP',
    experience: 5,
    salaryPercent: 36,
    shiftSalaryUah: 4200,
    truckModel: 'scania_s770',
  },
  {
    id: 'vip_storm',
    name: 'Максим «Атаман» VIP',
    experience: 5,
    salaryPercent: 38,
    shiftSalaryUah: 4400,
    truckModel: 'peterbilt_379',
  },
];

const CARGO_TEMPLATES: Array<{
  name: string;
  type: CargoType;
  trailerKind: TrailerKind;
  minTons: number;
  maxTons: number;
  baseRatePerM: number;
  color: string;
}> = [
  { name: 'Електроніка з хабу', type: 'electronics', trailerKind: 'curtain', minTons: 10, maxTons: 16, baseRatePerM: 12.2, color: '#1d4ed8' },
  { name: 'Свіжі продукти (реф)', type: 'food', trailerKind: 'reefer', minTons: 12, maxTons: 19, baseRatePerM: 11.8, color: '#f8fafc' },
  { name: 'Дизпаливо (цистерна)', type: 'fuel', trailerKind: 'tanker', minTons: 17, maxTons: 25, baseRatePerM: 13.0, color: '#d97706' },
  { name: 'Карпатський ліс-кругляк', type: 'timber', trailerKind: 'timber', minTons: 16, maxTons: 24, baseRatePerM: 11.2, color: '#78350f' },
  { name: 'Будівельна спецтехніка', type: 'machinery', trailerKind: 'lowboy', minTons: 20, maxTons: 28, baseRatePerM: 13.8, color: '#ca8a04' },
  { name: 'Залізна руда та метал', type: 'ore', trailerKind: 'lowboy', minTons: 21, maxTons: 29, baseRatePerM: 12.6, color: '#475569' },
];

const CAR_PARCEL_TEMPLATES = [
  { name: 'Термінові документи для банку', minTons: 0.1, maxTons: 0.2, rate: 5.8 },
  { name: 'Медобладнання (експрес)', minTons: 0.2, maxTons: 0.4, rate: 6.4 },
  { name: 'VIP-запчастини для СТО', minTons: 0.3, maxTons: 0.5, rate: 6.9 },
];

export function findShortestPath(fromNodeId: string, toNodeId: string): string[] {
  if (fromNodeId === toNodeId) return [fromNodeId];
  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set<string>(Object.keys(ROAD_NODES));

  for (const id of unvisited) {
    dist[id] = Infinity;
    prev[id] = null;
  }
  dist[fromNodeId] = 0;

  while (unvisited.size > 0) {
    let curr: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      if (dist[id] < best) {
        best = dist[id];
        curr = id;
      }
    }
    if (!curr || curr === toNodeId || best === Infinity) break;
    unvisited.delete(curr);

    for (const edge of ROAD_EDGES) {
      const neighbor =
        edge.from === curr ? edge.to : edge.to === curr ? edge.from : null;
      if (!neighbor || !unvisited.has(neighbor)) continue;
      const a = ROAD_NODES[curr];
      const b = ROAD_NODES[neighbor];
      const edgeLen = Math.hypot(b.x - a.x, b.z - a.z);
      const weight = edge.surface === 'dirt' ? edgeLen * 1.15 : edgeLen;
      if (dist[curr] + weight < dist[neighbor]) {
        dist[neighbor] = dist[curr] + weight;
        prev[neighbor] = curr;
      }
    }
  }

  const path: string[] = [];
  let step: string | null = toNodeId;
  while (step) {
    path.unshift(step);
    step = prev[step];
  }
  return path.length > 0 ? path : [fromNodeId, toNodeId];
}

export function findNearestRoadNodeId(x: number, z: number): string {
  let bestId = 'kyiv';
  let bestDist = Infinity;
  for (const node of Object.values(ROAD_NODES)) {
    const d = Math.hypot(x - node.x, z - node.z);
    if (d < bestDist) {
      bestDist = d;
      bestId = node.id;
    }
  }
  return bestId;
}

export const findClosestRoadNode = findNearestRoadNodeId;
export const findRoadPath = findShortestPath;
export const INITIAL_DRIVER_CANDIDATES = DRIVER_CANDIDATES;

export function getParkingBayTransform(
  parking: WorldLocation,
  bayIndex: number
): { x: number; y: number; z: number; yaw: number } {
  const angle = parking.parkingAngle ?? 0;
  const fwdX = Math.sin(angle);
  const fwdZ = Math.cos(angle);
  const rightX = Math.cos(angle);
  const rightZ = -Math.sin(angle);
  const lateral = (bayIndex - 0.5) * 9.5;
  const px = parking.x + rightX * lateral - fwdX * 6;
  const pz = parking.z + rightZ * lateral - fwdZ * 6;
  return {
    x: px,
    y: getTerrainHeight(px, pz),
    z: pz,
    yaw: angle,
  };
}

export function generateCargoForCity(
  fromCityId: string,
  ownedBases: string[] = [],
  vehicleClass: VehicleClass = 'truck'
): CargoContract[] {
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city' && l.id !== fromCityId);
  const fromCity = WORLD_LOCATIONS.find((l) => l.id === fromCityId) ?? cities[0];
  const contracts: CargoContract[] = [];

  for (let i = 0; i < 4; i++) {
    const dest = cities[(i * 2 + Math.floor(Math.random() * cities.length)) % cities.length];
    const dist = Math.round(Math.hypot(dest.x - fromCity.x, dest.z - fromCity.z));

    if (vehicleClass === 'car') {
      const p = CAR_PARCEL_TEMPLATES[i % CAR_PARCEL_TEMPLATES.length];
      const hasBase = ownedBases.includes(dest.id) || ownedBases.includes(fromCity.id);
      const baseReward = Math.round((dist * p.rate + 2400) * (hasBase ? 1.25 : 1));
      const bonusReward = Math.round(baseReward * 0.45);
      const timeLimit = Math.max(50, Math.round(dist / 28));
      contracts.push({
        id: `parcel_${fromCityId}_${dest.id}_${Date.now()}_${i}`,
        cargoName: p.name,
        cargoType: 'parcel',
        weightTons: Number((p.minTons + Math.random() * (p.maxTons - p.minTons)).toFixed(1)),
        fromCityId,
        toCityId: dest.id,
        reward: baseReward,
        bonusReward,
        bonusTimeLimitSec: timeLimit,
        bonusTimeLeftSec: timeLimit,
        distanceMeters: dist,
        trailerColor: '#38bdf8',
        isCarExpress: true,
      });
    } else {
      const tpl = CARGO_TEMPLATES[(i + Math.floor(Math.random() * CARGO_TEMPLATES.length)) % CARGO_TEMPLATES.length];
      const weight = Number(
        (tpl.minTons + Math.random() * (tpl.maxTons - tpl.minTons)).toFixed(1)
      );
      const hasBase = ownedBases.includes(dest.id) || ownedBases.includes(fromCity.id);
      const baseMult = hasBase ? 1.25 : 1;
      const reward = Math.round((dist * tpl.baseRatePerM + weight * 260) * baseMult);
      const bonusReward = Math.round(reward * 0.42);
      const timeLimit = Math.max(70, Math.round(dist / 17.5));

      contracts.push({
        id: `cargo_${fromCityId}_${dest.id}_${Date.now()}_${i}`,
        cargoName: tpl.name,
        cargoType: tpl.type,
        trailerKind: tpl.trailerKind,
        weightTons: weight,
        fromCityId,
        toCityId: dest.id,
        reward,
        bonusReward,
        bonusTimeLimitSec: timeLimit,
        bonusTimeLeftSec: timeLimit,
        distanceMeters: dist,
        trailerColor: tpl.color,
      });
    }
  }
  return contracts;
}

export function generateCupStageCargo(
  fromCityId: string,
  stageIndex: number
): CargoContract {
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city' && l.id !== fromCityId);
  const fromCity = WORLD_LOCATIONS.find((l) => l.id === fromCityId) ?? cities[0];
  const dest =
    cities
      .slice()
      .sort(
        (a, b) =>
          Math.hypot(b.x - fromCity.x, b.z - fromCity.z) -
          Math.hypot(a.x - fromCity.x, a.z - fromCity.z)
      )[0] ?? cities[0];

  const dist = Math.round(Math.hypot(dest.x - fromCity.x, dest.z - fromCity.z));
  return {
    id: `cup_stage_${stageIndex}_${Date.now()}`,
    cargoName: `🏆 Кубок України · Етап ${stageIndex + 1}/3`,
    cargoType: 'electronics',
    trailerKind: 'curtain',
    weightTons: 17,
    fromCityId,
    toCityId: dest.id,
    reward: Math.round(dist * 17.5 + 18000),
    bonusReward: 25000,
    bonusTimeLimitSec: Math.max(85, Math.round(dist / 18.5)),
    bonusTimeLeftSec: Math.max(85, Math.round(dist / 18.5)),
    distanceMeters: dist,
    trailerColor: '#f59e0b',
    isCupStage: true,
  };
}

export function generateShadowCargo(parkingLoc: WorldLocation): CargoContract {
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');
  const dest = cities[Math.floor(Math.random() * cities.length)];
  const dist = Math.round(Math.hypot(dest.x - parkingLoc.x, dest.z - parkingLoc.z));
  return {
    id: `shadow_${parkingLoc.id}_${Date.now()}`,
    cargoName: 'Спецконтейнер (тіньовий рейс)',
    cargoType: 'electronics',
    trailerKind: 'curtain',
    weightTons: 16,
    fromCityId: parkingLoc.id,
    toCityId: dest.id,
    reward: Math.round(dist * 19 + 16000),
    bonusReward: 24000,
    bonusTimeLimitSec: Math.max(65, Math.round(dist / 19.5)),
    bonusTimeLeftSec: Math.max(65, Math.round(dist / 19.5)),
    distanceMeters: dist,
    trailerColor: '#18181b',
    isShadow: true,
  };
}

export function generateUrgentCbCargo(
  playerX: number,
  playerZ: number,
  vehicleClass: VehicleClass = 'truck'
): CargoContract {
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');
  const dest = cities[Math.floor(Math.random() * cities.length)];
  const dist = Math.max(950, Math.round(Math.hypot(dest.x - playerX, dest.z - playerZ)));
  if (vehicleClass === 'car') {
    return {
      id: `urgent_cb_car_${Date.now()}`,
      cargoName: '⚡ Терміновий VIP-пакет (по рації)',
      cargoType: 'parcel',
      weightTons: 0.3,
      fromCityId: 'radio_dispatch',
      toCityId: dest.id,
      reward: Math.round(dist * 7.5 + 6500),
      bonusReward: 6000,
      bonusTimeLimitSec: Math.max(55, Math.round(dist / 26)),
      bonusTimeLeftSec: Math.max(55, Math.round(dist / 26)),
      distanceMeters: dist,
      trailerColor: '#38bdf8',
      isUrgentCb: true,
      isCarExpress: true,
    };
  }
  return {
    id: `urgent_cb_${Date.now()}`,
    cargoName: '⚡ Термінова турбіна (перехоплення по рації)',
    cargoType: 'machinery',
    trailerKind: 'lowboy',
    weightTons: 18,
    fromCityId: 'radio_dispatch',
    toCityId: dest.id,
    reward: Math.round(dist * 17 + 15000),
    bonusReward: 22000,
    bonusTimeLimitSec: Math.max(70, Math.round(dist / 18)),
    bonusTimeLeftSec: Math.max(70, Math.round(dist / 18)),
    distanceMeters: dist,
    trailerColor: '#0284c7',
    isUrgentCb: true,
  };
}

export interface CbSpeakerProfile {
  name: string;
  company: string;
  pitch: number; // strictly deep male voice (0.74..0.90)
  rate: number;
  voiceIndex: number;
}

export const CB_SPEAKERS: CbSpeakerProfile[] = [
  { name: 'Тарас «Карпат»', company: 'ТК «Карпат-Експрес»', pitch: 0.78, rate: 1.01, voiceIndex: 0 },
  { name: 'Богдан «Дніпро»', company: 'Транс-Дніпро Логістик', pitch: 0.84, rate: 1.04, voiceIndex: 1 },
  { name: 'Олег «Поділ»', company: 'Вінниця-Транс', pitch: 0.80, rate: 0.99, voiceIndex: 0 },
  { name: 'Сергій «Одеса»', company: 'Чорномор-Карго', pitch: 0.76, rate: 1.05, voiceIndex: 1 },
  { name: 'Максим «Слобода»', company: 'Слобожанщина Транзит', pitch: 0.86, rate: 1.02, voiceIndex: 0 },
];

export interface CbWorldIntel {
  policeLine: string;
  banditLine: string;
  weather: string;
  playerName: string;
  companyName: string;
  activeDestination?: string;
}

export function getLiveTrafficIntelLines(
  policePos: { x: number; z: number } | null,
  banditPos: { x: number; z: number } | null
): { policeLine: string; banditLine: string } {
  const nearestPlace = (x: number, z: number) => {
    let best = WORLD_LOCATIONS[0];
    let bd = Infinity;
    for (const loc of WORLD_LOCATIONS) {
      const d = Math.hypot(loc.x - x, loc.z - z);
      if (d < bd) {
        bd = d;
        best = loc;
      }
    }
    return best.name;
  };

  const dpsSample = DPS_CHECKPOINTS[Math.floor(Math.random() * DPS_CHECKPOINTS.length)];
  const bzSample = BANDIT_ZONES[Math.floor(Math.random() * BANDIT_ZONES.length)];

  const policeLine = policePos
    ? `Увага всім! Патруль ДПС крутиться біля «${nearestPlace(policePos.x, policePos.z)}», працюють з радаром!`
    : `${dpsSample.name} — стоїть екіпаж з феном, ліміт ${dpsSample.speedLimitKmh} км/год, скидайте газ!`;

  const banditLine = banditPos
    ? `Мужики, обережно! Братки на чорному купе помічені біля «${nearestPlace(banditPos.x, banditPos.z)}», ріжуть колеса!`
    : `Район «${bzSample.name}» знову неспокійний — братки чатують фури без супроводу.`;

  return { policeLine, banditLine };
}

export function generateRealCbDialogue(intel: CbWorldIntel): Array<{
  speaker: CbSpeakerProfile;
  text: string;
  kind: 'rival' | 'warning';
}> {
  const s1 = CB_SPEAKERS[Math.floor(Math.random() * CB_SPEAKERS.length)];
  const others = CB_SPEAKERS.filter((s) => s.name !== s1.name);
  const s2 = others[Math.floor(Math.random() * others.length)];
  const dest = intel.activeDestination;

  const scenarios: Array<Array<{ speaker: CbSpeakerProfile; text: string; kind: 'rival' | 'warning' }>> = [
    [
      {
        speaker: s1,
        text: `Хлопці в 15-му каналі, ${intel.policeLine}`,
        kind: 'warning',
      },
      {
        speaker: s2,
        text: `Прийняв, ${s1.name.split(' ')[0]}. Дякую за підказку, піду по обʼїзній через ліс.`,
        kind: 'rival',
      },
    ],
    [
      {
        speaker: s1,
        text: `${intel.banditLine}`,
        kind: 'warning',
      },
      {
        speaker: s2,
        text: `Хто на «${intel.companyName}» без криші їде — тримайте інтервал або домовтесь із ними в базі!`,
        kind: 'rival',
      },
    ],
    [
      {
        speaker: s1,
        text: dest
          ? `Конкуренти вже рвуть на ${dest}, на нашій біржі гонка за фрахт йде щільно!`
          : `Я вже взяв замовлення з Полтави на Київ, хто зі мною в парі на М03?`,
        kind: 'rival',
      },
      {
        speaker: s2,
        text: dest
          ? `Не спіши, на ${dest} я першим зайду! У мене турбіна накручена — спробуй дожени.`
          : `Та ти на Житомирі баки спочатку залий, а то станеш перед підйомом!`,
        kind: 'rival',
      },
    ],
    [
      {
        speaker: s1,
        text:
          intel.weather === 'rain'
            ? `Під Львовом і на Карпатах злива валить, гальмівний шлях довгий — тримайте дистанцію.`
            : intel.weather === 'fog_ice'
            ? `На перевалі під Буковелем туман і ожеледиця, фури ледве тягнуть — вмикайте прожектори!`
            : `Від Одеси до Умані траса чиста, можна тиснути сотку сміливо.`,
        kind: 'warning',
      },
      {
        speaker: s2,
        text: `Прийнято, дякую за інфу. До речі, ${intel.policeLine}`,
        kind: 'warning',
      },
    ],
  ];

  return scenarios[Math.floor(Math.random() * scenarios.length)];
}

export function generateReplyToPlayer(
  playerText: string,
  intel: CbWorldIntel
): { speaker: CbSpeakerProfile; text: string } {
  const lower = playerText.toLowerCase();
  const s = CB_SPEAKERS[Math.floor(Math.random() * CB_SPEAKERS.length)];

  if (lower.includes('дпс') || lower.includes('мент') || lower.includes('полиц') || lower.includes('коп') || lower.includes('пост')) {
    return {
      speaker: s,
      text: `${intel.policeLine} Якщо що — через панель «Звʼязки» можна купити зелений коридор.`,
    };
  }
  if (lower.includes('банд') || lower.includes('рекет') || lower.includes('опас') || lower.includes('брат')) {
    return {
      speaker: s,
      text: `${intel.banditLine} Вночі там без відкупу або швидкої машини краще не сунутись.`,
    };
  }
  if (lower.includes('гонк') || lower.includes('груз') || lower.includes('конкур') || lower.includes('лиценз')) {
    return {
      speaker: s,
      text: `Щоб отримати ліцензію найму, треба прийти ПЕРШИМ серед усіх фур у рейсі! Конкурентів можна загальмувати через ДПС або братків.`,
    };
  }
  if (lower.includes('привет') || lower.includes('здаров') || lower.includes('салют') || lower.includes('вітаю')) {
    return {
      speaker: s,
      text: `Здоров, ${intel.playerName}! На трасі тихо, лише ${intel.policeLine}`,
    };
  }
  return {
    speaker: s,
    text: `Прийняв тебе, ${intel.playerName}! Зараз по рації передають: ${Math.random() < 0.5 ? intel.policeLine : intel.banditLine}`,
  };
}
