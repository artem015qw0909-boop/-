import * as THREE from 'three';
import { CargoType, TruckModelId, TruckTuning } from '../types/game';
import { TRUCK_CATALOG } from '../world/worldData';
import {
  createBusWindowsTexture,
  createContactShadowTexture,
  createContainerBumpTexture,
  createDashboardTexture,
  createGrilleTexture,
  createLicensePlateTexture,
  createTireTreadTexture,
} from './proceduralTextures';

export interface TruckMeshRig {
  root: THREE.Group;
  cabGroup: THREE.Group;
  cabExteriorGroup: THREE.Group;
  frontWheels: THREE.Group[];
  allWheelSpinMeshes: THREE.Mesh[];
  headlightLeft: THREE.SpotLight | null;
  headlightRight: THREE.SpotLight | null;
  headlightBeams: THREE.Mesh[];
  brakeLightMat: THREE.MeshStandardMaterial;
  headlightLensMat: THREE.MeshStandardMaterial;
  lightbarLensMat: THREE.MeshStandardMaterial;
  turnLeftMat: THREE.MeshStandardMaterial;
  turnRightMat: THREE.MeshStandardMaterial;
  updateVisuals: (model: TruckModelId, tuning: TruckTuning, companyColor: string) => void;
}

export interface TrafficVehicleRig {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  headlightMat: THREE.MeshStandardMaterial;
  brakeMat: THREE.MeshStandardMaterial;
}

export interface CockpitRig {
  root: THREE.Group;
  steeringWheel: THREE.Group;
  speedNeedle: THREE.Mesh;
  rpmNeedle: THREE.Mesh;
  gaugeMat: THREE.MeshStandardMaterial;
  needleMat: THREE.MeshBasicMaterial;
  mirrorSurfaceL: THREE.Mesh;
  mirrorSurfaceR: THREE.Mesh;
  wiperLeft: THREE.Group;
  wiperRight: THREE.Group;
  hoodMesh: THREE.Mesh;
  rainOverlay: THREE.Mesh;
}

export interface PoliceCarRig {
  root: THREE.Group;
  redBeaconMat: THREE.MeshStandardMaterial;
  blueBeaconMat: THREE.MeshStandardMaterial;
  wheels: THREE.Mesh[];
}

export interface BanditCarRig {
  root: THREE.Group;
  strobeMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  wheels: THREE.Mesh[];
}

let sharedTireMat: THREE.MeshStandardMaterial | null = null;
let sharedGrilleMat: THREE.MeshStandardMaterial | null = null;
let sharedPlateMat: THREE.MeshStandardMaterial | null = null;
let sharedContainerBump: THREE.CanvasTexture | null = null;
let sharedBusWindows: THREE.CanvasTexture | null = null;

function getSharedTireMaterial(): THREE.MeshStandardMaterial {
  if (!sharedTireMat) {
    sharedTireMat = new THREE.MeshStandardMaterial({
      color: 0x181b22,
      map: createTireTreadTexture(4),
      roughness: 0.85,
      metalness: 0.06,
    });
  }
  return sharedTireMat;
}

function getSharedGrilleMaterial(): THREE.MeshStandardMaterial {
  if (!sharedGrilleMat) {
    sharedGrilleMat = new THREE.MeshStandardMaterial({
      map: createGrilleTexture(4),
      roughness: 0.2,
      metalness: 0.9,
    });
  }
  return sharedGrilleMat;
}

function getSharedPlateMaterial(): THREE.MeshStandardMaterial {
  if (!sharedPlateMat) {
    sharedPlateMat = new THREE.MeshStandardMaterial({
      map: createLicensePlateTexture(),
      roughness: 0.35,
      metalness: 0.1,
    });
  }
  return sharedPlateMat;
}

function makeWheelAssembly(
  radius = 0.56,
  width = 0.36,
  lugBolts = true
): { group: THREE.Group; spinMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMesh = new THREE.Mesh(tireGeo, getSharedTireMaterial());
  tireMesh.castShadow = true;

  // Alloy outer rim
  const rimGeo = new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.025, 20);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.15,
    metalness: 0.94,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  tireMesh.add(rimMesh);

  // Recessed inner brake rotor & caliper shadow dish
  const dishGeo = new THREE.CylinderGeometry(radius * 0.44, radius * 0.44, width + 0.04, 18);
  dishGeo.rotateZ(Math.PI / 2);
  const dishMesh = new THREE.Mesh(
    dishGeo,
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 })
  );
  tireMesh.add(dishMesh);

  // Red/amber performance caliper hint (static on group so it stays top-rear)
  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.4, radius * 0.24, radius * 0.18),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.4 })
  );
  caliper.position.set(0, radius * 0.24, -radius * 0.2);
  group.add(caliper);

  // Center hub & lug nut ring
  const hubGeo = new THREE.CylinderGeometry(radius * 0.21, radius * 0.21, width + 0.075, 14);
  hubGeo.rotateZ(Math.PI / 2);
  const hubMesh = new THREE.Mesh(hubGeo, rimMat);
  tireMesh.add(hubMesh);

  if (lugBolts) {
    const lugGeo = new THREE.CylinderGeometry(0.022, 0.022, width + 0.06, 6);
    lugGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, rimMat);
      lug.position.set(0, Math.cos(a) * radius * 0.31, Math.sin(a) * radius * 0.31);
      tireMesh.add(lug);
    }
  }

  group.add(tireMesh);
  return { group, spinMesh: tireMesh };
}

function buildExtrudedCaboverShape(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.38, 0);
  s.lineTo(0.95, 0);
  s.lineTo(1.0, 0.72);
  s.lineTo(0.76, 1.58);
  s.lineTo(0.46, 1.9);
  s.lineTo(-1.38, 1.9);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 2.28,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -1.14);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildExtrudedLongnoseCabShape(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.55, 0);
  s.lineTo(0.45, 0);
  s.lineTo(0.45, 0.94);
  s.lineTo(0.24, 1.64);
  s.lineTo(-0.06, 1.9);
  s.lineTo(-1.55, 1.9);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 2.24,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -1.12);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildExtrudedHoodShape(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0.4, 0.05);
  s.lineTo(2.28, 0.05);
  s.lineTo(2.28, 0.96);
  s.lineTo(1.98, 1.1);
  s.lineTo(0.4, 1.15);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.64,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -0.82);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildExtrudedFenderArch(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.76, -0.05);
  s.lineTo(-0.56, 0.36);
  s.lineTo(0.56, 0.4);
  s.lineTo(0.76, 0.06);
  s.lineTo(0.56, 0.06);
  s.lineTo(0.42, 0.25);
  s.lineTo(-0.42, 0.25);
  s.lineTo(-0.56, -0.05);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.22);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

