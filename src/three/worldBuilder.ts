import * as THREE from 'three';
import { WeatherType } from '../types/game';
import {
  DPS_CHECKPOINTS,
  getTerrainHeight,
  HIGHWAY_SIGNS,
  ROAD_EDGES,
  ROAD_NODES,
  sampleRoadAt,
  WEIGH_STATIONS,
  WORLD_HALF_SIZE,
  WORLD_LOCATIONS,
} from '../world/worldData';
import {
  createAsphaltBumpTexture,
  createAsphaltTexture,
  createDirtRoadTexture,
  createSignSprite,
} from './proceduralTextures';
import { buildPoliceCarMesh, PoliceCarRig } from './truckBuilder';

export interface WorldEnvironmentResult {
  group: THREE.Group;
  beaconMesh: THREE.Mesh;
  beaconRing: THREE.Mesh;
  dockingHighlight: THREE.Group;
  couplingHighlight: THREE.Group;
  rainPoints: THREE.Points;
  dpsCruisers: PoliceCarRig[];
  setAtmosphere: (
    hour: number,
    weather: WeatherType,
    elapsedSec?: number,
    lightningFlash?: number
  ) => void;
  updateRain: (camX: number, camY: number, camZ: number, dt: number, weather: WeatherType) => void;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
}

