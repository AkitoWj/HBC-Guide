import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export const CURATED_ROOMS = [
  {
    id: 'gate',
    viewKey: '外1_大門口',
    name: '正門廣場',
    desc: '新竹浸信會大門與前庭廣場，紅磚禮拜堂與後方七燈台「門徒大樓」同框迎接每位弟兄姊妹。',
    bounds: { minX: -13, maxX: 19, minZ: -1, maxZ: 28 }
  },
  {
    id: 'courtyard',
    viewKey: '外5_草坪_山櫻花開花',
    name: '側院山櫻花',
    desc: '緊鄰禮拜堂東側的草坪與步道，臺灣山櫻花隨四季展現緋紅花海、翠綠夏蔭、橘紅秋葉與冬日疏枝。',
    bounds: { minX: 5.7, maxX: 18.2, minZ: -21.8, maxZ: -0.2 }
  },
  {
    id: 'sanctuary',
    viewKey: '02_中間走道看講台',
    name: '禮拜堂主堂',
    desc: '挑高白色斜頂與典雅拱窗的聚會聖殿，木質十字架在溫暖背光拱龕中靜靜佇立。',
    bounds: { minX: -5.6, maxX: 5.6, minZ: -16.0, maxZ: 0.0 }
  },
  {
    id: 'stage',
    viewKey: '03_講台近看',
    name: '講台聖台',
    desc: '三階原木講台與木紋半圓拱頂空間，左側設有平台鋼琴，右側小門可通往後方走廊。',
    bounds: { minX: -5.6, maxX: 5.6, minZ: -16.2, maxZ: -12.0 }
  },
  {
    id: 'balcony',
    viewKey: '05_二樓看台俯看',
    name: '二樓看台',
    desc: '俯瞰整個禮拜堂與十字架的最佳視角，後方配有音控室與暖褐色扶手座椅。',
    minFloorY: 2.7,
    bounds: { minX: -5.6, maxX: 5.6, minZ: -5.4, maxZ: 0.0 }
  },
  {
    id: 'backstage',
    customView: {
      position: [4.25, 1.72, -16.65],
      target: [3.10, 1.62, -21.8],
      fov: 62
    },
    name: '禮拜堂後房',
    desc: '自禮拜堂講台右側小門進入的準備室，寬敞明亮，後方木門直通梯間走廊。',
    bounds: { minX: 1.3, maxX: 5.3, minZ: -20.3, maxZ: -16.1 }
  },
  {
    id: 'corridor',
    customView: {
      position: [3.25, 1.70, -20.95],
      target: [1.35, 1.65, -25.25],
      fov: 62
    },
    name: '梯間走廊',
    desc: '連結禮拜堂後房、綠色扶手樓梯、蝴蝶蘭公佈欄牆面與門徒大樓大廳的寬敞梯間。',
    bounds: { minX: -5.3, maxX: 5.6, minZ: -25.4, maxZ: -20.3 }
  },
  {
    id: 'lobby',
    customView: {
      position: [11.7, 1.68, -23.0],
      target: [11.6, 1.62, -30.5],
      fov: 64
    },
    name: '門徒大樓大廳',
    desc: '門徒大樓（七燈台大樓）一樓的溫馨交誼空間，壁面「同心建造、委身服事」畫作、玻璃辦公室與暖黃嵌燈完整重現。',
    bounds: { minX: 6.0, maxX: 17.8, minZ: -33.2, maxZ: -21.9 }
  }
];