export function buildTruckMesh(
  initialModel: TruckModelId,
  initialTuning: TruckTuning,
  companyColor: string,
  withSpotlights = false
): TruckMeshRig {
  const root = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 9.8),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  const truckChassisGroup = new THREE.Group();
  root.add(truckChassisGroup);

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    roughness: 0.56,
    metalness: 0.65,
  });
  const railGeo = new THREE.BoxGeometry(0.16, 0.3, 7.5);
  const leftRail = new THREE.Mesh(railGeo, chassisMat);
  leftRail.position.set(-0.54, 0.72, -0.2);
  leftRail.castShadow = true;
  const rightRail = new THREE.Mesh(railGeo, chassisMat);
  rightRail.position.set(0.54, 0.72, -0.2);
  rightRail.castShadow = true;
  // Crossmembers
  for (const cz of [2.5, 0.8, -1.2, -3.2]) {
    const cm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.16), chassisMat);
    cm.position.set(0, 0.72, cz);
    truckChassisGroup.add(cm);
  }
  truckChassisGroup.add(leftRail, rightRail);

  // Rear Quarter Fenders + Mudflaps
  const fenderGeo = new THREE.BoxGeometry(0.54, 0.14, 2.84);
  const fenderL = new THREE.Mesh(fenderGeo, chassisMat);
  fenderL.position.set(-1.12, 1.2, -2.3);
  const fenderR = new THREE.Mesh(fenderGeo, chassisMat);
  fenderR.position.set(1.12, 1.2, -2.3);
  const flapGeo = new THREE.BoxGeometry(0.48, 0.44, 0.05);
  const flapL = new THREE.Mesh(flapGeo, chassisMat);
  flapL.position.set(-1.12, 0.42, -3.74);
  const flapR = new THREE.Mesh(flapGeo, chassisMat);
  flapR.position.set(1.12, 0.42, -3.74);
  truckChassisGroup.add(fenderL, fenderR, flapL, flapR);

  // Fifth-Wheel Hitch Saddle with Kingpin Notch
  const hitchMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.62, 0.14, 20),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.86 })
  );
  hitchMesh.position.set(0, 0.96, -2.2);
  const hitchPlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.95), chassisMat);
  hitchPlate.position.set(0, 0.91, -2.2);
  truckChassisGroup.add(hitchMesh, hitchPlate);

  // Chrome Fuel Tanks + Black Mounting Straps + Step Ladders + Air Reservoirs
  const tankMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.14,
    metalness: 0.92,
  });
  const tankGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.55, 20);
  tankGeo.rotateX(Math.PI / 2);
  const tankL = new THREE.Mesh(tankGeo, tankMat);
  tankL.position.set(-1.02, 0.68, -0.25);
  const tankR = new THREE.Mesh(tankGeo, tankMat);
  tankR.position.set(1.02, 0.68, -0.25);
  const strapGeo = new THREE.CylinderGeometry(0.335, 0.335, 0.08, 18);
  strapGeo.rotateX(Math.PI / 2);
  for (const sz of [-0.65, 0.15]) {
    const sL = new THREE.Mesh(strapGeo, chassisMat);
    sL.position.set(-1.02, 0.68, sz);
    const sR = new THREE.Mesh(strapGeo, chassisMat);
    sR.position.set(1.02, 0.68, sz);
    truckChassisGroup.add(sL, sR);
  }
  const stepGeo = new THREE.BoxGeometry(0.24, 0.06, 0.62);
  const stepL = new THREE.Mesh(stepGeo, tankMat);
  stepL.position.set(-1.18, 0.52, 1.05);
  const stepR = new THREE.Mesh(stepGeo, tankMat);
  stepR.position.set(1.18, 0.52, 1.05);
  truckChassisGroup.add(tankL, tankR, stepL, stepR);

  // 6 Detailed Heavy Truck Wheels (Front axle z adjusts dynamically for cabover vs longnose!)
  const truckFrontWheels: THREE.Group[] = [];
  const truckWheelSpinMeshes: THREE.Mesh[] = [];
  const wheelPositions: Array<[number, number, number, boolean]> = [
    [-1.12, 0.56, 2.08, true],
    [1.12, 0.56, 2.08, true],
    [-1.14, 0.56, -1.65, false],
    [1.14, 0.56, -1.65, false],
    [-1.14, 0.56, -2.95, false],
    [1.14, 0.56, -2.95, false],
  ];
  for (const [wx, wy, wz, isFront] of wheelPositions) {
    const { group, spinMesh } = makeWheelAssembly(0.56, isFront ? 0.34 : 0.44, true);
    group.position.set(wx, wy, wz);
    truckChassisGroup.add(group);
    truckWheelSpinMeshes.push(spinMesh);
    if (isFront) truckFrontWheels.push(group);
  }

  // Rear Taillights, Independent Amber Turn Signals & Ukrainian License Plate
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const turnLeftMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const turnRightMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.2, 0.14), chassisMat);
  tailBar.position.set(0, 0.72, -3.88);
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), brakeLightMat);
  tailL.position.set(-0.78, 0.72, -3.96);
  const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), brakeLightMat);
  tailR.position.set(0.78, 0.72, -3.96);
  const rearTurnL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), turnLeftMat);
  rearTurnL.position.set(-1.07, 0.72, -3.96);
  const rearTurnR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), turnRightMat);
  rearTurnR.position.set(1.07, 0.72, -3.96);
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.15), getSharedPlateMaterial());
  rearPlate.position.set(0, 0.72, -3.96);
  rearPlate.rotation.y = Math.PI;
  truckChassisGroup.add(tailBar, tailL, tailR, rearTurnL, rearTurnR, rearPlate);

  // Suspended Cab Group
  const cabGroup = new THREE.Group();
  cabGroup.position.set(0, 0.88, 1.35);
  root.add(cabGroup);

  const cabExteriorGroup = new THREE.Group();
  cabGroup.add(cabExteriorGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: initialTuning.cabColor,
    roughness: 0.18,
    metalness: 0.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const liveryMat = new THREE.MeshStandardMaterial({
    color: companyColor,
    roughness: 0.28,
    metalness: 0.35,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1526,
    roughness: 0.05,
    metalness: 0.25,
    clearcoat: 1.0,
    opacity: 0.9,
    transparent: true,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.1,
    metalness: 0.96,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.16,
    metalness: 0.92,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.7,
    metalness: 0.25,
  });
  const amberLedMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.25,
  });

  // Sculpted Cabover Body + Chrome Grille Bezel + Badge + Exterior Wipers
  const caboverBodyGroup = new THREE.Group();
  const caboverShell = new THREE.Mesh(buildExtrudedCaboverShape(), paintMat);
  caboverShell.castShadow = true;
  caboverShell.receiveShadow = true;

  const caboverWindshield = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.7, 0.08), glassMat);
  caboverWindshield.position.set(0, 1.25, 0.88);
  caboverWindshield.rotation.x = -0.25;

  const caboverGrilleBezel = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.76, 0.07), chromeMat);
  caboverGrilleBezel.position.set(0, 0.46, 0.985);
  const caboverGrille = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.65, 0.085), getSharedGrilleMaterial());
  caboverGrille.position.set(0, 0.46, 1.0);
  const caboverBadge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.05), chromeMat);
  caboverBadge.position.set(0, 0.56, 1.045);

  const coWiperL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.02), darkTrimMat);
  coWiperL.position.set(-0.46, 0.95, 0.96);
  coWiperL.rotation.z = 0.14;
  const coWiperR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.02), darkTrimMat);
  coWiperR.position.set(0.46, 0.95, 0.96);
  coWiperR.rotation.z = 0.14;

  // Cabover Wheel-Well Steps
  const deflGeo = new THREE.BoxGeometry(0.12, 1.48, 0.38);
  const deflL = new THREE.Mesh(deflGeo, paintMat);
  deflL.position.set(-1.18, 0.95, -1.42);
  const deflR = new THREE.Mesh(deflGeo, paintMat);
  deflR.position.set(1.18, 0.95, -1.42);
  caboverBodyGroup.add(
    caboverShell,
    caboverWindshield,
    caboverGrilleBezel,
    caboverGrille,
    caboverBadge,
    coWiperL,
    coWiperR,
    deflL,
    deflR
  );
  cabExteriorGroup.add(caboverBodyGroup);

  // Sculpted Longnose Body + Hood + Contoured Wheel-Arch Fenders + Air Cleaners
  const longnoseBodyGroup = new THREE.Group();
  const lnCabShell = new THREE.Mesh(buildExtrudedLongnoseCabShape(), paintMat);
  lnCabShell.castShadow = true;
  lnCabShell.receiveShadow = true;
  const lnHoodShell = new THREE.Mesh(buildExtrudedHoodShape(), paintMat);
  lnHoodShell.castShadow = true;
  const lnWindshield = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.64, 0.08), glassMat);
  lnWindshield.position.set(0, 1.32, 0.36);
  lnWindshield.rotation.x = -0.28;
  const lnGrilleBezel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.94, 0.09), chromeMat);
  lnGrilleBezel.position.set(0, 0.52, 2.275);
  const lnGrille = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.82, 0.11), getSharedGrilleMaterial());
  lnGrille.position.set(0, 0.52, 2.29);
  const lnHoodOrnament = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.24), chromeMat);
  lnHoodOrnament.position.set(0, 1.09, 2.15);

  // Sculpted curved wheel-arch fenders aligned right above front axle (local z = 1.47 => world z = 2.82!)
  const archGeo = buildExtrudedFenderArch();
  const lnFenderL = new THREE.Mesh(archGeo, paintMat);
  lnFenderL.position.set(-1.05, 0.22, 1.47);
  const lnFenderR = new THREE.Mesh(archGeo, paintMat);
  lnFenderR.position.set(1.05, 0.22, 1.47);
  const lnFenderPodL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.22), chromeMat);
  lnFenderPodL.position.set(-1.04, 0.34, 2.18);
  const lnFenderPodR = lnFenderPodL.clone();
  lnFenderPodR.position.x = 1.04;

  const lnWiperL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.02), darkTrimMat);
  lnWiperL.position.set(-0.44, 1.05, 0.46);
  lnWiperL.rotation.z = 0.14;
  const lnWiperR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.02), darkTrimMat);
  lnWiperR.position.set(0.44, 1.05, 0.46);
  lnWiperR.rotation.z = 0.14;

  // Chrome air cleaner cans + cowl trim seam
  const cleanerGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.64, 14);
  const cleanerL = new THREE.Mesh(cleanerGeo, chromeMat);
  cleanerL.position.set(-0.96, 0.72, 0.62);
  const cleanerR = new THREE.Mesh(cleanerGeo, chromeMat);
  cleanerR.position.set(0.96, 0.72, 0.62);
  const cowlTrim = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.05, 0.14), chromeMat);
  cowlTrim.position.set(0, 1.13, 0.44);

  longnoseBodyGroup.add(
    lnCabShell,
    lnHoodShell,
    lnWindshield,
    lnGrilleBezel,
    lnGrille,
    lnHoodOrnament,
    lnFenderL,
    lnFenderR,
    lnFenderPodL,
    lnFenderPodR,
    lnWiperL,
    lnWiperR,
    cleanerL,
    cleanerR,
    cowlTrim
  );
  cabExteriorGroup.add(longnoseBodyGroup);

  // Side Windows, Rear Window, Door Grab Handles, Sun Visor, Clearance LEDs, Dual Mirrors + Repeaters, Air Horns, Air-Brake Lines
  const sideWinL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 1.05), glassMat);
  sideWinL.position.set(-1.18, 1.3, -0.25);
  const sideWinR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 1.05), glassMat);
  sideWinR.position.set(1.18, 1.3, -0.25);

  const sleeperWinL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.45), glassMat);
  sleeperWinL.position.set(-1.18, 1.24, -1.05);
  const sleeperWinR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.45), glassMat);
  sleeperWinR.position.set(1.18, 1.24, -1.05);

  const rearCabWin = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.38, 0.08), glassMat);
  rearCabWin.position.set(0, 1.28, -1.52);

  // Chrome Vertical Door Grab Handles
  const grabGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.52, 8);
  const grabL = new THREE.Mesh(grabGeo, chromeMat);
  grabL.position.set(-1.21, 0.88, -0.68);
  const grabR = new THREE.Mesh(grabGeo, chromeMat);
  grabR.position.set(1.21, 0.88, -0.68);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.18, 0.36), chromeMat);
  visor.position.set(0, 1.84, 0.86);

  for (let i = -2; i <= 2; i++) {
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.08), amberLedMat);
    marker.position.set(i * 0.44, 0.11, 0.16);
    visor.add(marker);
  }

  const mirrorArmL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.05), chromeMat);
  mirrorArmL.position.set(-1.28, 1.35, 0.25);
  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.17), darkTrimMat);
  mirrorL.position.set(-1.38, 1.26, 0.25);
  const mirrorLedL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.05), turnLeftMat);
  mirrorLedL.position.set(-1.44, 1.26, 0.32);

  const mirrorArmR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.05), chromeMat);
  mirrorArmR.position.set(1.28, 1.35, 0.25);
  const mirrorR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.17), darkTrimMat);
  mirrorR.position.set(1.38, 1.26, 0.25);
  const mirrorLedR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.05), turnRightMat);
  mirrorLedR.position.set(1.44, 1.26, 0.32);

  const hornGeo = new THREE.CylinderGeometry(0.03, 0.065, 0.54, 10);
  hornGeo.rotateX(Math.PI / 2);
  const hornL = new THREE.Mesh(hornGeo, chromeMat);
  hornL.position.set(-0.55, 2.0, 0.12);
  const hornR = new THREE.Mesh(hornGeo, chromeMat);
  hornR.position.set(0.55, 2.0, 0.12);

  // Rear cab air-brake hoses
  const hoseMatRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });
  const hoseMatBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });
  const hoseL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), hoseMatRed);
  hoseL.position.set(-0.24, 0.85, -1.62);
  hoseL.rotation.x = 0.28;
  const hoseR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), hoseMatBlue);
  hoseR.position.set(0.24, 0.85, -1.62);
  hoseR.rotation.x = 0.28;

  cabExteriorGroup.add(
    sideWinL,
    sideWinR,
    sleeperWinL,
    sleeperWinR,
    rearCabWin,
    grabL,
    grabR,
    visor,
    mirrorArmL,
    mirrorL,
    mirrorLedL,
    mirrorArmR,
    mirrorR,
    mirrorLedR,
    hornL,
    hornR,
    hoseL,
    hoseR
  );

  // Company Livery Stripes
  const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 2.2), liveryMat);
  stripeL.position.set(-1.2, 0.66, -0.5);
  const stripeR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 2.2), liveryMat);
  stripeR.position.set(1.2, 0.66, -0.5);
  cabExteriorGroup.add(stripeL, stripeR);

  // Exclusive Titan-900 Gold Accent Trim
  const titanTrimGroup = new THREE.Group();
  const titanCrown = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.15), goldTrimMat);
  titanCrown.position.set(0, 1.0, 2.3);
  const titanStripeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 2.45), goldTrimMat);
  titanStripeL.position.set(-1.21, 0.42, -0.45);
  const titanStripeR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 2.45), goldTrimMat);
  titanStripeR.position.set(1.21, 0.42, -0.45);
  titanTrimGroup.add(titanCrown, titanStripeL, titanStripeR);
  cabExteriorGroup.add(titanTrimGroup);

  // Front Chrome Bumper + Tow Hooks + License Plate + Dual-Projector Headlights + DRL + Turn Signals
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.36, 0.32), chromeMat);
  bumper.position.set(0, 0.04, 1.04);
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.15), getSharedPlateMaterial());
  frontPlate.position.set(0, -0.02, 0.165);
  const towHookGeo = new THREE.BoxGeometry(0.07, 0.09, 0.12);
  const hookL = new THREE.Mesh(towHookGeo, darkTrimMat);
  hookL.position.set(-0.52, -0.1, 0.16);
  const hookR = hookL.clone();
  hookR.position.x = 0.52;
  bumper.add(frontPlate, hookL, hookR);
  cabExteriorGroup.add(bumper);

  const headlightLensMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 1.0,
    roughness: 0.08,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.9,
  });
  const hlBezelL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.08), darkTrimMat);
  hlBezelL.position.set(-0.88, 0.25, 1.02);
  const hlBezelR = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.08), darkTrimMat);
  hlBezelR.position.set(0.88, 0.25, 1.02);

  const hlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.09), headlightLensMat);
  hlLeft.position.set(-0.88, 0.24, 1.04);
  const hlRight = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.09), headlightLensMat);
  hlRight.position.set(0.88, 0.24, 1.04);
  const drlL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.09), drlMat);
  drlL.position.set(-0.88, 0.33, 1.04);
  const drlR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.09), drlMat);
  drlR.position.set(0.88, 0.33, 1.04);

  const turnL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.09), turnLeftMat);
  turnL.position.set(-1.14, 0.25, 1.04);
  const turnR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.09), turnRightMat);
  turnR.position.set(1.14, 0.25, 1.04);
  cabExteriorGroup.add(hlBezelL, hlBezelR, hlLeft, hlRight, drlL, drlR, turnL, turnR);

  // Bullbar
  const bullbarGroup = new THREE.Group();
  const bbBarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.15, 10), chromeMat);
  bbBarTop.rotation.z = Math.PI / 2;
  bbBarTop.position.set(0, 0.65, 1.32);
  const bbBarMid = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.25, 10), chromeMat);
  bbBarMid.rotation.z = Math.PI / 2;
  bbBarMid.position.set(0, 0.32, 1.36);
  const bbPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 10), chromeMat);
  bbPostL.position.set(-0.55, 0.35, 1.32);
  const bbPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 10), chromeMat);
  bbPostR.position.set(0.55, 0.35, 1.32);
  bullbarGroup.add(bbBarTop, bbBarMid, bbPostL, bbPostR);
  cabExteriorGroup.add(bullbarGroup);

  // Roof Lightbar
  const lightbarGroup = new THREE.Group();
  const lbBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 10), chromeMat);
  lbBar.rotation.z = Math.PI / 2;
  lbBar.position.set(0, 2.0, 0.2);
  lightbarGroup.add(lbBar);
  const lightbarLensMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfde047,
    emissiveIntensity: 1.0,
  });
  for (let i = 0; i < 4; i++) {
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12), lightbarLensMat);
    spot.rotation.x = Math.PI / 2;
    spot.position.set(-0.66 + i * 0.44, 2.04, 0.28);
    lightbarGroup.add(spot);
  }
  cabExteriorGroup.add(lightbarGroup);

  // Chrome Exhaust Stacks + Heat Shields
  const exhaustGroup = new THREE.Group();
  const stackGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.38, 12);
  const shieldGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.15, 12, 1, true);
  const stackL = new THREE.Mesh(stackGeo, chromeMat);
  stackL.position.set(-1.18, 1.46, -1.35);
  const shieldL = new THREE.Mesh(shieldGeo, darkTrimMat);
  shieldL.position.set(-1.18, 1.1, -1.35);
  const stackR = new THREE.Mesh(stackGeo, chromeMat);
  stackR.position.set(1.18, 1.46, -1.35);
  const shieldR = new THREE.Mesh(shieldGeo, darkTrimMat);
  shieldR.position.set(1.18, 1.1, -1.35);
  exhaustGroup.add(stackL, shieldL, stackR, shieldR);
  cabExteriorGroup.add(exhaustGroup);

  // Aero Roof Fairing / Sleeper Pod + Fuel Tank Side Skirts (sized cleanly between axles!)
  const aeroSleeperGroup = new THREE.Group();
  const roofPod = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.42, 2.05), paintMat);
  roofPod.position.set(0, 2.08, -0.32);
  const sideSkirtL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 1.75), paintMat);
  sideSkirtL.position.set(-1.2, -0.2, -1.6);
  const sideSkirtR = sideSkirtL.clone();
  sideSkirtR.position.x = 1.2;
  aeroSleeperGroup.add(roofPod, sideSkirtL, sideSkirtR);
  cabExteriorGroup.add(aeroSleeperGroup);

  // Aero Roof Spoiler
  const spoilerGroup = new THREE.Group();
  const spoilerWedge = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.46, 1.18), paintMat);
  spoilerWedge.position.set(0, 2.15, -0.82);
  spoilerWedge.rotation.x = 0.24;
  spoilerGroup.add(spoilerWedge);
  cabExteriorGroup.add(spoilerGroup);

  // Passenger Car Assembly Group (Sedan / Sport Coupe / G-Class SUV)
  const carAssemblyGroup = new THREE.Group();
  root.add(carAssemblyGroup);

  const carWheels: THREE.Group[] = [];
  const carWheelSpinMeshes: THREE.Mesh[] = [];
  for (const [wx, wz, isFront] of [
    [-0.92, 1.4, true],
    [0.92, 1.4, true],
    [-0.92, -1.36, false],
    [0.92, -1.36, false],
  ] as Array<[number, number, boolean]>) {
    const w = makeWheelAssembly(0.37, 0.24, true);
    w.group.position.set(wx, 0.37, wz);
    carAssemblyGroup.add(w.group);
    carWheelSpinMeshes.push(w.spinMesh);
    if (isFront) carWheels.push(w.group);
  }

  // Sedan & Sport Coupe Silhouette with Side Mirrors, Sculpted Bumpers, Diffuser, Twin Exhausts
  const carSedanGroup = new THREE.Group();
  const sedanShape = new THREE.Shape();
  sedanShape.moveTo(-2.22, 0.24);
  sedanShape.lineTo(2.22, 0.24);
  sedanShape.lineTo(2.26, 0.72);
  sedanShape.lineTo(1.22, 0.88);
  sedanShape.lineTo(0.62, 1.42);
  sedanShape.lineTo(-0.88, 1.42);
  sedanShape.lineTo(-1.48, 0.92);
  sedanShape.lineTo(-2.24, 0.82);
  sedanShape.closePath();
  const sedanGeo = new THREE.ExtrudeGeometry(sedanShape, {
    depth: 1.74,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  sedanGeo.translate(0, 0, -0.87);
  sedanGeo.rotateY(-Math.PI / 2);
  const sedanBody = new THREE.Mesh(sedanGeo, paintMat);
  sedanBody.castShadow = true;

  const carFWin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.08), glassMat);
  carFWin.position.set(0, 1.15, 0.92);
  carFWin.rotation.x = -0.68;
  const carRWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.4, 0.08), glassMat);
  carRWin.position.set(0, 1.15, -1.16);
  carRWin.rotation.x = 0.68;
  const carSideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.34, 1.38), glassMat);
  carSideGlass.position.set(0, 1.14, -0.14);
  const carBumperF = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.2, 0.14), darkTrimMat);
  carBumperF.position.set(0, 0.32, 2.26);
  const carBumperR = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 0.16), darkTrimMat);
  carBumperR.position.set(0, 0.32, -2.24);
  const carGrille = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.08), getSharedGrilleMaterial());
  carGrille.position.set(0, 0.52, 2.27);
  const carPlateF = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), getSharedPlateMaterial());
  carPlateF.position.set(0, 0.33, 2.34);
  const carPlateR = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), getSharedPlateMaterial());
  carPlateR.position.set(0, 0.5, -2.26);
  carPlateR.rotation.y = Math.PI;
  const carSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.07, 0.24), darkTrimMat);
  carSpoiler.position.set(0, 0.94, -2.06);
  const carMirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.14), paintMat);
  carMirrorL.position.set(-0.96, 0.96, 0.54);
  const carMirrorR = carMirrorL.clone();
  carMirrorR.position.x = 0.96;
  const carExhGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10);
  carExhGeo.rotateX(Math.PI / 2);
  const carExhL = new THREE.Mesh(carExhGeo, chromeMat);
  carExhL.position.set(-0.52, 0.25, -2.3);
  const carExhR = carExhL.clone();
  carExhR.position.x = 0.52;
  carSedanGroup.add(
    sedanBody,
    carFWin,
    carRWin,
    carSideGlass,
    carBumperF,
    carBumperR,
    carGrille,
    carPlateF,
    carPlateR,
    carSpoiler,
    carMirrorL,
    carMirrorR,
    carExhL,
    carExhR
  );
  carAssemblyGroup.add(carSedanGroup);

  // Rugged Boxy G-Class SUV Silhouette with Roof Rack, Side Steps & Spare Tire Hard Cover
  const carSuvGroup = new THREE.Group();
  const suvLower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.46), paintMat);
  suvLower.position.set(0, 0.64, 0);
  suvLower.castShadow = true;
  const suvCabin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.86, 2.65), paintMat);
  suvCabin.position.set(0, 1.42, -0.68);
  suvCabin.castShadow = true;
  const suvWinF = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.56, 0.08), glassMat);
  suvWinF.position.set(0, 1.44, 0.68);
  suvWinF.rotation.x = -0.15;
  const suvSideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.52, 2.3), glassMat);
  suvSideGlass.position.set(0, 1.44, -0.68);
  const suvGrille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.42, 0.1), getSharedGrilleMaterial());
  suvGrille.position.set(0, 0.68, 2.24);
  const suvSpareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 18), getSharedTireMaterial());
  suvSpareTire.rotation.x = Math.PI / 2;
  suvSpareTire.position.set(0, 0.95, -2.32);
  const suvSpareCap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 18), paintMat);
  suvSpareCap.rotation.x = Math.PI / 2;
  suvSpareCap.position.set(0, 0.95, -2.34);
  const suvBullbar = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.36, 0.14), chromeMat);
  suvBullbar.position.set(0, 0.58, 2.32);
  const suvRack = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 2.2), darkTrimMat);
  suvRack.position.set(0, 1.9, -0.68);
  const suvMirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.16), paintMat);
  suvMirrorL.position.set(-1.02, 1.15, 0.48);
  const suvMirrorR = suvMirrorL.clone();
  suvMirrorR.position.x = 1.02;
  carSuvGroup.add(
    suvLower,
    suvCabin,
    suvWinF,
    suvSideGlass,
    suvGrille,
    suvSpareTire,
    suvSpareCap,
    suvBullbar,
    suvRack,
    suvMirrorL,
    suvMirrorR
  );
  carAssemblyGroup.add(carSuvGroup);

  // Car Shared Headlights / Taillights
  const carHlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headlightLensMat);
  carHlL.position.set(-0.66, 0.6, 2.26);
  const carHlR = carHlL.clone();
  carHlR.position.x = 0.66;
  const carTlL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), brakeLightMat);
  carTlL.position.set(-0.66, 0.64, -2.26);
  const carTlR = carTlL.clone();
  carTlR.position.x = 0.66;
  const carTurnL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), turnLeftMat);
  carTurnL.position.set(-0.85, 0.64, -2.26);
  const carTurnR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), turnRightMat);
  carTurnR.position.set(0.85, 0.64, -2.26);
  carAssemblyGroup.add(carHlL, carHlR, carTlL, carTlR, carTurnL, carTurnR);

  // Spotlights
  let headlightLeft: THREE.SpotLight | null = null;
  let headlightRight: THREE.SpotLight | null = null;
  const headlightBeams: THREE.Mesh[] = [];

  if (withSpotlights) {
    headlightLeft = new THREE.SpotLight(0xfffbeb, 80, 145, Math.PI / 5, 0.45, 1.3);
    headlightLeft.position.set(-0.85, 0.35, 1.2);
    const tgtL = new THREE.Object3D();
    tgtL.position.set(-1.2, -1.8, 38);
    cabGroup.add(tgtL);
    headlightLeft.target = tgtL;
    cabGroup.add(headlightLeft);

    headlightRight = new THREE.SpotLight(0xfffbeb, 80, 145, Math.PI / 5, 0.45, 1.3);
    headlightRight.position.set(0.85, 0.35, 1.2);
    const tgtR = new THREE.Object3D();
    tgtR.position.set(1.2, -1.8, 38);
    cabGroup.add(tgtR);
    headlightRight.target = tgtR;
    cabGroup.add(headlightRight);

    const beamGeo = new THREE.ConeGeometry(2.5, 17, 16, 1, true);
    beamGeo.translate(0, -8.5, 0);
    beamGeo.rotateX(-Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bL = new THREE.Mesh(beamGeo, beamMat);
    bL.position.set(-0.85, 0.25, 1.2);
    const bR = new THREE.Mesh(beamGeo, beamMat);
    bR.position.set(0.85, 0.25, 1.2);
    cabGroup.add(bL, bR);
    headlightBeams.push(bL, bR);
  }

  const allWheelSpinMeshes: THREE.Mesh[] = [...truckWheelSpinMeshes, ...carWheelSpinMeshes];
  const frontWheels: THREE.Group[] = [...truckFrontWheels, ...carWheels];

  const updateVisuals = (model: TruckModelId, tuning: TruckTuning, compColor: string) => {
    const spec = TRUCK_CATALOG[model];
    const isCar = spec.vehicleClass === 'car';
    const isLong = spec.cabStyle === 'longnose';
    const isTitan = model === 'kenworth_w900l';
    const isAero = spec.cabVariant === 'aero' || spec.cabVariant === 'chrome';

    paintMat.color.set(tuning.cabColor);
    liveryMat.color.set(compColor);

    truckChassisGroup.visible = !isCar;
    cabExteriorGroup.visible = !isCar;
    carAssemblyGroup.visible = isCar;

    if (isCar) {
      carSuvGroup.visible = spec.cabStyle === 'suv';
      carSedanGroup.visible = spec.cabStyle !== 'suv';
      carSpoiler.visible = spec.cabStyle === 'coupe' || tuning.spoiler;
    } else {
      longnoseBodyGroup.visible = isLong;
      caboverBodyGroup.visible = !isLong;
      aeroSleeperGroup.visible = !isLong && isAero;
      titanTrimGroup.visible = isTitan;

      // Move front truck wheels forward for longnose models so they sit accurately under hood fenders!
      const frontAxleWorldZ = isLong ? 2.82 : 2.08;
      for (const fw of truckFrontWheels) {
        fw.position.z = frontAxleWorldZ;
      }

      const frontZ = isLong ? 2.34 : 1.04;
      bumper.position.z = frontZ;
      hlBezelL.position.z = frontZ;
      hlBezelR.position.z = frontZ;
      hlLeft.position.z = frontZ + 0.02;
      hlRight.position.z = frontZ + 0.02;
      drlL.position.z = frontZ + 0.02;
      drlR.position.z = frontZ + 0.02;
      turnL.position.z = frontZ + 0.02;
      turnR.position.z = frontZ + 0.02;
      bullbarGroup.position.z = isLong ? 1.24 : 0;
      visor.position.z = isLong ? 0.34 : 0.86;

      const tankScale = 1 + (tuning.tankLevel - 1) * 0.28;
      tankL.scale.set(1, 1, tankScale);
      tankR.scale.set(1, 1, tankScale);

      stripeL.visible = tuning.liveryEnabled;
      stripeR.visible = tuning.liveryEnabled;
      bullbarGroup.visible = tuning.bullbar || isTitan;
      lightbarGroup.visible = tuning.lightbar || isTitan;
      exhaustGroup.visible = tuning.chromeExhaust || isTitan;
      spoilerGroup.visible = tuning.spoiler;
    }
  };

  updateVisuals(initialModel, initialTuning, companyColor);

  return {
    root,
    cabGroup,
    cabExteriorGroup,
    frontWheels,
    allWheelSpinMeshes,
    headlightLeft,
    headlightRight,
    headlightBeams,
    brakeLightMat,
    headlightLensMat,
    lightbarLensMat,
    turnLeftMat,
    turnRightMat,
    updateVisuals,
  };
}

