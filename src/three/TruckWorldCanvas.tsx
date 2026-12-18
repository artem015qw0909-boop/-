import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { soundEngine, triggerHaptic } from '../audio/soundEngine';
import { multiplayerClient } from '../network/multiplayerClient';
import {
  createInitialPhysicsState,
  getMaxGearForTuning,
  PhysicsState,
  stepTruckPhysics,
  TruckInputs,
} from '../physics/truckPhysics';
import {
  BreakdownType,
  CameraMode,
  CargoContract,
  CompanyState,
  CouplingState,
  DriverCandidate,
  GameHUDState,
  GraphicsQuality,
  HiredDriver,
  OnlineRaceState,
  RivalRacerInfo,
  TrailerKind,
  TransmissionMode,
  TruckModelId,
  TruckTuning,
  TurnSignalMode,
  WeatherType,
  WorldLocation,
} from '../types/game';
import {
  AI_COMPETITOR_COMPANIES,
  BANDIT_ZONES,
  DPS_CHECKPOINTS,
  findClosestRoadNode,
  findRoadPath,
  getParkingBayTransform,
  getTerrainHeight,
  ROAD_EDGES,
  ROAD_NODES,
  TRUCK_CATALOG,
  WEIGH_STATIONS,
  WORLD_LOCATIONS,
} from '../world/worldData';
import { createSignSprite } from './proceduralTextures';
import {
  buildBanditCarMesh,
  buildCockpitRig,
  buildPoliceCarMesh,
  buildTrafficBusMesh,
  buildTrafficSedanMesh,
  buildTrailerMesh,
  buildTruckMesh,
  TrafficVehicleRig,
  TruckMeshRig,
} from './truckBuilder';
import { buildWorldEnvironment } from './worldBuilder';

export interface TouchInputRef {
  throttle: number;
  brake: number;
  steer: number;
}

export interface WorldControllerAPI {
  refuelFull: () => void;
  refuelPartial: (liters: number, isPremiumGrade: boolean) => void;
  repairFull: () => void;
  callRoadsideRepair: () => void;
  towToNearestSto: () => void;
  coupleTrailerNow: () => void;
  restAtParking: () => void;
  teleportToLocation: (loc: WorldLocation) => void;
  resetTruckUpright: () => void;
  triggerHorn: () => void;
  shiftGear: (delta: 1 | -1) => void;
  payPoliceFine: () => void;
  payBanditRansom: () => void;
  applyPoliceDeal: (action: 'immunity' | 'sabotage_rival') => boolean;
  applyBanditDeal: (action: 'immunity' | 'sabotage_rival') => boolean;
  getLiveIntel: () => {
    policePos: { x: number; z: number } | null;
    banditPos: { x: number; z: number } | null;
  };
  toggleCruiseControl: () => void;
  setTurnSignal: (mode: TurnSignalMode) => void;
  getPhysicsSnapshot: () => {
    x: number;
    z: number;
    yaw: number;
    fuel: number;
    damage: number;
    fatigue: number;
  };
}

interface TruckWorldCanvasProps {
  ownedTruckModel: TruckModelId;
  tuning: TruckTuning;
  company: CompanyState;
  playerCallsign: string;
  onlineConnected: boolean;
  onlineSelfId: string | null;
  onlineRace: OnlineRaceState | null;
  cameraMode: CameraMode;
  weather: WeatherType;
  transmissionMode: TransmissionMode;
  graphicsQuality: GraphicsQuality;
  steerSensitivity?: number;
  hapticsEnabled?: boolean;
  gpsTargetId: string | null;
  headlightsOn: boolean;
  wipersOn: boolean;
  handbrakeOn: boolean;
  radarDetectorOwned: boolean;
  activeCargo: CargoContract | null;
  candidates: DriverCandidate[];
  hiredCandidateIds: string[];
  hiredDrivers: HiredDriver[];
  initialPos: {
    x: number;
    z: number;
    yaw: number;
    fuel: number;
    damage: number;
    fatigue: number;
    timeOfDay: number;
    dayCount: number;
  };
  money: number;
  usdBalance: number;
  paused: boolean;
  touchInputsRef: React.MutableRefObject<TouchInputRef>;
  gyroSteerRef: React.MutableRefObject<number>;
  controllerRef: React.MutableRefObject<WorldControllerAPI | null>;
  onHudUpdate: (hud: GameHUDState) => void;
  onCargoDelivered: (
    cargo: CargoContract,
    wonBonus: boolean,
    wonDocking: boolean,
    wonFirstPlace: boolean
  ) => void;
  onDriversTick: (
    drivers: HiredDriver[],
    incomeDelta: number,
    deliveriesDelta: number,
    cbMessage: string | null
  ) => void;
  onPayFine: (amount: number) => boolean;
  onBanditPayRansom: (amount: number) => boolean;
  onRoadsideRepair: (cost: number) => boolean;
  onWeighResult: (amountDelta: number, message: string) => void;
  onOnlineRaceFinish: () => void;
  onToggleCamera: () => void;
  onToggleHeadlights: () => void;
  onToggleHandbrake: () => void;
  onQuickInteract: () => void;
}

const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _orbitVec = new THREE.Vector3();

const DEFAULT_AI_TUNING: TruckTuning = {
  engineLevel: 2,
  gearboxLevel: 2,
  suspensionLevel: 1,
  tiresLevel: 1,
  tankLevel: 1,
  cabColor: '#2563eb',
  liveryEnabled: true,
  bullbar: false,
  lightbar: false,
  chromeExhaust: false,
  spoiler: false,
};

