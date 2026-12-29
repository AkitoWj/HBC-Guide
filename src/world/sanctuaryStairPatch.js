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

/**
 * Recessed replacement for the Sanctuary 1F–2F staircase (`樓梯`).
 * The original GLB staircase protruded out to `z = -3.29`, overlapping the back row
 * of congregation chairs (`z = -3.50`, chair backs at `z = -3.18`).
 * This version starts cleanly at `z = -2.32`, creating a wide ~0.86m clear walkway
 * behind the chairs while connecting seamlessly to the 2F balcony (`y = 3.62`, `x = -1.45`).
 */
export function buildRecessedSanctuaryStairs(getWatercolorMat) {
  const group = new THREE.Group();
  group.name = 'recessedSanctuaryStairs';

  const solidMeshes = [];
  const matStone = getWatercolorMat('灰石');
  const matWall = getWatercolorMat('粉牆');

  const F = 0.22;
  const BF = 3.62;
  const LAND_Y = 1.02;

  // 1. Lower flight: 4 treads climbing south (+Z) along west wall (`x = -5.29..-4.16`)
  //    Starts at z = -2.32 (recessed 0.97m back from original -3.29!)
  const nLow = 4;
  const lowRun = 0.22; // -2.32 -> -1.44
  const lowRise = (LAND_Y - F) / nLow;
  for (let i = 0; i < nLow; i++) {
    const h = (i + 1) * lowRise;
    const zCenter = -2.32 + (i + 0.5) * lowRun;
    addBox(group, 1.13, h, lowRun + 0.02, matStone, -4.725, F + h * 0.5, zCenter, solidMeshes, true);
  }

  // 2. Corner landing (`x = -5.29..-4.16`, `z = -1.44..-0.31`, top at `y = LAND_Y`)
  addBox(group, 1.13, LAND_Y - F, 1.13, matStone, -4.725, F + (LAND_Y - F) * 0.5, -0.875, solidMeshes, true);

  // 3. Upper flight: 13 treads climbing east (+X) along front wall (`z = -1.44..-0.31`)
  //    Connects flush to 2F balcony (`看台`) at `x = -1.45`, `y = 3.62`
  const nHigh = 13;
  const highRun = (-1.45 - -4.16) / nHigh;
  const highRise = (BF - LAND_Y) / nHigh;
  for (let i = 0; i < nHigh; i++) {
    const topY = LAND_Y + (i + 1) * highRise;
    const xCenter = -4.16 + (i + 0.5) * highRun;
    const thickness = Math.max(0.24, highRise + 0.14);
    addBox(group, highRun + 0.025, thickness, 1.13, matStone, xCenter, topY - thickness * 0.5, -0.875, solidMeshes, true);
  }

  // 4. Neat 2F balcony deck infill over the reclaimed space above the old lower steps
  addBox(group, 1.13, 0.21, 0.90, matWall, -4.725, BF - 0.105, -2.76, null, false);
  addBox(group, 1.13, 0.015, 0.90, matStone, -4.725, BF + 0.008, -2.76, solidMeshes, false);

  // 5. Crisp `灰石` handrails & vertical balusters along inner edge of both flights
  const railH = 0.90;
  // Lower flight rail
  const lowLen = Math.hypot(nLow * lowRun, LAND_Y - F);
  const lowRail = addBox(group, 0.055, 0.055, lowLen + 0.08, matStone, -4.16, (F + LAND_Y) * 0.5 + railH, -1.88, null, false);
  lowRail.rotation.x = -Math.atan2(LAND_Y - F, nLow * lowRun);
  for (let i = 0; i <= nLow; i++) {
    const bz = -2.32 + i * lowRun;
    const by = F + i * lowRise;
    addBox(group, 0.026, railH, 0.026, matStone, -4.16, by + railH * 0.5, bz, null, false);
  }

  // Upper flight rail
  const highLen = Math.hypot(nHigh * highRun, BF - LAND_Y);
  const highRail = addBox(group, highLen + 0.1, 0.055, 0.055, matStone, -2.805, (LAND_Y + BF) * 0.5 + railH, -1.44, null, false);
  highRail.rotation.z = Math.atan2(BF - LAND_Y, nHigh * highRun);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const bx = -4.16 + t * (-1.45 - -4.16);
    const by = LAND_Y + t * (BF - LAND_Y);
    addBox(group, 0.026, railH, 0.026, matStone, bx, by + railH * 0.5, -1.44, null, false);
  }

  // 2F balcony landing edge guardrail alongside stairwell mouth
  addBox(group, 0.055, 0.055, 1.85, matStone, -4.16, BF + railH, -2.32, null, false);
  addBox(group, 1.13, 0.055, 0.055, matStone, -4.725, BF + railH, -3.22, null, false);
  for (let i = 0; i < 4; i++) {
    addBox(group, 0.026, railH, 0.026, matStone, -4.16, BF + railH * 0.5, -3.15 + i * 0.54, null, false);
  }

  return { group, solidMeshes };
}