export function buildTrailerMesh(
  cargoType: CargoType,
  trailerColor: string,
  companyColor: string
): THREE.Group {
  const root = new THREE.Group();
  if (!sharedContainerBump) sharedContainerBump = createContainerBumpTexture();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 11.8),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.74,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.04, -1.2);
  root.add(shadowPlane);

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    roughness: 0.58,
    metalness: 0.62,
  });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.28, 10.6), frameMat);
  bed.position.set(0, 1.08, -1.2);
  bed.castShadow = true;
  root.add(bed);

  // Kingpin + Retractable Landing Gear Legs (visible when unhitched!)
  const kingpin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 })
  );
  kingpin.position.set(0, 0.85, 3.0);
  root.add(kingpin);

  const landingGear = new THREE.Group();
  const legGeo = new THREE.BoxGeometry(0.14, 0.96, 0.14);
  const footGeo = new THREE.BoxGeometry(0.32, 0.08, 0.28);
  for (const lx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(legGeo, frameMat);
    leg.position.set(lx, 0.52, 1.65);
    const foot = new THREE.Mesh(footGeo, frameMat);
    foot.position.set(lx, 0.04, 1.65);
    landingGear.add(leg, foot);
  }
  root.add(landingGear);
  root.userData.landingGear = landingGear;

  // Side Underride Guard Bars & Amber Marker LEDs
  const sideBar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 4.6), frameMat);
  sideBar.position.set(0, 0.62, -1.2);
  const markerMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
  });
  for (const mz of [-4.8, -2.4, 0, 2.4]) {
    const mL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.18), markerMat);
    mL.position.set(-1.26, 1.08, mz);
    const mR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.18), markerMat);
    mR.position.set(1.26, 1.08, mz);
    root.add(mL, mR);
  }
  root.add(sideBar);

  for (let i = 0; i < 3; i++) {
    const z = -4.2 - i * 1.15;
    const wL = makeWheelAssembly(0.52, 0.38, false);
    wL.group.position.set(-1.12, 0.52, z);
    const wR = makeWheelAssembly(0.52, 0.38, false);
    wR.group.position.set(1.12, 0.52, z);
    root.add(wL.group, wR.group);
  }

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
  });
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.08), tailMat);
  tailL.position.set(-0.85, 0.95, -6.54);
  const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.08), tailMat);
  tailR.position.set(0.85, 0.95, -6.54);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.15), getSharedPlateMaterial());
  plate.position.set(0, 0.95, -6.54);
  plate.rotation.y = Math.PI;
  root.add(tailL, tailR, plate);

  if (cargoType === 'fuel') {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(1.16, 1.16, 10.1, 24),
      new THREE.MeshPhysicalMaterial({
        color: trailerColor,
        roughness: 0.16,
        metalness: 0.82,
        clearcoat: 1.0,
      })
    );
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 2.38, -1.2);
    tank.castShadow = true;
    root.add(tank);

    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 1.8, 22),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 })
    );
    stripe.rotation.x = Math.PI / 2;
    stripe.position.set(0, 2.38, 1.5);

    const catwalk = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.06, 8.6),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.4 })
    );
    catwalk.position.set(0, 3.58, -1.2);
    for (const hz of [1.8, -1.2, -4.2]) {
      const hatch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.3, 0.14, 12),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 })
      );
      hatch.position.set(0, 3.64, hz);
      root.add(hatch);
    }
    root.add(stripe, catwalk);
  } else if (cargoType === 'timber') {
    const logMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 9.6, 10), logMat);
        log.rotation.x = Math.PI / 2;
        log.position.set(-0.82 + col * 0.54, 1.48 + row * 0.46, -1.2);
        log.castShadow = true;
        root.add(log);
      }
    }
    const stakeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5, metalness: 0.4 });
    for (const sz of [2.5, -0.5, -3.5]) {
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, 0.12), stakeMat);
      sL.position.set(-1.18, 2.1, sz);
      const sR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, 0.12), stakeMat);
      sR.position.set(1.18, 2.1, sz);
      root.add(sL, sR);
    }
  } else if (cargoType === 'machinery' || cargoType === 'ore') {
    const machineMat = new THREE.MeshStandardMaterial({
      color: cargoType === 'ore' ? 0x64748b : 0xeab308,
      roughness: 0.35,
      metalness: 0.42,
    });
    const tracks = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.45, 4.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
    );
    tracks.position.set(0, 1.42, -1.2);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 3.8), machineMat);
    hull.position.set(0, 2.05, -1.2);
    hull.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.1, 1.45), machineMat);
    cabin.position.set(-0.25, 2.95, -0.9);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 3.2), machineMat);
    boom.position.set(0.35, 2.85, 1.25);
    boom.rotation.x = -0.38;
    const bucket = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.65, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 })
    );
    bucket.position.set(0.35, 2.1, 2.8);
    root.add(tracks, hull, cabin, boom, bucket);
  } else {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.48, 2.65, 10.4),
      new THREE.MeshPhysicalMaterial({
        color: trailerColor,
        bumpMap: sharedContainerBump,
        bumpScale: 0.03,
        roughness: cargoType === 'food' ? 0.25 : 0.4,
        metalness: 0.3,
        clearcoat: cargoType === 'food' ? 0.8 : 0.45,
      })
    );
    box.position.set(0, 2.55, -1.2);
    box.castShadow = true;
    box.receiveShadow = true;
    root.add(box);

    // Reefer front cooling unit
    if (cargoType === 'food') {
      const reeferUnit = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 1.25, 0.44),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 })
      );
      reeferUnit.position.set(0, 3.15, 4.18);
      const reeferGrille = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.75, 0.06),
        getSharedGrilleMaterial()
      );
      reeferGrille.position.set(0, 3.15, 4.41);
      root.add(reeferUnit, reeferGrille);
    }

    const band = new THREE.Mesh(
      new THREE.BoxGeometry(2.51, 0.45, 9.8),
      new THREE.MeshStandardMaterial({ color: companyColor, roughness: 0.35 })
    );
    band.position.set(0, 2.55, -1.2);
    root.add(band);
  }

  return root;
}

