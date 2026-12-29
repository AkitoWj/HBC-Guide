import * as THREE from 'three';

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function tileableNoise(x, y, period) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const wrap = (n) => ((n % period) + period) % period;

  const a = hash2D(wrap(xi), wrap(yi));
  const b = hash2D(wrap(xi + 1), wrap(yi));
  const c = hash2D(wrap(xi), wrap(yi + 1));
  const d = hash2D(wrap(xi + 1), wrap(yi + 1));

  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

function fbmTileable(u, v, basePeriod = 4, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * tileableNoise(u * basePeriod * freq, v * basePeriod * freq, basePeriod * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function configureTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createWatercolorTextures() {
  // 1. Cold-press watercolor paper grain (grayscale + fiber tooth)
  const paperCanvas = document.createElement('canvas');
  paperCanvas.width = 512;
  paperCanvas.height = 512;
  const pCtx = paperCanvas.getContext('2d');
  const pImg = pCtx.createImageData(512, 512);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const u = x / 512;
      const v = y / 512;
      const coarse = fbmTileable(u, v, 8, 3);
      const fine = fbmTileable(u, v, 24, 2);
      const val = Math.floor(Math.max(0, Math.min(255, (coarse * 0.64 + fine * 0.36) * 255)));
      const idx = (y * 512 + x) * 4;
      pImg.data[idx] = val;
      pImg.data[idx + 1] = Math.floor(val * 0.99);
      pImg.data[idx + 2] = Math.floor(val * 0.95);
      pImg.data[idx + 3] = 255;
    }
  }
  pCtx.putImageData(pImg, 0, 0);
  // Subtle organic paper fibers
  pCtx.strokeStyle = 'rgba(130, 118, 100, 0.08)';
  pCtx.lineWidth = 0.8;
  for (let i = 0; i < 650; i++) {
    const sx = hash2D(i, 1.3) * 512;
    const sy = hash2D(i, 7.9) * 512;
    const ang = hash2D(i, 3.7) * Math.PI * 2;
    const len = 6 + hash2D(i, 9.1) * 18;
    pCtx.beginPath();
    pCtx.moveTo(sx, sy);
    pCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    pCtx.stroke();
  }
  const paperGrain = configureTexture(paperCanvas, 1, 1, false);

  // 2. Organic pigment wash noise texture (used world-space in watercolorMaterial)
  const washCanvas = document.createElement('canvas');
  washCanvas.width = 256;
  washCanvas.height = 256;
  const wCtx = washCanvas.getContext('2d');
  const wImg = wCtx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = x / 256;
      const v = y / 256;
      const r = fbmTileable(u, v, 4, 4);
      const g = fbmTileable(u + 0.31, v + 0.17, 6, 3);
      const b = fbmTileable(u + 0.67, v + 0.53, 8, 3);
      const idx = (y * 256 + x) * 4;
      wImg.data[idx] = Math.floor(r * 255);
      wImg.data[idx + 1] = Math.floor(g * 255);
      wImg.data[idx + 2] = Math.floor(b * 255);
      wImg.data[idx + 3] = 255;
    }
  }
  wCtx.putImageData(wImg, 0, 0);
  const pigmentWash = configureTexture(washCanvas, 1, 1, false);

  // 3. Soft hand-painted red-brick watercolor texture
  const brickCanvas = document.createElement('canvas');
  brickCanvas.width = 512;
  brickCanvas.height = 512;
  const bCtx = brickCanvas.getContext('2d');
  bCtx.fillStyle = '#e8dfd4'; // warm cream mortar wash
  bCtx.fillRect(0, 0, 512, 512);
  const rows = 16;
  const cols = 8;
  const bh = 512 / rows;
  const bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset + 2.5;
      const y = r * bh + 2.5;
      const rnd = hash2D(c + r * 17.3, r * 3.1);
      const rnd2 = hash2D(c * 5.1, r + 9.7);
      const cr = Math.floor(172 + (rnd - 0.5) * 34);
      const cg = Math.floor(104 + (rnd2 - 0.5) * 26);
      const cb = Math.floor(86 + (rnd - 0.5) * 22);
      bCtx.fillStyle = `rgba(${cr},${cg},${cb},0.88)`;
      bCtx.fillRect(x, y, bw - 5, bh - 5);
      // subtle darker watercolor bloom edge inside each brick
      bCtx.strokeStyle = `rgba(${cr - 28},${cg - 22},${cb - 18},0.28)`;
      bCtx.lineWidth = 1.2;
      bCtx.strokeRect(x + 0.5, y + 0.5, bw - 6, bh - 6);
      // slight sunlit wash corner
      bCtx.fillStyle = 'rgba(252,246,236,0.12)';
      bCtx.fillRect(x + 2, y + 1.5, (bw - 8) * 0.65, (bh - 8) * 0.38);
    }
  }
  const brickWash = configureTexture(brickCanvas, 1, 1, true);

  // 4. Warm cream-grey terrazzo floor texture (Sanctuary)
  const terCanvas = document.createElement('canvas');
  terCanvas.width = 512;
  terCanvas.height = 512;
  const tCtx = terCanvas.getContext('2d');
  tCtx.fillStyle = '#ddd6ca';
  tCtx.fillRect(0, 0, 512, 512);
  // Subtle large tile seams
  tCtx.strokeStyle = 'rgba(130, 120, 108, 0.22)';
  tCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    tCtx.beginPath();
    tCtx.moveTo(i, 0);
    tCtx.lineTo(i, 512);
    tCtx.moveTo(0, i);
    tCtx.lineTo(512, i);
    tCtx.stroke();
  }
  for (let i = 0; i < 1600; i++) {
    const px = hash2D(i, 2.3) * 512;
    const py = hash2D(i, 8.7) * 512;
    const rad = 1 + hash2D(i, 4.1) * 2.4;
    const pick = hash2D(i, 6.2);
    tCtx.fillStyle = pick > 0.66
      ? 'rgba(165, 152, 136, 0.34)'
      : pick > 0.33
        ? 'rgba(250, 245, 236, 0.36)'
        : 'rgba(128, 122, 114, 0.28)';
    tCtx.beginPath();
    tCtx.arc(px, py, rad, 0, Math.PI * 2);
    tCtx.fill();
  }
  const terrazzoWash = configureTexture(terCanvas, 1, 1, true);

  // 5. Fellowship cream tile wash
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 512;
  tileCanvas.height = 512;
  const tlCtx = tileCanvas.getContext('2d');
  tlCtx.fillStyle = '#f0e9dc';
  tlCtx.fillRect(0, 0, 512, 512);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const v = (hash2D(tx * 3.7, ty * 9.1) - 0.5) * 10;
      tlCtx.fillStyle = `rgb(${240 + v}, ${232 + v}, ${218 + v})`;
      tlCtx.fillRect(tx * 128 + 2, ty * 128 + 2, 124, 124);
    }
  }
  tlCtx.strokeStyle = 'rgba(165, 152, 134, 0.28)';
  tlCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    tlCtx.beginPath();
    tlCtx.moveTo(i, 0);
    tlCtx.lineTo(i, 512);
    tlCtx.moveTo(0, i);
    tlCtx.lineTo(512, i);
    tlCtx.stroke();
  }
  const tileWash = configureTexture(tileCanvas, 1, 1, true);

  // 6. Banded warm-taupe wood-slat apse paneling
  const apseCanvas = document.createElement('canvas');
  apseCanvas.width = 512;
  apseCanvas.height = 512;
  const aCtx = apseCanvas.getContext('2d');
  aCtx.fillStyle = '#b4a393';
  aCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 6) {
    const shade = (hash2D(x * 0.19, 3.1) - 0.5) * 24;
    aCtx.fillStyle = `rgba(${168 + shade}, ${152 + shade}, ${138 + shade}, 0.55)`;
    aCtx.fillRect(x, 0, 5, 512);
  }
  // Subtle horizontal panel seam bands
  aCtx.fillStyle = 'rgba(244, 239, 230, 0.65)';
  aCtx.fillRect(0, 170, 512, 5);
  aCtx.fillRect(0, 340, 512, 5);
  const apseWoodWash = configureTexture(apseCanvas, 1, 1, true);

  // 7. Honey oak wood plank wash (stage & pulpit)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 512;
  woodCanvas.height = 512;
  const wdCtx = woodCanvas.getContext('2d');
  wdCtx.fillStyle = '#a48369';
  wdCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 10; r++) {
    const y = r * 51.2;
    const tone = (hash2D(r, 4.7) - 0.5) * 28;
    wdCtx.fillStyle = `rgb(${156 + tone}, ${124 + tone * 0.85}, ${98 + tone * 0.7})`;
    wdCtx.fillRect(0, y + 1, 512, 49);
    wdCtx.strokeStyle = 'rgba(92, 68, 48, 0.16)';
    wdCtx.lineWidth = 1.4;
    for (let g = 0; g < 6; g++) {
      const gy = y + 6 + g * 7.5;
      wdCtx.beginPath();
      wdCtx.moveTo(0, gy);
      wdCtx.bezierCurveTo(170, gy + (hash2D(r, g) - 0.5) * 6, 340, gy - (hash2D(g, r) - 0.5) * 6, 512, gy);
      wdCtx.stroke();
    }
  }
  const woodWash = configureTexture(woodCanvas, 1, 1, true);

  return {
    paperGrain,
    pigmentWash,
    brickWash,
    terrazzoWash,
    tileWash,
    apseWoodWash,
    woodWash,
    gateSign: createGateSignTexture(),
    lobbyMural: createLobbyMuralTexture(),
    kioskScreen: createKioskTexture(),
    bulletinBoard: createBulletinBoardTexture(),
    officeDecal: createOfficeDecalTexture()
  };
}

function createGateSignTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 360;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#333638';
  ctx.fillRect(0, 0, 1024, 360);
  // subtle edge frame
  ctx.strokeStyle = 'rgba(218, 208, 190, 0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 988, 324);

  // Stylized golden-silver menorah icon + HBC monogram on left
  ctx.save();
  ctx.translate(148, 158);
  ctx.strokeStyle = '#dfd5c0';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  // center stem
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.lineTo(0, 38);
  ctx.stroke();
  // 3 U-shaped menorah branches
  [24, 48, 72].forEach((rx, idx) => {
    ctx.beginPath();
    ctx.arc(0, -28 + idx * 8, rx, 0, Math.PI, false);
    ctx.stroke();
  });
  ctx.font = 'italic bold 42px Georgia, serif';
  ctx.fillStyle = '#dfd5c0';
  ctx.textAlign = 'center';
  ctx.fillText('HBC', 0, 96);
  ctx.restore();

  // Church name
  ctx.fillStyle = '#ece6da';
  ctx.textAlign = 'left';
  ctx.font = 'bold 118px "Microsoft JhengHei", "Noto Serif TC", serif';
  ctx.fillText('新竹浸信會', 268, 192);
  ctx.font = '500 39px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#d4ccb8';
  ctx.fillText('HSINCHU BAPTIST CHURCH', 274, 260);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  return tex;
}