export const TruckWorldCanvas: React.FC<TruckWorldCanvasProps> = ({
  ownedTruckModel,
  tuning,
  company,
  playerCallsign,
  onlineConnected,
  onlineSelfId,
  onlineRace,
  cameraMode,
  weather,
  transmissionMode,
  graphicsQuality,
  steerSensitivity = 1.0,
  hapticsEnabled = true,
  gpsTargetId,
  headlightsOn,
  wipersOn,
  handbrakeOn,
  radarDetectorOwned,
  activeCargo,
  candidates,
  hiredCandidateIds,
  hiredDrivers,
  initialPos,
  money,
  usdBalance,
  paused,
  touchInputsRef,
  gyroSteerRef,
  controllerRef,
  onHudUpdate,
  onCargoDelivered,
  onDriversTick,
  onPayFine,
  onBanditPayRansom,
  onRoadsideRepair,
  onWeighResult,
  onOnlineRaceFinish,
  onToggleCamera,
  onToggleHeadlights,
  onToggleHandbrake,
  onQuickInteract,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    ownedTruckModel,
    tuning,
    company,
    playerCallsign,
    onlineConnected,
    onlineSelfId,
    onlineRace,
    cameraMode,
    weather,
    transmissionMode,
    graphicsQuality,
    steerSensitivity,
    hapticsEnabled,
    gpsTargetId,
    headlightsOn,
    wipersOn,
    handbrakeOn,
    radarDetectorOwned,
    activeCargo,
    candidates,
    hiredCandidateIds,
    hiredDrivers,
    money,
    usdBalance,
    paused,
  });
  propsRef.current = {
    ownedTruckModel,
    tuning,
    company,
    playerCallsign,
    onlineConnected,
    onlineSelfId,
    onlineRace,
    cameraMode,
    weather,
    transmissionMode,
    graphicsQuality,
    steerSensitivity,
    hapticsEnabled,
    gpsTargetId,
    headlightsOn,
    wipersOn,
    handbrakeOn,
    radarDetectorOwned,
    activeCargo,
    candidates,
    hiredCandidateIds,
    hiredDrivers,
    money,
    usdBalance,
    paused,
  };

  const callbacksRef = useRef({
    onHudUpdate,
    onCargoDelivered,
    onDriversTick,
    onPayFine,
    onBanditPayRansom,
    onRoadsideRepair,
    onWeighResult,
    onOnlineRaceFinish,
    onToggleCamera,
    onToggleHeadlights,
    onToggleHandbrake,
    onQuickInteract,
  });
  callbacksRef.current = {
    onHudUpdate,
    onCargoDelivered,
    onDriversTick,
    onPayFine,
    onBanditPayRansom,
    onRoadsideRepair,
    onWeighResult,
    onOnlineRaceFinish,
    onToggleCamera,
    onToggleHeadlights,
    onToggleHandbrake,
    onQuickInteract,
  };

  const physicsRef = useRef<PhysicsState>(
    createInitialPhysicsState(
      initialPos.x,
      initialPos.z,
      initialPos.yaw,
      initialPos.fuel,
      initialPos.damage
    )
  );
  const timeRef = useRef({
    timeOfDay: initialPos.timeOfDay,
    dayCount: initialPos.dayCount,
    fatigue: initialPos.fatigue ?? 0,
    fatigueWarnTimer: 0,
    weighCooldown: 0,
    trafficHitCooldown: 0,
    offroadBumpTimer: 0,
    rivalProgress: 0,
    bonusTimeLeftSec: activeCargo ? activeCargo.bonusTimeLimitSec : 0,
    lastCargoId: activeCargo?.id ?? null,
    finishedRaceId: null as string | null,
    notification: null as string | null,
    notifTimer: 0,
    breakdown: 'none' as BreakdownType,
    cruiseControlSpeedKmh: null as number | null,
    turnSignal: 'off' as TurnSignalMode,
    signalTimer: 0,
    signalBlinkOn: false,
    thunderTimer: 11,
    lightningFlash: 0,
    gpsFromNode: '',
    gpsToNode: '',
    gpsPathIds: [] as string[],
    reeferTempC: -18,
    reeferWarned: false,
    policeImmunitySec: 0,
    banditImmunitySec: 0,
    collusionTimer: 40,
    deliverLockCargoId: null as string | null,
  });

  useEffect(() => {
    if (activeCargo?.id !== timeRef.current.lastCargoId) {
      timeRef.current.lastCargoId = activeCargo?.id ?? null;
      timeRef.current.rivalProgress = 0;
      timeRef.current.bonusTimeLeftSec = activeCargo ? activeCargo.bonusTimeLimitSec : 0;
      timeRef.current.reeferTempC = -18;
      timeRef.current.reeferWarned = false;
      timeRef.current.deliverLockCargoId = null;
      timeRef.current.collusionTimer = 34 + Math.random() * 14;
    }
  }, [activeCargo]);

  const sceneObjectsRef = useRef<{
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    sunLight: THREE.DirectionalLight;
    isSoftwareGl: boolean;
    playerTruck: TruckMeshRig;
    playerTrailer: THREE.Group | null;
    playerTrailerCargoId: string | null;
    cockpitHoodMat: THREE.MeshPhysicalMaterial;
    candidateGroups: Map<string, THREE.Group>;
    hiredVisuals: Map<
      string,
      {
        root: THREE.Group;
        truck: TruckMeshRig;
        trailer: THREE.Group;
        label: THREE.Sprite;
        truckModel: TruckModelId;
      }
    >;
  } | null>(null);

  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    if (objs.isSoftwareGl) {
      objs.renderer.setPixelRatio(1);
      objs.sunLight.castShadow = false;
      return;
    }
    if (graphicsQuality === 'low') {
      objs.renderer.setPixelRatio(1);
      objs.sunLight.castShadow = false;
    } else if (graphicsQuality === 'medium') {
      objs.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
      objs.sunLight.castShadow = true;
    } else {
      objs.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      objs.sunLight.castShadow = true;
    }
  }, [graphicsQuality]);

  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    objs.playerTruck.updateVisuals(ownedTruckModel, tuning, company.primaryColor);
    objs.cockpitHoodMat.color.set(tuning.cabColor);
  }, [ownedTruckModel, tuning, company.primaryColor]);

  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    const isCar = TRUCK_CATALOG[ownedTruckModel].vehicleClass === 'car';
    const targetId = activeCargo && !isCar ? activeCargo.id : null;
    if (objs.playerTrailerCargoId === targetId) return;

    if (objs.playerTrailer) {
      objs.scene.remove(objs.playerTrailer);
      objs.playerTrailer = null;
    }
    objs.playerTrailerCargoId = targetId;
    physicsRef.current.hasTrailer = Boolean(activeCargo && !isCar);
    physicsRef.current.trailerCoupled = false;
    physicsRef.current.trailerKind = activeCargo?.trailerKind ?? null;

    if (activeCargo && !isCar) {
      const p = physicsRef.current;
      // Spawn unhitched semi-trailer 12m behind tractor so player reverses to couple!
      p.trailerYaw = p.yaw + 0.05;
      p.trailerX = p.x - Math.sin(p.yaw) * 12.2 + Math.cos(p.yaw) * 1.4;
      p.trailerZ = p.z - Math.cos(p.yaw) * 12.2 - Math.sin(p.yaw) * 1.4;
      p.trailerY = getTerrainHeight(p.trailerX, p.trailerZ);

      const tr = buildTrailerMesh(activeCargo.cargoType, activeCargo.trailerColor, company.primaryColor);
      const gear = tr.userData.landingGear as THREE.Group | undefined;
      if (gear) gear.visible = true;
      objs.scene.add(tr);
      objs.playerTrailer = tr;

      timeRef.current.notification =
        'Прицеп подан на погрузку позади! Сдайте назад до сцепки (или нажмите [T]).';
      timeRef.current.notifTimer = 5.5;
    }
  }, [activeCargo, company.primaryColor, ownedTruckModel]);

  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    for (const cand of candidates) {
      const grp = objs.candidateGroups.get(cand.id);
      if (grp) {
        grp.visible = !hiredCandidateIds.includes(cand.id);
      }
    }
  }, [candidates, hiredCandidateIds]);

  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;

    for (const drv of hiredDrivers) {
      const existing = objs.hiredVisuals.get(drv.id);
      if (!existing) {
        const root = new THREE.Group();
        const drvTuning: TruckTuning = {
          ...DEFAULT_AI_TUNING,
          cabColor: company.primaryColor,
          liveryEnabled: true,
          lightbar: drv.experience >= 4,
          chromeExhaust: drv.experience >= 3,
        };
        const truck = buildTruckMesh(drv.truckModel, drvTuning, company.accentColor, false);
        const trailer = buildTrailerMesh('electronics', '#e2e8f0', company.primaryColor);
        const label = createSignSprite(
          `${company.name || 'ТК'} · ${drv.name.split(' ')[0]}`,
          `${drv.cargoName.slice(0, 22)}`,
          company.primaryColor
        );
        label.position.set(0, 5.4, 0);
        label.scale.set(11, 3.1, 1);

        root.add(truck.root, trailer, label);
        objs.scene.add(root);

        objs.hiredVisuals.set(drv.id, {
          root,
          truck,
          trailer,
          label,
          truckModel: drv.truckModel,
        });
      } else if (existing.truckModel !== drv.truckModel) {
        const drvTuning: TruckTuning = {
          ...DEFAULT_AI_TUNING,
          cabColor: company.primaryColor,
          liveryEnabled: true,
          lightbar: drv.experience >= 4,
          chromeExhaust: drv.experience >= 3,
        };
        existing.truck.updateVisuals(drv.truckModel, drvTuning, company.accentColor);
        existing.truckModel = drv.truckModel;
      }
    }
  }, [hiredDrivers, company.name, company.primaryColor, company.accentColor]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      62,
      container.clientWidth / container.clientHeight,
      0.15,
      3100
    );

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Subtle GPU Selective Bloom (disabled automatically on software renderers)
    let composer: EffectComposer | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(1, Math.floor(container.clientWidth / 2)),
          Math.max(1, Math.floor(container.clientHeight / 2))
        ),
        0.36,
        0.35,
        0.9
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const worldEnv = buildWorldEnvironment(scene, maxAniso, isSoftwareGl);

    // Player Truck + Cockpit
    const playerTruck = buildTruckMesh(
      propsRef.current.ownedTruckModel,
      propsRef.current.tuning,
      propsRef.current.company.primaryColor,
      true
    );
    scene.add(playerTruck.root);

    const cockpitAnchor = new THREE.Group();
    cockpitAnchor.position.set(0, 2.3, 1.48);
    playerTruck.cabGroup.add(cockpitAnchor);

    const cockpitRig = buildCockpitRig(maxAniso);
    cockpitAnchor.add(cockpitRig.root);
    const cockpitHoodMat = cockpitRig.hoodMesh.material as THREE.MeshPhysicalMaterial;
    cockpitHoodMat.color.set(propsRef.current.tuning.cabColor);
    const mirrorMatL = cockpitRig.mirrorSurfaceL.material as THREE.MeshBasicMaterial;
    const mirrorMatR = cockpitRig.mirrorSurfaceR.material as THREE.MeshBasicMaterial;
    mirrorMatL.side = THREE.DoubleSide;
    mirrorMatR.side = THREE.DoubleSide;

    // Real Rear-View Mirror RenderTargets + Cameras
    const mirrorRtL = new THREE.WebGLRenderTarget(192, 160);
    const mirrorRtR = new THREE.WebGLRenderTarget(192, 160);
    const mirrorCamL = new THREE.PerspectiveCamera(48, 192 / 160, 0.4, 240);
    const mirrorCamR = new THREE.PerspectiveCamera(48, 192 / 160, 0.4, 240);
    const _mirrorPosL = new THREE.Vector3();
    const _mirrorLookL = new THREE.Vector3();
    const _mirrorPosR = new THREE.Vector3();
    const _mirrorLookR = new THREE.Vector3();

    // Police Chase Cruiser & Bandit Ambush Coupe
    const chaseCruiser = buildPoliceCarMesh();
    chaseCruiser.root.visible = false;
    scene.add(chaseCruiser.root);
    const policeState = {
      active: false,
      x: 0,
      z: 0,
      yaw: 0,
      fineUah: 1500,
      escapeTimer: 0,
      sirenTimer: 0,
      cooldown: 0,
    };

    const banditCar = buildBanditCarMesh();
    banditCar.root.visible = false;
    scene.add(banditCar.root);
    const banditState = {
      active: false,
      x: 0,
      z: 0,
      yaw: 0,
      ransomUah: 4200,
      escapeTimer: 0,
      hornTimer: 0,
      cooldown: 0,
      swervePhase: 0,
      cutOffCooldown: 0,
      punctureCooldown: 4.5,
    };

    // Parked Driver Candidates
    const candidateGroups = new Map<string, THREE.Group>();
    for (const cand of propsRef.current.candidates) {
      const parking = WORLD_LOCATIONS.find((l) => l.id === cand.parkingId);
      if (!parking) continue;
      const tf = getParkingBayTransform(parking, cand.bayIndex);
      const grp = new THREE.Group();
      grp.position.set(tf.x, tf.y, tf.z);
      grp.rotation.y = tf.yaw;

      const rig = buildTruckMesh(
        cand.truckModel,
        { ...DEFAULT_AI_TUNING, cabColor: cand.truckColor, liveryEnabled: false },
        '#38bdf8',
        false
      );
      const sign = createSignSprite(
        cand.name,
        `★${cand.experience} · Ставка ${cand.salaryPercent}% · ИЩУ РАБОТУ`,
        '#38bdf8'
      );
      sign.position.set(0, 4.8, 0);
      sign.scale.set(10, 2.8, 1);
      grp.add(rig.root, sign);
      grp.visible = !propsRef.current.hiredCandidateIds.includes(cand.id);
      scene.add(grp);
      candidateGroups.set(cand.id, grp);
    }

    // 4 Competing AI Freight Race Trucks (multi-truck race for 1st-place hiring license!)
    interface RivalActor {
      id: string;
      name: string;
      companyName: string;
      truckModel: TruckModelId;
      color: string;
      group: THREE.Group;
      truck: TruckMeshRig;
      trailer: THREE.Group;
      label: THREE.Sprite;
      pathNodes: string[];
      progress: number;
      speedFactor: number;
      delayedSec: number;
      laneOffset: number;
      x: number;
      z: number;
      speedKmh: number;
    }

    const rivalSpeedFactors = [1.08, 1.01, 0.94, 0.87];
    const rivalCargoTypes: CargoContract['cargoType'][] = ['machinery', 'electronics', 'food', 'fuel'];
    const rivalRacers: RivalActor[] = AI_COMPETITOR_COMPANIES.map((ai, idx) => {
      const group = new THREE.Group();
      const truck = buildTruckMesh(
        ai.truckModel,
        {
          ...DEFAULT_AI_TUNING,
          cabColor: ai.primaryColor,
          liveryEnabled: true,
          bullbar: idx % 2 === 0,
          lightbar: true,
          chromeExhaust: true,
        },
        '#f59e0b',
        false
      );
      const trailer = buildTrailerMesh(rivalCargoTypes[idx % 4], '#cbd5e1', ai.primaryColor);
      const label = createSignSprite(ai.callsign, ai.name, ai.primaryColor);
      label.position.set(0, 5.5, 0);
      label.scale.set(10.5, 2.9, 1);
      group.add(truck.root, trailer, label);
      group.visible = false;
      scene.add(group);
      return {
        id: ai.id,
        name: ai.callsign,
        companyName: ai.name,
        truckModel: ai.truckModel,
        color: ai.primaryColor,
        group,
        truck,
        trailer,
        label,
        pathNodes: [],
        progress: 0,
        speedFactor: rivalSpeedFactors[idx % rivalSpeedFactors.length],
        delayedSec: 0,
        laneOffset: idx % 2 === 0 ? 3.2 : -3.2,
        x: 0,
        z: 0,
        speedKmh: 92,
      };
    });

    let cachedRivalCargoId: string | null = null;

    // Mixed Ambient Highway Traffic (Sedans, Intercity Buses, Freight Trucks)
    type TrafficActor =
      | {
          kind: 'truck';
          rig: TruckMeshRig;
          edgeIdx: number;
          t: number;
          dir: 1 | -1;
          speed: number;
          radius: number;
          x: number;
          z: number;
        }
      | {
          kind: 'vehicle';
          rig: TrafficVehicleRig;
          edgeIdx: number;
          t: number;
          dir: 1 | -1;
          speed: number;
          radius: number;
          x: number;
          z: number;
        };

    const trafficActors: TrafficActor[] = [];
    const sedanColors = ['#e2e8f0', '#1e40af', '#dc2626', '#0f766e', '#334155', '#d97706'];
    const busColors = ['#f59e0b', '#0284c7', '#16a34a', '#be123c'];
    const truckColors = ['#64748b', '#0f766e', '#9333ea', '#b45309', '#475569'];
    const trafficModels: TruckModelId[] = ['zil_5423', 'kamaz_54115', 'maz_6422', 'volvo_fh'];

    for (let i = 0; i < 14; i++) {
      const edgeIdx = (i * 3) % ROAD_EDGES.length;
      const t = ((i * 0.29) % 0.9) + 0.05;
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;

      if (i % 3 === 0) {
        const rig = buildTrafficSedanMesh(sedanColors[i % sedanColors.length]);
        scene.add(rig.root);
        trafficActors.push({
          kind: 'vehicle',
          rig,
          edgeIdx,
          t,
          dir,
          speed: 19 + (i % 4) * 2.5,
          radius: 2.3,
          x: 0,
          z: 0,
        });
      } else if (i % 3 === 1) {
        const rig = buildTrafficBusMesh(busColors[i % busColors.length]);
        scene.add(rig.root);
        trafficActors.push({
          kind: 'vehicle',
          rig,
          edgeIdx,
          t,
          dir,
          speed: 14.5 + (i % 3) * 1.8,
          radius: 3.4,
          x: 0,
          z: 0,
        });
      } else {
        const rig = buildTruckMesh(
          trafficModels[i % trafficModels.length],
          {
            ...DEFAULT_AI_TUNING,
            cabColor: truckColors[i % truckColors.length],
            liveryEnabled: false,
          },
          '#94a3b8',
          false
        );
        scene.add(rig.root);
        trafficActors.push({
          kind: 'truck',
          rig,
          edgeIdx,
          t,
          dir,
          speed: 13 + (i % 4) * 2.1,
          radius: 3.6,
          x: 0,
          z: 0,
        });
      }
    }

    // Hired Company Drivers Map
    const hiredVisuals = new Map<
      string,
      {
        root: THREE.Group;
        truck: TruckMeshRig;
        trailer: THREE.Group;
        label: THREE.Sprite;
        truckModel: TruckModelId;
      }
    >();

    for (const drv of propsRef.current.hiredDrivers) {
      const root = new THREE.Group();
      const drvTuning: TruckTuning = {
        ...DEFAULT_AI_TUNING,
        cabColor: propsRef.current.company.primaryColor,
        liveryEnabled: true,
        lightbar: drv.experience >= 4,
        chromeExhaust: drv.experience >= 3,
      };
      const truck = buildTruckMesh(drv.truckModel, drvTuning, propsRef.current.company.accentColor, false);
      const trailer = buildTrailerMesh('electronics', '#e2e8f0', propsRef.current.company.primaryColor);
      const label = createSignSprite(
        `${propsRef.current.company.name || 'ТК'} · ${drv.name.split(' ')[0]}`,
        `${drv.cargoName.slice(0, 22)}`,
        propsRef.current.company.primaryColor
      );
      label.position.set(0, 5.4, 0);
      label.scale.set(11, 3.1, 1);
      root.add(truck.root, trailer, label);
      scene.add(root);
      hiredVisuals.set(drv.id, {
        root,
        truck,
        trailer,
        label,
        truckModel: drv.truckModel,
      });
    }

    // Remote Multiplayer Players Map
    const remoteVisuals = new Map<
      string,
      {
        root: THREE.Group;
        truck: TruckMeshRig;
        trailer: THREE.Group;
        label: THREE.Sprite;
        targetPos: THREE.Vector3;
        targetYaw: number;
      }
    >();

    sceneObjectsRef.current = {
      scene,
      renderer,
      sunLight: worldEnv.sunLight,
      isSoftwareGl,
      playerTruck,
      playerTrailer: null,
      playerTrailerCargoId: null,
      cockpitHoodMat,
      candidateGroups,
      hiredVisuals,
    };

    // Orbit Drag
    let orbitYaw = 0.65;
    let orbitPitch = 0.25;
    let isDraggingOrbit = false;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.init();
      if (propsRef.current.cameraMode === 'orbit') {
        isDraggingOrbit = true;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingOrbit) return;
      orbitYaw -= (e.clientX - lastPointerX) * 0.006;
      orbitPitch = Math.max(0.05, Math.min(1.1, orbitPitch + (e.clientY - lastPointerY) * 0.005));
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    };
    const onPointerUp = () => {
      isDraggingOrbit = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Keyboard Controls
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      soundEngine.init();
      keys[e.code] = true;
      if (e.code === 'KeyC') callbacksRef.current.onToggleCamera();
      if (e.code === 'KeyL') callbacksRef.current.onToggleHeadlights();
      if (e.code === 'Space') {
        e.preventDefault();
        callbacksRef.current.onToggleHandbrake();
      }
      if (e.code === 'KeyH') controllerRef.current?.triggerHorn();
      if (e.code === 'KeyE') callbacksRef.current.onQuickInteract();
      if (e.code === 'KeyT') controllerRef.current?.coupleTrailerNow();
      if (e.code === 'KeyK') controllerRef.current?.toggleCruiseControl();
      if (e.code === 'KeyZ') {
        const next: TurnSignalMode = timeRef.current.turnSignal === 'left' ? 'off' : 'left';
        controllerRef.current?.setTurnSignal(next);
      }
      if (e.code === 'KeyX') {
        const next: TurnSignalMode = timeRef.current.turnSignal === 'right' ? 'off' : 'right';
        controllerRef.current?.setTurnSignal(next);
      }
      if (e.code === 'KeyB') {
        const next: TurnSignalMode = timeRef.current.turnSignal === 'hazard' ? 'off' : 'hazard';
        controllerRef.current?.setTurnSignal(next);
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') controllerRef.current?.shiftGear(1);
      if (e.code === 'ControlLeft' || e.code === 'ControlRight') controllerRef.current?.shiftGear(-1);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const doCoupleTrailer = () => {
      const p = physicsRef.current;
      if (!p.hasTrailer || p.trailerCoupled) return;
      p.trailerCoupled = true;
      p.trailerYaw = p.yaw;
      p.trailerX = p.x - Math.sin(p.yaw) * 5.2;
      p.trailerZ = p.z - Math.cos(p.yaw) * 5.2;
      p.trailerY = getTerrainHeight(p.trailerX, p.trailerZ);
      const trMesh = sceneObjectsRef.current?.playerTrailer;
      if (trMesh) {
        const gear = trMesh.userData.landingGear as THREE.Group | undefined;
        if (gear) gear.visible = false;
      }
      soundEngine.playCouplingClank();
      triggerHaptic([45, 30, 75], propsRef.current.hapticsEnabled);
      timeRef.current.notification = 'Сцепка выполнена! Воздушная магистраль подключена — вперёд в рейс!';
      timeRef.current.notifTimer = 4.0;
    };

    controllerRef.current = {
      refuelFull: () => {
        physicsRef.current.fuel = physicsRef.current.maxFuel;
      },
      refuelPartial: (liters: number, isPremiumGrade: boolean) => {
        physicsRef.current.fuel = Math.min(
          physicsRef.current.maxFuel,
          physicsRef.current.fuel + Math.max(0, liters)
        );
        if (isPremiumGrade) {
          physicsRef.current.fuelAdditiveTimer = 180;
        }
      },
      repairFull: () => {
        physicsRef.current.damage = 0;
        timeRef.current.breakdown = 'none';
      },
      callRoadsideRepair: () => {
        const cost = 2500;
        const ok = callbacksRef.current.onRoadsideRepair(cost);
        if (ok) {
          physicsRef.current.damage = Math.min(physicsRef.current.damage, 20);
          timeRef.current.breakdown = 'none';
          timeRef.current.notification =
            'Выездная техничка устранила поломку прямо на трассе (-2 500 ₴).';
          timeRef.current.notifTimer = 4.2;
        }
      },
      towToNearestSto: () => {
        const p = physicsRef.current;
        const stos = WORLD_LOCATIONS.filter((l) => l.type === 'sto');
        let bestSto = stos[0];
        let bestDist = Infinity;
        for (const sto of stos) {
          const d = Math.hypot(p.x - sto.x, p.z - sto.z);
          if (d < bestDist) {
            bestDist = d;
            bestSto = sto;
          }
        }
        if (!bestSto) return;
        p.x = bestSto.x;
        p.z = bestSto.z;
        p.y = getTerrainHeight(bestSto.x, bestSto.z);
        p.vx = 0;
        p.vz = 0;
        p.speedMs = 0;
        p.cabPitch = 0;
        p.cabRoll = 0;
        p.damage = Math.min(p.damage, 35);
        timeRef.current.breakdown = 'none';
        if (p.hasTrailer) {
          p.trailerX = p.x - Math.sin(p.yaw) * 6.5;
          p.trailerZ = p.z - Math.cos(p.yaw) * 6.5;
          p.trailerY = getTerrainHeight(p.trailerX, p.trailerZ);
        }
        triggerHaptic([60, 40, 60], propsRef.current.hapticsEnabled);
        timeRef.current.notification = `Эвакуатор доставил тягач на ${bestSto.name}!`;
        timeRef.current.notifTimer = 4.5;
      },
      coupleTrailerNow: () => {
        doCoupleTrailer();
      },
      restAtParking: () => {
        timeRef.current.fatigue = 0;
        timeRef.current.timeOfDay += 4;
        if (timeRef.current.timeOfDay >= 24) {
          timeRef.current.timeOfDay -= 24;
          timeRef.current.dayCount += 1;
        }
        timeRef.current.notification =
          'Вы отдохнули 4 часа в кемпинге на стоянке — бодрость 100%!';
        timeRef.current.notifTimer = 4.5;
      },
      teleportToLocation: (loc: WorldLocation) => {
        const p = physicsRef.current;
        p.x = loc.x;
        p.z = loc.z;
        p.y = getTerrainHeight(loc.x, loc.z);
        p.vx = 0;
        p.vz = 0;
        p.speedMs = 0;
        p.trailerX = p.x - Math.sin(p.yaw) * 6.8;
        p.trailerZ = p.z - Math.cos(p.yaw) * 6.8;
        p.trailerY = getTerrainHeight(p.trailerX, p.trailerZ);
      },
      resetTruckUpright: () => {
        const p = physicsRef.current;
        p.vx = 0;
        p.vz = 0;
        p.speedMs = 0;
        p.cabPitch = 0;
        p.cabRoll = 0;
        timeRef.current.cruiseControlSpeedKmh = null;
      },
      shiftGear: (delta: 1 | -1) => {
        const p = physicsRef.current;
        const maxG = getMaxGearForTuning(propsRef.current.tuning.gearboxLevel);
        p.gear = Math.max(-1, Math.min(maxG, p.gear + delta));
      },
      payPoliceFine: () => {
        if (!policeState.active) return;
        const ok = callbacksRef.current.onPayFine(policeState.fineUah);
        if (ok) {
          policeState.active = false;
          policeState.cooldown = 18;
          chaseCruiser.root.visible = false;
          timeRef.current.notification = `Штраф ${policeState.fineUah.toLocaleString('ru-RU')} ₴ оплачен. Счастливого пути!`;
          timeRef.current.notifTimer = 4.0;
        }
      },
      payBanditRansom: () => {
        if (!banditState.active) return;
        const ok = callbacksRef.current.onBanditPayRansom(banditState.ransomUah);
        if (ok) {
          banditState.active = false;
          banditState.cooldown = 26;
          banditCar.root.visible = false;
          timeRef.current.notification = `Откуп ${banditState.ransomUah.toLocaleString('ru-RU')} ₴ уплачен — братва отстала!`;
          timeRef.current.notifTimer = 4.0;
        }
      },
      applyPoliceDeal: (action) => {
        if (action === 'immunity') {
          timeRef.current.policeImmunitySec = 180;
          policeState.active = false;
          policeState.cooldown = 20;
          chaseCruiser.root.visible = false;
          timeRef.current.notification = 'Связи в ДПС: зелёный коридор на 3 минуты! Посты и радары вас не тронут.';
          timeRef.current.notifTimer = 4.8;
          return true;
        }
        const leader = rivalRacers
          .filter((r) => r.group.visible && r.progress < 0.99)
          .sort((a, b) => b.progress - a.progress)[0];
        if (!leader) return false;
        leader.delayedSec += 18;
        leader.progress = Math.max(0, leader.progress - 0.12);
        timeRef.current.notification = `ДПС прижала ${leader.name} на посту! Соперник задержан на 18 сек.`;
        timeRef.current.notifTimer = 4.8;
        return true;
      },
      applyBanditDeal: (action) => {
        if (action === 'immunity') {
          timeRef.current.banditImmunitySec = 240;
          banditState.active = false;
          banditState.cooldown = 25;
          banditCar.root.visible = false;
          timeRef.current.notification = 'Крыша оформлена: дорожная братва гарантирует неприкосновенность (4 мин)!';
          timeRef.current.notifTimer = 4.8;
          return true;
        }
        const leader = rivalRacers
          .filter((r) => r.group.visible && r.progress < 0.99)
          .sort((a, b) => b.progress - a.progress)[0];
        if (!leader) return false;
        leader.delayedSec += 22;
        leader.progress = Math.max(0, leader.progress - 0.16);
        timeRef.current.notification = `Братки подрезали лидера (${leader.name}) и спустили ему колёса (-16% дистанции)!`;
        timeRef.current.notifTimer = 4.8;
        return true;
      },
      getLiveIntel: () => {
        const patrolZone = DPS_CHECKPOINTS[Math.floor(Math.random() * DPS_CHECKPOINTS.length)];
        const banditZone = BANDIT_ZONES[Math.floor(Math.random() * BANDIT_ZONES.length)];
        return {
          policePos: policeState.active
            ? { x: policeState.x, z: policeState.z }
            : patrolZone
            ? { x: patrolZone.x, z: patrolZone.z }
            : null,
          banditPos: banditState.active
            ? { x: banditState.x, z: banditState.z }
            : banditZone
            ? { x: banditZone.x, z: banditZone.z }
            : null,
        };
      },
      toggleCruiseControl: () => {
        if (timeRef.current.cruiseControlSpeedKmh !== null) {
          timeRef.current.cruiseControlSpeedKmh = null;
        } else {
          const curKmh = Math.round(Math.abs(physicsRef.current.speedMs) * 3.6);
          if (curKmh >= 15) {
            timeRef.current.cruiseControlSpeedKmh = Math.max(30, Math.min(110, curKmh));
          }
        }
      },
      setTurnSignal: (mode: TurnSignalMode) => {
        timeRef.current.turnSignal = mode;
        timeRef.current.signalTimer = 0;
        timeRef.current.signalBlinkOn = mode !== 'off';
        if (mode !== 'off') soundEngine.playTurnSignalTick(true);
      },
      triggerHorn: () => {
        soundEngine.playHorn(1.0);
        if (propsRef.current.onlineConnected) {
          multiplayerClient.sendHorn();
        }
        const p = physicsRef.current;
        for (const drv of propsRef.current.hiredDrivers) {
          const d = Math.hypot(drv.x - p.x, drv.z - p.z);
          if (d < 90) {
            setTimeout(() => soundEngine.playHorn(0.84), 260);
            timeRef.current.notification = `${drv.name}: «Приветствую, шеф! Иду по графику!»`;
            timeRef.current.notifTimer = 4.2;
            break;
          }
        }
      },
      getPhysicsSnapshot: () => ({
        x: physicsRef.current.x,
        z: physicsRef.current.z,
        yaw: physicsRef.current.yaw,
        fuel: physicsRef.current.fuel,
        damage: physicsRef.current.damage,
        fatigue: Math.round(timeRef.current.fatigue),
      }),
    };

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      if (composer) {
        composer.setSize(container.clientWidth, container.clientHeight);
      }
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let hudTimer = 0;
    let driversSyncTimer = 0;
    let netSyncTimer = 0;
    let wiperPhase = 0;
    let beaconPhase = 0;
    let mirrorFrame = 0;

    const localDriversMap = new Map<string, HiredDriver>();

    // Node-to-edge lookup so ambient traffic never teleports across disconnected roads
    const nodeEdges = new Map<string, number[]>();
    ROAD_EDGES.forEach((edge, idx) => {
      const aList = nodeEdges.get(edge.from) ?? [];
      aList.push(idx);
      nodeEdges.set(edge.from, aList);
      const bList = nodeEdges.get(edge.to) ?? [];
      bList.push(idx);
      nodeEdges.set(edge.to, bList);
    });

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const pr = propsRef.current;
      const phys = physicsRef.current;

      const kThrottle = keys['KeyW'] || keys['ArrowUp'] ? 1 : 0;
      const kBrake = keys['KeyS'] || keys['ArrowDown'] ? 1 : 0;
      const kLeft = keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0;
      const kRight = keys['KeyD'] || keys['ArrowRight'] ? 1 : 0;

      const tIn = touchInputsRef.current;
      const gSteer = gyroSteerRef.current;
      const drowsySway =
        timeRef.current.fatigue >= 85 && Math.abs(phys.speedMs) > 6
          ? Math.sin(clock.elapsedTime * 2.1) * 0.16
          : 0;

      let rawThrottle = pr.paused ? 0 : Math.max(kThrottle, tIn.throttle);
      const rawBrake = pr.paused ? 0 : Math.max(kBrake, tIn.brake);

      if (rawBrake > 0.15 || pr.handbrakeOn || pr.paused) {
        timeRef.current.cruiseControlSpeedKmh = null;
      } else if (timeRef.current.cruiseControlSpeedKmh !== null && rawThrottle < 0.05) {
        const curKmh = phys.speedMs * 3.6;
        const diff = timeRef.current.cruiseControlSpeedKmh - curKmh;
        if (diff > 0.5) rawThrottle = Math.min(0.85, diff * 0.08);
      }

      const inputs: TruckInputs = {
        throttle: rawThrottle,
        brake: rawBrake,
        steer: pr.paused
          ? 0
          : Math.max(-1, Math.min(1, kLeft - kRight + tIn.steer + gSteer + drowsySway)),
        handbrake: pr.handbrakeOn,
      };

      const isNightNow = timeRef.current.timeOfDay >= 19 || timeRef.current.timeOfDay <= 6.5;

      if (!pr.paused) {
        const cargoWeight = pr.activeCargo ? pr.activeCargo.weightTons : 0;
        const stepRes = stepTruckPhysics(
          phys,
          inputs,
          pr.ownedTruckModel,
          pr.tuning,
          cargoWeight,
          dt,
          pr.weather,
          pr.transmissionMode,
          timeRef.current.breakdown,
          pr.steerSensitivity
        );

        if (stepRes.collisionIntensity > 0.22) {
          triggerHaptic(75, pr.hapticsEnabled);
          if (pr.activeCargo?.cargoType === 'food') {
            timeRef.current.reeferTempC = Math.min(4, timeRef.current.reeferTempC + 2.2);
          }
        }

        // Offroad vibration bump feedback
        if (timeRef.current.offroadBumpTimer > 0) timeRef.current.offroadBumpTimer -= dt;
        if (phys.isOffroad && Math.abs(phys.speedMs) > 9 && timeRef.current.offroadBumpTimer <= 0) {
          timeRef.current.offroadBumpTimer = 1.6;
          triggerHaptic(24, pr.hapticsEnabled);
        }

        // Immunity timers
        if (timeRef.current.policeImmunitySec > 0) {
          timeRef.current.policeImmunitySec = Math.max(0, timeRef.current.policeImmunitySec - dt);
        }
        if (timeRef.current.banditImmunitySec > 0) {
          timeRef.current.banditImmunitySec = Math.max(0, timeRef.current.banditImmunitySec - dt);
        }

        // Reefer refrigeration temperature simulation
        if (pr.activeCargo?.cargoType === 'food') {
          const drift = phys.damage > 45 ? 0.55 : -0.18;
          timeRef.current.reeferTempC = Math.max(-18.5, Math.min(6, timeRef.current.reeferTempC + drift * dt));
          if (timeRef.current.reeferTempC > -4 && !timeRef.current.reeferWarned) {
            timeRef.current.reeferWarned = true;
            timeRef.current.notification = 'Внимание: рефрижератор греется! Почините тягач или торопитесь к разгрузке.';
            timeRef.current.notifTimer = 4.5;
          }
        }

        // Trigger mechanical breakdown when heavily worn
        if (
          timeRef.current.breakdown === 'none' &&
          phys.damage >= 68 &&
          Math.abs(phys.speedMs) > 5 &&
          Math.random() < 0.08 * dt
        ) {
          timeRef.current.breakdown = Math.random() < 0.5 ? 'tire' : 'overheat';
          timeRef.current.cruiseControlSpeedKmh = null;
          if (timeRef.current.breakdown === 'tire') {
            soundEngine.playTirePop();
            triggerHaptic([80, 40, 100], pr.hapticsEnabled);
          }
          timeRef.current.notification =
            timeRef.current.breakdown === 'tire'
              ? 'ПРОБИТО КОЛЕСО! Тягач тянет в сторону — вызовите техпомощь или эвакуатор.'
              : 'ПЕРЕГРЕВ ДВИГАТЕЛЯ! Мощность снижена — вызовите техпомощь или эвакуатор.';
          timeRef.current.notifTimer = 5.0;
        }

        timeRef.current.timeOfDay += dt / 35;
        if (timeRef.current.timeOfDay >= 24) {
          timeRef.current.timeOfDay -= 24;
          timeRef.current.dayCount += 1;
        }

        // Driver Fatigue progression while driving
        if (Math.abs(phys.speedMs) > 1.5) {
          timeRef.current.fatigue = Math.min(
            100,
            timeRef.current.fatigue + (isNightNow ? 0.85 : 0.48) * dt
          );
        }
        if (timeRef.current.fatigueWarnTimer > 0) timeRef.current.fatigueWarnTimer -= dt;
        if (timeRef.current.fatigue >= 80 && timeRef.current.fatigueWarnTimer <= 0) {
          timeRef.current.fatigueWarnTimer = 28;
          timeRef.current.notification =
            'Водитель устал! Заезжайте на любую стоянку для ночёвки и отдыха.';
          timeRef.current.notifTimer = 4.5;
        }
      }

      // Storm Lightning & Thunder
      if (pr.weather === 'rain' && !pr.paused) {
        timeRef.current.thunderTimer -= dt;
        if (timeRef.current.thunderTimer <= 0) {
          timeRef.current.thunderTimer = 14 + Math.random() * 18;
          timeRef.current.lightningFlash = 1.0;
          soundEngine.playThunder();
        }
      }
      if (timeRef.current.lightningFlash > 0) {
        timeRef.current.lightningFlash = Math.max(0, timeRef.current.lightningFlash - dt * 2.6);
      }

      worldEnv.setAtmosphere(
        timeRef.current.timeOfDay,
        pr.weather,
        clock.elapsedTime,
        timeRef.current.lightningFlash
      );

      worldEnv.sunLight.position.set(phys.x + 110, phys.y + 170, phys.z + 85);
      worldEnv.sunLight.target.position.set(phys.x, phys.y, phys.z);
      worldEnv.sunLight.target.updateMatrixWorld();

      playerTruck.root.position.set(phys.x, phys.y, phys.z);
      playerTruck.root.rotation.order = 'YXZ';
      playerTruck.root.rotation.y = phys.yaw;
      playerTruck.root.rotation.x = -phys.terrainPitch;
      playerTruck.root.rotation.z = phys.terrainRoll;

      playerTruck.cabGroup.rotation.x = phys.cabPitch;
      playerTruck.cabGroup.rotation.z = phys.cabRoll;

      for (const fw of playerTruck.frontWheels) fw.rotation.y = phys.steerAngle;
      for (const wm of playerTruck.allWheelSpinMeshes) wm.rotation.x = phys.wheelSpin;

      const hlIntensity = pr.headlightsOn ? (pr.tuning.lightbar ? 95 : 70) : 0;
      if (playerTruck.headlightLeft) playerTruck.headlightLeft.intensity = hlIntensity;
      if (playerTruck.headlightRight) playerTruck.headlightRight.intensity = hlIntensity;
      const isNight = timeRef.current.timeOfDay >= 19 || timeRef.current.timeOfDay <= 6.5;
      for (const beam of playerTruck.headlightBeams) {
        beam.visible = pr.headlightsOn && isNight;
      }
      playerTruck.headlightLensMat.emissiveIntensity = pr.headlightsOn ? 1.5 : 0.08;
      playerTruck.lightbarLensMat.emissiveIntensity = pr.headlightsOn && pr.tuning.lightbar ? 1.6 : 0.05;
      playerTruck.brakeLightMat.emissiveIntensity = inputs.brake > 0.1 || pr.handbrakeOn ? 1.6 : 0.3;

      // Turn Signals Relay & 3D Lamps
      if (timeRef.current.turnSignal !== 'off') {
        timeRef.current.signalTimer += dt;
        if (timeRef.current.signalTimer >= 0.42) {
          timeRef.current.signalTimer = 0;
          timeRef.current.signalBlinkOn = !timeRef.current.signalBlinkOn;
          soundEngine.playTurnSignalTick(timeRef.current.signalBlinkOn);
        }
      } else {
        timeRef.current.signalBlinkOn = false;
      }
      const sigOn = timeRef.current.signalBlinkOn;
      playerTruck.turnLeftMat.emissiveIntensity =
        sigOn && (timeRef.current.turnSignal === 'left' || timeRef.current.turnSignal === 'hazard')
          ? 2.2
          : 0.12;
      playerTruck.turnRightMat.emissiveIntensity =
        sigOn && (timeRef.current.turnSignal === 'right' || timeRef.current.turnSignal === 'hazard')
          ? 2.2
          : 0.12;

      const trailerMesh = sceneObjectsRef.current?.playerTrailer;
      if (trailerMesh && phys.hasTrailer) {
        trailerMesh.position.set(phys.trailerX, phys.trailerY, phys.trailerZ);
        trailerMesh.rotation.order = 'YXZ';
        trailerMesh.rotation.y = phys.trailerYaw;
        trailerMesh.rotation.x = phys.trailerCoupled ? -phys.terrainPitch * 0.65 : 0;
        const gear = trailerMesh.userData.landingGear as THREE.Group | undefined;
        if (gear) gear.visible = !phys.trailerCoupled;
      }

      soundEngine.updateEngine(phys.rpm, inputs.throttle, phys.speedMs, inputs.brake > 0.1);

      // Camera Update
      const isCockpit = pr.cameraMode === 'cockpit';
      const activeSpec = TRUCK_CATALOG[pr.ownedTruckModel];
      const isPlayerCar = activeSpec.vehicleClass === 'car';
      playerTruck.cabExteriorGroup.visible = !isCockpit;
      cockpitAnchor.visible = isCockpit;
      cockpitAnchor.position.set(0, isPlayerCar ? 1.24 : 2.3, isPlayerCar ? 0.45 : 1.48);

      if (isCockpit) {
        cockpitRig.hoodMesh.visible = activeSpec.cabStyle === 'longnose' || isPlayerCar;
        cockpitRig.steeringWheel.rotation.z = -phys.steerAngle * 3.4;
        cockpitRig.rainOverlay.visible = pr.weather === 'rain' && !pr.wipersOn;

        // Night Emissive Gauge Backlighting
        cockpitRig.gaugeMat.emissiveIntensity = isNight || pr.headlightsOn ? 1.45 : 0.25;
        cockpitRig.needleMat.color.setHex(isNight || pr.headlightsOn ? 0xfb923c : 0xea580c);

        const speedKmh = Math.abs(phys.speedMs) * 3.6;
        cockpitRig.speedNeedle.rotation.z = 2.1 - Math.min(1, speedKmh / (isPlayerCar ? 240 : 180)) * 4.2;
        cockpitRig.rpmNeedle.rotation.z =
          2.1 - Math.min(1, phys.rpm / Math.max(2600, phys.maxRpm)) * 4.2;

        if (pr.wipersOn) {
          wiperPhase += dt * 4.5;
          const sweep = Math.sin(wiperPhase) * 0.55 - 0.15;
          cockpitRig.wiperLeft.rotation.z = sweep;
          cockpitRig.wiperRight.rotation.z = sweep;
        } else {
          cockpitRig.wiperLeft.rotation.z = 0.45;
          cockpitRig.wiperRight.rotation.z = 0.45;
        }

        _camPos.set(-0.52, 0.02, -0.22);
        cockpitAnchor.localToWorld(_camPos);
        _camLook.set(-0.46, -0.02, 22);
        cockpitAnchor.localToWorld(_camLook);
        camera.position.copy(_camPos);
        camera.lookAt(_camLook);
        camera.fov = 66;
        camera.updateProjectionMatrix();

        // Update Real Rear-View Mirrors every 2nd frame when enabled
        const mirrorsActive = !isSoftwareGl && pr.graphicsQuality !== 'low';
        if (mirrorsActive) {
          if (mirrorMatL.map !== mirrorRtL.texture) {
            mirrorMatL.map = mirrorRtL.texture;
            mirrorMatL.color.setHex(0xffffff);
            mirrorMatL.needsUpdate = true;
          }
          if (mirrorMatR.map !== mirrorRtR.texture) {
            mirrorMatR.map = mirrorRtR.texture;
            mirrorMatR.color.setHex(0xffffff);
            mirrorMatR.needsUpdate = true;
          }
          mirrorFrame++;
          if (mirrorFrame % 2 === 0 && !pr.paused) {
            cockpitAnchor.visible = false;
            _mirrorPosL.set(-1.38, isPlayerCar ? 1.1 : 2.15, 0.85);
            playerTruck.root.localToWorld(_mirrorPosL);
            _mirrorLookL.set(-1.85, isPlayerCar ? 0.95 : 1.85, -24);
            playerTruck.root.localToWorld(_mirrorLookL);
            mirrorCamL.position.copy(_mirrorPosL);
            mirrorCamL.lookAt(_mirrorLookL);

            _mirrorPosR.set(1.38, isPlayerCar ? 1.1 : 2.15, 0.85);
            playerTruck.root.localToWorld(_mirrorPosR);
            _mirrorLookR.set(1.85, isPlayerCar ? 0.95 : 1.85, -24);
            playerTruck.root.localToWorld(_mirrorLookR);
            mirrorCamR.position.copy(_mirrorPosR);
            mirrorCamR.lookAt(_mirrorLookR);

            renderer.setRenderTarget(mirrorRtL);
            renderer.render(scene, mirrorCamL);
            renderer.setRenderTarget(mirrorRtR);
            renderer.render(scene, mirrorCamR);
            renderer.setRenderTarget(null);
            cockpitAnchor.visible = true;
          }
        } else if (mirrorMatL.map !== null) {
          mirrorMatL.map = null;
          mirrorMatL.color.setHex(0x64748b);
          mirrorMatL.needsUpdate = true;
          mirrorMatR.map = null;
          mirrorMatR.color.setHex(0x64748b);
          mirrorMatR.needsUpdate = true;
        }
      } else if (pr.cameraMode === 'chase') {
        const speedKmh = Math.abs(phys.speedMs) * 3.6;
        const chaseDist = phys.hasTrailer ? 14.5 : 11.5;
        const targetCamX = phys.x - Math.sin(phys.yaw) * chaseDist;
        const targetCamZ = phys.z - Math.cos(phys.yaw) * chaseDist;
        const targetCamY = Math.max(phys.y + 4.8, getTerrainHeight(targetCamX, targetCamZ) + 3.2);

        _camPos.set(targetCamX, targetCamY, targetCamZ);
        camera.position.lerp(_camPos, 1 - Math.exp(-7.5 * dt));

        _camLook.set(
          phys.x + Math.sin(phys.yaw) * 8,
          phys.y + 2.1,
          phys.z + Math.cos(phys.yaw) * 8
        );
        camera.lookAt(_camLook);

        const targetFov = 58 + Math.min(15, speedKmh * 0.1);
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 4);
        camera.updateProjectionMatrix();
      } else {
        const dist = phys.hasTrailer ? 17 : 12.5;
        _orbitVec.set(
          Math.sin(orbitYaw) * Math.cos(orbitPitch) * dist,
          Math.sin(orbitPitch) * dist + 1.8,
          Math.cos(orbitYaw) * Math.cos(orbitPitch) * dist
        );
        camera.position.set(phys.x + _orbitVec.x, phys.y + _orbitVec.y, phys.z + _orbitVec.z);
        camera.lookAt(phys.x, phys.y + 1.6, phys.z);
        camera.fov = 56;
        camera.updateProjectionMatrix();
      }

      worldEnv.updateRain(camera.position.x, camera.position.y, camera.position.z, dt, pr.weather);

      // DPS Radar & Police Chase Logic
      beaconPhase += dt * 8;
      const flashA = Math.sin(beaconPhase) > 0;
      for (const c of worldEnv.dpsCruisers) {
        c.redBeaconMat.emissiveIntensity = flashA ? 1.8 : 0.15;
        c.blueBeaconMat.emissiveIntensity = !flashA ? 1.8 : 0.15;
      }

      const speedKmh = Math.abs(phys.speedMs) * 3.6;
      if (policeState.cooldown > 0) policeState.cooldown -= dt;

      if (
        !pr.paused &&
        !policeState.active &&
        policeState.cooldown <= 0 &&
        timeRef.current.policeImmunitySec <= 0
      ) {
        for (const post of DPS_CHECKPOINTS) {
          const d = Math.hypot(phys.x - post.x, phys.z - post.z);
          if (d < 36 && speedKmh > post.speedLimitKmh + 6) {
            if (pr.radarDetectorOwned) {
              policeState.cooldown = 12;
              timeRef.current.notification = `Антирадар: подавлен радар ${post.name}!`;
              timeRef.current.notifTimer = 3.5;
            } else {
              policeState.active = true;
              policeState.x = post.x - Math.sin(phys.yaw) * 28;
              policeState.z = post.z - Math.cos(phys.yaw) * 28;
              policeState.yaw = phys.yaw;
              policeState.fineUah = 1500 + Math.round((speedKmh - post.speedLimitKmh) * 35);
              policeState.escapeTimer = 0;
              chaseCruiser.root.visible = true;
              soundEngine.playSirenPulse();
              triggerHaptic([60, 40, 60], pr.hapticsEnabled);
              timeRef.current.notification = `${post.name}: Превышение скорости! Погоня ДПС!`;
              timeRef.current.notifTimer = 4.5;
            }
            break;
          }
        }
      }

      // Competitor Collusion against player (bribe DPS or hire bandits during active cargo race)
      if (!pr.paused && pr.activeCargo && !policeState.active && !banditState.active) {
        timeRef.current.collusionTimer -= dt;
        if (timeRef.current.collusionTimer <= 0) {
          timeRef.current.collusionTimer = 38 + Math.random() * 18;
          const rollPolice = Math.random() < 0.5;
          if (rollPolice && timeRef.current.policeImmunitySec <= 0 && policeState.cooldown <= 0) {
            policeState.active = true;
            policeState.x = phys.x - Math.sin(phys.yaw) * 36;
            policeState.z = phys.z - Math.cos(phys.yaw) * 36;
            policeState.yaw = phys.yaw;
            policeState.fineUah = 2200;
            policeState.escapeTimer = 0;
            chaseCruiser.root.visible = true;
            soundEngine.playSirenPulse();
            triggerHaptic([60, 40, 60], pr.hapticsEnabled);
            timeRef.current.notification =
              'Подстава конкурентов! Они натравили на вас ДПС — оторвитесь или договоритесь в «Звʼязках»!';
            timeRef.current.notifTimer = 5.2;
          } else if (timeRef.current.banditImmunitySec <= 0 && banditState.cooldown <= 0) {
            banditState.active = true;
            banditState.x = phys.x - Math.sin(phys.yaw) * 38;
            banditState.z = phys.z - Math.cos(phys.yaw) * 38;
            banditState.yaw = phys.yaw;
            banditState.ransomUah = 4500;
            banditState.escapeTimer = 0;
            banditState.swervePhase = 0;
            banditState.cutOffCooldown = 2.0;
            banditState.punctureCooldown = 5.0;
            banditCar.root.visible = true;
            soundEngine.playHorn(0.75);
            triggerHaptic([75, 40, 75], pr.hapticsEnabled);
            timeRef.current.notification =
              'Конкуренты наняли братву! Чёрное купе на хвосте — жмите газ или откупитесь!';
            timeRef.current.notifTimer = 5.2;
          }
        }
      }

      if (policeState.active && !pr.paused) {
        const dx = phys.x - policeState.x;
        const dz = phys.z - policeState.z;
        const dist = Math.hypot(dx, dz) || 1;
        policeState.yaw = Math.atan2(dx, dz);

        const chaseSpeed = dist > 30 ? 37 : 29;
        policeState.x += (dx / dist) * chaseSpeed * dt;
        policeState.z += (dz / dist) * chaseSpeed * dt;
        const cy = getTerrainHeight(policeState.x, policeState.z);

        chaseCruiser.root.position.set(policeState.x, cy, policeState.z);
        chaseCruiser.root.rotation.y = policeState.yaw;
        chaseCruiser.redBeaconMat.emissiveIntensity = flashA ? 2.2 : 0.1;
        chaseCruiser.blueBeaconMat.emissiveIntensity = !flashA ? 2.2 : 0.1;
        for (const w of chaseCruiser.wheels) w.rotation.x += chaseSpeed * dt * 2;

        policeState.sirenTimer += dt;
        if (policeState.sirenTimer > 1.4) {
          policeState.sirenTimer = 0;
          if (dist < 130) soundEngine.playSirenPulse();
        }

        if (dist > 175) {
          policeState.escapeTimer += dt;
          if (policeState.escapeTimer >= 8) {
            policeState.active = false;
            policeState.cooldown = 16;
            chaseCruiser.root.visible = false;
            timeRef.current.notification = 'Вы оторвались от патруля ДПС!';
            timeRef.current.notifTimer = 4.0;
          }
        } else {
          policeState.escapeTimer = Math.max(0, policeState.escapeTimer - dt * 0.5);
        }
      }

      // Highway Bandits Aggressive Chase, Cut-Off (Подрезание) & Tire Puncture
      if (banditState.cooldown > 0) banditState.cooldown -= dt;
      if (
        !pr.paused &&
        !banditState.active &&
        !policeState.active &&
        banditState.cooldown <= 0 &&
        timeRef.current.banditImmunitySec <= 0
      ) {
        for (const bz of BANDIT_ZONES) {
          const d = Math.hypot(phys.x - bz.x, phys.z - bz.z);
          if (d < 48 && (pr.activeCargo || isNightNow)) {
            const ambushRoll = pr.activeCargo?.isShadow ? 0.96 : 0.45;
            banditState.cooldown = 30;
            if (Math.random() < ambushRoll) {
              banditState.active = true;
              banditState.x = bz.x - Math.sin(phys.yaw) * 32;
              banditState.z = bz.z - Math.cos(phys.yaw) * 32;
              banditState.yaw = phys.yaw;
              banditState.ransomUah = pr.activeCargo?.isShadow ? 5800 : 4200;
              banditState.escapeTimer = 0;
              banditState.swervePhase = 0;
              banditState.cutOffCooldown = 2.0;
              banditState.punctureCooldown = 5.0;
              banditCar.root.visible = true;
              soundEngine.playHorn(0.75);
              triggerHaptic([70, 35, 70], pr.hapticsEnabled);
              timeRef.current.notification = `${bz.name}: Бандиты гонятся и пытаются подрезать! Жмите газ или откупитесь!`;
              timeRef.current.notifTimer = 4.8;
            }
            break;
          }
        }
      }

      if (banditState.active && !pr.paused) {
        banditState.swervePhase += dt * 1.9;
        if (banditState.cutOffCooldown > 0) banditState.cutOffCooldown -= dt;
        if (banditState.punctureCooldown > 0) banditState.punctureCooldown -= dt;

        // Aim 10m ahead of player + lateral swerve to overtake and cut in front!
        const leadDist = 10.5;
        const latSwerve = Math.sin(banditState.swervePhase) * 3.8;
        const targetX = phys.x + Math.sin(phys.yaw) * leadDist + Math.cos(phys.yaw) * latSwerve;
        const targetZ = phys.z + Math.cos(phys.yaw) * leadDist - Math.sin(phys.yaw) * latSwerve;

        const tdx = targetX - banditState.x;
        const tdz = targetZ - banditState.z;
        const tDist = Math.hypot(tdx, tdz) || 1;
        const distToPlayer = Math.hypot(phys.x - banditState.x, phys.z - banditState.z);
        banditState.yaw = Math.atan2(tdx, tdz);

        const chaseSpeed =
          distToPlayer > 22 ? Math.max(43, Math.abs(phys.speedMs) + 12) : Math.max(28, Math.abs(phys.speedMs) + 5.5);
        banditState.x += (tdx / tDist) * chaseSpeed * dt;
        banditState.z += (tdz / tDist) * chaseSpeed * dt;
        const by = getTerrainHeight(banditState.x, banditState.z);

        banditCar.root.position.set(banditState.x, by, banditState.z);
        banditCar.root.rotation.y = banditState.yaw;
        banditCar.strobeMat.emissiveIntensity = flashA ? 2.4 : 0.25;
        for (const w of banditCar.wheels) w.rotation.x += chaseSpeed * dt * 2.2;

        // Cut-off / brake-check & lateral ram when right alongside or in front
        if (distToPlayer < 9.8 && phys.speedMs > 6) {
          phys.speedMs *= 1 - 0.55 * dt;
          phys.vx *= 1 - 0.55 * dt;
          phys.vz *= 1 - 0.55 * dt;

          if (banditState.cutOffCooldown <= 0) {
            banditState.cutOffCooldown = 2.8;
            const ramResist = pr.ownedTruckModel === 'car_gelandewagen' ? 0.35 : 1.0;
            phys.speedMs *= 1 - 0.22 * ramResist;
            phys.vx *= 1 - 0.22 * ramResist;
            phys.vz *= 1 - 0.22 * ramResist;
            phys.yaw += (Math.random() - 0.5) * 0.09 * ramResist;
            phys.damage = Math.min(100, phys.damage + Math.round(3 * ramResist));
            soundEngine.playCollisionCrash(0.45);
            triggerHaptic(60, pr.hapticsEnabled);
          }

          if (banditState.punctureCooldown <= 0 && timeRef.current.breakdown === 'none') {
            banditState.punctureCooldown = 7.5;
            const punctureProb =
              pr.ownedTruckModel === 'car_gelandewagen' || pr.tuning.tiresLevel === 3 ? 0.22 : 0.52;
            if (Math.random() < punctureProb) {
              timeRef.current.breakdown = 'tire';
              phys.damage = Math.min(100, phys.damage + 8);
              soundEngine.playTirePop();
              triggerHaptic([90, 40, 110], pr.hapticsEnabled);
              timeRef.current.notification =
                'БАНДИТЫ ПРОБИЛИ КОЛЕСО! Авто тянет в сторону — вызовите техпомощь или эвакуатор!';
              timeRef.current.notifTimer = 5.2;
            }
          }
        }

        banditState.hornTimer += dt;
        if (banditState.hornTimer > 2.2) {
          banditState.hornTimer = 0;
          if (distToPlayer < 95) soundEngine.playHorn(0.72);
        }

        if (distToPlayer > 170) {
          banditState.escapeTimer += dt;
          if (banditState.escapeTimer >= 7) {
            banditState.active = false;
            banditState.cooldown = 28;
            banditCar.root.visible = false;
            timeRef.current.notification = 'Вы оторвались от дорожной братвы!';
            timeRef.current.notifTimer = 4.0;
          }
        } else {
          banditState.escapeTimer = Math.max(0, banditState.escapeTimer - dt * 0.45);
        }
      }

      // Weigh Stations (Посты весового контроля — БЕЗ ПРЕМИЙ, только штраф за перегруз!)
      if (timeRef.current.weighCooldown > 0) timeRef.current.weighCooldown -= dt;
      if (!pr.paused && timeRef.current.weighCooldown <= 0) {
        for (const ws of WEIGH_STATIONS) {
          const d = Math.hypot(phys.x - ws.x, phys.z - ws.z);
          if (d < 10.5) {
            timeRef.current.weighCooldown = 14;
            if (!pr.activeCargo || isPlayerCar) {
              timeRef.current.notification = `${ws.name}: Перегруза нет — весовой контроль пройден.`;
              timeRef.current.notifTimer = 3.5;
            } else if (pr.activeCargo.weightTons > ws.maxAllowedTons && speedKmh > 48) {
              callbacksRef.current.onWeighResult(
                -1400,
                `${ws.name}: Перегруз ${pr.activeCargo.weightTons}т при лимите ${ws.maxAllowedTons}т! Штраф 1 400 ₴`
              );
            } else {
              callbacksRef.current.onWeighResult(
                0,
                `${ws.name}: Вес в норме (${pr.activeCargo.weightTons}т). Счастливого пути!`
              );
            }
            break;
          }
        }
      }

      // Ambient Traffic (Sedans, Buses, Freight Trucks) + Graph-Connected Routing + Crash Audio
      if (timeRef.current.trafficHitCooldown > 0) timeRef.current.trafficHitCooldown -= dt;

      for (const tr of trafficActors) {
        if (!pr.paused) {
          const edge = ROAD_EDGES[tr.edgeIdx];
          const a = ROAD_NODES[edge.from];
          const b = ROAD_NODES[edge.to];
          const edgeLen = Math.hypot(b.x - a.x, b.z - a.z) || 1;
          tr.t += (tr.speed / edgeLen) * tr.dir * dt;
          if (tr.t >= 1 || tr.t <= 0) {
            const arrivalNodeId = tr.t >= 1 ? edge.to : edge.from;
            const candidates = (nodeEdges.get(arrivalNodeId) ?? []).filter((idx) => idx !== tr.edgeIdx);
            const nextEdgeIdx =
              candidates.length > 0
                ? candidates[Math.floor(Math.random() * candidates.length)]
                : tr.edgeIdx;
            const nextEdge = ROAD_EDGES[nextEdgeIdx];
            tr.edgeIdx = nextEdgeIdx;
            if (nextEdge.from === arrivalNodeId) {
              tr.dir = 1;
              tr.t = 0.02;
            } else {
              tr.dir = -1;
              tr.t = 0.98;
            }
          }
        }
        const edge = ROAD_EDGES[tr.edgeIdx];
        const a = ROAD_NODES[edge.from];
        const b = ROAD_NODES[edge.to];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz) || 1;
        const rightX = -dz / len;
        const rightZ = dx / len;
        const laneOffset = tr.dir * 3.4;

        tr.x = a.x + dx * tr.t + rightX * laneOffset;
        tr.z = a.z + dz * tr.t + rightZ * laneOffset;
        const ty = getTerrainHeight(tr.x, tr.z);
        const yaw = Math.atan2(dx * tr.dir, dz * tr.dir);

        tr.rig.root.position.set(tr.x, ty, tr.z);
        tr.rig.root.rotation.y = yaw;

        if (tr.kind === 'truck') {
          tr.rig.headlightLensMat.emissiveIntensity = isNight ? 1.5 : 0.2;
          for (const wm of tr.rig.allWheelSpinMeshes) wm.rotation.x += tr.speed * dt * 1.4;
        } else {
          tr.rig.headlightMat.emissiveIntensity = isNight ? 1.5 : 0.25;
          for (const wm of tr.rig.wheels) wm.rotation.x += tr.speed * dt * 2.1;
        }

        // Player-to-traffic collision check
        if (!pr.paused && timeRef.current.trafficHitCooldown <= 0) {
          const cdx = phys.x - tr.x;
          const cdz = phys.z - tr.z;
          const dist = Math.hypot(cdx, cdz);
          if (dist < tr.radius + 1.8 && dist > 0.01) {
            timeRef.current.trafficHitCooldown = 1.4;
            timeRef.current.cruiseControlSpeedKmh = null;
            phys.vx *= 0.45;
            phys.vz *= 0.45;
            phys.speedMs *= 0.45;
            phys.x += (cdx / dist) * 1.2;
            phys.z += (cdz / dist) * 1.2;
            phys.damage = Math.min(100, phys.damage + 2.5);
            soundEngine.playCollisionCrash(Math.min(1, Math.max(0.25, speedKmh / 85)));
            triggerHaptic(85, pr.hapticsEnabled);
            timeRef.current.notification = 'ДТП на трассе! Осторожнее с попутным транспортом (+2% износа).';
            timeRef.current.notifTimer = 3.2;
          }
        }
      }

      // Hired Company Drivers (silent deliveries — no CB toast or speech spam!)
      let incomeDelta = 0;
      let deliveriesDelta = 0;

      for (const drv of pr.hiredDrivers) {
        let local = localDriversMap.get(drv.id);
        if (!local) {
          local = { ...drv };
          localDriversMap.set(drv.id, local);
        } else {
          local.assignedDestCityId = drv.assignedDestCityId;
        }

        if (!pr.paused && local.routeNodes.length >= 2) {
          const fromNode = ROAD_NODES[local.routeNodes[local.routeSegmentIndex]];
          const toNode = ROAD_NODES[local.routeNodes[local.routeSegmentIndex + 1]];
          if (fromNode && toNode) {
            const dx = toNode.x - fromNode.x;
            const dz = toNode.z - fromNode.z;
            const segLen = Math.hypot(dx, dz) || 1;
            const drvSpeedMs = 14 + local.experience * 2.4;
            local.speedKmh = Math.round(drvSpeedMs * 3.6);
            local.segmentProgress += (drvSpeedMs / segLen) * dt;

            if (local.segmentProgress >= 1) {
              local.segmentProgress = 0;
              local.routeSegmentIndex += 1;

              if (local.routeSegmentIndex >= local.routeNodes.length - 1) {
                const depotBoost = pr.company.ownedBases.includes(local.toCityId) ? 1.25 : 1.0;
                const gross = (6800 + local.experience * 2200) * depotBoost;
                const netProfit = Math.round(gross * (1 - local.salaryPercent / 100));
                local.earningsTotal += netProfit;
                local.tripsCompleted += 1;
                incomeDelta += netProfit;
                deliveriesDelta += 1;

                const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');
                const startNode = local.routeNodes[local.routeNodes.length - 1];
                let targetCityObj = cities.find((c) => c.id === local!.assignedDestCityId);
                if (!targetCityObj || targetCityObj.roadNodeId === startNode) {
                  const others = cities.filter((c) => c.roadNodeId !== startNode);
                  targetCityObj = others[Math.floor(Math.random() * others.length)];
                }

                local.fromCityId = local.toCityId;
                local.toCityId = targetCityObj.id;
                local.routeNodes = findRoadPath(startNode, targetCityObj.roadNodeId);
                local.routeSegmentIndex = 0;
              }
            }

            const curA = ROAD_NODES[local.routeNodes[local.routeSegmentIndex]];
            const curB = ROAD_NODES[local.routeNodes[local.routeSegmentIndex + 1]];
            if (curA && curB) {
              const sdx = curB.x - curA.x;
              const sdz = curB.z - curA.z;
              const slen = Math.hypot(sdx, sdz) || 1;
              const rx = -sdz / slen;
              const rz = sdx / slen;

              local.x = curA.x + sdx * local.segmentProgress + rx * 3.2;
              local.z = curA.z + sdz * local.segmentProgress + rz * 3.2;
              local.y = getTerrainHeight(local.x, local.z);
              local.yaw = Math.atan2(sdx, sdz);
            }
          }
        }

        const vis = hiredVisuals.get(drv.id);
        if (vis) {
          vis.root.position.set(local.x, local.y, local.z);
          vis.truck.root.rotation.y = local.yaw;
          const tDist = 6.8;
          vis.trailer.position.set(-Math.sin(local.yaw) * tDist, 0, -Math.cos(local.yaw) * tDist);
          vis.trailer.rotation.y = local.yaw;
          vis.truck.headlightLensMat.emissiveIntensity = isNight ? 1.5 : 0.25;
          for (const wm of vis.truck.allWheelSpinMeshes) {
            wm.rotation.x += (local.speedKmh / 3.6) * dt * 1.4;
          }
        }
      }

      driversSyncTimer += dt;
      if (incomeDelta > 0 || driversSyncTimer > 0.45) {
        driversSyncTimer = 0;
        if (pr.hiredDrivers.length > 0 || incomeDelta > 0) {
          const updatedList = pr.hiredDrivers.map((d) => localDriversMap.get(d.id) ?? d);
          callbacksRef.current.onDriversTick(updatedList, incomeDelta, deliveriesDelta, null);
        }
      }

      // Remote Online Players Sync & Smooth Interpolation
      const remotes = multiplayerClient.getRemotePlayers();
      const activeRemoteIds = new Set(remotes.map((r) => r.id));

      for (const [rid, rvis] of remoteVisuals.entries()) {
        if (!activeRemoteIds.has(rid)) {
          scene.remove(rvis.root);
          remoteVisuals.delete(rid);
        }
      }

      for (const rp of remotes) {
        let rvis = remoteVisuals.get(rp.id);
        if (!rvis) {
          const root = new THREE.Group();
          const rpModel = (TRUCK_CATALOG[rp.truckModel as TruckModelId]
            ? rp.truckModel
            : 'zil_5423') as TruckModelId;
          const truck = buildTruckMesh(
            rpModel,
            { ...DEFAULT_AI_TUNING, cabColor: rp.cabColor, liveryEnabled: true, lightbar: true },
            rp.companyColor,
            false
          );
          const trailer = buildTrailerMesh('electronics', '#cbd5e1', rp.companyColor);
          const label = createSignSprite(
            `${rp.playerName} [СЕТЬ]`,
            rp.companyName,
            '#22d3ee'
          );
          label.position.set(0, 5.5, 0);
          label.scale.set(11, 3.1, 1);
          root.add(truck.root, trailer, label);
          scene.add(root);

          rvis = {
            root,
            truck,
            trailer,
            label,
            targetPos: new THREE.Vector3(rp.x, rp.y, rp.z),
            targetYaw: rp.yaw,
          };
          remoteVisuals.set(rp.id, rvis);
        }

        rvis.targetPos.set(rp.x, rp.y, rp.z);
        rvis.truck.root.position.lerp(rvis.targetPos, Math.min(1, dt * 12));
        rvis.truck.root.rotation.y = rp.yaw;
        rvis.label.position.set(
          rvis.truck.root.position.x,
          rvis.truck.root.position.y + 5.5,
          rvis.truck.root.position.z
        );
        rvis.trailer.visible = rp.hasTrailer;
        if (rp.hasTrailer) {
          rvis.trailer.position.set(rp.trailerX, rp.y, rp.trailerZ);
          rvis.trailer.rotation.y = rp.trailerYaw;
        }
        rvis.truck.headlightLensMat.emissiveIntensity = rp.headlightsOn ? 1.5 : 0.1;
        for (const wm of rvis.truck.allWheelSpinMeshes) {
          wm.rotation.x += (rp.speedKmh / 3.6) * dt * 1.4;
        }
      }

      if (pr.onlineConnected) {
        netSyncTimer += dt;
        if (netSyncTimer >= 0.066) {
          netSyncTimer = 0;
          multiplayerClient.sendState({
            playerName: pr.playerCallsign,
            companyName: pr.company.name,
            truckModel: pr.ownedTruckModel,
            cabColor: pr.tuning.cabColor,
            companyColor: pr.company.primaryColor,
            x: phys.x,
            y: phys.y,
            z: phys.z,
            yaw: phys.yaw,
            hasTrailer: phys.hasTrailer,
            trailerX: phys.trailerX,
            trailerZ: phys.trailerZ,
            trailerYaw: phys.trailerYaw,
            speedKmh: Math.round(speedKmh),
            headlightsOn: pr.headlightsOn,
          });
        }
      }

      // Location Proximity & Cargo Delivery & Coupling & 4-Truck Race
      let nearbyLoc: WorldLocation | null = null;
      let bestDist = Infinity;
      for (const loc of WORLD_LOCATIONS) {
        const d = Math.hypot(phys.x - loc.x, phys.z - loc.z);
        if (d <= loc.radius && d < bestDist) {
          bestDist = d;
          nearbyLoc = loc;
        }
      }

      let dockingDistanceMeters: number | null = null;
      let dockingAligned = false;
      let couplingState: CouplingState = 'none';
      let hitchDistanceMeters: number | null = null;
      let playerRaceRank = 1;
      let totalRacers = 1;

      if (pr.activeCargo) {
        const destLoc = WORLD_LOCATIONS.find((l) => l.id === pr.activeCargo!.toCityId);
        const fromLoc = WORLD_LOCATIONS.find((l) => l.id === pr.activeCargo!.fromCityId);

        // Trailer Coupling Detection (when hauling semi-trailer)
        if (phys.hasTrailer && !isPlayerCar) {
          if (!phys.trailerCoupled) {
            couplingState = 'unhitched';
            const fifthWheelX = phys.x - Math.sin(phys.yaw) * 2.1;
            const fifthWheelZ = phys.z - Math.cos(phys.yaw) * 2.1;
            const kingpinX = phys.trailerX + Math.sin(phys.trailerYaw) * 3.0;
            const kingpinZ = phys.trailerZ + Math.cos(phys.trailerYaw) * 3.0;
            const hitchDist = Math.hypot(fifthWheelX - kingpinX, fifthWheelZ - kingpinZ);
            hitchDistanceMeters = Number(hitchDist.toFixed(1));

            worldEnv.couplingHighlight.visible = true;
            worldEnv.couplingHighlight.position.set(kingpinX, phys.trailerY + 0.08, kingpinZ);

            if (!pr.paused && hitchDist < 4.8 && Math.abs(phys.speedMs) < 9) {
              doCoupleTrailer();
              couplingState = 'coupled';
              hitchDistanceMeters = 0;
              worldEnv.couplingHighlight.visible = false;
            }
          } else {
            couplingState = 'coupled';
            worldEnv.couplingHighlight.visible = false;
          }
        } else {
          worldEnv.couplingHighlight.visible = false;
        }

        if (destLoc) {
          worldEnv.beaconMesh.visible = true;
          worldEnv.beaconMesh.position.set(destLoc.x, destLoc.y + 45, destLoc.z);
          worldEnv.beaconRing.visible = true;
          worldEnv.beaconRing.position.set(destLoc.x, destLoc.y + 0.18, destLoc.z);

          const dockX = destLoc.x + (destLoc.dockOffsetX ?? -20);
          const dockZ = destLoc.z + (destLoc.dockOffsetZ ?? -16);
          worldEnv.dockingHighlight.visible = !isPlayerCar && phys.trailerCoupled;
          worldEnv.dockingHighlight.position.set(dockX, destLoc.y, dockZ);

          const checkX = phys.hasTrailer ? phys.trailerX : phys.x;
          const checkZ = phys.hasTrailer ? phys.trailerZ : phys.z;
          const dockDist = Math.hypot(checkX - dockX, checkZ - dockZ);
          const cityDist = Math.hypot(phys.x - destLoc.x, phys.z - destLoc.z);

          if (!isPlayerCar && phys.trailerCoupled && cityDist < 120) {
            dockingDistanceMeters = Math.round(dockDist);
            dockingAligned = dockDist < 9.5;
          }

          if (!pr.paused) {
            timeRef.current.bonusTimeLeftSec = Math.max(0, timeRef.current.bonusTimeLeftSec - dt);
          }

          // Update 4 Competing AI Race Trucks along highway path
          if (cachedRivalCargoId !== pr.activeCargo.id) {
            cachedRivalCargoId = pr.activeCargo.id;
            const startNode = fromLoc?.roadNodeId ?? findClosestRoadNode(phys.x, phys.z);
            const path = findRoadPath(startNode, destLoc.roadNodeId);
            rivalRacers.forEach((rv, i) => {
              rv.pathNodes = path;
              rv.progress = 0.015 * i;
              rv.delayedSec = 0;
            });
          }

          const durationSec = Math.max(55, pr.activeCargo.bonusTimeLimitSec);
          for (const rv of rivalRacers) {
            if (!pr.paused) {
              if (rv.delayedSec > 0) {
                rv.delayedSec = Math.max(0, rv.delayedSec - dt);
                rv.speedKmh = 0;
              } else if (rv.progress < 1) {
                rv.progress = Math.min(1, rv.progress + (dt / durationSec) * rv.speedFactor);
                rv.speedKmh = Math.round(86 * rv.speedFactor);
              } else {
                rv.speedKmh = 0;
              }
            }

            if (rv.pathNodes.length >= 2) {
              rv.group.visible = true;
              const totalSegs = rv.pathNodes.length - 1;
              const scaled = Math.min(totalSegs - 0.001, Math.max(0, rv.progress * totalSegs));
              const segIdx = Math.floor(scaled);
              const segT = scaled - segIdx;
              const nA = ROAD_NODES[rv.pathNodes[segIdx]];
              const nB = ROAD_NODES[rv.pathNodes[segIdx + 1]];
              if (nA && nB) {
                const rdx = nB.x - nA.x;
                const rdz = nB.z - nA.z;
                const rlen = Math.hypot(rdx, rdz) || 1;
                const rx = -rdz / rlen;
                const rz = rdx / rlen;
                rv.x = nA.x + rdx * segT + rx * rv.laneOffset;
                rv.z = nA.z + rdz * segT + rz * rv.laneOffset;
                const rivY = getTerrainHeight(rv.x, rv.z);
                const rivYaw = Math.atan2(rdx, rdz);

                rv.group.position.set(rv.x, rivY, rv.z);
                rv.truck.root.rotation.y = rivYaw;
                rv.trailer.position.set(-Math.sin(rivYaw) * 6.8, 0, -Math.cos(rivYaw) * 6.8);
                rv.trailer.rotation.y = rivYaw;
                rv.truck.headlightLensMat.emissiveIntensity = isNight ? 1.5 : 0.25;
                if (!pr.paused && rv.delayedSec <= 0 && rv.progress < 0.995) {
                  for (const wm of rv.truck.allWheelSpinMeshes) wm.rotation.x += 22 * dt * 1.4;
                }
              }
            } else {
              rv.group.visible = false;
            }
          }

          const playerProgress = Math.max(
            0,
            Math.min(1, 1 - cityDist / Math.max(250, pr.activeCargo.distanceMeters))
          );
          const finishedBeforePlayer = rivalRacers.filter((r) => r.progress >= 0.995).length;
          const aheadCount = rivalRacers.filter((r) => r.progress > playerProgress).length;
          playerRaceRank = 1 + Math.max(finishedBeforePlayer, aheadCount);
          totalRacers = 1 + rivalRacers.length;
          timeRef.current.rivalProgress = Math.max(...rivalRacers.map((r) => r.progress), 0);

          const canFinishDelivery = isPlayerCar || phys.trailerCoupled;
          if (
            canFinishDelivery &&
            timeRef.current.deliverLockCargoId !== pr.activeCargo.id &&
            ((!isPlayerCar && dockDist < 9.5) || cityDist < 13.5)
          ) {
            timeRef.current.deliverLockCargoId = pr.activeCargo.id;
            const wonDocking = !isPlayerCar && dockDist < 9.5;
            const wonBonus = timeRef.current.bonusTimeLeftSec > 0;
            const wonFirstPlace = finishedBeforePlayer === 0;
            callbacksRef.current.onCargoDelivered(pr.activeCargo, wonBonus, wonDocking, wonFirstPlace);
          }
        }
      } else {
        for (const rv of rivalRacers) rv.group.visible = false;
        cachedRivalCargoId = null;
        worldEnv.beaconMesh.visible = false;
        worldEnv.beaconRing.visible = false;
        worldEnv.dockingHighlight.visible = false;
        worldEnv.couplingHighlight.visible = false;
      }

      // Online PvP Race Finish Check
      if (
        pr.onlineRace &&
        pr.onlineRace.status === 'active' &&
        pr.onlineSelfId &&
        pr.onlineRace.participants.some((p) => p.id === pr.onlineSelfId) &&
        timeRef.current.finishedRaceId !== pr.onlineRace.raceId
      ) {
        const raceDest = WORLD_LOCATIONS.find((l) => l.id === pr.onlineRace!.toCityId);
        if (raceDest) {
          const distToFinish = Math.hypot(phys.x - raceDest.x, phys.z - raceDest.z);
          if (distToFinish <= 45) {
            timeRef.current.finishedRaceId = pr.onlineRace.raceId;
            callbacksRef.current.onOnlineRaceFinish();
          }
        }
      }

      if (timeRef.current.notifTimer > 0) {
        timeRef.current.notifTimer -= dt;
        if (timeRef.current.notifTimer <= 0) timeRef.current.notification = null;
      }

      hudTimer += dt;
      if (hudTimer >= 0.065) {
        hudTimer = 0;

        // Compute GPS path to cargo destination or manually selected GPS target
        const targetLocId = pr.activeCargo?.toCityId ?? pr.gpsTargetId;
        const targetLoc = targetLocId
          ? WORLD_LOCATIONS.find((l) => l.id === targetLocId)
          : null;
        if (targetLoc) {
          const fromNode = findClosestRoadNode(phys.x, phys.z);
          const toNode = targetLoc.roadNodeId;
          if (
            fromNode !== timeRef.current.gpsFromNode ||
            toNode !== timeRef.current.gpsToNode
          ) {
            timeRef.current.gpsFromNode = fromNode;
            timeRef.current.gpsToNode = toNode;
            timeRef.current.gpsPathIds = findRoadPath(fromNode, toNode);
          }
        } else if (timeRef.current.gpsPathIds.length > 0) {
          timeRef.current.gpsFromNode = '';
          timeRef.current.gpsToNode = '';
          timeRef.current.gpsPathIds = [];
        }

        const rivalTelemetry: RivalRacerInfo[] = pr.activeCargo
          ? rivalRacers.map((r) => ({
              id: r.id,
              name: r.name,
              companyName: r.companyName,
              truckModel: r.truckModel,
              color: r.color,
              progress: r.progress,
              speedKmh: r.speedKmh,
              x: r.x,
              z: r.z,
              delayedSec: Math.ceil(r.delayedSec),
            }))
          : [];

        callbacksRef.current.onHudUpdate({
          money: pr.money,
          usdBalance: pr.usdBalance,
          speedKmh: Math.round(speedKmh),
          rpm: Math.round(phys.rpm),
          maxRpm: phys.maxRpm,
          gear: phys.gear,
          transmissionMode: pr.transmissionMode,
          fuel: Math.round(phys.fuel),
          maxFuel: phys.maxFuel,
          damage: Math.round(phys.damage),
          fatigue: Math.round(timeRef.current.fatigue),
          breakdown: timeRef.current.breakdown,
          cruiseControlSpeedKmh: timeRef.current.cruiseControlSpeedKmh,
          turnSignal: timeRef.current.turnSignal,
          gpsPathIds: timeRef.current.gpsPathIds,
          isOffroad: phys.isOffroad,
          isSecretTrail: phys.isSecretTrail,
          headlightsOn: pr.headlightsOn,
          wipersOn: pr.wipersOn,
          handbrakeOn: pr.handbrakeOn,
          cameraMode: pr.cameraMode,
          weather: pr.weather,
          timeOfDay: timeRef.current.timeOfDay,
          dayCount: timeRef.current.dayCount,
          playerX: phys.x,
          playerZ: phys.z,
          playerYaw: phys.yaw,
          nearbyLocation: nearbyLoc,
          dockingDistanceMeters,
          dockingAligned,
          couplingState,
          hitchDistanceMeters,
          trailerKind: (phys.trailerKind as TrailerKind | null) ?? null,
          reeferTempC: Number(timeRef.current.reeferTempC.toFixed(1)),
          activeCargo: pr.activeCargo
            ? { ...pr.activeCargo, bonusTimeLeftSec: Math.ceil(timeRef.current.bonusTimeLeftSec) }
            : null,
          rivalProgress: timeRef.current.rivalProgress,
          playerRaceRank,
          totalRacers,
          rivalRacers: rivalTelemetry,
          policeChaseActive: policeState.active,
          policeFineUah: policeState.fineUah,
          policeEscapeProgress: policeState.active ? Math.min(1, policeState.escapeTimer / 8) : 0,
          banditChaseActive: banditState.active,
          banditRansomUah: banditState.ransomUah,
          banditEscapeProgress: banditState.active ? Math.min(1, banditState.escapeTimer / 7) : 0,
          policeImmunitySec: Math.ceil(timeRef.current.policeImmunitySec),
          banditImmunitySec: Math.ceil(timeRef.current.banditImmunitySec),
          lastNotification: timeRef.current.notification,
        });
      }

      if (composer && pr.graphicsQuality === 'high') {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      soundEngine.dispose();
      mirrorRtL.dispose();
      mirrorRtR.dispose();
      if (scene.environment) scene.environment.dispose();
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneObjectsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={mountRef} className="w-full h-full relative bg-[#0f141c]" />;
};