export function buildTrafficSedanMesh(paintHex: string): TrafficVehicleRig {
  const root = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 4.9),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const s = new THREE.Shape();
  s.moveTo(-2.1, 0.24);
  s.lineTo(2.1, 0.24);
  s.lineTo(2.16, 0.68);
  s.lineTo(1.18, 0.85);
  s.lineTo(0.6, 1.38);
  s.lineTo(-0.82, 1.38);
  s.lineTo(-1.42, 0.9);
  s.lineTo(-2.14, 0.8);
  s.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(s, {
    depth: 1.66,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.83);
  bodyGeo.rotateY(-Math.PI / 2);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    roughness: 0.2,
    metalness: 0.45,
    clearcoat: 1.0,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  root.add(body);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const fWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 0.08), glassMat);
  fWin.position.set(0, 1.12, 0.9);
  fWin.rotation.x = -0.68;
  const rWin = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.4, 0.08), glassMat);
  rWin.position.set(0, 1.12, -1.14);
  rWin.rotation.x = 0.68;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.32, 1.3), glassMat);
  sideGlass.position.set(0, 1.12, -0.14);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.08), getSharedGrilleMaterial());
  grille.position.set(0, 0.48, 2.2);
  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), bodyMat);
  mirrorL.position.set(-0.92, 0.94, 0.5);
  const mirrorR = mirrorL.clone();
  mirrorR.position.x = 0.92;
  root.add(fWin, rWin, sideGlass, grille, mirrorL, mirrorR);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 0.9,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.6,
  });
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.06), headlightMat);
  hlL.position.set(-0.62, 0.56, 2.2);
  const hlR = hlL.clone();
  hlR.position.x = 0.62;
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.06), brakeMat);
  tlL.position.set(-0.62, 0.62, -2.18);
  const tlR = tlL.clone();
  tlR.position.x = 0.62;
  root.add(hlL, hlR, tlL, tlR);

  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-0.86, 1.32],
    [0.86, 1.32],
    [-0.86, -1.3],
    [0.86, -1.3],
  ]) {
    const w = makeWheelAssembly(0.35, 0.22, false);
    w.group.position.set(wx, 0.35, wz);
    root.add(w.group);
    wheels.push(w.spinMesh);
  }

  return { root, wheels, headlightMat, brakeMat };
}