export function buildWorldEnvironment(
  scene: THREE.Scene,
  maxAniso: number,
  isSoftwareGl: boolean
): WorldEnvironmentResult {
  const group = new THREE.Group();

  const skyColor = new THREE.Color(0x88b4dc);
  scene.background = skyColor;
  scene.fog = new THREE.FogExp2(0x88b4dc, 0.00085);

  const hemiLight = new THREE.HemisphereLight(0xc8e6ff, 0x3b4a2b, 0.9);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.65);
  sunLight.position.set(160, 220, 120);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 560;
  const d = 155;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Atmospheric Gradient Sky Dome scaled for 4400x4400m Ukraine map
  const skyUniforms = {
    topColor: { value: new THREE.Color(0x2563eb) },
    horizonColor: { value: new THREE.Color(0x9ec5e8) },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(2850, 28, 18),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(horizonColor, topColor, pow(h, 0.55));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  group.add(skyDome);

  const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7, fog: false });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(52, 16, 16), sunDiscMat);
  group.add(sunDisc);

  // Night Starfield Dome
  const starCount = 720;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44;
    const r = 2400;
    starPositions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPositions[i * 3 + 1] = Math.sin(phi) * r + 140;
    starPositions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 5.5,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // 1. Continuous Ukrainian Terrain Mesh (Steppe wheat tints, Carpathian rock & snow peaks)
  const segs = 180;
  const terrainSize = WORLD_HALF_SIZE * 2.25;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrass = new THREE.Color(0x3a5a32);
  const cSteppe = new THREE.Color(0x6b6d36);
  const cHill = new THREE.Color(0x4f5f40);
  const cRock = new THREE.Color(0x646c75);
  const cSnow = new THREE.Color(0xdbe4ef);
  const cSand = new THREE.Color(0x9a865b);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    const isEastSouthSteppe = x > 100 && z > -200 && Math.sin(x * 0.008) * Math.cos(z * 0.008) > 0.12;
    if (y < -0.5) tmpColor.copy(cSand);
    else if (y > 21.0) tmpColor.copy(cRock).lerp(cSnow, Math.min(1, (y - 21.0) / 8.0));
    else if (y > 11.5) tmpColor.copy(cRock);
    else if (y > 5.0) tmpColor.copy(cGrass).lerp(cHill, (y - 5.0) / 6.5);
    else if (isEastSouthSteppe) tmpColor.copy(cGrass).lerp(cSteppe, 0.55);
    else tmpColor.copy(cGrass);

    const tint = 0.91 + (Math.sin(x * 0.04) * Math.cos(z * 0.04) + 1) * 0.09;
    colors[i * 3] = tmpColor.r * tint;
    colors[i * 3 + 1] = tmpColor.g * tint;
    colors[i * 3 + 2] = tmpColor.b * tint;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0.02 })
  );
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Animated Shimmering Dnipro Reservoir & Odessa Black Sea Bay
  const waterUniforms = { uTime: { value: 0 } };
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x155270,
    roughness: 0.08,
    metalness: 0.28,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  });
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\nvarying vec3 vWaterPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed.y += sin(transformed.x * 0.06 + uTime * 1.8) * 0.16 + cos(transformed.z * 0.06 + uTime * 1.4) * 0.16;
         vWaterPos = transformed;`
      );
    shader.fragmentShader =
      `uniform float uTime;\nvarying vec3 vWaterPos;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float ripple = sin(vWaterPos.x * 0.2 + uTime * 2.1) * cos(vWaterPos.z * 0.2 - uTime * 1.8);
         diffuseColor.rgb += vec3(0.03, 0.07, 0.1) * ripple;`
      );
  };

  const dniproSea = new THREE.Mesh(new THREE.CircleGeometry(285, 48), waterMat);
  dniproSea.rotation.x = -Math.PI / 2;
  dniproSea.scale.set(0.85, 1.35, 1);
  dniproSea.position.set(180, -1.5, -220);

  const blackSeaBay = new THREE.Mesh(new THREE.PlaneGeometry(1400, 620, 24, 12), waterMat);
  blackSeaBay.rotation.x = -Math.PI / 2;
  blackSeaBay.position.set(100, -1.6, 1980);
  group.add(dniproSea, blackSeaBay);

  // 3. Road Network Ribbons with Wet-Weather Reflective Materials
  const asphaltTex = createAsphaltTexture(maxAniso);
  const asphaltBump = createAsphaltBumpTexture(maxAniso);
  const dirtTex = createDirtRoadTexture(maxAniso);
  const asphaltMats: THREE.MeshStandardMaterial[] = [];

  for (const edge of ROAD_EDGES) {
    const a = ROAD_NODES[edge.from];
    const b = ROAD_NODES[edge.to];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const steps = Math.max(10, Math.ceil(len / 20));

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const rightX = -dz / len;
    const rightZ = dx / len;
    const halfW = edge.width * 0.5;

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = a.x + dx * t;
      const cz = a.z + dz * t;
      const cy = getTerrainHeight(cx, cz) + 0.1;

      positions.push(
        cx - rightX * halfW,
        cy,
        cz - rightZ * halfW,
        cx + rightX * halfW,
        cy,
        cz + rightZ * halfW
      );
      const v = (t * len) / 14;
      uvs.push(0, v, 1, v);

      if (s < steps) {
        const base = s * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    rGeo.setIndex(indices);
    rGeo.computeVertexNormals();

    const rTex = (edge.surface === 'asphalt' ? asphaltTex : dirtTex).clone();
    rTex.needsUpdate = true;

    const rMat = new THREE.MeshStandardMaterial({
      map: rTex,
      color: edge.isSecretShortcut ? 0x6b5134 : 0xffffff,
      bumpMap: edge.surface === 'asphalt' ? asphaltBump : null,
      bumpScale: 0.04,
      roughness: edge.surface === 'asphalt' ? 0.7 : 0.94,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    if (edge.surface === 'asphalt') asphaltMats.push(rMat);

    const rMesh = new THREE.Mesh(rGeo, rMat);
    rMesh.receiveShadow = true;
    group.add(rMesh);

    if (edge.isSecretShortcut) {
      const sYaw = Math.atan2(dx, dz);
      const trailSign = createSignSprite('ЛІСОВА СРЕЗКА', 'ОБʼЇЗД ПОСТІВ ДПС', '#a3e635');
      trailSign.position.set(
        a.x + dx * 0.14 + rightX * (halfW + 1.8),
        getTerrainHeight(a.x + dx * 0.14, a.z + dz * 0.14) + 3.4,
        a.z + dz * 0.14 + rightZ * (halfW + 1.8)
      );
      trailSign.scale.set(7.8, 2.2, 1);
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.14, 3.2, 6),
        new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.9 })
      );
      post.position.set(trailSign.position.x, trailSign.position.y - 1.8, trailSign.position.z);
      post.rotation.y = sYaw;
      group.add(trailSign, post);
    }
  }

  // 3.5 Highway Guardrails + Kilometer Marker Posts + Carpathian Boulders
  const railGeo = new THREE.BoxGeometry(0.14, 0.55, 6.2);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.35 });
  const guardRails = new THREE.InstancedMesh(railGeo, railMat, 420);

  const kmPostGeo = new THREE.CylinderGeometry(0.1, 0.12, 1.35, 8);
  kmPostGeo.translate(0, 0.67, 0);
  const kmPostMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const kmCapGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.28, 8);
  kmCapGeo.translate(0, 1.25, 0);
  const kmCapMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 });
  const kmPosts = new THREE.InstancedMesh(kmPostGeo, kmPostMat, 360);
  const kmCaps = new THREE.InstancedMesh(kmCapGeo, kmCapMat, 360);

  const grDummy = new THREE.Object3D();
  let grIdx = 0;
  let kmIdx = 0;
  for (const edge of ROAD_EDGES) {
    if (edge.surface !== 'asphalt') continue;
    const a = ROAD_NODES[edge.from];
    const b = ROAD_NODES[edge.to];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const rightX = -dz / len;
    const rightZ = dx / len;
    const edgeYaw = Math.atan2(dx, dz);
    const halfW = edge.width * 0.5 + 0.65;
    const ay = getTerrainHeight(a.x, a.z);
    const by = getTerrainHeight(b.x, b.z);
    const isMountain = ay > 4.5 || by > 4.5;

    const postSteps = Math.floor(len / 110);
    for (let s = 1; s < postSteps && kmIdx < 356; s++) {
      const t = s / postSteps;
      for (const side of [-1, 1]) {
        if (kmIdx >= 360) break;
        const px = a.x + dx * t + rightX * (halfW + 0.85) * side;
        const pz = a.z + dz * t + rightZ * (halfW + 0.85) * side;
        const py = getTerrainHeight(px, pz);
        grDummy.position.set(px, py, pz);
        grDummy.rotation.set(0, edgeYaw, 0);
        grDummy.scale.set(1, 1, 1);
        grDummy.updateMatrix();
        kmPosts.setMatrixAt(kmIdx, grDummy.matrix);
        kmCaps.setMatrixAt(kmIdx, grDummy.matrix);
        kmIdx++;
      }
    }

    if (isMountain) {
      const segsRail = Math.floor(len / 6.2);
      for (let s = 2; s < segsRail - 2 && grIdx < 416; s++) {
        const t = s / segsRail;
        for (const side of [-1, 1]) {
          if (grIdx >= 420) break;
          const rx = a.x + dx * t + rightX * halfW * side;
          const rz = a.z + dz * t + rightZ * halfW * side;
          const ry = getTerrainHeight(rx, rz);
          grDummy.position.set(rx, ry + 0.52, rz);
          grDummy.rotation.set(0, edgeYaw, 0);
          grDummy.scale.set(1, 1, 1);
          grDummy.updateMatrix();
          guardRails.setMatrixAt(grIdx, grDummy.matrix);
          grIdx++;
        }
      }
    }
  }
  guardRails.count = grIdx;
  kmPosts.count = kmIdx;
  kmCaps.count = kmIdx;
  guardRails.computeBoundingSphere();
  kmPosts.computeBoundingSphere();
  kmCaps.computeBoundingSphere();
  group.add(guardRails, kmPosts, kmCaps);

  // Carpathian & Highland Boulders
  const rockGeo = new THREE.DodecahedronGeometry(2.1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x575d66, roughness: 0.92, metalness: 0.05 });
  const rockCount = 150;
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  let rPlaced = 0;
  let rTries = 0;
  while (rPlaced < rockCount && rTries < 3000) {
    rTries++;
    const x = -2100 + Math.random() * 4200;
    const z = -2100 + Math.random() * 4200;
    const road = sampleRoadAt(x, z);
    if (road.distanceToRoad < road.roadHalfWidth + 12) continue;
    let nearLoc = false;
    for (const loc of WORLD_LOCATIONS) {
      if (Math.hypot(x - loc.x, z - loc.z) < loc.radius + 16) {
        nearLoc = true;
        break;
      }
    }
    if (nearLoc) continue;
    const y = getTerrainHeight(x, z);
    if (y < 4.5) continue;
    const s = 0.8 + Math.random() * 2.1;
    grDummy.position.set(x, y + s * 0.4, z);
    grDummy.rotation.set(Math.random(), Math.random() * Math.PI, Math.random());
    grDummy.scale.set(s * 1.25, s * 0.78, s);
    grDummy.updateMatrix();
    rocks.setMatrixAt(rPlaced, grDummy.matrix);
    rPlaced++;
  }
  rocks.count = rPlaced;
  rocks.computeBoundingSphere();
  group.add(rocks);

  // 4. Multi-Tier Instanced Pine & Oak Forest across 4400x4400m
  const treeCount = 860;
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.56, 4.6, 7);
  trunkGeo.translate(0, 2.3, 0);
  const trunks = new THREE.InstancedMesh(
    trunkGeo,
    new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.95 }),
    treeCount
  );

  const crownLowGeo = new THREE.ConeGeometry(3.0, 5.6, 7);
  crownLowGeo.translate(0, 5.7, 0);
  const crownTopGeo = new THREE.ConeGeometry(2.1, 5.4, 7);
  crownTopGeo.translate(0, 8.9, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x264d2b, roughness: 0.88 });
  const crownsLow = new THREE.InstancedMesh(crownLowGeo, crownMat, treeCount);
  const crownsTop = new THREE.InstancedMesh(crownTopGeo, crownMat, treeCount);
  crownsLow.castShadow = !isSoftwareGl;
  crownsTop.castShadow = !isSoftwareGl;

  const dummy = new THREE.Object3D();
  const treeTint = new THREE.Color();
  let placed = 0;
  let attempts = 0;

  while (placed < treeCount && attempts < 10000) {
    attempts++;
    const x = (Math.random() - 0.5) * 4250;
    const z = (Math.random() - 0.5) * 4250;
    if (z > 1640) continue; // skip Odessa bay water

    const y = getTerrainHeight(x, z);
    if (y < -1.2) continue; // skip river/lake water

    const road = sampleRoadAt(x, z);
    if (road.distanceToRoad < road.roadHalfWidth + 12) continue;

    let nearLoc = false;
    for (const loc of WORLD_LOCATIONS) {
      if (Math.hypot(x - loc.x, z - loc.z) < loc.radius + 16) {
        nearLoc = true;
        break;
      }
    }
    if (nearLoc) continue;

    const scale = 0.86 + Math.random() * 0.72;
    dummy.position.set(x, y, z);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();

    trunks.setMatrixAt(placed, dummy.matrix);
    crownsLow.setMatrixAt(placed, dummy.matrix);
    crownsTop.setMatrixAt(placed, dummy.matrix);
    treeTint.setHSL(0.3 + (Math.random() - 0.5) * 0.05, 0.36, 0.22 + Math.random() * 0.11);
    crownsLow.setColorAt(placed, treeTint);
    crownsTop.setColorAt(placed, treeTint);
    placed++;
  }
  trunks.count = placed;
  crownsLow.count = placed;
  crownsTop.count = placed;
  trunks.computeBoundingSphere();
  crownsLow.computeBoundingSphere();
  crownsTop.computeBoundingSphere();
  group.add(trunks, crownsLow, crownsTop);

  // 5. Locations + Night Streetlamps
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x242a34,
    roughness: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.2,
  });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 });

  for (const loc of WORLD_LOCATIONS) {
    const locGroup = new THREE.Group();
    locGroup.position.set(loc.x, loc.y, loc.z);

    const pad = new THREE.Mesh(new THREE.CircleGeometry(loc.radius * 0.85, 28), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.08;
    pad.receiveShadow = true;
    locGroup.add(pad);

    for (const lx of [-18, 18]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.5, 8), poleMat);
      pole.position.set(lx, 3.75, -10);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.4), lampBulbMat);
      bulb.position.set(lx, 7.5, -9.6);
      locGroup.add(pole, bulb);
    }

    if (loc.type === 'city') {
      const whMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.45 });
      const dxOff = loc.dockOffsetX ?? -24;
      const dzOff = loc.dockOffsetZ ?? 24;

      const wh = new THREE.Mesh(new THREE.BoxGeometry(20, 9, 10), whMat);
      wh.position.set(dxOff, 4.5, dzOff - 12);
      wh.castShadow = true;
      const whRoof = new THREE.Mesh(new THREE.BoxGeometry(21, 0.8, 11), roofMat);
      whRoof.position.set(dxOff, 9.3, dzOff - 12);

      const doorMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5, metalness: 0.4 });
      const door = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.8, 0.25), doorMat);
      door.position.set(dxOff, 2.5, dzOff - 6.95);

      const bayBorderMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
      const bayFrameL = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 11.5), bayBorderMat);
      bayFrameL.rotation.x = -Math.PI / 2;
      bayFrameL.position.set(dxOff - 3.6, 0.14, dzOff);
      const bayFrameR = bayFrameL.clone();
      bayFrameR.position.x = dxOff + 3.6;
      const bayFrameBack = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 0.35), bayBorderMat);
      bayFrameBack.rotation.x = -Math.PI / 2;
      bayFrameBack.position.set(dxOff, 0.14, dzOff - 5.6);

      const bollardGeo = new THREE.CylinderGeometry(0.18, 0.2, 1.3, 8);
      const bollardMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.4 });
      const bL = new THREE.Mesh(bollardGeo, bollardMat);
      bL.position.set(dxOff - 3.8, 0.65, dzOff - 5.6);
      const bR = bL.clone();
      bR.position.x = dxOff + 3.8;

      const office = new THREE.Mesh(
        new THREE.BoxGeometry(10, 6.5, 10),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 })
      );
      office.position.set(18, 3.25, -14);
      office.castShadow = true;

      const siloMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.35 });
      const silo1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 12, 14), siloMat);
      silo1.position.set(25, 6, -20);
      const silo2 = silo1.clone();
      silo2.position.set(31, 6, -20);

      const craneMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.5, roughness: 0.45 });
      const craneMast = new THREE.Mesh(new THREE.BoxGeometry(1.1, 22, 1.1), craneMat);
      craneMast.position.set(28, 11, -6);
      const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(18, 0.9, 0.9), craneMat);
      craneBoom.position.set(22, 21.8, -6);
      craneBoom.rotation.y = 0.35;

      const zoneRing = new THREE.Mesh(
        new THREE.RingGeometry(6.5, 7.6, 28),
        new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
      );
      zoneRing.rotation.x = -Math.PI / 2;
      zoneRing.position.set(0, 0.14, 0);

      const sign = createSignSprite(loc.name, 'БАЗА ВАНТАЖІВ', '#22c55e');
      sign.position.set(0, 14, -14);
      locGroup.add(
        wh,
        whRoof,
        door,
        bayFrameL,
        bayFrameR,
        bayFrameBack,
        bL,
        bR,
        office,
        silo1,
        silo2,
        craneMast,
        craneBoom,
        zoneRing,
        sign
      );
    } else if (loc.type === 'parking') {
      const angle = loc.parkingAngle ?? 0;
      const bayLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      for (let b = 0; b < 3; b++) {
        const offset = (b - 1) * 10.5;
        const bx = Math.cos(angle) * offset;
        const bz = -Math.sin(angle) * offset;
        const bayRect = new THREE.Mesh(new THREE.RingGeometry(3.8, 4.2, 4), bayLineMat);
        bayRect.rotation.x = -Math.PI / 2;
        bayRect.rotation.z = Math.PI / 4 + angle;
        bayRect.position.set(bx, 0.13, bz);
        locGroup.add(bayRect);
      }

      const diner = new THREE.Mesh(
        new THREE.BoxGeometry(9, 4.2, 6),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 })
      );
      diner.position.set(0, 2.1, -18);
      diner.castShadow = true;

      const sign = createSignSprite(loc.name, 'СТОЯНКА · СОН І НАЙМ', '#38bdf8');
      sign.position.set(0, 11.5, -16);
      locGroup.add(diner, sign);
    } else if (loc.type === 'sto') {
      const hangar = new THREE.Mesh(
        new THREE.BoxGeometry(16, 7.5, 14),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.58 })
      );
      hangar.position.set(0, 3.75, -14);
      hangar.castShadow = true;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(16.2, 1.1, 14.2),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
      );
      stripe.position.set(0, 6.2, -14);

      const zoneRing = new THREE.Mesh(
        new THREE.RingGeometry(5.5, 6.4, 24),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
      );
      zoneRing.rotation.x = -Math.PI / 2;
      zoneRing.position.set(0, 0.14, 2);

      const sign = createSignSprite(loc.name, 'СТО · ТЮНІНГ ТА АВТОСАЛОН', '#f59e0b');
      sign.position.set(0, 12.5, -12);
      locGroup.add(hangar, stripe, zoneRing, sign);
    } else if (loc.type === 'gas') {
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(16, 0.7, 10),
        new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 })
      );
      canopy.position.set(0, 5.8, -6);
      canopy.castShadow = true;
      const colGeo = new THREE.CylinderGeometry(0.28, 0.28, 5.8, 10);
      const colMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5 });
      const c1 = new THREE.Mesh(colGeo, colMat);
      c1.position.set(-5.5, 2.9, -6);
      const c2 = new THREE.Mesh(colGeo, colMat);
      c2.position.set(5.5, 2.9, -6);

      const pump1 = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 2.1, 0.8),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      pump1.position.set(-2.5, 1.05, -6);
      const pump2 = pump1.clone();
      pump2.position.set(2.5, 1.05, -6);

      const sign = createSignSprite(loc.name, 'АЗС · ДИЗЕЛЬ ТА А-95', '#fb7185');
      sign.position.set(0, 10.5, -6);
      locGroup.add(canopy, c1, c2, pump1, pump2, sign);
    }

    group.add(locGroup);
  }

  // 6. DPS Police Checkpoints
  const dpsCruisers: PoliceCarRig[] = [];
  for (const post of DPS_CHECKPOINTS) {
    const postGrp = new THREE.Group();
    const py = getTerrainHeight(post.x, post.z);
    postGrp.position.set(post.x, py, post.z);
    postGrp.rotation.y = post.yaw;

    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 3.2, 3.4),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 })
    );
    booth.position.set(9.5, 1.6, 0);
    booth.castShadow = true;

    const blueBand = new THREE.Mesh(
      new THREE.BoxGeometry(4.28, 0.55, 3.48),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 })
    );
    blueBand.position.set(9.5, 2.35, 0);

    const sign = createSignSprite(post.name, `РАДАР · ЛІМІТ ${post.speedLimitKmh} КМ/ГОД`, '#3b82f6');
    sign.position.set(9.5, 6.2, 0);
    sign.scale.set(10, 2.8, 1);

    const cruiser = buildPoliceCarMesh();
    cruiser.root.position.set(-9.5, 0, 2);
    dpsCruisers.push(cruiser);

    postGrp.add(booth, blueBand, sign, cruiser.root);
    group.add(postGrp);
  }

  // 7. Weigh Stations
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.4 });
  for (const ws of WEIGH_STATIONS) {
    const wGrp = new THREE.Group();
    const wy = getTerrainHeight(ws.x, ws.z);
    wGrp.position.set(ws.x, wy, ws.z);
    wGrp.rotation.y = ws.yaw;

    const colGeo = new THREE.BoxGeometry(0.65, 6.4, 0.65);
    const colL = new THREE.Mesh(colGeo, gantryMat);
    colL.position.set(-7.2, 3.2, 0);
    const colR = new THREE.Mesh(colGeo, gantryMat);
    colR.position.set(7.2, 3.2, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.9, 0.9), gantryMat);
    beam.position.set(0, 6.4, 0);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.08, 6.5),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 })
    );
    pad.position.set(0, 0.11, 0);

    const sign = createSignSprite(ws.name, `ВАГОВИЙ КОНТРОЛЬ · ДО ${ws.maxAllowedTons} Т`, '#facc15');
    sign.position.set(0, 9.2, 0);
    sign.scale.set(11, 3.0, 1);

    wGrp.add(colL, colR, beam, pad, sign);
    group.add(wGrp);
  }

  // 7.5 Carpathian Mountain Tunnel (yaremche -> bukovel) + Dnipro Truss Bridge (uman_n -> kremenchuk)
  const nYarem = ROAD_NODES['yaremche'];
  const nBuko = ROAD_NODES['bukovel'];
  if (nYarem && nBuko) {
    const midX = (nYarem.x + nBuko.x) * 0.5;
    const midZ = (nYarem.z + nBuko.z) * 0.5;
    const midY = getTerrainHeight(midX, midZ);
    const tYaw = Math.atan2(nBuko.x - nYarem.x, nBuko.z - nYarem.z);

    const tunnelGrp = new THREE.Group();
    tunnelGrp.position.set(midX, midY, midZ);
    tunnelGrp.rotation.y = tYaw;

    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, side: THREE.DoubleSide });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.95 });
    const archGeo = new THREE.CylinderGeometry(8.2, 8.6, 92, 18, 1, true, 0, Math.PI);
    archGeo.rotateZ(Math.PI / 2);
    archGeo.rotateY(Math.PI / 2);
    const arch = new THREE.Mesh(archGeo, concreteMat);
    arch.position.set(0, 1.8, 0);
    arch.receiveShadow = true;

    const portalWallGeo = new THREE.BoxGeometry(21, 10, 2.2);
    const portal1 = new THREE.Mesh(portalWallGeo, rockMat);
    portal1.position.set(0, 7.6, -45);
    const portal2 = portal1.clone();
    portal2.position.z = 45;

    const moundGeo = new THREE.CylinderGeometry(12, 16.5, 88, 10);
    moundGeo.rotateX(Math.PI / 2);
    const mound = new THREE.Mesh(moundGeo, rockMat);
    mound.position.set(0, 4.4, 0);
    mound.scale.set(1.25, 0.72, 1);

    const tSign = createSignSprite('КАРПАТСЬКИЙ ТУНЕЛЬ · 92 М', 'УВІМКНІТЬ БЛИЖНЄ СВІТЛО ФАР', '#f59e0b');
    tSign.position.set(0, 11.4, 47);
    tSign.scale.set(10, 2.6, 1);

    const tLampMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf97316,
      emissiveIntensity: 2.0,
    });
    for (let tz = -36; tz <= 36; tz += 18) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 0.5), tLampMat);
      tl.position.set(0, 7.8, tz);
      tunnelGrp.add(tl);
    }

    tunnelGrp.add(arch, portal1, portal2, mound, tSign);
    group.add(tunnelGrp);
  }

  // Dnipro Steel Truss Bridge across uman_n -> kremenchuk
  const rUman = ROAD_NODES['uman_n'];
  const rKrem = ROAD_NODES['kremenchuk'];
  if (rUman && rKrem) {
    const bx = (rUman.x + rKrem.x) * 0.5 + 80;
    const bz = (rUman.z + rKrem.z) * 0.5 + 45;
    const by = getTerrainHeight(bx, bz);
    const bYaw = Math.atan2(rKrem.x - rUman.x, rKrem.z - rUman.z);

    const bridgeGrp = new THREE.Group();
    bridgeGrp.position.set(bx, by, bz);
    bridgeGrp.rotation.y = bYaw;

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.72, roughness: 0.35 });
    const concreteBridgeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.5, 58), concreteBridgeMat);
    deck.position.set(0, 0.02, 0);
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, 58), steelMat);
    railL.position.set(-7.1, 0.8, 0);
    const railR = railL.clone();
    railR.position.x = 7.1;

    const archTopL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 52), steelMat);
    archTopL.position.set(-7.1, 5.4, 0);
    const archTopR = archTopL.clone();
    archTopR.position.x = 7.1;

    const pierGeo = new THREE.BoxGeometry(13.0, 5.0, 2.6);
    const pier1 = new THREE.Mesh(pierGeo, concreteBridgeMat);
    pier1.position.set(0, -2.5, -16);
    const pier2 = pier1.clone();
    pier2.position.z = 16;

    bridgeGrp.add(deck, railL, railR, archTopL, archTopR, pier1, pier2);
    group.add(bridgeGrp);
  }

  // Highway Directional Gantry Signs
  for (const hs of HIGHWAY_SIGNS) {
    const sg = new THREE.Group();
    const sy = getTerrainHeight(hs.x, hs.z);
    sg.position.set(hs.x, sy, hs.z);
    sg.rotation.y = hs.yaw;

    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.2, 8), poleMat);
    pL.position.set(-3.2, 3.1, 0);
    const pR = pL.clone();
    pR.position.x = 3.2;

    const board = createSignSprite(hs.title, hs.subtitle, '#22c55e');
    board.position.set(0, 5.4, 0);
    board.scale.set(9.8, 2.6, 1);

    sg.add(pL, pR, board);
    group.add(sg);
  }

  // 8. Destination Sky Beacon
  const beaconMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 3.0, 110, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beaconMesh.visible = false;
  group.add(beaconMesh);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(7.2, 8.8, 32),
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.visible = false;
  group.add(beaconRing);

  // 8.5 Active Destination 3D Docking Bay Highlight (+35% precision parking zone)
  const dockingHighlight = new THREE.Group();
  const dhMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dhFloor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 11.4), dhMat);
  dhFloor.rotation.x = -Math.PI / 2;
  dhFloor.position.y = 0.2;
  const dhBorder = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 5.4, 4),
    new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide })
  );
  dhBorder.rotation.x = -Math.PI / 2;
  dhBorder.rotation.z = Math.PI / 4;
  dhBorder.position.y = 0.24;
  const dhSign = createSignSprite('ДОК-ЗОНА +35%', 'ЗАЇДЬТЕ ЗАДОМ АБО ТОЧНО В РАМКУ', '#34d399');
  dhSign.position.set(0, 5.2, -5);
  dhSign.scale.set(9.8, 2.5, 1);
  dockingHighlight.add(dhFloor, dhBorder, dhSign);
  dockingHighlight.visible = false;
  group.add(dockingHighlight);

  // 8.6 Trailer Kingpin Coupling Highlight Ring
  const couplingHighlight = new THREE.Group();
  const cpRing = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.3, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
  );
  cpRing.rotation.x = -Math.PI / 2;
  cpRing.position.y = 0.24;
  const cpSign = createSignSprite('ПРИЧІП ОЧІКУЄ', 'ПІДʼЇДЬТЕ ЗАДНІМ ХОДОМ ДО ШКВОРНЯ', '#f59e0b');
  cpSign.position.set(0, 4.4, 0);
  cpSign.scale.set(8.6, 2.2, 1);
  couplingHighlight.add(cpRing, cpSign);
  couplingHighlight.visible = false;
  group.add(couplingHighlight);

  // 9. 3D Falling Rain Particle Cloud
  const rainCount = 1000;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 68;
    rainPos[i * 3 + 1] = Math.random() * 28;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 68;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainPoints = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.25,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
  );
  rainPoints.visible = false;
  group.add(rainPoints);

  scene.add(group);

  const dayTop = new THREE.Color(0x2563eb);
  const dayHorizon = new THREE.Color(0x9ec5e8);
  const sunsetTop = new THREE.Color(0x4c1d95);
  const sunsetHorizon = new THREE.Color(0xea580c);
  const nightTop = new THREE.Color(0x030712);
  const nightHorizon = new THREE.Color(0x0f172a);
  const rainCol = new THREE.Color(0x475569);
  const fogCol = new THREE.Color(0x94a3b8);

  const tmpTop = new THREE.Color();
  const tmpHorizon = new THREE.Color();

  const setAtmosphere = (
    hour: number,
    weather: WeatherType,
    elapsedSec = 0,
    lightningFlash = 0
  ) => {
    waterUniforms.uTime.value = elapsedSec;
    const h = ((hour % 24) + 24) % 24;
    const sunAngle = ((h - 6) / 12) * Math.PI;
    const isDay = h >= 6 && h <= 19;

    if (h >= 6 && h < 8) {
      const t = (h - 6) / 2;
      tmpTop.copy(nightTop).lerp(sunsetTop, t);
      tmpHorizon.copy(nightHorizon).lerp(sunsetHorizon, t);
    } else if (h >= 8 && h < 10) {
      const t = (h - 8) / 2;
      tmpTop.copy(sunsetTop).lerp(dayTop, t);
      tmpHorizon.copy(sunsetHorizon).lerp(dayHorizon, t);
    } else if (h >= 10 && h < 17) {
      tmpTop.copy(dayTop);
      tmpHorizon.copy(dayHorizon);
    } else if (h >= 17 && h < 19.5) {
      const t = (h - 17) / 2.5;
      tmpTop.copy(dayTop).lerp(sunsetTop, t);
      tmpHorizon.copy(dayHorizon).lerp(sunsetHorizon, t);
    } else if (h >= 19.5 && h < 21.5) {
      const t = (h - 19.5) / 2;
      tmpTop.copy(sunsetTop).lerp(nightTop, t);
      tmpHorizon.copy(sunsetHorizon).lerp(nightHorizon, t);
    } else {
      tmpTop.copy(nightTop);
      tmpHorizon.copy(nightHorizon);
    }

    if (weather === 'rain') {
      tmpTop.lerp(rainCol, isDay ? 0.72 : 0.4);
      tmpHorizon.lerp(rainCol, isDay ? 0.72 : 0.4);
    } else if (weather === 'fog_ice') {
      tmpTop.lerp(fogCol, isDay ? 0.8 : 0.45);
      tmpHorizon.lerp(fogCol, isDay ? 0.85 : 0.45);
    }

    if (lightningFlash > 0.01) {
      tmpTop.lerp(new THREE.Color(0xe0f2fe), Math.min(0.85, lightningFlash));
      tmpHorizon.lerp(new THREE.Color(0xf8fafc), Math.min(0.7, lightningFlash));
    }

    skyUniforms.topColor.value.copy(tmpTop);
    skyUniforms.horizonColor.value.copy(tmpHorizon);
    (scene.background as THREE.Color).copy(tmpHorizon);

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(tmpHorizon);
      scene.fog.density =
        weather === 'fog_ice' ? 0.0036 : weather === 'rain' ? 0.0018 : 0.00075;
    }

    // Wet asphalt specular reflection during rain!
    const targetRough = weather === 'rain' ? 0.25 : 0.7;
    const targetMetal = weather === 'rain' ? 0.32 : 0.06;
    for (const am of asphaltMats) {
      am.roughness = targetRough;
      am.metalness = targetMetal;
    }

    const sunX = Math.cos(sunAngle) * 1850;
    const sunY = Math.sin(sunAngle) * 1250;
    sunDisc.position.set(sunX, isDay ? Math.max(55, sunY) : 680, -1450);
    sunDiscMat.color.setHex(isDay ? (h > 17 || h < 8 ? 0xfb923c : 0xfef3c7) : 0xe2e8f0);
    sunDisc.scale.setScalar(isDay ? 1 : 0.55);

    const elev = Math.max(0.12, Math.sin(sunAngle));
    const weatherDim = weather === 'clear' ? 1.0 : 0.65;
    sunLight.intensity =
      (isDay ? 0.55 + elev * 1.15 : 0.2) * weatherDim + lightningFlash * 2.4;
    sunLight.color.setHex(
      lightningFlash > 0.2 ? 0xe0f2fe : isDay ? (h > 17 || h < 8 ? 0xffb37a : 0xfff3d8) : 0x64748b
    );
    hemiLight.intensity = (isDay ? 0.85 : 0.3) * weatherDim + lightningFlash * 0.9;

    starMat.opacity = !isDay && weather === 'clear' ? 0.92 : 0;
    lampBulbMat.emissiveIntensity = isDay ? 0.15 : 2.1;
  };

  const updateRain = (
    camX: number,
    camY: number,
    camZ: number,
    dt: number,
    weather: WeatherType
  ) => {
    rainPoints.visible = weather === 'rain';
    if (weather !== 'rain') return;
    rainPoints.position.set(camX, camY - 12, camZ);
    const arr = rainGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < rainCount; i++) {
      arr[i * 3 + 1] -= 32 * dt;
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 28;
    }
    rainGeo.attributes.position.needsUpdate = true;
  };

  return {
    group,
    beaconMesh,
    beaconRing,
    dockingHighlight,
    couplingHighlight,
    rainPoints,
    dpsCruisers,
    setAtmosphere,
    updateRain,
    sunLight,
    hemiLight,
  };
}