export function createNavigationSystem(
  camera,
  domElement,
  church,
  sceneData,
  onRoomChange,
  onModeChange,
  onTourComplete
) {
  const EYE_HEIGHT = 1.56;
  const WALL_RADIUS = 0.34;
  const DEFAULT_FOV = 54;
  const INTRO_AERIAL_VIEW = {
    position: [28, 22, 31],
    target: [4.2, 4.0, -10.5],
    fov: 40
  };

  let mode = 'intro'; // 'intro' | 'walk' | 'dollhouse' | 'tour'
  let yaw = 0;
  let pitch = 0;
  let footPos = new THREE.Vector3(7.4, 0.0, 15.6);
  let lastRoomId = '';
  let simulatedLandscape = false;
  let baseFov = INTRO_AERIAL_VIEW.fov;
  let introFly = null;

  function getEffectiveFov(rawFov) {
    if (camera.aspect < 0.85) {
      return Math.min(72, rawFov + Math.min(14, (0.85 - camera.aspect) * 28));
    }
    return rawFov;
  }

  function toStageCoords(clientX, clientY) {
    if (!simulatedLandscape) {
      return { x: clientX, y: clientY, w: window.innerWidth, h: window.innerHeight };
    }
    return {
      x: clientY,
      y: window.innerWidth - clientX,
      w: window.innerHeight,
      h: window.innerWidth
    };
  }

  function refreshFov() {
    if (mode === 'walk' || mode === 'intro') {
      camera.fov = getEffectiveFov(baseFov);
      camera.updateProjectionMatrix();
    }
  }

  function setIntroAerialView() {
    mode = 'intro';
    orbit.enabled = false;
    transition = null;
    walkClickTarget = null;
    introFly = null;
    camera.position.fromArray(INTRO_AERIAL_VIEW.position);
    camera.lookAt(
      INTRO_AERIAL_VIEW.target[0],
      INTRO_AERIAL_VIEW.target[1],
      INTRO_AERIAL_VIEW.target[2]
    );
    baseFov = INTRO_AERIAL_VIEW.fov;
    camera.fov = getEffectiveFov(baseFov);
    camera.updateProjectionMatrix();
  }

  function flyFromIntroToRoom(roomId = 'gate') {
    const r = CURATED_ROOMS.find((x) => x.id === roomId) || CURATED_ROOMS[0];
    const view = r.customView || sceneData.views?.[r.viewKey];
    if (!view) {
      goToRoom(roomId, true);
      return;
    }
    const eyeDest = new THREE.Vector3().fromArray(view.position);
    const targetVec = new THREE.Vector3().fromArray(view.target);
    const footDest = eyeDest.clone();
    footDest.y -= EYE_HEIGHT;
    const angles = computeYawPitch(eyeDest, targetVec);
    const endQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(angles.pitch, angles.yaw, 0, 'YXZ')
    );
    const destBaseFov = Math.min(62, Math.max(46, view.fov || DEFAULT_FOV));

    mode = 'intro';
    orbit.enabled = false;
    transition = null;
    walkClickTarget = null;
    introFly = {
      elapsed: 0,
      duration: 1.25,
      startPos: camera.position.clone(),
      endPos: eyeDest,
      startQuat: camera.quaternion.clone(),
      endQuat,
      startFov: camera.fov,
      endFov: getEffectiveFov(destBaseFov),
      destFoot: footDest,
      destYaw: angles.yaw,
      destPitch: angles.pitch,
      destBaseFov
    };
  }

  let transition = null;
  let walkClickTarget = null;
  let tourTime = 0;

  const keys = new Set();
  const raycaster = new THREE.Raycaster();
  const downDir = new THREE.Vector3(0, -1, 0);
  const pointerDownPos = { x: 0, y: 0 };
  let pointerDownTime = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let activePointerId = null;
  let isDragging = false;
  let invertLook = false;
  let joyX = 0;
  let joyY = 0;

  function resetInputState() {
    keys.clear();
    isDragging = false;
    activePointerId = null;
    joyX = 0;
    joyY = 0;
    walkClickTarget = null;
    ringMat.opacity = 0;
  }

  // OrbitControls for aerial dollhouse / cutaway view
  const orbit = new OrbitControls(camera, domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;
  orbit.maxPolarAngle = Math.PI * 0.48;
  orbit.minDistance = 6;
  orbit.maxDistance = 85;
  orbit.target.set(3.5, 3, -4);
  orbit.enabled = false;

  // Click-to-walk indicator ring on floor
  const ringGeo = new THREE.RingGeometry(0.24, 0.34, 24);
  ringGeo.rotateX(-Math.PI * 0.5);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#dc4574',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const walkRing = new THREE.Mesh(ringGeo, ringMat);
  walkRing.position.y = 0.25;

  function buildLobbyLookSamples(startSample, endSample) {
    const kfs = [
      { t: 0.0, p: startSample.p, d: startSample.d, fov: startSample.fov },
      // Turn north-west to view 主任牧師辦公室 glass partition
      { t: 0.22, p: [10.75, 1.7, -24.55], d: [-0.22, -0.02, -0.98], fov: 62 },
      // Pan smoothly across 傳道人辦公室 (MERRY CHRISTMAS glass wall & TV kiosk)
      { t: 0.5, p: [11.1, 1.7, -24.75], d: [0.22, -0.02, -0.97], fov: 62 },
      // Glance at east café seating & floor-standing AC
      { t: 0.72, p: [11.2, 1.7, -24.65], d: [0.66, -0.02, -0.75], fov: 61 },
      // Turn smoothly back south toward the 6-pane glass double doors to exit outside
      { t: 1.0, p: endSample.p, d: endSample.d, fov: endSample.fov }
    ];
    const dirToAngles = (d) => {
      const len = Math.hypot(d[0], d[1], d[2]) || 1;
      const nx = d[0] / len;
      const ny = d[1] / len;
      const nz = d[2] / len;
      return {
        yaw: Math.atan2(-nx, -nz),
        pitch: Math.asin(THREE.MathUtils.clamp(ny, -1, 1))
      };
    };
    const anglesToDir = (y, p) => {
      const cp = Math.cos(p);
      return [-Math.sin(y) * cp, Math.sin(p), -Math.cos(y) * cp];
    };
    const out = [];
    const totalSteps = 24;
    for (let s = 1; s < totalSteps; s++) {
      const u = s / totalSteps;
      let k0 = kfs[0];
      let k1 = kfs[kfs.length - 1];
      for (let j = 0; j < kfs.length - 1; j++) {
        if (u >= kfs[j].t && u <= kfs[j + 1].t) {
          k0 = kfs[j];
          k1 = kfs[j + 1];
          break;
        }
      }
      const local = (u - k0.t) / Math.max(1e-4, k1.t - k0.t);
      const ease = local * local * (3 - 2 * local);
      const a0 = dirToAngles(k0.d);
      const a1 = dirToAngles(k1.d);
      const dYaw = ((a1.yaw - a0.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const yInterp = a0.yaw + dYaw * ease;
      const pInterp = THREE.MathUtils.lerp(a0.pitch, a1.pitch, ease);
      out.push({
        p: [
          THREE.MathUtils.lerp(k0.p[0], k1.p[0], ease),
          THREE.MathUtils.lerp(k0.p[1], k1.p[1], ease),
          THREE.MathUtils.lerp(k0.p[2], k1.p[2], ease)
        ],
        d: anglesToDir(yInterp, pInterp),
        fov: THREE.MathUtils.lerp(k0.fov, k1.fov, ease)
      });
    }
    return out;
  }

  const rawSamples = sceneData.flight?.samples || [];
  const flightSamples = rawSamples.length > 165
    ? [
        ...rawSamples.slice(0, 155),
        ...buildLobbyLookSamples(rawSamples[154], rawSamples[160]),
        ...rawSamples.slice(160)
      ]
    : rawSamples;
  const sampleInterval = sceneData.flight?.secondsPerSample || 0.25;
  const flightDuration = Math.max(0.25, (flightSamples.length - 1) * sampleInterval);

  function computeYawPitch(fromVec, toVec) {
    const dx = toVec.x - fromVec.x;
    const dz = toVec.z - fromVec.z;
    const dy = toVec.y - fromVec.y;
    const horiz = Math.hypot(dx, dz);
    return {
      yaw: Math.atan2(-dx, -dz),
      pitch: THREE.MathUtils.clamp(Math.atan2(dy, Math.max(horiz, 0.01)), -0.82, 0.78)
    };
  }

  function applyWalkCamera() {
    camera.position.set(footPos.x, footPos.y + EYE_HEIGHT, footPos.z);
    camera.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
  }

  function sampleFloorHeight(x, z, currentFootY) {
    const origin = new THREE.Vector3(x, currentFootY + 1.15, z);
    raycaster.set(origin, downDir);
    raycaster.near = 0.05;
    raycaster.far = 3.2;
    const hits = raycaster.intersectObjects(church.solidColliderMeshes, false);
    if (hits.length > 0) {
      return hits[0].point.y;
    }
    return currentFootY;
  }

  function isChairBlocked(nx, nz, footY) {
    for (let i = 0; i < church.chairColliders.length; i++) {
      const c = church.chairColliders[i];
      if (footY > c.maxY) continue;
      if (
        nx + WALL_RADIUS > c.minX &&
        nx - WALL_RADIUS < c.maxX &&
        nz + WALL_RADIUS > c.minZ &&
        nz - WALL_RADIUS < c.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  function isWallBlocked(nx, nz, footY) {
    if (nx < -14 || nx > 19.5 || nz < -33.2 || nz > 26.5) return true;
    if (isChairBlocked(nx, nz, footY)) return true;

    // 2-level horizontal ray checks around player cylinder (skipping low step heights < 0.45m)
    const dirVec = new THREE.Vector3(nx - footPos.x, 0, nz - footPos.z);
    const dist = dirVec.length();
    if (dist < 1e-4) return false;
    dirVec.divideScalar(dist);

    for (const hOff of [0.68, 1.32]) {
      const origin = new THREE.Vector3(footPos.x, footY + hOff, footPos.z);
      raycaster.set(origin, dirVec);
      raycaster.near = 0.01;
      raycaster.far = dist + WALL_RADIUS;
      const hits = raycaster.intersectObjects(church.solidColliderMeshes, false);
      if (hits.length > 0) return true;
    }
    return false;
  }

  function moveWithSliding(dx, dz) {
    if (!isWallBlocked(footPos.x + dx, footPos.z, footPos.y)) {
      footPos.x += dx;
    }
    if (!isWallBlocked(footPos.x, footPos.z + dz, footPos.y)) {
      footPos.z += dz;
    }
  }

  function detectRoom() {
    for (let i = CURATED_ROOMS.length - 1; i >= 0; i--) {
      const r = CURATED_ROOMS[i];
      if (r.minFloorY && footPos.y < r.minFloorY) continue;
      const b = r.bounds;
      if (footPos.x >= b.minX && footPos.x <= b.maxX && footPos.z >= b.minZ && footPos.z <= b.maxZ) {
        if (r.id !== lastRoomId) {
          lastRoomId = r.id;
          if (onRoomChange) onRoomChange(r);
        }
        return r;
      }
    }
    return CURATED_ROOMS[0];
  }

  function goToRoom(roomId, instant = false) {
    const r = CURATED_ROOMS.find((x) => x.id === roomId);
    if (!r) return;
    const view = r.customView || sceneData.views?.[r.viewKey];
    if (!view) return;

    walkClickTarget = null;
    if (mode !== 'walk') {
      mode = 'walk';
      orbit.enabled = false;
      if (onModeChange) onModeChange('walk');
    }

    // IMPORTANT: scene.json view.position ALREADY includes eye height!
    const eyeDest = new THREE.Vector3().fromArray(view.position);
    const targetVec = new THREE.Vector3().fromArray(view.target);
    const footDest = eyeDest.clone();
    footDest.y -= EYE_HEIGHT;
    const angles = computeYawPitch(eyeDest, targetVec);

    if (instant) {
      footPos.copy(footDest);
      yaw = angles.yaw;
      pitch = angles.pitch;
      baseFov = Math.min(62, Math.max(46, view.fov || DEFAULT_FOV));
      camera.fov = getEffectiveFov(baseFov);
      camera.updateProjectionMatrix();
      applyWalkCamera();
      transition = null;
      detectRoom();
    } else {
      const startPos = footPos.clone();
      const startYaw = yaw;
      let deltaYaw = ((angles.yaw - startYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      baseFov = Math.min(62, Math.max(46, view.fov || DEFAULT_FOV));
      transition = {
        elapsed: 0,
        duration: 0.72,
        startPos,
        endPos: footDest,
        startYaw,
        deltaYaw,
        startPitch: pitch,
        endPitch: angles.pitch,
        startFov: camera.fov,
        endFov: getEffectiveFov(baseFov)
      };
    }
  }

  function resetToGateGround() {
    const gateView = sceneData.views?.['外1_大門口'];
    if (!gateView) return;
    const eyeDest = new THREE.Vector3().fromArray(gateView.position);
    const targetVec = new THREE.Vector3().fromArray(gateView.target);
    footPos.set(eyeDest.x, eyeDest.y - EYE_HEIGHT, eyeDest.z);
    const angles = computeYawPitch(eyeDest, targetVec);
    yaw = angles.yaw;
    pitch = angles.pitch;
    baseFov = Math.min(62, Math.max(46, gateView.fov || DEFAULT_FOV));
    camera.fov = getEffectiveFov(baseFov);
    camera.updateProjectionMatrix();
    applyWalkCamera();
    detectRoom();
  }

  function ensureSafeWalkGround() {
    const inBounds =
      footPos.x >= -13.2 &&
      footPos.x <= 18.8 &&
      footPos.z >= -32.6 &&
      footPos.z <= 25.5;
    if (inBounds && footPos.y <= 4.0 && footPos.y >= -0.6) {
      const origin = new THREE.Vector3(footPos.x, footPos.y + 1.2, footPos.z);
      raycaster.set(origin, downDir);
      raycaster.near = 0.05;
      raycaster.far = 6.0;
      const hits = raycaster.intersectObjects(church.solidColliderMeshes, false);
      if (hits.length > 0 && hits[0].point.y <= 4.0) {
        footPos.y = hits[0].point.y;
        baseFov = DEFAULT_FOV;
        camera.fov = getEffectiveFov(baseFov);
        camera.updateProjectionMatrix();
        applyWalkCamera();
        detectRoom();
        return;
      }
    }
    resetToGateGround();
  }

  function setMode(nextMode) {
    if (nextMode === mode && nextMode !== 'dollhouse') return;
    const prevMode = mode;
    introFly = null;
    transition = null;
    walkClickTarget = null;
    keys.clear();
    isDragging = false;
    activePointerId = null;

    if (nextMode === 'walk' && prevMode === 'intro') {
      goToRoom('gate', true);
      return;
    }

    mode = nextMode;

    if (mode === 'dollhouse') {
      orbit.enabled = true;
      const v = church.isCutaway() ? sceneData.views['11_剖開俯視'] : sceneData.views['外7_空中'];
      camera.position.fromArray(v.position);
      orbit.target.fromArray(v.target);
      camera.fov = v.fov || 38;
      camera.updateProjectionMatrix();
      orbit.update();
    } else if (mode === 'tour') {
      orbit.enabled = false;
      tourTime = 0;
    } else {
      orbit.enabled = false;
      if (prevMode === 'tour') {
        footPos.set(camera.position.x, camera.position.y - EYE_HEIGHT, camera.position.z);
      }
      ensureSafeWalkGround();
    }
    if (onModeChange) onModeChange(mode);
  }

  function applyCutawayCamera(enabled) {
    if (enabled && mode !== 'dollhouse') {
      mode = 'dollhouse';
      orbit.enabled = true;
      if (onModeChange) onModeChange('dollhouse');
    }
    if (mode === 'dollhouse') {
      const v = enabled ? sceneData.views['11_剖開俯視'] : sceneData.views['外7_空中'];
      camera.position.fromArray(v.position);
      orbit.target.fromArray(v.target);
      camera.fov = v.fov || 38;
      camera.updateProjectionMatrix();
      orbit.update();
    }
  }

  // Event listeners
  function onKeyDown(e) {
    const isMoveKey = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code);
    if (isMoveKey && (mode === 'dollhouse' || mode === 'intro')) {
      return;
    }
    if (e.code.startsWith('Arrow') || e.code === 'Space') {
      e.preventDefault();
    }
    // Pressing movement keys during guided tour safely returns control to Walk Mode on solid ground
    if (mode === 'tour' && isMoveKey) {
      mode = 'walk';
      footPos.set(camera.position.x, camera.position.y - EYE_HEIGHT, camera.position.z);
      ensureSafeWalkGround();
      if (onModeChange) onModeChange('walk');
    }
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Allow immediate drag-to-look if user touches canvas during the brief intro fly-down
    if (mode === 'intro' && introFly) {
      const done = introFly;
      introFly = null;
      mode = 'walk';
      footPos.copy(done.destFoot);
      yaw = done.destYaw;
      pitch = done.destPitch;
      baseFov = done.destBaseFov;
      camera.fov = getEffectiveFov(baseFov);
      camera.updateProjectionMatrix();
      applyWalkCamera();
      detectRoom();
      if (onModeChange) onModeChange('walk');
    }
    if (mode !== 'walk') return;
    if (transition) transition = null;
    if (e.pointerType !== 'mouse' && isDragging && activePointerId !== null && activePointerId !== e.pointerId) return;
    const pt = toStageCoords(e.clientX, e.clientY);
    isDragging = true;
    activePointerId = e.pointerId;
    pointerDownTime = performance.now();
    pointerDownPos.x = pt.x;
    pointerDownPos.y = pt.y;
    lastPointerX = pt.x;
    lastPointerY = pt.y;
    if (e.pointerType !== 'mouse') {
      try {
        domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on unsupported devices
      }
    }
  }
  function onPointerMove(e) {
    if (!isDragging || mode !== 'walk' || activePointerId === null || e.pointerId !== activePointerId) return;
    if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
      isDragging = false;
      activePointerId = null;
      return;
    }
    // Use stage-mapped coords so touch drag rotation works cleanly in portrait & 90° simulated landscape
    const pt = toStageCoords(e.clientX, e.clientY);
    const dx = THREE.MathUtils.clamp(pt.x - lastPointerX, -90, 90);
    const dy = THREE.MathUtils.clamp(pt.y - lastPointerY, -90, 90);
    lastPointerX = pt.x;
    lastPointerY = pt.y;
    const sens = e.pointerType === 'touch' ? 0.0052 : 0.0042;
    const yawSign = invertLook ? 1 : -1;
    yaw += dx * sens * yawSign;
    pitch = THREE.MathUtils.clamp(pitch - dy * (sens * 0.9), -0.82, 0.78);
  }
  function onPointerUp(e) {
    if (!isDragging || activePointerId === null || e.pointerId !== activePointerId) return;
    if (e.pointerType !== 'mouse') {
      try {
        domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
    }
    isDragging = false;
    activePointerId = null;
  }
  function onPointerCancel(e) {
    if (activePointerId === e.pointerId) {
      isDragging = false;
      activePointerId = null;
    }
  }
  function onVisibilityChange() {
    if (document.hidden) resetInputState();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', resetInputState);
  document.addEventListener('visibilitychange', onVisibilityChange);
  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('lostpointercapture', onPointerCancel);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);

  // Initialize hero landing view: frozen aerial overview framing Sanctuary & golden Menorah
  const gateView = sceneData.views?.['外1_大門口'];
  if (gateView) {
    footPos.set(gateView.position[0], gateView.position[1] - EYE_HEIGHT, gateView.position[2]);
    const gAngles = computeYawPitch(
      new THREE.Vector3().fromArray(gateView.position),
      new THREE.Vector3().fromArray(gateView.target)
    );
    yaw = gAngles.yaw;
    pitch = gAngles.pitch;
  }
  setIntroAerialView();

  function updateTour(dt) {
    if (flightSamples.length < 2) return;
    const nextTime = tourTime + dt;
    const finished = nextTime >= flightDuration;
    tourTime = finished ? Math.max(0, flightDuration - 0.001) : nextTime;

    const fIdx = tourTime / sampleInterval;
    const i0 = Math.min(flightSamples.length - 2, Math.floor(fIdx));
    const i1 = i0 + 1;
    const t = fIdx - i0;
    const s0 = flightSamples[i0];
    const s1 = flightSamples[i1];

    camera.position.set(
      THREE.MathUtils.lerp(s0.p[0], s1.p[0], t),
      THREE.MathUtils.lerp(s0.p[1], s1.p[1], t),
      THREE.MathUtils.lerp(s0.p[2], s1.p[2], t)
    );
    const d0 = new THREE.Vector3().fromArray(s0.d);
    const d1 = new THREE.Vector3().fromArray(s1.d);
    const d = d0.lerp(d1, t).normalize();
    camera.lookAt(camera.position.x + d.x * 10, camera.position.y + d.y * 10, camera.position.z + d.z * 10);

    const targetFov = THREE.MathUtils.lerp(s0.fov, s1.fov, t);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    // Keep player foot marker synced for live 2D minimap!
    footPos.set(camera.position.x, camera.position.y - EYE_HEIGHT, camera.position.z);
    yaw = Math.atan2(-d.x, -d.z);
    const horiz = Math.hypot(d.x, d.z);
    pitch = THREE.MathUtils.clamp(Math.atan2(d.y, Math.max(horiz, 0.01)), -0.82, 0.78);
    detectRoom();

    if (finished) {
      mode = 'walk';
      ensureSafeWalkGround();
      if (onModeChange) onModeChange('walk');
      if (onTourComplete) onTourComplete();
    }
  }

  function finishTourNearEnd() {
    if (mode !== 'tour') setMode('tour');
    tourTime = Math.max(0, flightDuration - 0.15);
  }

  function seekTourTo(sampleIndex) {
    if (mode !== 'tour') setMode('tour');
    const maxT = Math.max(0, flightDuration - 0.05);
    tourTime = THREE.MathUtils.clamp(sampleIndex * sampleInterval, 0, maxT);
  }

  function update(dt) {
    if (mode === 'intro') {
      if (introFly) {
        introFly.elapsed += dt;
        const raw = Math.min(1, introFly.elapsed / introFly.duration);
        const ease = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
        camera.position.lerpVectors(introFly.startPos, introFly.endPos, ease);
        camera.quaternion.slerpQuaternions(introFly.startQuat, introFly.endQuat, ease);
        camera.fov = THREE.MathUtils.lerp(introFly.startFov, introFly.endFov, ease);
        camera.updateProjectionMatrix();
        if (raw >= 1) {
          const done = introFly;
          introFly = null;
          mode = 'walk';
          footPos.copy(done.destFoot);
          yaw = done.destYaw;
          pitch = done.destPitch;
          baseFov = done.destBaseFov;
          camera.fov = getEffectiveFov(baseFov);
          camera.updateProjectionMatrix();
          applyWalkCamera();
          detectRoom();
          if (onModeChange) onModeChange('walk');
        }
      }
      return;
    }
    if (mode === 'dollhouse') {
      orbit.update();
      return;
    }
    if (mode === 'tour') {
      updateTour(dt);
      return;
    }

    if (transition) {
      transition.elapsed += dt;
      const raw = Math.min(1, transition.elapsed / transition.duration);
      const ease = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
      footPos.lerpVectors(transition.startPos, transition.endPos, ease);
      yaw = transition.startYaw + transition.deltaYaw * ease;
      pitch = THREE.MathUtils.lerp(transition.startPitch, transition.endPitch, ease);
      camera.fov = THREE.MathUtils.lerp(transition.startFov, transition.endFov, ease);
      camera.updateProjectionMatrix();
      if (raw >= 1) {
        transition = null;
        detectRoom();
      }
      applyWalkCamera();
      return;
    }

    let forward = joyY;
    let strafe = joyX;
    if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;

    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 6.2 : 3.7;
    if (Math.abs(forward) > 0.04 || Math.abs(strafe) > 0.04) {
      walkClickTarget = null;
      ringMat.opacity = Math.max(0, ringMat.opacity - dt * 3);
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const len = Math.max(1, Math.hypot(forward, strafe));
      moveWithSliding(
        ((fwdX * forward + rightX * strafe) / len) * speed * dt,
        ((fwdZ * forward + rightZ * strafe) / len) * speed * dt
      );
      const nextY = sampleFloorHeight(footPos.x, footPos.z, footPos.y);
      footPos.y = THREE.MathUtils.lerp(footPos.y, nextY, Math.min(1, dt * 11));
    } else if (walkClickTarget) {
      const dx = walkClickTarget.x - footPos.x;
      const dz = walkClickTarget.z - footPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        walkClickTarget = null;
        ringMat.opacity = 0;
      } else {
        const step = Math.min(dist, 4.1 * dt);
        const prevX = footPos.x;
        const prevZ = footPos.z;
        moveWithSliding((dx / dist) * step, (dz / dist) * step);
        if (Math.hypot(footPos.x - prevX, footPos.z - prevZ) < 0.01) {
          walkClickTarget = null;
        }
        ringMat.opacity = 0.55 + Math.sin(performance.now() * 0.008) * 0.18;
        const nextY = sampleFloorHeight(footPos.x, footPos.z, footPos.y);
        footPos.y = THREE.MathUtils.lerp(footPos.y, nextY, Math.min(1, dt * 11));
      }
    } else {
      ringMat.opacity = Math.max(0, ringMat.opacity - dt * 3);
    }

    applyWalkCamera();
    detectRoom();
  }

  function setJoystick(x, y) {
    joyX = Math.max(-1, Math.min(1, x));
    joyY = Math.max(-1, Math.min(1, y));
    if (mode === 'tour' && (Math.abs(joyX) > 0.15 || Math.abs(joyY) > 0.15)) {
      mode = 'walk';
      footPos.set(camera.position.x, camera.position.y - EYE_HEIGHT, camera.position.z);
      ensureSafeWalkGround();
      if (onModeChange) onModeChange('walk');
    }
  }

  function setSimulatedLandscape(enabled) {
    simulatedLandscape = Boolean(enabled);
  }

  function setInvertLook(enabled) {
    invertLook = Boolean(enabled);
    return invertLook;
  }

  return {
    update,
    goToRoom,
    setMode,
    setIntroAerialView,
    flyFromIntroToRoom,
    setJoystick,
    setSimulatedLandscape,
    setInvertLook,
    isInvertLook: () => invertLook,
    refreshFov,
    applyCutawayCamera,
    finishTourNearEnd,
    seekTourTo,
    getMode: () => mode,
    getPlayerPose: () => ({ x: footPos.x, y: footPos.y, z: footPos.z, yaw }),
    walkRing
  };
}