export function buildTrafficBusMesh(paintHex: string): TrafficVehicleRig {
  const root = new THREE.Group();
  if (!sharedBusWindows) sharedBusWindows = createBusWindowsTexture();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 10.2),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  const s = new THREE.Shape();
  s.moveTo(-4.7, 0.35);
  s.lineTo(4.6, 0.35);
  s.lineTo(4.78, 1.35);
  s.lineTo(4.52, 2.92);
  s.lineTo(4.1, 3.15);
  s.lineTo(-4.5, 3.15);
  s.lineTo(-4.72, 2.9);
  s.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(s, {
    depth: 2.34,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -1.17);
  bodyGeo.rotateY(-Math.PI / 2);

  const body = new THREE.Mesh(
    bodyGeo,
    new THREE.MeshPhysicalMaterial({ color: paintHex, roughness: 0.24, clearcoat: 0.85 })
  );
  body.castShadow = true;
  root.add(body);

  const winBand = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 1.02, 7.9),
    new THREE.MeshStandardMaterial({ map: sharedBusWindows, roughness: 0.12, metalness: 0.2 })
  );
  winBand.position.set(0, 2.15, -0.1);
  const fWindshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 1.25, 0.08),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.06, clearcoat: 1.0 })
  );
  fWindshield.position.set(0, 2.15, 4.74);
  fWindshield.rotation.x = -0.14;
  const acMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
  const ac1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 2.1), acMat);
  ac1.position.set(0, 3.3, 1.2);
  const ac2 = ac1.clone();
  ac2.position.z = -1.8;
  root.add(winBand, fWindshield, ac1, ac2);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 1.0,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.6,
  });
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), headlightMat);
  hlL.position.set(-0.84, 0.78, 4.82);
  const hlR = hlL.clone();
  hlR.position.x = 0.84;
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.08), brakeMat);
  tlL.position.set(-0.86, 0.92, -4.76);
  const tlR = tlL.clone();
  tlR.position.x = 0.86;
  root.add(hlL, hlR, tlL, tlR);

  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-1.12, 2.85],
    [1.12, 2.85],
    [-1.12, -2.55],
    [1.12, -2.55],
  ]) {
    const w = makeWheelAssembly(0.5, 0.32, false);
    w.group.position.set(wx, 0.5, wz);
    root.add(w.group);
    wheels.push(w.spinMesh);
  }

  return { root, wheels, headlightMat, brakeMat };
}

