import {
  BreakdownType,
  TrailerKind,
  TransmissionMode,
  TruckModelId,
  TruckTuning,
  WeatherType,
} from '../types/game';
import { getTerrainHeight, sampleRoadAt, TRUCK_CATALOG, WORLD_HALF_SIZE } from '../world/worldData';

export interface TruckInputs {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (right) to +1 (left)
  handbrake: boolean;
  shiftUp?: boolean;
  shiftDown?: boolean;
}

export interface PhysicsState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  speedMs: number;
  angularVel: number;

  // Engine & transmission
  rpm: number;
  maxRpm: number;
  gear: number; // -1 = R, 0 = N, 1..maxGears

  // Articulated trailer
  hasTrailer: boolean;
  trailerCoupled: boolean;
  trailerKind: TrailerKind | null;
  trailerYaw: number;
  trailerX: number;
  trailerY: number;
  trailerZ: number;

  // Suspension & cab dynamics
  cabPitch: number;
  cabPitchVel: number;
  cabRoll: number;
  cabRollVel: number;
  steerAngle: number;
  wheelSpin: number;

  // Consumables & condition
  fuel: number;
  maxFuel: number;
  damage: number; // 0..100
  isOffroad: boolean;
  isSecretTrail: boolean;
  terrainPitch: number;
  terrainRoll: number;
  fuelAdditiveTimer: number;
}

const GEAR_RATIOS_5 = [0, 4.1, 2.55, 1.65, 1.15, 0.84];
const GEAR_RATIOS_6 = [0, 4.4, 2.8, 1.9, 1.35, 1.0, 0.78];
const GEAR_RATIOS_8 = [0, 4.8, 3.3, 2.35, 1.75, 1.32, 1.02, 0.82, 0.68];

export function getMaxGearForTuning(gearboxLevel: number): number {
  return gearboxLevel === 1 ? 5 : gearboxLevel === 2 ? 6 : 8;
}

export function createInitialPhysicsState(
  x = 0,
  z = -960,
  yaw = Math.PI,
  fuel = 420,
  damage = 0
): PhysicsState {
  const y = getTerrainHeight(x, z);
  const trailerDist = 7.4;
  return {
    x,
    y,
    z,
    yaw,
    vx: 0,
    vz: 0,
    speedMs: 0,
    angularVel: 0,
    rpm: 750,
    maxRpm: 2600,
    gear: 1,
    hasTrailer: false,
    trailerCoupled: false,
    trailerKind: null,
    trailerYaw: yaw,
    trailerX: x - Math.sin(yaw) * trailerDist,
    trailerY: y,
    trailerZ: z - Math.cos(yaw) * trailerDist,
    cabPitch: 0,
    cabPitchVel: 0,
    cabRoll: 0,
    cabRollVel: 0,
    steerAngle: 0,
    wheelSpin: 0,
    fuel,
    maxFuel: 420,
    damage,
    isOffroad: false,
    isSecretTrail: false,
    terrainPitch: 0,
    terrainRoll: 0,
    fuelAdditiveTimer: 0,
  };
}

