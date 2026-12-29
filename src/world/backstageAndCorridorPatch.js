import * as THREE from 'three';

function addBox(parent, w, h, d, mat, x, y, z, solidList, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  if (solidList) solidList.push(m);
  return m;
}

function createCalligraphyPlaqueTexture() {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 240;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(0, 0, 640, 240);
  ctx.strokeStyle = 'rgba(130, 112, 92, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 608, 208);
  ctx.fillStyle = '#5a5046';
  ctx.textAlign = 'center';
  ctx.font = '500 44px "Noto Serif TC", "Microsoft JhengHei", serif';
  ctx.fillText('恩典夠用 · 彼此相愛', 320, 118);
  ctx.font = '400 22px Georgia, serif';
  ctx.fillStyle = '#8b7e70';
  ctx.fillText('Hsinchu Baptist Church', 320, 166);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDoorSignTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 72;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5f1e8';
  ctx.fillRect(0, 0, 256, 72);
  ctx.fillStyle = '#3d352e';
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px "Microsoft JhengHei", sans-serif';
  ctx.fillText(text, 128, 46);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Replaces the cramped `後台隔間`, `走廊`, and `後樓梯` inside `church.draco.glb`
 * with accurately widened spaces faithful to the user's 2 uploaded reference contact sheets:
 *   - Space A (禮拜堂後房): ~3.9m wide (x = 1.35..5.25) x 4.0m deep (z = -16.3..-20.3)
 *   - Space B (梯間走廊): wide bright terrazzo stairwell foyer (z = -20.30..-25.35, ceiling y=5.6m)
 * Strictly contained inside the outer brick/roof shell (`x: -5.3..+5.3, z: -20.0..-27.0`).
 */
export function buildExpandedBackstageAndCorridor(textures, getWatercolorMat) {
  const group = new THREE.Group();
  group.name = 'expandedBackstageAndCorridor';

  const solidMeshes = [];
  const ceilingMeshes = [];
  const lights = [];

  const matWall = getWatercolorMat('粉牆');
  const matFloor = getWatercolorMat('磨石子');
  const matWoodDark = getWatercolorMat('深木');
  const matOak = getWatercolorMat('橡木');
  const matWhite = getWatercolorMat('白');
  const matGreyStone = getWatercolorMat('灰石');
  const matGreenRail = getWatercolorMat('綠漆');
  const matCurtain = getWatercolorMat('窗簾');
  const matRed = getWatercolorMat('紅塑膠');
  const matBlack = getWatercolorMat('黑');
  const matTube = getWatercolorMat('日光燈');
  const matBoard = new THREE.MeshLambertMaterial({ map: textures.bulletinBoard });
  const matGlass = getWatercolorMat('玻璃');
  const matOrchid = getWatercolorMat('蘭花');
  const matLeaf = getWatercolorMat('葉');
  const matOrange = getWatercolorMat('斜坡橘');
  const matKraft = getWatercolorMat('木紋牆');
  const matPlaque = new THREE.MeshLambertMaterial({ map: createCalligraphyPlaqueTexture() });
  const matSignA = new THREE.MeshLambertMaterial({ map: createDoorSignTexture('梯間走廊') });

  const F = 0.22;
  const ROOM_CEIL_Y = 3.45;
  const STAIR_CEIL_Y = 5.60;

  // ===========================================================================
  // SPACE A: WIDENED RIGHT BACKSTAGE ROOM (禮拜堂後房: x = 1.35..5.25, z = -16.3..-20.3)
  // ===========================================================================
  // Continuous floor bridge strictly behind Sanctuary `室內地面` (z = -20.0) so zero overlap occurs!
  addBox(group, 4.15, 0.24, 0.38, matFloor, 3.28, F - 0.12, -20.16, solidMeshes, false);

  // Left angled wall hugging strictly OUTSIDE/BEHIND `講台圓龕` ((2.77,-16.30)->(2.60,-17.40)->(1.15,-18.60))
  // Segment 1: (2.94, -16.32) -> (2.78, -17.46)
  const seg1Len = Math.hypot(0.16, 1.14);
  const seg1Wall = addBox(group, 0.10, ROOM_CEIL_Y, seg1Len + 0.04, matWall, 2.86, ROOM_CEIL_Y * 0.5, -16.89, solidMeshes, false);
  seg1Wall.rotation.y = Math.atan2(0.16, 1.14);
  // Segment 2: tapered diagonal (2.78, -17.46) -> (1.48, -18.76)
  const diagLen = Math.hypot(1.30, 1.30);
  const diagWall = addBox(group, 0.10, ROOM_CEIL_Y, diagLen + 0.06, matWall, 2.13, ROOM_CEIL_Y * 0.5, -18.11, solidMeshes, false);
  diagWall.rotation.y = Math.atan2(1.30, 1.30);
  // Segment 3: back inner edge (1.48, -18.76) -> (1.48, -20.30)
  addBox(group, 0.10, ROOM_CEIL_Y, 1.58, matWall, 1.48, ROOM_CEIL_Y * 0.5, -19.53, solidMeshes, false);
  // Seal the unused left-side stage door pocket cleanly so Sanctuary left door never opens to void
  addBox(group, 2.55, ROOM_CEIL_Y, 0.16, matWall, -4.02, ROOM_CEIL_Y * 0.5, -16.32, solidMeshes, false);

  // Right outer liner wall along x = 5.18 segmented around window (z = -16.95..-18.65, y = 1.05..2.80)
  addBox(group, 0.10, ROOM_CEIL_Y, 0.70, matWall, 5.18, ROOM_CEIL_Y * 0.5, -16.60, solidMeshes, false);
  addBox(group, 0.10, ROOM_CEIL_Y, 1.65, matWall, 5.18, ROOM_CEIL_Y * 0.5, -19.48, solidMeshes, false);
  addBox(group, 0.10, 1.05, 1.76, matWall, 5.18, 0.525, -17.80, solidMeshes, false);
  addBox(group, 0.10, ROOM_CEIL_Y - 2.80, 1.76, matWall, 5.18, 2.80 + (ROOM_CEIL_Y - 2.80) * 0.5, -17.80, null, false);
  addBox(group, 0.14, 0.04, 1.80, matWoodDark, 5.16, 1.05, -17.80, null, false);
  // Soft grey curtain tucked beside east window
  addBox(group, 0.12, 2.6, 0.55, matCurtain, 5.05, 1.75, -19.1, null, false);

  // Back wall (z = -20.30) with wide 1.08m open doorway (x = 2.65..3.73, y = 0.22..2.38)
  addBox(group, 1.22, ROOM_CEIL_Y, 0.14, matWall, 2.06, ROOM_CEIL_Y * 0.5, -20.30, solidMeshes, false);
  addBox(group, 1.62, ROOM_CEIL_Y, 0.14, matWall, 4.54, ROOM_CEIL_Y * 0.5, -20.30, solidMeshes, false);
  addBox(group, 1.12, ROOM_CEIL_Y - 2.38, 0.14, matWall, 3.19, 2.38 + (ROOM_CEIL_Y - 2.38) * 0.5, -20.30, solidMeshes, false);
  // Dark wood door jambs & lintel
  addBox(group, 0.08, 2.18, 0.18, matWoodDark, 2.64, F + 1.09, -20.30, null, false);
  addBox(group, 0.08, 2.18, 0.18, matWoodDark, 3.74, F + 1.09, -20.30, null, false);
  addBox(group, 1.18, 0.08, 0.18, matWoodDark, 3.19, F + 2.18, -20.30, null, false);
  // Inward-swung dark-wood door leaf with white nameplate (matching Uploaded Image 1!)
  const bsDoor = addBox(group, 0.06, 2.14, 0.96, matWoodDark, 2.52, F + 1.07, -19.86, null, false);
  bsDoor.rotation.y = 0.22;
  const bsSign = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.09), matSignA);
  bsSign.position.set(2.58, F + 1.48, -19.84);
  bsSign.rotation.y = Math.PI * 0.5 + 0.22;
  group.add(bsSign);

  // Exact polygonal backstage ceiling (ZERO overhang into Sanctuary `講台圓龕`!)
  const ceilShape = new THREE.Shape();
  ceilShape.moveTo(2.94, 16.32);
  ceilShape.lineTo(5.22, 16.32);
  ceilShape.lineTo(5.22, 20.32);
  ceilShape.lineTo(1.48, 20.32);
  ceilShape.lineTo(1.48, 18.76);
  ceilShape.lineTo(2.78, 17.46);
  ceilShape.closePath();
  const ceilGeo = new THREE.ExtrudeGeometry(ceilShape, { depth: 0.12, bevelEnabled: false });
  ceilGeo.rotateX(-Math.PI * 0.5);
  const bsCeil = new THREE.Mesh(ceilGeo, matWall);
  bsCeil.position.y = ROOM_CEIL_Y;
  bsCeil.receiveShadow = true;
  group.add(bsCeil);
  ceilingMeshes.push(bsCeil);
  const acDuct = addBox(group, 0.96, 0.28, 3.3, matWhite, 3.95, ROOM_CEIL_Y - 0.14, -18.4, null, false);
  ceilingMeshes.push(acDuct);
  // Warm-white ceiling fluorescent fixture inside backstage room
  const bsTube = addBox(group, 0.88, 0.05, 0.16, matTube, 3.95, ROOM_CEIL_Y - 0.30, -18.0, null, false);
  ceilingMeshes.push(bsTube);

  // Props matching Uploaded Image 1:
  // 1) Framed calligraphy plaque on back-right wall
  const plaqueFrame = addBox(group, 1.08, 0.44, 0.04, matWoodDark, 4.46, 2.16, -20.21, null, false);
  const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(1.00, 0.36), matPlaque);
  plaqueFace.position.set(4.46, 2.16, -20.185);
  group.add(plaqueFace);
  // 2) Leaned white folding tabletop boards (`成人牧區`) on left wall
  const leanBoard = addBox(group, 0.07, 1.05, 1.38, matWhite, 1.66, F + 0.52, -19.55, null, false);
  leanBoard.rotation.z = -0.14;
  // 3) Red fire extinguisher beside left door jamb
  const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.46, 10), matRed);
  ext.position.set(2.40, F + 0.23, -20.05);
  group.add(ext);
  // 4) Right-side utility table + tilted cardboard box
  addBox(group, 0.65, 0.06, 1.65, matWhite, 4.82, F + 0.72, -18.95, solidMeshes, false);
  addBox(group, 0.06, 0.72, 0.06, matBlack, 4.58, F + 0.36, -18.22, null, false);
  addBox(group, 0.06, 0.72, 0.06, matBlack, 4.58, F + 0.36, -19.65, null, false);
  const boxA = addBox(group, 0.48, 0.42, 0.48, matKraft, 4.72, F + 0.96, -19.45, null, false);
  boxA.rotation.set(0.18, 0.45, 0.22);
  const boxB = addBox(group, 0.42, 0.26, 0.52, matKraft, 4.84, F + 0.88, -18.52, null, false);
  boxB.rotation.y = -0.12;
  // Light switch beside right side of doorway
  addBox(group, 0.08, 0.13, 0.03, matWhite, 3.92, 1.25, -20.22, null, false);

  // ===========================================================================
  // SPACE B: SPACIOUS STAIRCASE HALLWAY & ORCHID FOYER (z = -20.30..-25.35)
  // Matches Uploaded Image 2 (`media_1798526304631_03c6b5a0.jpg`)!
  // ===========================================================================
  // Main wide terrazzo foyer floor (x = -2.15..+5.35, z = -20.30..-25.35)
  addBox(group, 7.6, 0.24, 5.15, matFloor, 1.6, F - 0.12, -22.82, solidMeshes, false);
  // West corridor wing connecting out to the scooter-canopy back door
  addBox(group, 3.3, 0.24, 2.35, matFloor, -3.75, F - 0.12, -23.1, solidMeshes, false);
  // East threshold bridging straight into 燈台樓大廳 (x = 5.28..6.35)
  addBox(group, 1.15, 0.24, 1.55, matFloor, 5.8, F - 0.12, -23.05, solidMeshes, false);

  // Back/South enclosing wall of stairwell foyer (z = -25.30, x = -2.15..+5.35)
  addBox(group, 7.6, STAIR_CEIL_Y, 0.18, matWall, 1.6, STAIR_CEIL_Y * 0.5, -25.32, solidMeshes, false);
  // North wall behind staircase (z = -20.30, x = -2.15..+1.35)
  addBox(group, 3.6, STAIR_CEIL_Y, 0.16, matWall, -0.4, STAIR_CEIL_Y * 0.5, -20.30, solidMeshes, false);
  // Upper wall above backstage room closing stairwell cleanly
  addBox(group, 4.0, STAIR_CEIL_Y - ROOM_CEIL_Y, 0.16, matWall, 3.3, ROOM_CEIL_Y + (STAIR_CEIL_Y - ROOM_CEIL_Y) * 0.5, -20.30, solidMeshes, false);
  // West stairwell wall (x = -2.15, north segment beside stairs down to z = -22.24)
  addBox(group, 0.16, STAIR_CEIL_Y, 2.02, matWall, -2.15, STAIR_CEIL_Y * 0.5, -21.26, solidMeshes, false);
  // West arm north & south white plaster walls framing corridor cleanly to side exit door (z = -22.24 .. -23.86)
  addBox(group, 3.04, 3.40, 0.12, matWall, -3.62, 1.70, -22.24, solidMeshes, false);
  addBox(group, 3.04, 3.40, 0.12, matWall, -3.62, 1.70, -23.86, solidMeshes, false);
  // Corner step wall closing south-west pocket at x = -2.15 (z = -23.86 .. -25.32)
  addBox(group, 0.16, STAIR_CEIL_Y, 1.52, matWall, -2.15, STAIR_CEIL_Y * 0.5, -24.58, solidMeshes, false);
  // Upper wall above west side doorway (y = 2.96..3.45 at x = -5.08)
  addBox(group, 0.12, 0.52, 1.74, matWall, -5.08, 3.21, -23.05, null, false);

  // ---- WEST SIDE EXIT DOOR (to 左側機車棚, x = -5.18, z = -22.45..-23.65, 100% WALKABLE!) ----
  // Frame jambs & transom bar (decorative `null` collider so full 1.20m opening stays unobstructed!)
  addBox(group, 0.18, 2.76, 0.05, matWoodDark, -5.18, F + 1.38, -22.47, null, false);
  addBox(group, 0.18, 2.76, 0.05, matWoodDark, -5.18, F + 1.38, -23.63, null, false);
  addBox(group, 0.18, 0.06, 1.20, matWoodDark, -5.18, 2.42, -23.05, null, false);
  addBox(group, 0.18, 0.06, 1.20, matWoodDark, -5.18, 2.96, -23.05, null, false);
  // Upper transom glass pane (y = 2.45..2.93)
  addBox(group, 0.04, 0.48, 1.12, matGlass, -5.18, 2.69, -23.05, null, false);
  // Outward-swung open glass-paneled door leaf (~94° into scooter-canopy alley at z = -23.60)
  const sideDoorLeaf = new THREE.Group();
  sideDoorLeaf.position.set(-5.28, F, -23.60);
  sideDoorLeaf.rotation.y = 0.08;
  group.add(sideDoorLeaf);
  addBox(sideDoorLeaf, 1.06, 2.18, 0.05, matWhite, -0.53, 1.09, 0, null, false);
  addBox(sideDoorLeaf, 0.86, 1.26, 0.06, matGlass, -0.53, 1.34, 0, null, false);
  addBox(sideDoorLeaf, 0.88, 0.04, 0.065, matWhite, -0.53, 1.34, 0, null, false);
  // Exterior grey-stone threshold step bridging F = 0.22 down to y = 0.00 outside
  addBox(group, 0.56, 0.12, 1.44, matGreyStone, -5.56, 0.06, -23.05, solidMeshes, false);
  // East foyer wall (x = 5.24) segmented around wide double glass doors to 燈台樓大廳 (z = -22.35..-23.75)
  addBox(group, 0.14, STAIR_CEIL_Y, 2.05, matWall, 5.24, STAIR_CEIL_Y * 0.5, -21.32, solidMeshes, false);
  addBox(group, 0.14, STAIR_CEIL_Y, 1.55, matWall, 5.24, STAIR_CEIL_Y * 0.5, -24.55, solidMeshes, false);
  addBox(group, 0.14, STAIR_CEIL_Y - 2.48, 1.45, matWall, 5.24, 2.48 + (STAIR_CEIL_Y - 2.48) * 0.5, -23.05, solidMeshes, false);

  // High stairwell ceiling + lower east lobby beam + bright fluorescent tube fixtures (in ceilingMeshes!)
  const stairCeil = addBox(group, 7.6, 0.14, 5.2, matWall, 1.6, STAIR_CEIL_Y + 0.07, -22.8, null, false);
  const westCeil = addBox(group, 3.2, 0.14, 2.4, matWall, -3.72, 3.45, -23.1, null, false);
  const hallBeam = addBox(group, 7.4, 0.34, 0.32, matWall, 1.6, 3.38, -23.45, null, false);
  const hallTube = addBox(group, 1.45, 0.05, 0.18, matTube, 1.6, 3.42, -24.3, null, false);
  const westTube = addBox(group, 1.25, 0.05, 0.16, matTube, -3.6, 3.36, -23.1, null, false);
  ceilingMeshes.push(stairCeil, westCeil, hallBeam, hallTube, westTube);

  // ---- REBUILT GREEN-RAILED TERRAZZO STAIRCASE (後樓梯) on Left Side (non-walkable to prevent clipping!) ----
  const lowerSteps = 9;
  const runW = 0.28;
  const riseH = 0.18;
  for (let i = 0; i < lowerSteps; i++) {
    const sx = 2.02 - i * runW;
    const sh = (i + 1) * riseH;
    addBox(group, runW + 0.02, sh, 1.05, matGreyStone, sx, F + sh * 0.5, -20.88, null, true);
  }
  // Mid-level landing at west end of stairs
  const landY = F + lowerSteps * riseH;
  addBox(group, 1.45, 0.20, 1.75, matGreyStone, -1.32, landY - 0.10, -21.22, null, true);
  // Upper return flight climbing left-to-right + diagonal white soffit wall above corridor!
  const upperSteps = 9;
  for (let i = 0; i < upperSteps; i++) {
    const sx = -0.58 + i * runW;
    const sy = landY + (i + 1) * riseH;
    addBox(group, runW + 0.02, 0.22, 1.00, matGreyStone, sx, sy - 0.11, -21.62, null, true);
  }
  const backStairBlocker = new THREE.Mesh(
    new THREE.BoxGeometry(4.40, 2.80, 1.84),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  backStairBlocker.position.set(0.05, F + 1.40, -21.22);
  group.add(backStairBlocker);
  solidMeshes.push(backStairBlocker);
  const soffit = addBox(group, 3.1, 0.28, 1.05, matWall, 0.65, landY + 0.72, -21.62, null, false);
  soffit.rotation.z = Math.atan2(upperSteps * riseH, upperSteps * runW);

  // Iconic Mint-Green Metal Stair Handrail & Vertical Balusters (`綠漆`)
  const lowerRail = addBox(group, 2.75, 0.045, 0.045, matGreenRail, 0.90, F + 1.68, -21.38, null, false);
  lowerRail.rotation.z = -Math.atan2(lowerSteps * riseH, lowerSteps * runW);
  for (let i = 0; i <= 8; i++) {
    const bx = 2.02 - i * 0.28;
    const by = F + (i + 1) * riseH;
    addBox(group, 0.024, 0.90, 0.024, matGreenRail, bx, by + 0.45, -21.38, null, false);
  }
  // Curved landing rail + upper return rail
  addBox(group, 1.32, 0.045, 0.045, matGreenRail, -1.32, landY + 0.90, -22.06, null, false);
  for (let i = 0; i < 6; i++) {
    addBox(group, 0.024, 0.90, 0.024, matGreenRail, -1.92 + i * 0.24, landY + 0.45, -22.06, null, false);
  }
  const upperRail = addBox(group, 2.75, 0.045, 0.045, matGreenRail, 0.65, landY + 1.65, -22.10, null, false);
  upperRail.rotation.z = Math.atan2(upperSteps * riseH, upperSteps * runW);
  for (let i = 0; i < 8; i++) {
    const bx = -0.45 + i * 0.30;
    const by = landY + (i + 1) * riseH;
    addBox(group, 0.024, 0.90, 0.024, matGreenRail, bx, by + 0.45, -22.10, null, false);
  }

  // ---- FAR WALL FEATURES (z = -25.24) matching Uploaded Image 2 exactly! ----
  // 1) Walnut-framed Bulletin Board (`公佈欄`)
  addBox(group, 1.62, 1.06, 0.04, matWoodDark, -0.78, 1.76, -25.22, null, false);
  const bBoardFace = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.96), matBoard);
  bBoardFace.position.set(-0.78, 1.76, -25.195);
  group.add(bBoardFace);
  // 2) Stepped white wooden cubby/shoe racks beneath bulletin board
  addBox(group, 1.38, 0.38, 0.34, matWhite, -0.82, F + 0.19, -25.02, null, false);
  addBox(group, 0.92, 0.36, 0.34, matWhite, -1.05, F + 0.56, -25.02, null, false);
  addBox(group, 0.46, 0.34, 0.34, matWhite, -1.28, F + 0.90, -25.02, null, false);
  // Small orange side rack & water dispenser left of cubbies
  addBox(group, 0.36, 0.68, 0.34, matOrange, -1.78, F + 0.34, -25.02, null, false);
  addBox(group, 0.36, 0.92, 0.34, matWhite, -1.78, F + 0.46, -24.58, null, false);
  // 3) Mint-green sanitizer stand left of first wood door
  addBox(group, 0.22, 1.32, 0.14, matWhite, 0.38, F + 0.66, -25.00, null, false);
  addBox(group, 0.26, 0.32, 0.06, matGreenRail, 0.38, F + 1.24, -24.94, null, false);
  // 4) Two Dark Walnut Paneled Doors on back wall
  //    Left solid 6-panel door (x = 1.08)
  addBox(group, 0.98, 2.22, 0.10, matWoodDark, 1.08, F + 1.11, -25.22, null, false);
  //    Right paneled door (x = 2.66) with vertical glass window slit!
  addBox(group, 0.32, 2.22, 0.10, matWoodDark, 2.33, F + 1.11, -25.22, null, false);
  addBox(group, 0.32, 2.22, 0.10, matWoodDark, 2.99, F + 1.11, -25.22, null, false);
  addBox(group, 0.36, 0.72, 0.10, matWoodDark, 2.66, F + 0.36, -25.22, null, false);
  addBox(group, 0.36, 0.68, 0.10, matWoodDark, 2.66, F + 1.88, -25.22, null, false);
  addBox(group, 0.34, 0.82, 0.03, matGlass, 2.66, F + 1.13, -25.21, null, false);
  // 5) Tall Pink Phalaenopsis Orchid (`蘭花`) in black planter pot between the two doors!
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.15, 0.48, 12), matBlack);
  pot.position.set(1.86, F + 0.24, -24.85);
  group.add(pot);
  for (let s = 0; s < 3; s++) {
    const stem = addBox(group, 0.025, 0.88, 0.025, matLeaf, 1.80 + s * 0.06, F + 0.78, -24.85, null, false);
    stem.rotation.z = (s - 1) * 0.20;
    for (let b = 0; b < 4; b++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 6), matOrchid);
      fl.position.set(1.70 + s * 0.12 + Math.sin(b * 1.6) * 0.08, F + 0.96 + b * 0.10, -24.82 + (b % 2) * 0.05);
      group.add(fl);
    }
  }
  // Dark square speaker box beside left door
  addBox(group, 0.42, 0.56, 0.36, matBlack, 1.48, F + 0.28, -24.92, null, false);
  // 6) Small square dark-wood interior wall window on right side (`frame_010.jpg`)
  addBox(group, 0.76, 0.72, 0.08, matWoodDark, 4.25, 1.68, -25.22, null, false);
  addBox(group, 0.62, 0.58, 0.04, matGlass, 4.25, 1.68, -25.20, null, false);

  // ---- EAST OPEN WHITE MULTI-PANE GLASS FRENCH DOUBLE DOORS (to 燈台樓大廳!) ----
  [-22.38, -23.72].forEach((dz, idx) => {
    const leaf = addBox(group, 0.72, 2.28, 0.05, matWhite, 5.56, F + 1.14, dz, null, false);
    leaf.rotation.y = idx === 0 ? 0.18 : -0.18;
    addBox(group, 0.52, 1.56, 0.06, matGlass, 5.56, F + 1.24, dz, null, false);
  });

  // Bright warm-white interior lighting for both newly expanded spaces
  const bsLight = new THREE.PointLight('#fff3e0', 3.0, 11, 1.35);
  bsLight.position.set(3.5, 2.95, -18.2);
  const hallLightA = new THREE.PointLight('#fff4e2', 4.2, 16, 1.35);
  hallLightA.position.set(2.2, 3.25, -23.2);
  const hallLightB = new THREE.PointLight('#fff2dc', 2.6, 12, 1.35);
  hallLightB.position.set(-2.2, 2.95, -23.1);
  group.add(bsLight, hallLightA, hallLightB);
  lights.push(
    { light: bsLight, baseIntensity: 3.0, role: 'interior' },
    { light: hallLightA, baseIntensity: 4.2, role: 'interior' },
    { light: hallLightB, baseIntensity: 2.6, role: 'interior' }
  );

  return { group, solidMeshes, ceilingMeshes, lights };
}