export function buildPoliceCarMesh(): PoliceCarRig {
  const root = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.2),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const s = new THREE.Shape();
  s.moveTo(-2.2, 0.26);
  s.lineTo(2.2, 0.26);
  s.lineTo(2.25, 0.72);
  s.lineTo(1.2, 0.88);
  s.lineTo(0.65, 1.44);
  s.lineTo(-0.85, 1.44);
  s.lineTo(-1.45, 0.92);
  s.lineTo(-2.2, 0.84);
  s.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(s, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.86);
  bodyGeo.rotateY(-Math.PI / 2);

  const body = new THREE.Mesh(
    bodyGeo,
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.18, clearcoat: 1.0 })
  );
  body.castShadow = true;
  root.add(body);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.24, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3 })
  );
  stripe.position.set(0, 0.68, 0);
  const yellowAccent = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.08, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 })
  );
  yellowAccent.position.set(0, 0.54, 0);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.06, clearcoat: 1.0 });
  const pFWin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.42, 0.08), glassMat);
  pFWin.position.set(0, 1.15, 0.92);
  pFWin.rotation.x = -0.68;
  const pSideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.34, 1.35), glassMat);
  pSideGlass.position.set(0, 1.15, -0.14);

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.35 });
  const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.14), darkMetal);
  pushBar.position.set(0, 0.48, 2.34);
  const rearSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.26), darkMetal);
  rearSpoiler.position.set(0, 0.96, -2.02);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), getSharedPlateMaterial());
  plate.position.set(0, 0.42, -2.26);
  plate.rotation.y = Math.PI;
  root.add(stripe, yellowAccent, pFWin, pSideGlass, pushBar, rearSpoiler, plate);

  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.2,
  });
  const blueBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.2,
  });
  const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.24), redBeaconMat);
  redLamp.position.set(-0.28, 1.56, -0.1);
  const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.24), blueBeaconMat);
  blueLamp.position.set(0.28, 1.56, -0.1);
  root.add(redLamp, blueLamp);

  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-0.9, 1.35],
    [0.9, 1.35],
    [-0.9, -1.35],
    [0.9, -1.35],
  ]) {
    const w = makeWheelAssembly(0.36, 0.24, false);
    w.group.position.set(wx, 0.36, wz);
    root.add(w.group);
    wheels.push(w.spinMesh);
  }

  return { root, redBeaconMat, blueBeaconMat, wheels };
}

