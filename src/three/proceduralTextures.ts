import * as THREE from 'three';

export function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#242932';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 11000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 24 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const gradL = ctx.createLinearGradient(88, 0, 198, 0);
  gradL.addColorStop(0, 'rgba(8,10,14,0)');
  gradL.addColorStop(0.5, 'rgba(8,10,14,0.38)');
  gradL.addColorStop(1, 'rgba(8,10,14,0)');
  ctx.fillStyle = gradL;
  ctx.fillRect(88, 0, 110, 512);

  const gradR = ctx.createLinearGradient(314, 0, 424, 0);
  gradR.addColorStop(0, 'rgba(8,10,14,0)');
  gradR.addColorStop(0.5, 'rgba(8,10,14,0.38)');
  gradR.addColorStop(1, 'rgba(8,10,14,0)');
  ctx.fillStyle = gradR;
  ctx.fillRect(314, 0, 110, 512);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(18, 0, 11, 512);
  ctx.fillRect(483, 0, 11, 512);

  ctx.fillStyle = '#facc15';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(251, y, 10, 52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createAsphaltBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7500; i++) {
    const v = 86 + Math.floor(Math.random() * 88);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createDirtRoadTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#634d36';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 8000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 68 + Math.floor(Math.random() * 62);
    ctx.fillStyle = `rgb(${shade},${Math.floor(shade * 0.78)},${Math.floor(shade * 0.54)})`;
    ctx.fillRect(x, y, 3, 3);
  }

  ctx.fillStyle = 'rgba(55, 38, 22, 0.38)';
  ctx.fillRect(118, 0, 70, 512);
  ctx.fillRect(324, 0, 70, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createGrilleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, 256, 256);

  // Mesh honeycomb backing
  ctx.fillStyle = '#1e293b';
  for (let y = 8; y < 248; y += 12) {
    for (let x = 8; x < 248; x += 12) {
      ctx.fillRect(x, y, 6, 6);
    }
  }

  // Polished horizontal chrome louvers
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#94a3b8');
  grad.addColorStop(0.5, '#f8fafc');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  for (let y = 18; y < 246; y += 22) {
    ctx.fillRect(12, y, 232, 7);
  }
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createTireTreadTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#171b22';
  ctx.fillRect(0, 0, 128, 256);

  ctx.fillStyle = '#080a0d';
  for (let y = 0; y < 256; y += 22) {
    ctx.fillRect(8, y, 42, 10);
    ctx.fillRect(78, y + 11, 42, 10);
  }
  ctx.fillRect(58, 0, 12, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createContainerBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < 256; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, '#505050');
    g.addColorStop(0.5, '#efefef');
    g.addColorStop(1, '#505050');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 16, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

export function createLicensePlateTexture(plate = 'АА 7742 КВ'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 28, 36);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 36, 28, 28);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 32px monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(plate, 38, 34, 210);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBusWindowsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);
  for (let x = 14; x < 490; x += 68) {
    const g = ctx.createLinearGradient(x, 12, x, 114);
    g.addColorStop(0, '#38bdf8');
    g.addColorStop(0.45, '#0c233a');
    g.addColorStop(1, '#08121e');
    ctx.fillStyle = g;
    ctx.fillRect(x, 12, 56, 104);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDashboardTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0e131b';
  ctx.fillRect(0, 0, 512, 256);

  const drawDial = (
    cx: number,
    cy: number,
    r: number,
    title: string,
    maxLabel: number,
    step: number,
    redFrom: number
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#05080d';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#334155';
    ctx.stroke();

    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.25;
    const count = maxLabel / step;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const a = startA + t * (endA - startA);
      const isRed = i * step >= redFrom;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16));
      ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
      ctx.lineWidth = 3;
      ctx.strokeStyle = isRed ? '#ef4444' : '#f8fafc';
      ctx.stroke();

      ctx.fillStyle = isRed ? '#fca5a5' : '#cbd5e1';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        String(i * step),
        cx + Math.cos(a) * (r - 30),
        cy + Math.sin(a) * (r - 30)
      );
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, cx, cy + 38);
    ctx.restore();
  };

  drawDial(145, 132, 92, 'KM/H', 180, 20, 140);
  drawDial(367, 132, 92, 'RPM x100', 30, 5, 25);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(240, 62, 32, 130);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(248, 76, 16, 8);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(248, 96, 16, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createSignSprite(
  title: string,
  subtitle: string,
  accentHex: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(11, 16, 24, 0.9)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 128, 18);
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.fillRect(22, 26, 8, 92);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(title, 46, 24, 444);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(subtitle, 46, 76, 444);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(14, 4, 1);
  return sprite;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
