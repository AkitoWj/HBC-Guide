import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import {
  WATERCOLOR_MATERIAL_TABLE,
  createWatercolorMaterial
} from '../rendering/watercolorMaterial.js';
import { buildExpandedBackstageAndCorridor } from './backstageAndCorridorPatch.js';
import { buildMenorahLobbyInterior } from './menorahLobbyPatch.js';
import { buildRecessedSanctuaryStairs } from './sanctuaryStairPatch.js';

function smoothFoliageNormals(geometry, mode = 'sphere') {
  const posAttr = geometry.attributes.position;
  if (!posAttr) return;
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const center = new THREE.Vector3();
  bb.getCenter(center);
  // Shift crown center slightly lower for rounder upper-lit watercolor canopy look
  center.y -= (bb.max.y - bb.min.y) * 0.14;

  let normAttr = geometry.attributes.normal;
  if (!normAttr) {
    geometry.computeVertexNormals();
    normAttr = geometry.attributes.normal;
  }

  const v = new THREE.Vector3();
  const nOrig = new THREE.Vector3();
  const nSphere = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    nOrig.fromBufferAttribute(normAttr, i);
    if (mode === 'up') {
      nSphere.copy(nOrig).multiplyScalar(0.28).addScaledVector(up, 0.72).normalize();
    } else {
      nSphere.subVectors(v, center);
      if (nSphere.lengthSq() < 1e-6) {
        nSphere.copy(up);
      } else {
        nSphere.normalize();
      }
      nSphere.multiplyScalar(0.78).addScaledVector(nOrig, 0.22).normalize();
    }
    normAttr.setXYZ(i, nSphere.x, nSphere.y, nSphere.z);
  }
  normAttr.needsUpdate = true;
}