function createLobbyMuralTexture() {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Soft airy watercolor mural base
  const grad = ctx.createLinearGradient(0, 0, 1280, 512);
  grad.addColorStop(0, '#c8d5de');
  grad.addColorStop(0.55, '#99b3c4');
  grad.addColorStop(1, '#b6c5cf');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 512);

  // Subtle cream circular wash behind the church icon
  ctx.fillStyle = 'rgba(246, 241, 229, 0.25)';
  ctx.beginPath();
  ctx.arc(640, 290, 270, 0, Math.PI * 2);
  ctx.fill();

  // Bold warm-gold lettering from reference video
  ctx.fillStyle = '#d9c47c';
  ctx.textAlign = 'center';
  ctx.font = 'bold 148px "Microsoft JhengHei", sans-serif';
  ctx.fillText('同心建造', 310, 315);
  ctx.fillText('委身服事', 970, 315);

  ctx.fillStyle = 'rgba(242, 236, 222, 0.85)';
  ctx.font = '600 34px "Microsoft JhengHei", serif';
  ctx.fillText('新 竹 浸 信 會', 640, 108);

  // Painted church portico & steeple silhouette in center
  ctx.fillStyle = '#dfd9cc';
  // steeple
  ctx.fillRect(612, 130, 56, 120);
  ctx.beginPath();
  ctx.moveTo(604, 130);
  ctx.lineTo(640, 82);
  ctx.lineTo(676, 130);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7e909c';
  ctx.fillRect(628, 162, 24, 42);
  // pediment
  ctx.fillStyle = '#e8e2d5';
  ctx.beginPath();
  ctx.moveTo(465, 315);
  ctx.lineTo(640, 212);
  ctx.lineTo(815, 315);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6f777a';
  ctx.beginPath();
  ctx.moveTo(498, 304);
  ctx.lineTo(640, 228);
  ctx.lineTo(782, 304);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8e2d5';
  ctx.beginPath();
  ctx.arc(640, 286, 22, Math.PI, 0);
  ctx.fill();
  // columns base
  ctx.fillStyle = '#8b6f5b';
  ctx.fillRect(490, 315, 300, 175);
  ctx.fillStyle = '#e5ded0';
  [512, 578, 678, 744].forEach((x) => {
    ctx.fillRect(x, 320, 24, 160);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  return tex;
}

function createKioskTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 300;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 300);
  g.addColorStop(0, '#364d63');
  g.addColorStop(1, '#586d80');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 300);
  ctx.fillStyle = 'rgba(255, 244, 218, 0.2)';
  ctx.beginPath();
  ctx.arc(256, 150, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8f2e4';
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px "Microsoft JhengHei", serif';
  ctx.fillText('新竹浸信會', 256, 134);
  ctx.font = '500 24px "Microsoft JhengHei", serif';
  ctx.fillStyle = '#ead9ae';
  ctx.fillText('同心建造 · 委身服事', 256, 180);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#d4dce2';
  ctx.fillText('Hsinchu Baptist Church · Welcome', 256, 222);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBulletinBoardTexture() {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 360;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(0, 0, 640, 360);
  // Subtle cork/linen texture lines
  ctx.strokeStyle = 'rgba(180, 165, 145, 0.2)';
  for (let i = 0; i < 640; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 360);
    ctx.stroke();
  }
  const cards = [
    { x: 28, y: 32, w: 120, h: 155, bg: '#f8f5ef', acc: '#6e8c7a', title: '主日週報' },
    { x: 168, y: 40, w: 138, h: 170, bg: '#e9eff4', acc: '#5c7896', title: '小組聚會' },
    { x: 328, y: 28, w: 140, h: 185, bg: '#f7ece6', acc: '#b66f59', title: '福音茶會' },
    { x: 486, y: 46, w: 124, h: 145, bg: '#f5f0df', acc: '#c09c56', title: '詩班招募' },
    { x: 46, y: 210, w: 180, h: 118, bg: '#eef3ea', acc: '#73916a', title: '社區關懷' },
    { x: 256, y: 226, w: 150, h: 105, bg: '#faf4e9', acc: '#a87d63', title: '代禱事項' },
    { x: 432, y: 212, w: 176, h: 118, bg: '#ececf3', acc: '#73769a', title: '年度行事曆' }
  ];
  cards.forEach((cd) => {
    ctx.fillStyle = 'rgba(90, 78, 62, 0.1)';
    ctx.fillRect(cd.x + 3, cd.y + 4, cd.w, cd.h);
    ctx.fillStyle = cd.bg;
    ctx.fillRect(cd.x, cd.y, cd.w, cd.h);
    ctx.fillStyle = cd.acc;
    ctx.fillRect(cd.x, cd.y, cd.w, 22);
    ctx.fillStyle = '#fffcf5';
    ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif';
    ctx.fillText(cd.title, cd.x + 10, cd.y + 15);
    ctx.fillStyle = 'rgba(110, 102, 92, 0.35)';
    for (let l = 0; l < 4; l++) {
      ctx.fillRect(cd.x + 10, cd.y + 38 + l * 16, cd.w - 24 - (l % 2) * 18, 6);
    }
    // pin
    ctx.fillStyle = '#c45b4e';
    ctx.beginPath();
    ctx.arc(cd.x + cd.w * 0.5, cd.y + 8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOfficeDecalTexture() {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 500;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 960, 500);
  // Subtle translucent glass tint
  ctx.fillStyle = 'rgba(186, 212, 220, 0.22)';
  ctx.fillRect(0, 0, 960, 500);

  // Delicate snowflake motifs
  ctx.strokeStyle = 'rgba(255, 252, 245, 0.65)';
  ctx.lineWidth = 2;
  [[210, 128, 12], [585, 118, 14], [735, 185, 11], [390, 95, 9]].forEach(([sx, sy, sr]) => {
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(sx - Math.cos(a) * sr, sy - Math.sin(a) * sr);
      ctx.lineTo(sx + Math.cos(a) * sr, sy + Math.sin(a) * sr);
      ctx.stroke();
    }
  });

  // Cheerful white hand-lettered greeting matching uploaded photo
  ctx.fillStyle = 'rgba(255, 252, 246, 0.88)';
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('MERRY', 420, 162);
  ctx.fillText('CHRISTMAS', 420, 214);
  ctx.font = '500 20px "Microsoft JhengHei", sans-serif';
  ctx.fillStyle = 'rgba(255, 248, 236, 0.72)';
  ctx.fillText('恩典與平安 · 教會辦公室', 420, 250);

  // Festive watercolor gift-box & ribbon motif along bottom third
  const gifts = [
    { x: 30, w: 120, h: 118, body: 'rgba(178, 68, 66, 0.66)', rib: 'rgba(244, 212, 138, 0.80)' },
    { x: 162, w: 98, h: 146, body: 'rgba(66, 128, 92, 0.66)', rib: 'rgba(222, 82, 76, 0.78)' },
    { x: 274, w: 138, h: 108, body: 'rgba(202, 86, 78, 0.64)', rib: 'rgba(250, 242, 224, 0.78)' },
    { x: 428, w: 114, h: 132, body: 'rgba(78, 136, 102, 0.64)', rib: 'rgba(244, 206, 126, 0.82)' },
    { x: 556, w: 128, h: 150, body: 'rgba(168, 58, 58, 0.68)', rib: 'rgba(238, 226, 198, 0.80)' },
    { x: 702, w: 110, h: 112, body: 'rgba(82, 126, 110, 0.62)', rib: 'rgba(232, 196, 118, 0.80)' },
    { x: 826, w: 106, h: 128, body: 'rgba(192, 82, 72, 0.64)', rib: 'rgba(248, 240, 222, 0.78)' }
  ];
  gifts.forEach((g) => {
    const gy = 500 - g.h;
    ctx.fillStyle = g.body;
    ctx.fillRect(g.x, gy, g.w, g.h);
    ctx.fillStyle = g.rib;
    ctx.fillRect(g.x + g.w * 0.44, gy, g.w * 0.12, g.h);
    ctx.fillRect(g.x, gy + g.h * 0.24, g.w, 12);
    // bow loops
    ctx.strokeStyle = g.rib;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(g.x + g.w * 0.40, gy - 8, 16, 10, -0.35, 0, Math.PI * 2);
    ctx.ellipse(g.x + g.w * 0.60, gy - 8, 16, 10, 0.35, 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