export function buildBanditCarMesh(): BanditCarRig {
  const root = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 5.2),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const s = new THREE.Shape();
  s.moveTo(-2.22, 0.22);
  s.lineTo(2.26, 0.22);
  s.lineTo(2.3, 0.62);
  s.lineTo(1.22, 0.78);
  s.lineTo(0.55, 1.24);
  s.lineTo(-0.92, 1.24);
  s.lineTo(-1.58, 0.84);
  s.lineTo(-2.24, 0.76);
  s.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(s, {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.88);
  bodyGeo.rotateY(-Math.PI / 2);

  const matteBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f1115,
    roughness: 0.4,
    metalness: 0.58,
    clearcoat: 0.38,
  });
  const body = new THREE.Mesh(bodyGeo, matteBlackMat);
  body.castShadow = true;
  root.add(body);

  const tintGlass = new THREE.MeshPhysicalMaterial({
    color: 0x020617,
    roughness: 0.05,
    metalness: 0.3,
    clearcoat: 1.0,
  });
  const fWin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.38, 0.08), tintGlass);
  fWin.position.set(0, 0.98, 0.88);
  fWin.rotation.x = -0.78;
  const rWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.36, 0.08), tintGlass);
  rWin.position.set(0, 1.0, -1.24);
  rWin.rotation.x = 0.78;
  const sWin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, 1.3), tintGlass);
  sWin.position.set(0, 1.0, -0.18);

  const crimsonTrim = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.65,
  });
  const strobeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xef4444,
    emissiveIntensity: 1.2,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef2f2,
    emissive: 0xfca5a5,
    emissiveIntensity: 1.1,
  });

  const splitter = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.1, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 })
  );
  splitter.position.set(0, 0.22, 2.24);

  const redGrilleBar = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.08), crimsonTrim);
  redGrilleBar.position.set(0, 0.42, 2.31);

  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.07), headlightMat);
  hlL.position.set(-0.68, 0.5, 2.3);
  const hlR = hlL.clone();
  hlR.position.x = 0.68;

  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.08, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.7 })
  );
  wing.position.set(0, 1.02, -2.06);

  const roofStrobe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.18), strobeMat);
  roofStrobe.position.set(0, 1.32, 0.05);

  const chromeExh = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });
  const exhGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10);
  exhGeo.rotateX(Math.PI / 2);
  const exL = new THREE.Mesh(exhGeo, chromeExh);
  exL.position.set(-0.56, 0.26, -2.26);
  const exR = exL.clone();
  exR.position.x = 0.56;

  root.add(fWin, rWin, sWin, splitter, redGrilleBar, hlL, hlR, wing, roofStrobe, exL, exR);

  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-0.92, 1.38],
    [0.92, 1.38],
    [-0.92, -1.36],
    [0.92, -1.36],
  ]) {
    const w = makeWheelAssembly(0.35, 0.24, false);
    w.group.position.set(wx, 0.35, wz);
    root.add(w.group);
    wheels.push(w.spinMesh);
  }

  return { root, strobeMat, headlightMat, wheels };
}