export async function loadOfficialHbcChurch(sceneData, textures, sharedUniforms, onProgress) {
  const assetBase = new URL(import.meta.env.BASE_URL || './', document.baseURI).href;
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(`${assetBase}draco/`);

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  const gltf = await new Promise((resolve, reject) => {
    gltfLoader.load(
      `${assetBase}church.draco.glb`,
      resolve,
      (xhr) => {
        if (onProgress && xhr.total) {
          onProgress(xhr.loaded / xhr.total);
        }
      },
      reject
    );
  });

  const churchRoot = gltf.scene;
  churchRoot.name = 'officialHbcChurch';
  churchRoot.updateMatrixWorld(true);

  // Remove cramped/placeholder baked nodes so we can replace them with faithful,
  // Z-fight-free reconstructions matching the user's uploaded reference photos:
  //   - `後台隔間`, `走廊`, `後樓梯` -> widened backstage room & orchid stairwell foyer
  //   - `燈台樓大廳` -> complete 4-walled Z-fight-free lobby w/ glass office & 2x2 cove ceiling
  //   - `樓梯` -> recessed 1F–2F Sanctuary staircase (no longer jams into rear chairs!)
  ['後台隔間', '走廊', '後樓梯', '燈台樓大廳', '樓梯'].forEach((oldName) => {
    const oldNode = churchRoot.getObjectByName(oldName);
    if (oldNode && oldNode.parent) {
      oldNode.parent.remove(oldNode);
    }
  });

  // Deterministic depth-offset tiers eliminating coplanar Z-fighting across outdoor/indoor seams
  function computeDepthTier(rootName, matName) {
    if (rootName === '馬路' || matName === '柏油') return 10;
    if (rootName === '基地地面') return matName === '外圍地' ? 10 : 9;
    if (rootName === '步道與平台') return matName === '步道' ? 7 : 6;
    if (rootName === '草地') return 7;
    if (rootName === '無障礙斜坡' || rootName === '斑馬線' || matName === '標線') return 5;
    if (rootName === '左側圍牆' || rootName === '右側圍牆' || rootName === '停車場花台' || rootName === '左側花圃') {
      return matName === '牆' ? 5 : 4;
    }

    let nodeBase = 0;
    if (rootName === '連接段') nodeBase = 4;
    else if (rootName === '室內地面') nodeBase = 4;
    else if (rootName === '後方大樓') nodeBase = 2;
    else if (rootName === '一樓' || rootName === '鐘塔井與控制室') nodeBase = 1;
    else if (rootName === '右側牆' || rootName === '左側牆' || rootName === '燈台牆') nodeBase = 0;
    else if (rootName === '正面牆' || rootName === '講台後牆' || rootName === '講台圓龕' || rootName === '看台') nodeBase = -1;
    else if (rootName === '屋頂') nodeBase = -1;
    else if (rootName === '鐘塔' || rootName === '燈台') nodeBase = -2;
    else if (rootName === '門廊') nodeBase = -3;

    let matOff = 0;
    if (matName === '牆') matOff = 2;
    else if (matName === '粉牆' || matName === '天花' || matName === '磨石子' || matName === '拋光磚' || matName === '抿石') matOff = 1;
    else if (matName === '石' || matName === '灰石' || matName === '屋頂') matOff = 0;
    else if (matName === '白' || matName === '木紋牆') matOff = -2;
    else if (matName === '深木' || matName === '橡木' || matName === '金' || matName === '金字' || matName === '綠' || matName === '公布欄') matOff = -3;

    return nodeBase + matOff;
  }

  // Material caches & dynamic night-emissive buckets
  const materialCache = new Map();
  const glassMats = [];
  const frostedMats = [];
  const goldMats = [];
  const goldTextMats = [];

  function getWatercolorMat(matName, tier = 0) {
    const cacheKey = `${matName}::${tier}`;
    if (materialCache.has(cacheKey)) return materialCache.get(cacheKey);

    let mat;
    if (matName === '玻璃') {
      mat = new THREE.MeshLambertMaterial({
        color: '#b8ced9',
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      glassMats.push(mat);
    } else if (matName === '霧玻璃') {
      mat = new THREE.MeshLambertMaterial({
        color: '#cde3e0',
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      frostedMats.push(mat);
    } else if (matName === '日光燈') {
      mat = new THREE.MeshBasicMaterial({ color: '#fffdf5', side: THREE.DoubleSide });
    } else if (matName === '暖燈') {
      mat = new THREE.MeshBasicMaterial({ color: '#ffe5b8', side: THREE.DoubleSide });
    } else {
      const fallbackHex = sceneData.materials?.[matName]?.color || '#e2dbd0';
      const spec = WATERCOLOR_MATERIAL_TABLE[matName] || {
        color: fallbackHex,
        washScale: 0.22,
        washStrength: 0.12,
        edgeStrength: 0.12,
        highlightLift: 0.18,
        pattern: 0
      };
      mat = createWatercolorMaterial(spec, sharedUniforms);
      if (matName === '金') goldMats.push(mat);
      if (matName === '金字') goldTextMats.push(mat);
      if (tier !== 0) {
        mat.polygonOffset = true;
        mat.polygonOffsetFactor = tier;
        mat.polygonOffsetUnits = tier * 2;
      }
    }

    mat.name = matName;
    materialCache.set(cacheKey, mat);
    return mat;
  }

  // Track named root objects for cutaway & seasonal switching
  const namedObjects = new Map();
  const topNodes = [...churchRoot.children];
  const chairNodes = [];

  topNodes.forEach((node) => {
    if (node.name) {
      namedObjects.set(node.name, node);
    }
    if (/^椅\d+$/.test(node.name)) {
      chairNodes.push(node);
    }
    const kind = node.userData?.kind || 'solid';
    const groupName = node.userData?.group || '';
    node.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.kind = kind;
        obj.userData.group = groupName;
        obj.userData.rootName = node.name;
      }
    });
  });

  // 1. Batch individual chair nodes into InstancedMesh (cuts ~410 draw calls down to 5!)
  //    Skip placeholder chairs inside the old `燈台樓大廳` (z < -22.0) — replaced by new café seating!
  const chairBuckets = new Map();
  chairNodes.forEach((cNode) => {
    if (cNode.position.z < -22.0) {
      churchRoot.remove(cNode);
      return;
    }
    cNode.updateMatrixWorld(true);
    const prims = [];
    cNode.traverse((obj) => {
      if (obj.isMesh) prims.push(obj);
    });
    prims.forEach((mesh) => {
      const origMatName = mesh.material?.name || '椅面';
      const key = `${mesh.geometry.uuid}::${origMatName}`;
      if (!chairBuckets.has(key)) {
        chairBuckets.set(key, {
          geometry: mesh.geometry,
          material: getWatercolorMat(origMatName),
          matrices: []
        });
      }
      chairBuckets.get(key).matrices.push(mesh.matrixWorld.clone());
    });
    churchRoot.remove(cNode);
  });

  const chairsGroup = new THREE.Group();
  chairsGroup.name = 'instancedChairs';
  chairBuckets.forEach(({ geometry, material, matrices }) => {
    const inst = new THREE.InstancedMesh(geometry, material, matrices.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    matrices.forEach((m, idx) => inst.setMatrixAt(idx, m));
    inst.instanceMatrix.needsUpdate = true;
    chairsGroup.add(inst);
  });
  churchRoot.add(chairsGroup);

  // 2. Apply world-space watercolor materials, smooth foliage normals, collect solid colliders
  const solidColliderMeshes = [];
  const thinNoOutlineMeshes = [];
  const evergreenLeafMeshes = [];
  const hedgeFlowerNodes = [];
  const smoothedGeoIds = new Set();

  let cherryBlossomMesh = null;
  let cherryLeafMesh = null;
  let lawnMesh = null;

  // Prepare distinct cloned seasonal materials (README rule: clone 葉 before tinting 山櫻花_葉!)
  const cherryBlossomMat = createWatercolorMaterial(
    { ...WATERCOLOR_MATERIAL_TABLE['山櫻花'], side: THREE.DoubleSide },
    sharedUniforms
  );
  const cherryLeafMat = createWatercolorMaterial(
    { ...WATERCOLOR_MATERIAL_TABLE['葉'], color: '#5f9444', side: THREE.DoubleSide },
    sharedUniforms
  );
  const evergreenLeafMat = createWatercolorMaterial(
    { ...WATERCOLOR_MATERIAL_TABLE['葉'], side: THREE.DoubleSide },
    sharedUniforms
  );
  const hedgeFlowerMat = createWatercolorMaterial(
    { ...WATERCOLOR_MATERIAL_TABLE['花瓣紅'], side: THREE.DoubleSide },
    sharedUniforms
  );
  const lawnMat = createWatercolorMaterial(
    { ...WATERCOLOR_MATERIAL_TABLE['草'] },
    sharedUniforms
  );

  churchRoot.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh) return;

    const rootName = obj.userData.rootName || obj.name;
    const kind = obj.userData.kind || 'solid';
    const matName = obj.material?.name || '';

    // Remove stray black stand/sign beside the right stage door (x = 4.9, z = -15.3)
    if (rootName === '音響與樂器' && obj.geometry?.attributes?.position) {
      const pos = obj.geometry.attributes.position;
      const geo = obj.geometry.clone();
      const idx = geo.index;
      if (idx) {
        const src = idx.array;
        const kept = [];
        for (let i = 0; i < src.length; i += 3) {
          const i0 = src[i], i1 = src[i + 1], i2 = src[i + 2];
          if (pos.getX(i0) <= 4.2 && pos.getX(i1) <= 4.2 && pos.getX(i2) <= 4.2) {
            kept.push(i0, i1, i2);
          }
        }
        geo.setIndex(kept);
      }
      obj.geometry = geo;
    }

    // Assign watercolor material with deterministic depth-offset tier
    const tier = computeDepthTier(rootName, matName);
    obj.userData.depthTier = tier;
    if (rootName === '山櫻花_花') {
      obj.material = cherryBlossomMat;
      cherryBlossomMesh = obj;
    } else if (rootName === '山櫻花_葉') {
      obj.material = cherryLeafMat;
      cherryLeafMesh = obj;
    } else if (rootName === '草地' && matName === '草') {
      obj.material = lawnMat;
      lawnMesh = obj;
    } else if (matName === '葉' && kind === 'foliage') {
      obj.material = evergreenLeafMat;
      evergreenLeafMeshes.push(obj);
    } else if (rootName.startsWith('花叢') && rootName.endsWith('_花')) {
      obj.material = hedgeFlowerMat;
      hedgeFlowerNodes.push(obj);
    } else {
      obj.material = getWatercolorMat(matName, tier);
    }

    // Smooth foliage vertex normals so canopies read as luminous soft watercolor clouds
    if (kind === 'foliage' && !smoothedGeoIds.has(obj.geometry.uuid)) {
      smoothedGeoIds.add(obj.geometry.uuid);
      obj.geometry.computeBoundingBox();
      const size = new THREE.Vector3();
      obj.geometry.boundingBox.getSize(size);
      const isWideShrubLayer = rootName === '灌木_葉' || Math.max(size.x, size.z) > 11.0;
      smoothFoliageNormals(obj.geometry, isWideShrubLayer ? 'up' : 'sphere');
    }

    // Shadows (per README: avoid giant crude neighbour blocks casting harsh slabs on church!)
    if (kind === 'neighbour') {
      obj.castShadow = false;
      obj.receiveShadow = false;
    } else if (matName === '玻璃' || matName === '霧玻璃') {
      obj.castShadow = false;
      obj.receiveShadow = true;
    } else {
      obj.castShadow = rootName !== '基地地面' && rootName !== '馬路' && rootName !== '斑馬線' && rootName !== '草地' && rootName !== '室內地面';
      obj.receiveShadow = true;
    }

    // Thin sub-pixel fence bars & chrome tubes render cleanly with 4x MSAA without non-MSAA Sobel outlines
    if (
      rootName === '大門口圍籬' ||
      matName === '鍍鉻' ||
      ((rootName === '右側圍牆' || rootName === '一樓') && matName === '深')
    ) {
      thinNoOutlineMeshes.push(obj);
    }

    // Collect solid meshes for raycast walking & wall-sliding collision
    if (
      kind === 'solid' &&
      matName !== '玻璃' &&
      matName !== '霧玻璃' &&
      matName !== '日光燈' &&
      matName !== '暖燈' &&
      !rootName.endsWith('_枝幹') &&
      rootName !== '窗簾' &&
      rootName !== '斑馬線' &&
      rootName !== '車輪擋' &&
      rootName !== '牆面設備' &&
      rootName !== '控制室與看台設備'
    ) {
      solidColliderMeshes.push(obj);
    }
  });

  // 3. Mount expanded backstage room & spacious staircase orchid foyer (per user's uploaded photos!)
  const patch = buildExpandedBackstageAndCorridor(textures, getWatercolorMat);
  churchRoot.add(patch.group);
  patch.solidMeshes.forEach((m) => solidColliderMeshes.push(m));

  // 3b. Mount complete, Z-fight-free `門徒大樓大廳` interior matching uploaded photo!
  const lobbyPatch = buildMenorahLobbyInterior(textures, getWatercolorMat);
  churchRoot.add(lobbyPatch.group);
  lobbyPatch.solidMeshes.forEach((m) => solidColliderMeshes.push(m));

  // 3c. Mount recessed Sanctuary 1F–2F staircase (clear walkway behind rear chairs!)
  const stairPatch = buildRecessedSanctuaryStairs(getWatercolorMat);
  churchRoot.add(stairPatch.group);
  stairPatch.solidMeshes.forEach((m) => solidColliderMeshes.push(m));

  // Smoothly route guided flight samples 117..137 through the widened backstage doorway (x=3.19, z=-20.3)
  if (sceneData.flight?.samples?.length > 140) {
    for (let i = 117; i <= 137; i++) {
      const s = sceneData.flight.samples[i];
      if (i <= 125) {
        const t = (i - 117) / 8;
        s.p[0] = THREE.MathUtils.lerp(4.42, 3.19, t);
      } else if (i <= 132) {
        s.p[0] = 3.19;
      } else {
        const t = (i - 132) / 5;
        s.p[0] = THREE.MathUtils.lerp(3.19, 4.88, t);
      }
    }
  }

  // 4. Gentle scatter of fallen crimson 山櫻花 petals beneath the hero tree in Spring (x=9.8, z=-8.7)
  const groundPetalsGroup = new THREE.Group();
  groundPetalsGroup.name = 'springGroundPetals';
  const petalDiscGeo = new THREE.CircleGeometry(0.068, 6);
  petalDiscGeo.rotateX(-Math.PI * 0.5);
  const pMatDeep = new THREE.MeshBasicMaterial({ color: '#dc4574', transparent: true, opacity: 0.88, depthWrite: false });
  const pMatSoft = new THREE.MeshBasicMaterial({ color: '#ef769a', transparent: true, opacity: 0.82, depthWrite: false });
  for (let i = 0; i < 42; i++) {
    const ang = (i / 42) * Math.PI * 2 + Math.sin(i * 4.3) * 0.35;
    const dist = 0.55 + ((i * 7) % 13) * 0.25;
    const px = 9.8 + Math.cos(ang) * dist;
    const pz = -8.7 + Math.sin(ang) * dist;
    // Keep strictly inside lawn rectangle x: 8.4..16.9, z: -18.1..-0.3
    if (px < 8.55 || px > 16.75 || pz > -0.5 || pz < -17.5) continue;
    const m = new THREE.Mesh(petalDiscGeo, i % 2 === 0 ? pMatDeep : pMatSoft);
    m.position.set(px, 0.062, pz);
    m.scale.set(1.25, 1, 0.72 + (i % 3) * 0.16);
    m.rotation.y = ang * 1.9;
    groundPetalsGroup.add(m);
  }
  churchRoot.add(groundPetalsGroup);

  // 5. Key interior & evening accent lights anchored directly to scene.json positions
  const lamps = [];
  const lightSpecs = [
    { pos: [0.0, 5.2, -18.72], color: '#ffcb80', intensity: 4.8, dist: 12, role: 'cross' }, // 壁龕暖燈
    { pos: [0.0, 6.8, -9.5], color: '#fff4e4', intensity: 3.4, dist: 24, role: 'interior' }, // 室內補光
    { pos: [0.0, 2.8, -2.6], color: '#fff0d6', intensity: 2.3, dist: 14, role: 'interior' }, // 看台下補光
    { pos: [0.0, 6.5, -3.2], color: '#fff2dc', intensity: 1.6, dist: 12, role: 'interior' }, // 看台上補光
    { pos: [11.7, 11.2, -19.5], color: '#ffda98', intensity: 1.8, dist: 18, role: 'exteriorAccent' }, // 門徒大樓燈台洗牆光
    { pos: [0.0, 4.9, 2.4], color: '#ffdba3', intensity: 2.6, dist: 17, role: 'exteriorAccent' },     // 門廊立柱暖光
    { pos: [0.0, 12.2, -2.45], color: '#ffe2a8', intensity: 2.4, dist: 17, role: 'exteriorAccent' },  // 鐘塔八角亭暖光
    { pos: [9.8, 1.8, -8.7], color: '#ffd4a6', intensity: 2.1, dist: 15, role: 'exteriorAccent' },    // 側院山櫻花夜櫻投光
    { pos: [6.5, 2.3, 18.2], color: '#ffe0a6', intensity: 1.8, dist: 13, role: 'exteriorAccent' }     // 大門教會金字名牌暖光
  ];
  lightSpecs.forEach((sp) => {
    const pt = new THREE.PointLight(sp.color, sp.intensity, sp.dist, 1.45);
    pt.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
    churchRoot.add(pt);
    lamps.push({ light: pt, baseIntensity: sp.intensity, role: sp.role });
  });
  patch.lights.forEach((l) => lamps.push(l));
  lobbyPatch.lights.forEach((l) => lamps.push(l));

  // 6. Doors API (大門_左 / 大門_右)
  const doorL = namedObjects.get('大門_左');
  const doorR = namedObjects.get('大門_右');
  function setDoorsOpen(open) {
    if (doorL && sceneData.doors?.['大門_左']) {
      doorL.rotation.y = open ? sceneData.doors['大門_左'].rotationY : 0;
    }
    if (doorR && sceneData.doors?.['大門_右']) {
      doorR.rotation.y = open ? sceneData.doors['大門_右'].rotationY : 0;
    }
  }
  setDoorsOpen(true);

  // 7. Cutaway API using exact scene.json `11_剖開俯視.hide` list
  const cutawayNames = sceneData.views?.['11_剖開俯視']?.hide || [];
  let cutawayActive = false;
  function setCutaway(enabled) {
    cutawayActive = enabled;
    cutawayNames.forEach((name) => {
      const obj = namedObjects.get(name);
      if (obj) obj.visible = !enabled;
    });
    patch.ceilingMeshes.forEach((m) => {
      m.visible = !enabled;
    });
    lobbyPatch.ceilingMeshes.forEach((m) => {
      m.visible = !enabled;
    });
  }

  // 8. Seasonal visibility & material tint hook (exact README table!)
  function applySeasonFoliage(season) {
    if (cherryBlossomMesh) {
      cherryBlossomMesh.visible = season.foliage.showCherryBlossom;
      cherryBlossomMat.color.set(season.foliage.cherryBlossom);
    }
    if (cherryLeafMesh) {
      cherryLeafMesh.visible = season.foliage.showCherryLeaf;
      cherryLeafMat.color.set(season.foliage.cherryLeaf);
    }
    groundPetalsGroup.visible = season.foliage.showCherryBlossom;
    evergreenLeafMat.color.set(season.foliage.evergreen);
    lawnMat.color.set(season.foliage.lawn);
    hedgeFlowerNodes.forEach((n) => {
      n.visible = season.foliage.showHedgeFlower;
    });
    hedgeFlowerMat.color.set(season.foliage.hedgeFlower);
  }

  function applyNightEmissive(nf) {
    glassMats.forEach((m) => {
      m.emissive.set('#ffbe6b');
      m.emissiveIntensity = nf * 0.44;
      m.opacity = 0.34 + nf * 0.22;
    });
    frostedMats.forEach((m) => {
      m.emissive.set('#ffca80');
      m.emissiveIntensity = nf * 0.48;
      m.opacity = 0.54 + nf * 0.18;
    });
    goldMats.forEach((m) => {
      m.emissiveIntensity = 0.14 + nf * 0.48;
    });
    goldTextMats.forEach((m) => {
      m.emissiveIntensity = 0.18 + nf * 0.52;
    });
  }

  // Compact chair-block AABBs for snappy collision without raycasting instanced chair meshes
  const chairColliders = [
    { minX: -4.95, maxX: -0.92, minZ: -11.3, maxZ: -3.28, minY: 0, maxY: 1.25 },
    { minX: 0.92, maxX: 4.95, minZ: -11.3, maxZ: -3.28, minY: 0, maxY: 1.25 }
  ];

  return {
    root: churchRoot,
    namedObjects,
    solidColliderMeshes,
    thinNoOutlineMeshes,
    chairColliders,
    lamps,
    setCutaway,
    isCutaway: () => cutawayActive,
    setDoorsOpen,
    applySeasonFoliage,
    applyNightEmissive,
    getMeshCount: () => ({
      totalSolidColliders: solidColliderMeshes.length,
      instancedChairGroups: chairBuckets.size
    })
  };
}
