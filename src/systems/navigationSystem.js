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

  let mode = 'walk'; // 'walk' | 'dollhouse' | 'tour'
  let yaw = 0;
  let pitch = 0;
  let footPos = new THREE.Vector3(7.4, 0.0, 15.6);
  let lastRoomId = '';

  let transition = null;
  let walkClickTarget = null;
  let tourTime = 0;

  const keys = new Set();
  const raycaster = new THREE.Raycaster();
  const downDir = new THREE.Vector3(0, -1, 0);
  const pointerDownPos = { x: 0, y: 0 };
  let lastPointerX = 0;
  let lastPointerY = 0;
  let activePointerId = null;
  let isDragging = false;
  let joyX = 0;
  let joyY = 0;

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

  const flightSamples = sceneData.flight?.samples || [];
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
      camera.fov = Math.min(62, Math.max(46, view.fov || DEFAULT_FOV));
      camera.updateProjectionMatrix();
      applyWalkCamera();
      transition = null;
      detectRoom();
    } else {
      const startPos = footPos.clone();
      const startYaw = yaw;
      let deltaYaw = ((angles.yaw - startYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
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
        endFov: Math.min(62, Math.max(46, view.fov || DEFAULT_FOV))
      };
    }
  }

  function setMode(nextMode) {
    if (nextMode === mode && nextMode !== 'dollhouse') return;
    mode = nextMode;
    transition = null;
    walkClickTarget = null;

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
      camera.fov = DEFAULT_FOV;
      camera.updateProjectionMatrix();
      applyWalkCamera();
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
    keys.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') {
      e.preventDefault();
    }
    // Pressing movement keys during guided tour seamlessly returns control to Walk Mode
    if (mode === 'tour' && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      mode = 'walk';
      if (onModeChange) onModeChange('walk');
      footPos.set(camera.position.x, camera.position.y - EYE_HEIGHT, camera.position.z);
    }
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onPointerDown(e) {
    if ((e.pointerType === 'mouse' && e.button !== 0) || mode !== 'walk') return;
    isDragging = true;
    activePointerId = e.pointerId;
    pointerDownPos.x = e.clientX;
    pointerDownPos.y = e.clientY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  }
  function onPointerMove(e) {
    if (!isDragging || mode !== 'walk') return;
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    // Use clientX/clientY deltas so touch drag rotation works reliably on iOS Safari & Android
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    const sens = e.pointerType === 'touch' ? 0.0052 : 0.0042;
    yaw -= dx * sens;
    pitch = THREE.MathUtils.clamp(pitch - dy * (sens * 0.9), -0.82, 0.78);
  }
  function onPointerUp(e) {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    if (mode !== 'walk') {
      isDragging = false;
      activePointerId = null;
      return;
    }
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    isDragging = false;
    activePointerId = null;
    if (moved < 6) {
      const rect = domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      raycaster.far = 36;
      const hits = raycaster.intersectObjects(church.solidColliderMeshes, false);
      if (hits.length > 0 && hits[0].face?.normal) {
        // Accept mostly horizontal floor surfaces near player's level
        const nWorld = hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld);
        if (nWorld.y > 0.65 && Math.abs(hits[0].point.y - footPos.y) < 1.8) {
          walkClickTarget = hits[0].point.clone();
          walkRing.position.set(hits[0].point.x, hits[0].point.y + 0.03, hits[0].point.z);
          ringMat.opacity = 0.76;
        }
      }
    }
  }
  function onPointerCancel(e) {
    if (activePointerId === e.pointerId) {
      isDragging = false;
      activePointerId = null;
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);

  // Initialize hero landing view: exact `外1_大門口` from scene.json!
  goToRoom('gate', true);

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
      camera.fov = DEFAULT_FOV;
      camera.updateProjectionMatrix();
      applyWalkCamera();
      if (onModeChange) onModeChange('walk');
      if (onTourComplete) onTourComplete();
    }
  }

  function finishTourNearEnd() {
    if (mode !== 'tour') setMode('tour');
    tourTime = Math.max(0, flightDuration - 0.15);
  }

  function update(dt) {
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
      if (onModeChange) onModeChange('walk');
      footPos.set(camera.position.x, camera.position.y - EYE_HEIGHT, camera.position.z);
    }
  }

  return {
    update,
    goToRoom,
    setMode,
    setJoystick,
    applyCutawayCamera,
    finishTourNearEnd,
    getMode: () => mode,
    getPlayerPose: () => ({ x: footPos.x, y: footPos.y, z: footPos.z, yaw }),
    walkRing
  };
}