export function buildCockpitRig(maxAniso: number): CockpitRig {
  const root = new THREE.Group();

  const dashPlastic = new THREE.MeshStandardMaterial({
    color: 0x121822,
    roughness: 0.68,
    metalness: 0.22,
  });
  const bezelTrim = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.65,
  });
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f17,
    roughness: 0.85,
  });

  const dashBase = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.56, 0.72), dashPlastic);
  dashBase.position.set(0, -0.45, 0.56);
  const dashHood = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.32), bezelTrim);
  dashHood.position.set(-0.52, -0.02, 0.34);
  root.add(dashBase, dashHood);

  const gaugeTex = createDashboardTexture(maxAniso);
  const gaugeMat = new THREE.MeshStandardMaterial({
    map: gaugeTex,
    emissiveMap: gaugeTex,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    roughness: 0.32,
  });
  const gaugePanel = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.32), gaugeMat);
  gaugePanel.position.set(-0.52, -0.14, 0.22);
  gaugePanel.rotation.y = Math.PI;
  root.add(gaugePanel);

  const needleGeo = new THREE.BoxGeometry(0.012, 0.095, 0.01);
  needleGeo.translate(0, 0.04, 0);
  const needleMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const speedNeedle = new THREE.Mesh(needleGeo, needleMat);
  speedNeedle.position.set(-0.65, -0.15, 0.21);
  root.add(speedNeedle);

  const rpmNeedle = new THREE.Mesh(needleGeo, needleMat);
  rpmNeedle.position.set(-0.39, -0.15, 0.21);
  root.add(rpmNeedle);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.52, -0.22, 0.02);
  steeringWheel.rotation.x = 0.42;

  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.022, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.52, metalness: 0.24 })
  );
  const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.032, 0.02), bezelTrim);
  const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.2, 0.02), bezelTrim);
  spokeV.position.y = -0.1;
  const centerPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.035, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 })
  );
  centerPad.rotation.x = Math.PI / 2;
  steeringWheel.add(wheelRim, spokeH, spokeV, centerPad);
  root.add(steeringWheel);

  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.12), pillarMat);
  pillarL.position.set(-1.14, 0.18, 0.65);
  const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.12), pillarMat);
  pillarR.position.set(1.14, 0.18, 0.65);
  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.24, 0.36), pillarMat);
  topHeader.position.set(0, 0.64, 0.58);
  root.add(pillarL, pillarR, topHeader);

  const cbBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.08, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 })
  );
  cbBox.position.set(0.05, 0.51, 0.48);
  root.add(cbBox);

  // Rear-View Mirror Surfaces
  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.08), pillarMat);
  mirrorL.position.set(-1.26, 0.08, 0.58);
  const mirrorSurfaceL = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.38),
    new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
  );
  mirrorSurfaceL.position.set(-1.26, 0.08, 0.53);
  mirrorSurfaceL.rotation.y = Math.PI;
  mirrorSurfaceL.scale.x = -1;

  const mirrorR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.08), pillarMat);
  mirrorR.position.set(1.26, 0.08, 0.58);
  const mirrorSurfaceR = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.38),
    new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
  );
  mirrorSurfaceR.position.set(1.26, 0.08, 0.53);
  mirrorSurfaceR.rotation.y = Math.PI;
  mirrorSurfaceR.scale.x = -1;
  root.add(mirrorL, mirrorSurfaceL, mirrorR, mirrorSurfaceR);

  const makeWiper = (x: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, -0.22, 0.72);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.55, 0.015), pillarMat);
    arm.position.y = 0.27;
    wg.add(arm);
    return wg;
  };
  const wiperLeft = makeWiper(-0.62);
  const wiperRight = makeWiper(0.32);
  root.add(wiperLeft, wiperRight);

  const rainCanvas = document.createElement('canvas');
  rainCanvas.width = 256;
  rainCanvas.height = 128;
  const rctx = rainCanvas.getContext('2d')!;
  rctx.fillStyle = 'rgba(148, 197, 255, 0.14)';
  rctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 160; i++) {
    rctx.fillStyle = 'rgba(226, 240, 255, 0.42)';
    rctx.beginPath();
    rctx.ellipse(Math.random() * 256, Math.random() * 128, 1.5, 4.5, 0.1, 0, Math.PI * 2);
    rctx.fill();
  }
  const rainTex = new THREE.CanvasTexture(rainCanvas);
  const rainOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.88),
    new THREE.MeshBasicMaterial({
      map: rainTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  rainOverlay.position.set(0, 0.14, 0.74);
  rainOverlay.visible = false;
  root.add(rainOverlay);

  const hoodMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.34, 1.62),
    new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      roughness: 0.2,
      metalness: 0.48,
      clearcoat: 1.0,
    })
  );
  hoodMesh.position.set(0, -0.44, 1.52);
  root.add(hoodMesh);

  return {
    root,
    steeringWheel,
    speedNeedle,
    rpmNeedle,
    gaugeMat,
    needleMat,
    mirrorSurfaceL,
    mirrorSurfaceR,
    wiperLeft,
    wiperRight,
    hoodMesh,
    rainOverlay,
  };
}
