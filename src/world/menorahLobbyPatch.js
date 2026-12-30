import * as THREE from 'three';

function addBox(parent, w, h, d, mat, x, y, z, solidList = null, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  if (solidList) solidList.push(m);
  return m;
}

function createWallClockTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6f2e8';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6d6258';
  ctx.lineWidth = 8;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0 ? '#3f362e' : '#85796e';
    ctx.lineWidth = i % 3 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
    ctx.stroke();
  }
  ctx.strokeStyle = '#38312b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(84, 96);
  ctx.moveTo(128, 128);
  ctx.lineTo(176, 86);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTexture(text, bg = '#f5f1e8', fg = '#3d352e', w = 384, h = 84) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(90, 78, 66, 0.32)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(h * 0.44)}px "Microsoft JhengHei", sans-serif`;
  ctx.fillText(text, w * 0.5, h * 0.52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an authentic open-frame white 6-pane glass French door leaf (`2 cols × 3 rows`)
 * matching the user's blue-circled exterior photo (`media_1798528686982_013270c6.jpg`):
 *   - Real 3D white stiles/mullion/rails framing 6 translucent glass panes (see-through!)
 *   - Long vertical stainless-steel pull handle on the interior face
 *   - Overhead silver hydraulic door closer at top hinge corner
 * Pivot sits strictly at the hinge edge `x = 0`, extending toward `+X` (`dir = +1`) or `-X` (`dir = -1`).
 */
function createSixPaneGlassDoorLeaf(width, height, matWhite, matGlass, matChrome, dir = 1) {
  const leaf = new THREE.Group();
  const depth = 0.056;
  const stileW = 0.075;
  const midMulW = 0.044;
  const botRailH = 0.125;
  const midRailH = 0.046;
  const topRailH = 0.088;

  const s = (lx) => dir * lx;
  const addPart = (w, h, d, mat, cx, cy, cz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(s(cx), cy, cz);
    m.castShadow = true;
    m.receiveShadow = true;
    leaf.add(m);
  };

  // Vertical outer stiles & center mullion
  addPart(stileW, height, depth, matWhite, stileW * 0.5, height * 0.5);
  addPart(stileW, height, depth, matWhite, width - stileW * 0.5, height * 0.5);
  addPart(midMulW, height - botRailH - topRailH, depth * 0.88, matWhite, width * 0.5, botRailH + (height - botRailH - topRailH) * 0.5);

  // Horizontal rails (bottom, two mids creating 3 equal rows, top)
  addPart(width, botRailH, depth, matWhite, width * 0.5, botRailH * 0.5);
  addPart(width, topRailH, depth, matWhite, width * 0.5, height - topRailH * 0.5);
  const innerH = height - botRailH - topRailH;
  const row1Y = botRailH + innerH / 3;
  const row2Y = botRailH + (innerH * 2) / 3;
  addPart(width - stileW * 2, midRailH, depth * 0.88, matWhite, width * 0.5, row1Y);
  addPart(width - stileW * 2, midRailH, depth * 0.88, matWhite, width * 0.5, row2Y);

  // 6 true translucent glass panes (2 cols × 3 rows)
  const paneW = (width - stileW * 2 - midMulW) * 0.5;
  const paneH = innerH / 3 - midRailH * 0.65;
  const colXs = [stileW + paneW * 0.5, stileW + paneW * 1.5 + midMulW];
  const rowYs = [botRailH + innerH / 6, botRailH + innerH * 0.5, botRailH + (innerH * 5) / 6];
  colXs.forEach((px) => {
    rowYs.forEach((py) => {
      addPart(paneW + 0.012, paneH + 0.012, 0.014, matGlass, px, py, 0);
    });
  });

  // Long vertical stainless-steel pull bar handle on interior face (`-Z` before rotation)
  const handleX = width - stileW * 0.55;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.52, 10), matChrome);
  bar.position.set(s(handleX), 1.05, -0.072);
  leaf.add(bar);
  [0.36, 1.72].forEach((hy) => {
    const standoff = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.068), matChrome);
    standoff.position.set(s(handleX), hy, -0.036);
    leaf.add(standoff);
  });

  // Silver hydraulic overhead door closer at top hinge corner
  addPart(0.22, 0.058, 0.062, matChrome, 0.14, height - 0.05, -0.048);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.016, 0.016), matChrome);
  arm.position.set(s(0.18), height + 0.01, -0.05);
  arm.rotation.y = dir * 0.25;
  leaf.add(arm);

  return leaf;
}

/**
 * Exact floorplan reconstruction of `門徒大樓大廳` matching the user's hand-drawn sketch
 * (`media_1798528702821_fbf7f25f.jpg`) AND 6-pane glass exterior door photo
 * (`media_1798528686982_013270c6.jpg`):
 *   - Bottom/South: 6-pane glass double French doors opening inward from the courtyard lawn
 *   - Middle-Left/West: `同心建造 委身服事` mural wall + benches
 *   - Top-Left: transverse hall (`← 廁所`), `電梯` double doors, ascending `↑ 樓梯`
 *   - Top-Center (recessed): `主任牧師辦公室` (front wall `z = -30.35`, door on right)
 *   - Top-Right (stepped forward to east wall): `傳道人辦公室` (front wall `z = -28.65`,
 *     glass door on left, `MERRY CHRISTMAS` glass wall, TV kiosk, solid wall + AC unit on right)
 *   - Middle-Right/East: solid 3D stepped walnut bookcase, clock, upper window, 2 round café tables
 */
export function buildMenorahLobbyInterior(textures, getWatercolorMat) {
  const group = new THREE.Group();
  group.name = 'menorahLobbyInterior';

  const solidMeshes = [];
  const ceilingMeshes = [];
  const lights = [];

  const matWall = getWatercolorMat('粉牆');
  const matFloor = getWatercolorMat('拋光磚');
  const matWoodDark = getWatercolorMat('深木');
  const matOak = getWatercolorMat('橡木');
  const matWhite = getWatercolorMat('白');
  const matGreyStone = getWatercolorMat('灰石');
  const matBlack = getWatercolorMat('黑');
  const matChrome = getWatercolorMat('鍍鉻');
  const matGlass = getWatercolorMat('玻璃');
  const matCurtain = getWatercolorMat('窗簾');
  const matBlush = new THREE.MeshLambertMaterial({ color: '#c48d88', side: THREE.DoubleSide });
  const matOrchid = getWatercolorMat('蘭花');
  const matLeaf = getWatercolorMat('葉');
  const matElevator = new THREE.MeshLambertMaterial({ color: '#bfc5c9', side: THREE.DoubleSide });
  const matCoveGlow = new THREE.MeshBasicMaterial({ color: '#ffe3b3', side: THREE.DoubleSide });
  const matClock = new THREE.MeshBasicMaterial({ map: createWallClockTexture() });

  const matSignRestroom = new THREE.MeshLambertMaterial({ map: createSignTexture('← 廁所', '#f3efe6', '#3d4d48', 256, 72) });
  const matSignElev = new THREE.MeshLambertMaterial({ map: createSignTexture('電梯', '#eceae4', '#3d352e', 192, 64) });
  const matSignStairTurn = new THREE.MeshLambertMaterial({ map: createSignTexture('← 樓梯', '#f3efe6', '#3d352e', 240, 68) });
  const matSignPastor = new THREE.MeshLambertMaterial({ map: createSignTexture('主任牧師辦公室', '#f4efe4', '#3b332c', 384, 72) });
  const matSignMinisters = new THREE.MeshLambertMaterial({ map: createSignTexture('傳道人辦公室', '#f4efe4', '#3b332c', 384, 72) });

  const F = 0.222;
  const CEIL_TOP = 3.24; // 6cm cleanly BELOW `一樓` ceiling (3.30) — ZERO Z-fighting!
  const SOFFIT_Y = 2.86;
  const WALL_H = CEIL_TOP - F;
  const WALL_CY = F + WALL_H * 0.5;

  // ===========================================================================
  // 1. FLOOR (extends west to x = 5.30 for `廁所 ←` hallway, deepened to z = -32.86 for stair turn)
  // ===========================================================================
  addBox(group, 11.98, 0.20, 10.62, matFloor, 11.30, F - 0.10, -27.55, solidMeshes, false);

  // ===========================================================================
  // 2. SOUTH INTERIOR WALL (`z = -22.36`) + 6-PANE WHITE GLASS FRENCH DOORS
  // ===========================================================================
  const zS = -22.36;
  const wT = 0.12;
  addBox(group, 0.96, WALL_H, wT, matWall, 6.82, WALL_CY, zS, solidMeshes, false);
  addBox(group, 1.55, WALL_H, wT, matWall, 9.975, WALL_CY, zS, solidMeshes, false);
  addBox(group, 1.55, WALL_H, wT, matWall, 13.425, WALL_CY, zS, solidMeshes, false);
  addBox(group, 1.18, WALL_H, wT, matWall, 16.69, WALL_CY, zS, solidMeshes, false);
  // Window sills & lintels
  addBox(group, 1.92, 0.83, wT, matWall, 8.25, F + 0.415, zS, solidMeshes, false);
  addBox(group, 1.92, CEIL_TOP - 2.80, wT, matWall, 8.25, 2.80 + (CEIL_TOP - 2.80) * 0.5, zS, null, false);
  addBox(group, 1.92, 0.83, wT, matWall, 15.15, F + 0.415, zS, solidMeshes, false);
  addBox(group, 1.92, CEIL_TOP - 2.80, wT, matWall, 15.15, 2.80 + (CEIL_TOP - 2.80) * 0.5, zS, null, false);
  // Entrance lintel & reveal jamb fillers bridging z = -22.36..-22.18
  addBox(group, 1.92, CEIL_TOP - 2.58, wT, matWall, 11.70, 2.58 + (CEIL_TOP - 2.58) * 0.5, zS, null, false);
  [[7.30, 1.05, 1.75], [9.20, 1.05, 1.75], [14.20, 1.05, 1.75], [16.10, 1.05, 1.75]].forEach(([rx, ry0, rh]) => {
    addBox(group, 0.06, rh, 0.22, matWhite, rx, ry0 + rh * 0.5, -22.28, null, false);
  });
  // White door frame jambs + transom bar at z = -22.26
  addBox(group, 0.06, 2.38, 0.16, matWhite, 10.76, F + 1.19, -22.28, null, false);
  addBox(group, 0.06, 2.38, 0.16, matWhite, 12.64, F + 1.19, -22.28, null, false);
  addBox(group, 1.92, 0.07, 0.16, matWhite, 11.70, F + 2.38, -22.28, null, false);

  // Authentic 6-pane white-framed glass double French doors swung inward (~85°!)
  // Matching `media_1798528686982_013270c6.jpg`!
  const doorL = createSixPaneGlassDoorLeaf(0.91, 2.34, matWhite, matGlass, matChrome, 1);
  doorL.position.set(10.80, F, -22.26);
  doorL.rotation.y = 1.44; // swung cleanly inward into lobby
  doorL.name = 'menorahGlassDoorLeft';
  group.add(doorL);

  const doorR = createSixPaneGlassDoorLeaf(0.91, 2.34, matWhite, matGlass, matChrome, -1);
  doorR.position.set(12.60, F, -22.26);
  doorR.rotation.y = -1.44;
  doorR.name = 'menorahGlassDoorRight';
  group.add(doorR);

  // ===========================================================================
  // 3. WEST MURAL WALL (`x = 6.34`, `z = -23.75 .. -28.65`)
  //    Matches large solid left room block on user's hand-drawn floorplan!
  // ===========================================================================
  addBox(group, 0.12, CEIL_TOP - 2.48, 1.44, matWall, 6.34, 2.48 + (CEIL_TOP - 2.48) * 0.5, -23.06, null, false);
  addBox(group, 0.12, WALL_H, 4.92, matWall, 6.34, WALL_CY, -26.21, solidMeshes, false);
  // North return face of west mural block (creates the hallway corner toward `← 廁所`!)
  addBox(group, 0.96, WALL_H, 0.14, matWall, 5.86, WALL_CY, -28.65, solidMeshes, false);

  // `同心建造 委身服事` mural panel (cleanly 9cm in front of west wall -> ZERO flicker!)
  const mural = new THREE.Mesh(
    new THREE.PlaneGeometry(4.65, 2.42),
    new THREE.MeshLambertMaterial({ map: textures.lobbyMural })
  );
  mural.position.set(6.43, F + 1.38, -26.20);
  mural.rotation.y = Math.PI * 0.5;
  mural.name = 'lobbyMuralPanel';
  group.add(mural);

  // Two warm oak benches along mural wall
  [-24.95, -27.25].forEach((bz) => {
    addBox(group, 0.48, 0.06, 1.75, matOak, 6.76, F + 0.44, bz, null, true);
    addBox(group, 0.06, 0.50, 1.75, matOak, 6.53, F + 0.70, bz, null, true);
    addBox(group, 0.44, 0.42, 0.08, matWoodDark, 6.76, F + 0.21, bz - 0.75, null, true);
    addBox(group, 0.44, 0.42, 0.08, matWoodDark, 6.76, F + 0.21, bz + 0.75, null, true);
  });

  // ===========================================================================
  // 4. TOP-LEFT: `← 廁所` HALLWAY, `電梯`, AND `↑ 樓梯`
  // ===========================================================================
  // Outer north enclosure wall behind everything (`z = -32.60`, cleanly 10cm inside `一樓` inner brick wall `-32.70`!)
  addBox(group, 11.98, WALL_H, 0.12, matWall, 11.30, WALL_CY, -32.60, solidMeshes, false);
  // Far-west wall closing `← 廁所` hallway (`x = 5.36`)
  addBox(group, 0.14, WALL_H, 4.24, matWall, 5.36, WALL_CY, -30.74, solidMeshes, false);
  // Restroom doorway frame on far-left hall wall + visible directional sign `← 廁所`
  addBox(group, 0.08, 2.15, 0.96, matWoodDark, 5.45, F + 1.075, -29.65, null, false);
  const rrSign = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.20), matSignRestroom);
  rrSign.position.set(6.55, 2.38, -28.73);
  group.add(rrSign);
  const rrSignHall = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.21), matSignRestroom);
  rrSignHall.position.set(6.10, 2.38, -30.46);
  group.add(rrSignHall);

  // `電梯` shaft enclosed box (`x = 6.42 .. 8.05, z = -30.02 .. -31.40`)
  // Leaves a 1.42m walk-in passage behind it (`z = -31.40 .. -32.82`) turning LEFT to stairs!
  addBox(group, 1.66, WALL_H, 0.14, matWall, 7.23, WALL_CY, -30.02, solidMeshes, false);
  addBox(group, 1.66, WALL_H, 0.14, matWall, 7.23, WALL_CY, -31.40, solidMeshes, false);
  addBox(group, 0.14, WALL_H, 1.40, matWall, 6.42, WALL_CY, -30.71, solidMeshes, false);
  addBox(group, 0.14, WALL_H, 1.40, matWall, 8.05, WALL_CY, -30.71, solidMeshes, false);
  // Brushed metallic double elevator doors + seam + button panel + label
  addBox(group, 0.56, 2.14, 0.06, matElevator, 6.94, F + 1.07, -29.93, null, false);
  addBox(group, 0.56, 2.14, 0.06, matElevator, 7.52, F + 1.07, -29.93, null, false);
  addBox(group, 0.03, 2.16, 0.07, matBlack, 7.23, F + 1.08, -29.92, null, false);
  addBox(group, 0.08, 0.26, 0.04, matChrome, 7.90, 1.25, -29.94, null, false);
  const elevSign = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.18), matSignElev);
  elevSign.position.set(7.23, 2.52, -29.94);
  group.add(elevSign);

  // `↑ 樓梯` flat walk-in passage (`x = 8.05 .. 9.45, z = -30.02 .. -32.54`) -> turns LEFT (`-X`) behind elevator!
  const stairTurnSign = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.22), matSignStairTurn);
  stairTurnSign.position.set(8.75, 2.08, -32.51);
  group.add(stairTurnSign);
  // Close west end of stairwell behind elevator so it doesn't open into restroom hall
  addBox(group, 0.14, WALL_H, 1.24, matWall, 5.50, WALL_CY, -32.00, solidMeshes, false);
  // Ascending stairs after turning LEFT (-X) behind the elevator shaft (`z = -31.46..-32.52`)
  for (let i = 0; i < 8; i++) {
    const sh = (i + 1) * 0.21;
    const sx = 7.82 - i * 0.28;
    addBox(group, 0.30, sh, 1.06, matGreyStone, sx, F + sh * 0.5, -31.99, null, true);
  }
  const turnRail = addBox(group, 2.35, 0.04, 0.04, matChrome, 6.84, F + 1.74, -31.50, null, false);
  turnRail.rotation.z = -Math.atan2(8 * 0.21, 8 * 0.28);
  for (let i = 0; i < 6; i++) {
    const bx = 7.80 - i * 0.40;
    const by = F + (i + 1) * 0.28;
    addBox(group, 0.026, 0.86, 0.026, matChrome, bx, by + 0.43, -31.50, null, false);
  }
  // Invisible stair-mouth barrier at x = 7.95 so player can walk into the corridor & look left without clipping up stairs
  const lobbyStairBlocker = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 2.60, 1.24),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  lobbyStairBlocker.position.set(7.95, F + 1.30, -32.00);
  group.add(lobbyStairBlocker);
  solidMeshes.push(lobbyStairBlocker);

  // ===========================================================================
  // 5. TOP-CENTER (RECESSED): `主任牧師辦公室` (x = 9.45..12.05, z = -30.35..-32.82)
  //    Full floor-to-header glass window partition wall & right-side glass door!
  // ===========================================================================
  addBox(group, 0.14, WALL_H, 2.48, matWall, 9.45, WALL_CY, -31.58, solidMeshes, false);
  // Top plaster header above glass partition (`z = -30.35`)
  addBox(group, 2.62, CEIL_TOP - 2.66, 0.14, matWall, 10.75, 2.66 + (CEIL_TOP - 2.66) * 0.5, -30.35, null, false);
  // Chrome bottom/top rails & vertical mullions framing window + right-side glass door
  addBox(group, 2.58, 0.08, 0.10, matChrome, 10.75, F + 0.04, -30.35, solidMeshes, false);
  addBox(group, 2.58, 0.08, 0.10, matChrome, 10.75, F + 2.44, -30.35, null, false);
  [9.52, 11.06, 11.98].forEach((fx) => {
    addBox(group, 0.06, 2.46, 0.10, matChrome, fx, F + 1.23, -30.35, null, false);
  });
  // Clear glass window pane (left) + tucked soft grey curtain + framed inward-swung right glass door
  addBox(group, 1.50, 2.36, 0.03, matGlass, 10.29, F + 1.23, -30.35, null, false);
  addBox(group, 0.28, 2.34, 0.08, matCurtain, 9.70, F + 1.22, -30.44, null, false);
  const pastorDoor = new THREE.Group();
  pastorDoor.position.set(11.94, F, -30.35);
  pastorDoor.rotation.y = -0.35; // swung cleanly inward (-Z) into 主任牧師辦公室
  pastorDoor.name = 'pastorGlassDoor';
  group.add(pastorDoor);
  addBox(pastorDoor, 0.04, 2.36, 0.045, matChrome, -0.02, 1.22, 0, null, false);
  addBox(pastorDoor, 0.04, 2.36, 0.045, matChrome, -0.82, 1.22, 0, null, false);
  addBox(pastorDoor, 0.84, 0.05, 0.045, matChrome, -0.42, 0.05, 0, null, false);
  addBox(pastorDoor, 0.84, 0.05, 0.045, matChrome, -0.42, 2.38, 0, null, false);
  addBox(pastorDoor, 0.76, 2.28, 0.025, matGlass, -0.42, 1.22, 0, null, false);
  addBox(pastorDoor, 0.03, 0.36, 0.05, matChrome, -0.74, 1.10, 0.045, null, false);
  const pastorSign = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.18), matSignPastor);
  pastorSign.position.set(11.48, 2.62, -30.26);
  group.add(pastorSign);
  // Invisible glass-wall collider preventing walk-through into Pastor's office
  const pastorCol = new THREE.Mesh(
    new THREE.BoxGeometry(2.60, 2.46, 0.16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  pastorCol.position.set(10.75, F + 1.23, -30.35);
  group.add(pastorCol);
  solidMeshes.push(pastorCol);

  // Interior furniture inside `主任牧師辦公室` (visible through full glass wall!)
  addBox(group, 1.25, 0.06, 0.62, matWoodDark, 10.95, F + 0.74, -31.82, null, false);
  addBox(group, 0.06, 0.72, 0.56, matWoodDark, 10.38, F + 0.36, -31.82, null, false);
  addBox(group, 0.06, 0.72, 0.56, matWoodDark, 11.52, F + 0.36, -31.82, null, false);
  // Executive chair behind desk
  addBox(group, 0.48, 0.06, 0.46, matBlack, 10.95, F + 0.46, -32.24, null, false);
  addBox(group, 0.48, 0.52, 0.06, matBlack, 10.95, F + 0.74, -32.42, null, false);
  addBox(group, 0.06, 0.44, 0.06, matChrome, 10.95, F + 0.22, -32.24, null, false);
  // Side bookcase inside office
  addBox(group, 0.34, 1.85, 1.15, matWoodDark, 11.75, F + 0.925, -31.55, null, false);
  // Small round discussion table + 2 grounded 4-legged chairs inside office
  const pTblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 16), matWhite);
  pTblTop.position.set(10.05, F + 0.72, -31.25);
  group.add(pTblTop);
  const pTblPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.72, 10), matChrome);
  pTblPole.position.set(10.05, F + 0.36, -31.25);
  group.add(pTblPole);
  const pTblBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.03, 12), matChrome);
  pTblBase.position.set(10.05, F + 0.015, -31.25);
  group.add(pTblBase);
  [[9.72, -31.25, Math.PI * 0.5], [10.38, -31.25, -Math.PI * 0.5]].forEach(([cx, cz, ry]) => {
    const ch = new THREE.Group();
    ch.position.set(cx, F, cz);
    ch.rotation.y = ry;
    group.add(ch);
    addBox(ch, 0.34, 0.04, 0.34, matBlush, 0, 0.44, 0, null, false);
    addBox(ch, 0.34, 0.36, 0.04, matBlush, 0, 0.62, -0.15, null, false);
    [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([lx, lz]) => {
      addBox(ch, 0.028, 0.42, 0.028, matChrome, lx, 0.21, lz, null, false);
    });
  });

  // ===========================================================================
  // 6. TOP-RIGHT (PROJECTING FORWARD): `傳道人辦公室` (x = 12.05..17.24, z = -28.65..-32.60)
  //    L-shaped corner glass entrance matching user's sketch (`media_1798605296346_115bffdc.jpg`):
  //    - West projecting side wall (`x = 12.05, z = -28.65..-30.35`): fixed glass south + side glass door north
  //    - Front south wall (`z = -28.65`): door-free panoramic `MERRY CHRISTMAS` glass wall + TV kiosk + AC
  // ===========================================================================
  // Corner structural pillar at (`x = 12.05, z = -28.65`) + plaster header above side glass wall
  addBox(group, 0.14, WALL_H, 0.14, matWall, 12.05, WALL_CY, -28.65, solidMeshes, false);
  addBox(group, 0.14, CEIL_TOP - 2.66, 1.74, matWall, 12.05, 2.66 + (CEIL_TOP - 2.66) * 0.5, -29.52, null, false);
  // Chrome rails & mullions along west side wall (`x = 12.05, z = -28.65..-30.35`)
  addBox(group, 0.10, 0.08, 1.70, matChrome, 12.05, F + 0.04, -29.50, solidMeshes, false);
  addBox(group, 0.10, 0.08, 1.70, matChrome, 12.05, F + 2.44, -29.50, null, false);
  [-28.72, -29.44, -30.30].forEach((fz) => {
    addBox(group, 0.10, 2.46, 0.06, matChrome, 12.05, F + 1.23, fz, null, false);
  });
  // South fixed glass pane on west side wall (`z = -28.72..-29.44`)
  addBox(group, 0.03, 2.36, 0.68, matGlass, 12.05, F + 1.23, -29.08, null, false);
  // North side glass door leaf swung gently inward (+X) into `傳道人辦公室`!
  const minDoor = new THREE.Group();
  minDoor.position.set(12.05, F, -30.28);
  minDoor.rotation.y = 0.40;
  minDoor.name = 'ministersGlassDoor';
  group.add(minDoor);
  addBox(minDoor, 0.045, 2.36, 0.04, matChrome, 0, 1.22, 0.02, null, false);
  addBox(minDoor, 0.045, 2.36, 0.04, matChrome, 0, 1.22, 0.78, null, false);
  addBox(minDoor, 0.045, 0.05, 0.80, matChrome, 0, 0.05, 0.40, null, false);
  addBox(minDoor, 0.045, 0.05, 0.80, matChrome, 0, 2.38, 0.40, null, false);
  addBox(minDoor, 0.025, 2.28, 0.72, matGlass, 0, 1.22, 0.40, null, false);
  addBox(minDoor, 0.05, 0.36, 0.03, matChrome, -0.045, 1.10, 0.70, null, false);
  // Side door nameplate facing `-X` into the L-shaped recess
  const minSign = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.18), matSignMinisters);
  minSign.position.set(11.96, 2.62, -29.86);
  minSign.rotation.y = -Math.PI * 0.5;
  group.add(minSign);
  // Invisible collider on west glass wall + door
  const minSideCol = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 2.46, 1.74),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  minSideCol.position.set(12.05, F + 1.23, -29.52);
  group.add(minSideCol);
  solidMeshes.push(minSideCol);

  // Interior divider back behind return wall (`x = 12.05, z = -30.35..-32.60`)
  addBox(group, 0.14, WALL_H, 2.26, matWall, 12.05, WALL_CY, -31.48, solidMeshes, false);

  // Front wall header above panoramic glass partition (`z = -28.65, x = 12.05..15.85`)
  addBox(group, 3.82, CEIL_TOP - 2.66, 0.14, matWall, 13.95, 2.66 + (CEIL_TOP - 2.66) * 0.5, -28.65, null, false);
  // Solid white right front segment (`x = 15.85 .. 17.24, z = -28.65`)
  addBox(group, 1.42, WALL_H, 0.14, matWall, 16.55, WALL_CY, -28.65, solidMeshes, false);
  // Tall White Floor-Standing AC Unit right in front of solid right wall!
  addBox(group, 0.56, 1.88, 0.38, matWhite, 16.48, F + 0.94, -28.34, solidMeshes, true);
  addBox(group, 0.44, 0.38, 0.40, matBlack, 16.48, F + 1.56, -28.34, null, false);

  // Door-free panoramic `MERRY CHRISTMAS` glass wall (`傳道人辦公室`)
  const officeDecalMat = new THREE.MeshLambertMaterial({
    map: textures.officeDecal,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const glassWall = new THREE.Mesh(new THREE.PlaneGeometry(3.74, 2.40), officeDecalMat);
  glassWall.position.set(13.95, F + 1.22, -28.62);
  glassWall.name = 'officeGlassDecal';
  group.add(glassWall);
  // Symmetric metallic frame rails & vertical mullions (no door on front!)
  addBox(group, 3.82, 0.08, 0.12, matChrome, 13.95, F + 0.04, -28.65, solidMeshes, false);
  addBox(group, 3.82, 0.08, 0.12, matChrome, 13.95, F + 2.44, -28.65, null, false);
  [12.12, 13.95, 15.80].forEach((fx) => {
    addBox(group, 0.065, 2.46, 0.12, matChrome, fx, F + 1.23, -28.65, null, false);
  });

  // Invisible collider preventing accidental walk-through into glass office
  const officeCol = new THREE.Mesh(
    new THREE.BoxGeometry(3.82, 2.46, 0.16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  officeCol.position.set(13.95, F + 1.23, -28.65);
  group.add(officeCol);
  solidMeshes.push(officeCol);

  // Standing Digital TV Kiosk in front right of glass office wall
  const kiosk = new THREE.Group();
  kiosk.position.set(14.88, F, -28.18);
  group.add(kiosk);
  addBox(kiosk, 1.02, 0.90, 0.34, matWhite, 0, 0.45, 0, solidMeshes, true);
  addBox(kiosk, 0.86, 0.60, 0.36, matBlack, 0, 0.45, 0.01, null, false);
  addBox(kiosk, 1.06, 0.76, 0.08, matBlack, 0, 1.28, 0.02, null, true);
  const kScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.62),
    new THREE.MeshBasicMaterial({ map: textures.kioskScreen })
  );
  kScreen.position.set(0, 1.28, 0.065);
  kiosk.add(kScreen);

  // Ministers' desks, monitors & chairs inside `傳道人辦公室` (visible through glass!)
  addBox(group, 4.10, 0.06, 0.76, matWhite, 14.70, F + 0.74, -31.60, null, false);
  [13.35, 14.65, 15.95].forEach((mx) => {
    addBox(group, 0.52, 0.34, 0.04, matBlack, mx, F + 1.02, -31.68, null, false);
    addBox(group, 0.44, 0.44, 0.44, matBlack, mx, F + 0.24, -30.78, null, false);
    addBox(group, 0.44, 0.42, 0.06, matBlack, mx, F + 0.64, -30.58, null, false);
  });

  // ===========================================================================
  // 7. EAST WALL (`x = 17.24`) + STEPPED WALNUT BOOKCASE + 2 ROUND CAFÉ TABLES
  //    Matches the 2 circles drawn in front of the east wall on user's sketch!
  // ===========================================================================
  const xE = 17.24;
  addBox(group, 0.14, WALL_H, 10.30, matWall, xE, WALL_CY, -27.40, solidMeshes, false);

  // Upper rectangular casement window on east wall
  [-25.6, -27.6].forEach((wz) => {
    addBox(group, 0.10, 0.88, 1.38, matWhite, xE - 0.06, 2.08, wz, null, false);
    addBox(group, 0.06, 0.74, 1.22, matGlass, xE - 0.09, 2.08, wz, null, false);
    addBox(group, 0.08, 0.76, 0.05, matWhite, xE - 0.08, 2.08, wz, null, false);
  });

  // Solid 3D Dark-Walnut Stepped Bookcase (`深木`)
  const shelfX = 16.92;
  const shelfZ = -25.45;
  addBox(group, 0.42, 2.04, 2.85, matWoodDark, shelfX, F + 1.02, shelfZ, solidMeshes, true);
  [0.44, 0.88, 1.32, 1.76].forEach((sy) => {
    addBox(group, 0.46, 0.05, 2.88, matOak, shelfX - 0.02, F + sy, shelfZ, null, false);
  });
  // Round white wall clock above bookcase
  const clockDisc = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), matClock);
  clockDisc.position.set(xE - 0.09, 2.52, -26.85);
  clockDisc.rotation.y = -Math.PI * 0.5;
  group.add(clockDisc);

  // EXACTLY 2 Round White Café Tables + Grounded 4-Legged Two-Tone Chairs in front of east bookcase
  [[15.32, -24.45], [15.32, -26.75]].forEach(([tx, tz], idx) => {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.04, 20), matWhite);
    top.position.set(tx, F + 0.74, tz);
    top.castShadow = true;
    top.receiveShadow = true;
    group.add(top);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.74, 10), matChrome);
    pole.position.set(tx, F + 0.37, tz);
    group.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.32, 0.03, 14), matChrome);
    base.position.set(tx, F + 0.015, tz);
    group.add(base);

    // Table collision pillar so walking slides cleanly around table
    const tblCol = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.20, 1.18),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    tblCol.position.set(tx, F + 0.60, tz);
    group.add(tblCol);
    solidMeshes.push(tblCol);

    [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((ang, ci) => {
      if (idx === 1 && ci === 0) return; // keep easy spacing facing bookcase
      const cx = tx + Math.cos(ang) * 0.74;
      const cz = tz + Math.sin(ang) * 0.74;
      const cm = (ci + idx) % 2 === 0 ? matBlack : matBlush;

      const chair = new THREE.Group();
      chair.position.set(cx, F, cz);
      chair.rotation.y = -ang + Math.PI * 0.5;
      group.add(chair);

      // Seat cushion + subtle white outer frame shell
      addBox(chair, 0.42, 0.03, 0.42, matWhite, 0, 0.425, 0, null, true);
      addBox(chair, 0.40, 0.04, 0.40, cm, 0, 0.455, -0.01, null, true);
      // Backrest + white outer back shell
      addBox(chair, 0.40, 0.42, 0.04, cm, 0, 0.66, 0.175, null, true);
      addBox(chair, 0.42, 0.43, 0.025, matWhite, 0, 0.66, 0.20, null, true);
      // 4 sturdy legs reaching all the way down to floor F (y = 0 .. 0.42)!
      [[-0.165, -0.165], [0.165, -0.165], [-0.165, 0.165], [0.165, 0.165]].forEach(([lx, lz]) => {
        addBox(chair, 0.034, 0.42, 0.034, matChrome, lx, 0.21, lz, null, true);
      });
    });
  });

  // ===========================================================================
  // 8. 2×2 COFFERED WARM COVE CEILING (y = 2.86 .. 3.24, cleanly BELOW 3.30!)
  // ===========================================================================
  const mainCeil = addBox(group, 11.96, 0.08, 10.56, matWall, 11.30, CEIL_TOP, -27.55, null, false);
  ceilingMeshes.push(mainCeil);

  const bX = addBox(group, 0.52, 0.36, 10.50, matWall, 11.65, SOFFIT_Y + 0.18, -27.55, null, false);
  const bZ = addBox(group, 11.90, 0.36, 0.52, matWall, 11.30, SOFFIT_Y + 0.18, -26.55, null, false);
  const sN = addBox(group, 11.90, 0.36, 0.62, matWall, 11.30, SOFFIT_Y + 0.18, -32.50, null, false);
  const sS = addBox(group, 11.90, 0.36, 0.62, matWall, 11.30, SOFFIT_Y + 0.18, -22.62, null, false);
  const sW = addBox(group, 0.62, 0.36, 10.50, matWall, 6.62, SOFFIT_Y + 0.18, -27.55, null, false);
  const sE = addBox(group, 0.62, 0.36, 10.50, matWall, 16.92, SOFFIT_Y + 0.18, -27.55, null, false);
  ceilingMeshes.push(bX, bZ, sN, sS, sW, sE);

  const coffers = [
    { x0: 7.08, x1: 11.28, z0: -26.18, z1: -23.06 },
    { x0: 12.02, x1: 16.50, z0: -26.18, z1: -23.06 },
    { x0: 7.08, x1: 11.28, z0: -29.85, z1: -26.92 },
    { x0: 12.02, x1: 16.50, z0: -28.35, z1: -26.92 }
  ];
  coffers.forEach(({ x0, x1, z0, z1 }) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    ceilingMeshes.push(
      addBox(group, w, 0.04, 0.10, matCoveGlow, cx, SOFFIT_Y + 0.24, z0, null, false),
      addBox(group, w, 0.04, 0.10, matCoveGlow, cx, SOFFIT_Y + 0.24, z1, null, false),
      addBox(group, 0.10, 0.04, d, matCoveGlow, x0, SOFFIT_Y + 0.24, cz, null, false),
      addBox(group, 0.10, 0.04, d, matCoveGlow, x1, SOFFIT_Y + 0.24, cz, null, false)
    );
  });

  // Warm interior lights across lobby, hallway, elevator, stair turn & both offices
  [
    { pos: [9.2, 2.72, -24.8], color: '#ffe4bc', intensity: 2.8, dist: 12 },
    { pos: [14.2, 2.72, -24.8], color: '#ffe4bc', intensity: 2.8, dist: 12 },
    { pos: [7.6, 2.72, -29.4], color: '#ffe2b8', intensity: 2.4, dist: 10 },
    { pos: [8.4, 2.65, -31.9], color: '#fff0d8', intensity: 2.2, dist: 8 },
    { pos: [10.6, 2.55, -31.2], color: '#fff2e0', intensity: 2.0, dist: 8 },
    { pos: [14.4, 2.55, -30.5], color: '#fff3e2', intensity: 2.2, dist: 9 }
  ].forEach((ld) => {
    const pt = new THREE.PointLight(ld.color, ld.intensity, ld.dist, 1.4);
    pt.position.set(ld.pos[0], ld.pos[1], ld.pos[2]);
    group.add(pt);
    lights.push({ light: pt, baseIntensity: ld.intensity, role: 'interior' });
  });

  return { group, solidMeshes, ceilingMeshes, lights };
}