export function stepTruckPhysics(
  state: PhysicsState,
  inputs: TruckInputs,
  modelId: TruckModelId,
  tuning: TruckTuning,
  cargoWeightTons: number,
  dtRaw: number,
  weather: WeatherType = 'clear',
  transmissionMode: TransmissionMode = 'auto',
  breakdown: BreakdownType = 'none',
  steerSensitivity = 1.0
): { collisionIntensity: number } {
  const dt = Math.min(dtRaw, 0.05);
  const spec = TRUCK_CATALOG[modelId];
  const isCar = spec.vehicleClass === 'car';

  if (state.fuelAdditiveTimer > 0) {
    state.fuelAdditiveTimer = Math.max(0, state.fuelAdditiveTimer - dt);
  }
  const additivePowerBoost = state.fuelAdditiveTimer > 0 ? 1.1 : 1.0;

  // Tuning multipliers
  const hpMultiplier = 1 + (tuning.engineLevel - 1) * 0.25;
  const totalHp = spec.baseHp * hpMultiplier * additivePowerBoost;
  const engineForceScale = totalHp * (isCar ? 19 : 29);

  const tankCap = spec.tankBaseLiters + (tuning.tankLevel - 1) * (isCar ? 20 : 200);
  state.maxFuel = tankCap;
  state.fuel = Math.min(state.fuel, tankCap);
  state.maxRpm = isCar ? 6500 : 2600;

  const gearRatios =
    tuning.gearboxLevel === 1
      ? GEAR_RATIOS_5
      : tuning.gearboxLevel === 2
      ? GEAR_RATIOS_6
      : GEAR_RATIOS_8;
  const maxGear = gearRatios.length - 1;

  const brakeBase = isCar ? 19500 : 42000;
  const brakePower =
    (brakeBase + (tuning.suspensionLevel - 1) * (isCar ? 5500 : 14000)) *
    (1 - state.damage * 0.0025);
  const weatherGrip = weather === 'rain' ? 0.78 : weather === 'fog_ice' ? 0.62 : 1.0;
  const suvGripBonus =
    modelId === 'car_gelandewagen' || modelId === 'kraz_6443' || modelId === 'kraz_255' ? 1.28 : 1.0;
  const gripMult = (1 + (tuning.tiresLevel - 1) * 0.22) * weatherGrip * suvGripBonus;
  const suspStiffness = (isCar ? 38 : 28) + (tuning.suspensionLevel - 1) * 10;

  // Total mass (cars never attach heavy semi-trailers; unhitched trailers add zero mass)
  const effectiveTrailer = state.hasTrailer && state.trailerCoupled && !isCar;
  const trailerEmptyMass = effectiveTrailer ? 5800 : 0;
  const cargoMass = effectiveTrailer ? cargoWeightTons * 1000 : isCar ? cargoWeightTons * 250 : 0;
  const totalMass = spec.baseMassKg + trailerEmptyMass + cargoMass;

  // Forward and right unit vectors on XZ
  const fwdX = Math.sin(state.yaw);
  const fwdZ = Math.cos(state.yaw);
  const rightX = Math.cos(state.yaw);
  const rightZ = -Math.sin(state.yaw);

  let vForward = state.vx * fwdX + state.vz * fwdZ;
  let vLateral = state.vx * rightX + state.vz * rightZ;

  // Sample road surface & terrain slope
  const roadInfo = sampleRoadAt(state.x, state.z);
  state.isOffroad = roadInfo.surfaceType === 'offroad';
  state.isSecretTrail = roadInfo.isSecretTrail;

  const hFront = getTerrainHeight(state.x + fwdX * 2.5, state.z + fwdZ * 2.5);
  const hRear = getTerrainHeight(state.x - fwdX * 2.5, state.z - fwdZ * 2.5);
  const hRight = getTerrainHeight(state.x + rightX * 1.3, state.z + rightZ * 1.3);
  const hLeft = getTerrainHeight(state.x - rightX * 1.3, state.z - rightZ * 1.3);

  const targetTerrainPitch = Math.atan2(hFront - hRear, 5.0);
  const targetTerrainRoll = Math.atan2(hLeft - hRight, 2.6);
  state.terrainPitch += (targetTerrainPitch - state.terrainPitch) * Math.min(1, dt * 10);
  state.terrainRoll += (targetTerrainRoll - state.terrainRoll) * Math.min(1, dt * 10);

  let throttle = inputs.throttle;
  let brake = inputs.brake;

  if (state.fuel <= 0) {
    throttle = 0;
  }

  if (transmissionMode === 'auto') {
    if (brake > 0.1 && vForward < 0.8 && state.gear >= 0 && throttle < 0.1) {
      state.gear = -1;
    } else if (throttle > 0.1 && state.gear === -1 && vForward > -0.8) {
      state.gear = 1;
    }
  }

  let effectiveThrottle = throttle;
  let effectiveBrake = brake;

  if (state.gear === -1 && transmissionMode === 'auto') {
    effectiveThrottle = brake;
    effectiveBrake = throttle;
  }

  const wheelCircumference = isCar ? 2.1 : 3.2;
  const maxSpeedMs = (spec.maxSpeedKmh * (1 + (tuning.engineLevel - 1) * 0.08)) / 3.6;

  if (state.gear >= 1) {
    const ratio = gearRatios[Math.min(maxGear, state.gear)];
    const idleRpm = isCar ? 850 : 720;
    const rpmGain = isCar ? 115 : 62;
    const targetRpm = idleRpm + Math.abs(vForward) * ratio * rpmGain;
    state.rpm += (Math.min(state.maxRpm, targetRpm + effectiveThrottle * (isCar ? 600 : 240)) - state.rpm) * Math.min(1, dt * 8);

    const upShiftRpm = isCar ? 5600 : 2280;
    const downShiftRpm = isCar ? 2200 : 1120;
    if (transmissionMode === 'auto') {
      if (state.rpm > upShiftRpm && state.gear < maxGear && vForward > 3) {
        state.gear += 1;
      } else if (state.rpm < downShiftRpm && state.gear > 1) {
        state.gear -= 1;
      }
    }
  } else if (state.gear === -1) {
    const targetRpm = (isCar ? 950 : 780) + Math.abs(vForward) * (isCar ? 320 : 210);
    state.rpm += (Math.min(state.maxRpm * 0.85, targetRpm + effectiveThrottle * 450) - state.rpm) * Math.min(1, dt * 8);
  } else {
    state.rpm += ((isCar ? 850 : 750) + effectiveThrottle * (isCar ? 3200 : 1400) - state.rpm) * Math.min(1, dt * 6);
  }

  const rpmNorm = Math.max(0.25, Math.min(1, state.rpm / state.maxRpm));
  const torqueCurve = 0.65 + 0.55 * Math.sin(rpmNorm * Math.PI);
  const breakdownPowerMult = breakdown === 'overheat' ? 0.5 : breakdown === 'tire' ? 0.6 : 1.0;
  const effectiveMaxSpeedMs = maxSpeedMs * (breakdown === 'overheat' ? 0.48 : breakdown === 'tire' ? 0.52 : 1.0);

  let driveForce = 0;
  if (state.gear >= 1 && effectiveThrottle > 0) {
    const ratio = gearRatios[state.gear];
    driveForce =
      effectiveThrottle * engineForceScale * (ratio * 0.52) * torqueCurve * breakdownPowerMult;
    if (vForward > effectiveMaxSpeedMs) {
      driveForce *= Math.max(0, 1 - (vForward - effectiveMaxSpeedMs) * 0.5);
    }
  } else if (state.gear === -1 && effectiveThrottle > 0) {
    driveForce = -effectiveThrottle * engineForceScale * 1.45 * breakdownPowerMult;
    if (vForward < -(isCar ? 15 : 11)) driveForce = 0;
  }

  const gravityForce = -totalMass * 9.81 * Math.sin(state.terrainPitch);
  const surfaceRolling =
    roadInfo.surfaceType === 'asphalt'
      ? 0.011
      : roadInfo.surfaceType === 'dirt'
      ? isCar && modelId !== 'car_gelandewagen' ? 0.032 : 0.022
      : (isCar && modelId === 'car_gelandewagen' ? 0.035 : 0.068) / gripMult;
  const rollingResist = -Math.sign(vForward) * totalMass * 9.81 * surfaceRolling;
  const aeroDrag = -vForward * Math.abs(vForward) * (isCar ? 0.85 : 3.8);

  let brakeForce = 0;
  const totalBrakeInput = inputs.handbrake ? 1.0 : effectiveBrake;
  if (totalBrakeInput > 0.02) {
    if (Math.abs(vForward) > 0.15) {
      brakeForce = -Math.sign(vForward) * totalBrakeInput * brakePower;
    } else {
      vForward = 0;
    }
  }

  const netLongForce = driveForce + gravityForce + rollingResist + aeroDrag + brakeForce;
  const longAccel = netLongForce / totalMass;
  vForward += longAccel * dt;

  if (inputs.handbrake && Math.abs(vForward) < 0.6 && effectiveThrottle < 0.1) {
    vForward = 0;
  }

  // Steering dynamics
  const speedAbs = Math.abs(vForward);
  const maxSteerAngle = (isCar ? 0.6 : 0.54) / (1 + speedAbs * (isCar ? 0.024 : 0.032));
  const tirePull = breakdown === 'tire' && speedAbs > 2 ? -0.24 : 0;
  const scaledSteer = inputs.steer * steerSensitivity;
  const targetSteer = Math.max(-1, Math.min(1, scaledSteer + tirePull)) * maxSteerAngle;
  state.steerAngle += (targetSteer - state.steerAngle) * Math.min(1, dt * (isCar ? 11 : 8.5));

  const wheelbase = isCar ? 2.85 : 4.2;
  const targetYawRate =
    speedAbs > 0.15 ? (vForward / wheelbase) * Math.tan(state.steerAngle) : 0;

  const lateralGrip =
    (roadInfo.surfaceType === 'asphalt' ? (isCar ? 12.5 : 9.5) : roadInfo.surfaceType === 'dirt' ? 6.5 : 4.6) *
    gripMult;
  vLateral *= Math.exp(-lateralGrip * dt);

  state.angularVel += (targetYawRate - state.angularVel) * Math.min(1, dt * (isCar ? 12.5 : 10));
  state.yaw += state.angularVel * dt;

  const newFwdX = Math.sin(state.yaw);
  const newFwdZ = Math.cos(state.yaw);
  const newRightX = Math.cos(state.yaw);
  const newRightZ = -Math.sin(state.yaw);

  state.vx = newFwdX * vForward + newRightX * vLateral;
  state.vz = newFwdZ * vForward + newRightZ * vLateral;
  state.speedMs = vForward;

  state.x += state.vx * dt;
  state.z += state.vz * dt;

  let collisionIntensity = 0;
  const bound = WORLD_HALF_SIZE - 55;
  if (Math.abs(state.x) > bound) {
    state.x = Math.sign(state.x) * bound;
    state.vx *= -0.35;
    collisionIntensity = Math.max(collisionIntensity, Math.abs(vForward) * 0.05);
  }
  if (Math.abs(state.z) > bound) {
    state.z = Math.sign(state.z) * bound;
    state.vz *= -0.35;
    collisionIntensity = Math.max(collisionIntensity, Math.abs(vForward) * 0.05);
  }

  state.y = getTerrainHeight(state.x, state.z);
  state.wheelSpin += (vForward / wheelCircumference) * Math.PI * 2 * dt;

  // Fuel consumption
  if (state.fuel > 0) {
    const additiveEcon = state.fuelAdditiveTimer > 0 ? 0.8 : 1.0;
    const idleBurn = isCar ? 0.0014 : 0.0045;
    const loadBurn =
      effectiveThrottle * (isCar ? 0.016 : 0.055 + totalHp * 0.000045) * additiveEcon;
    state.fuel = Math.max(0, state.fuel - (idleBurn + loadBurn) * dt);
  }

  const isTanker = effectiveTrailer && state.trailerKind === 'tanker';
  const sloshAmp = isTanker ? 1.55 : effectiveTrailer && state.trailerKind === 'timber' ? 1.25 : 1.0;
  const targetCabPitch = Math.max(-0.075, Math.min(0.075, -longAccel * (isCar ? 0.008 : 0.012)));
  const lateralAccel = vForward * state.angularVel;
  const targetCabRoll = Math.max(-0.11, Math.min(0.11, lateralAccel * (isCar ? 0.012 : 0.016) * sloshAmp));

  const sloshDamping = isTanker ? 4.4 : 6.5;
  state.cabPitchVel += ((targetCabPitch - state.cabPitch) * suspStiffness - state.cabPitchVel * 6.5) * dt;
  state.cabPitch += state.cabPitchVel * dt;

  state.cabRollVel += ((targetCabRoll - state.cabRoll) * suspStiffness - state.cabRollVel * sloshDamping) * dt;
  state.cabRoll += state.cabRollVel * dt;

  // Articulated trailer kinematics (only pull when physically coupled!)
  if (state.hasTrailer && state.trailerCoupled && !isCar) {
    const hitchOffset = -2.2;
    const hitchX = state.x + newFwdX * hitchOffset;
    const hitchZ = state.z + newFwdZ * hitchOffset;
    const trailerAxleDist = 5.4;

    const trailerDirX = Math.sin(state.trailerYaw);
    const trailerDirZ = Math.cos(state.trailerYaw);
    const oldAxleX = state.trailerX - trailerDirX * 1.0;
    const oldAxleZ = state.trailerZ - trailerDirZ * 1.0;

    if (speedAbs > 0.05) {
      const pullX = hitchX - oldAxleX;
      const pullZ = hitchZ - oldAxleZ;
      let newTrailerYaw = Math.atan2(pullX, pullZ);

      let diff = newTrailerYaw - state.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const maxAngle = 1.08;
      if (diff > maxAngle) newTrailerYaw = state.yaw + maxAngle;
      if (diff < -maxAngle) newTrailerYaw = state.yaw - maxAngle;

      state.trailerYaw = newTrailerYaw;
    }

    const tFwdX = Math.sin(state.trailerYaw);
    const tFwdZ = Math.cos(state.trailerYaw);
    state.trailerX = hitchX - tFwdX * (trailerAxleDist * 0.55);
    state.trailerZ = hitchZ - tFwdZ * (trailerAxleDist * 0.55);
    state.trailerY = getTerrainHeight(state.trailerX, state.trailerZ);
  }

  if (collisionIntensity > 0.25) {
    state.damage = Math.min(100, state.damage + collisionIntensity * 4);
  }

  return { collisionIntensity };
}
