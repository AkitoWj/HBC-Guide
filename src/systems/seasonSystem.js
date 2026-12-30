import * as THREE from 'three';

/**
 * Exact astronomical sun direction from Hsinchu Baptist Church README.md
 * Lat = 24.80°N, Lon = 120.97°E, +Z azimuth = 195°, +X azimuth = 105°
 */
export function sunPosition(date, lat = 24.80, lon = 120.97) {
  const r = Math.PI / 180;
  const n = date.getTime() / 86400000 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * n) * r;
  const q = 280.459 + 0.98564736 * n;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * r;
  const e = 23.439 * r;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const h = (280.46062 + 360.98564737 * n + lon) * r - ra;
  const east = -Math.cos(dec) * Math.sin(h);
  const north = Math.sin(dec) * Math.cos(lat * r) - Math.cos(dec) * Math.sin(lat * r) * Math.cos(h);
  const up = Math.sin(dec) * Math.sin(lat * r) + Math.cos(dec) * Math.cos(lat * r) * Math.cos(h);
  const x = 105 * r;
  const z = 195 * r;
  return new THREE.Vector3(
    east * Math.sin(x) + north * Math.cos(x),
    up,
    east * Math.sin(z) + north * Math.cos(z)
  ).normalize();
}

export const SEASONS = {
  spring: {
    id: 'spring',
    label: '春',
    title: '春櫻盛放',
    subtitle: '山櫻花開 · 緋紅花瓣飄落',
    dateStr: '2027-03-20',
    accent: '#dc4574',
    defaultHour: 9.5,
    skyTop: '#a4cce4',
    skyHorizon: '#fcf4eb',
    fogColor: '#eef0eb',
    fogDensity: 0.0068,
    sunColor: '#fff1dc',
    hemiSky: '#dfeff7',
    hemiGround: '#d8ccb6',
    shadowTint: '#8da2ba',
    warmth: 0.06,
    beamIntensity: 0.14,
    interiorLampBoost: 0.72,
    exteriorAccentBoost: 0.35,
    wind: 1.0,
    foliage: {
      evergreen: '#5d8b4a',
      cherryBlossom: '#e2497a',
      cherryLeaf: '#5f9444',
      hedgeFlower: '#e56883',
      lawn: '#84b264',
      showCherryBlossom: true,
      showCherryLeaf: false,
      showHedgeFlower: true
    },
    particles: {
      mode: 'petals',
      colors: ['#e2497a', '#f07298', '#c83462', '#f79cb8'],
      count: 180
    }
  },
  summer: {
    id: 'summer',
    label: '夏',
    title: '盛夏晴光',
    subtitle: '陽光清澈 · 綠蔭微風',
    dateStr: '2027-06-21',
    accent: '#68a258',
    defaultHour: 13.5,
    skyTop: '#7ebce4',
    skyHorizon: '#f2f9fc',
    fogColor: '#ebf3f6',
    fogDensity: 0.0052,
    sunColor: '#fffbe8',
    hemiSky: '#cfe9fa',
    hemiGround: '#cfc3a9',
    shadowTint: '#7a98b4',
    warmth: 0.02,
    beamIntensity: 0.17,
    interiorLampBoost: 0.55,
    exteriorAccentBoost: 0.15,
    wind: 0.85,
    foliage: {
      evergreen: '#4f8040',
      cherryBlossom: '#e2497a',
      cherryLeaf: '#609946',
      hedgeFlower: '#e07a90',
      lawn: '#6fa452',
      showCherryBlossom: false,
      showCherryLeaf: true,
      showHedgeFlower: true
    },
    particles: {
      mode: 'motes',
      colors: ['#fff6cc', '#fffae3', '#f5ebc0'],
      count: 95
    }
  },
  autumn: {
    id: 'autumn',
    label: '秋',
    title: '金秋落葉',
    subtitle: '橘紅秋葉 · 琥珀斜陽',
    dateStr: '2027-10-25',
    accent: '#cc6f3b',
    defaultHour: 15.8,
    skyTop: '#9cb5ca',
    skyHorizon: '#f7dec3',
    fogColor: '#f0e3d1',
    fogDensity: 0.0078,
    sunColor: '#ffd498',
    hemiSky: '#e8d7c0',
    hemiGround: '#bba081',
    shadowTint: '#7e7d96',
    warmth: 0.16,
    beamIntensity: 0.20,
    interiorLampBoost: 1.0,
    exteriorAccentBoost: 0.75,
    wind: 1.3,
    foliage: {
      evergreen: '#577846',
      cherryBlossom: '#e2497a',
      cherryLeaf: '#c85a30',
      hedgeFlower: '#d67874',
      lawn: '#9e9b57',
      showCherryBlossom: false,
      showCherryLeaf: true,
      showHedgeFlower: false
    },
    particles: {
      mode: 'leaves',
      colors: ['#d97e38', '#c25432', '#e4ab52', '#a85936', '#cf8f42'],
      count: 165
    }
  },
  winter: {
    id: 'winter',
    label: '冬',
    title: '新竹暖冬',
    subtitle: '枯枝暖燈 · 晴嵐薄霧（無雪）',
    dateStr: '2026-12-29',
    accent: '#7e97ad',
    defaultHour: 16.3,
    skyTop: '#9db1c4',
    skyHorizon: '#eaedf0',
    fogColor: '#dce3e8',
    fogDensity: 0.0115,
    sunColor: '#ffe7c6',
    hemiSky: '#cdd9e4',
    hemiGround: '#b8b1a2',
    shadowTint: '#7c8ca3',
    warmth: -0.05,
    beamIntensity: 0.12,
    interiorLampBoost: 1.75,
    exteriorAccentBoost: 1.55,
    wind: 0.55,
    foliage: {
      evergreen: '#4b6b42',
      cherryBlossom: '#e2497a',
      cherryLeaf: '#5f9444',
      hedgeFlower: '#e36482', // Per README: blooms pink in late Dec!
      lawn: '#8b9154',        // Slightly yellower olive winter grass (no snow!)
      showCherryBlossom: false,
      showCherryLeaf: false,  // Bare 山櫻花_枝幹 in late December!
      showHedgeFlower: true
    },
    particles: {
      mode: 'mist', // strictly NO SNOW
      colors: ['#eef3f6', '#e2eaef'],
      count: 42
    }
  }
};

export function createSeasonSystem(scene, sharedUniforms, church, lightShafts, onNightFactorChange) {
  // 1. Soft watercolor sky dome gradient shader (daylight -> golden dusk -> starry indigo night)
  const skyGeo = new THREE.SphereGeometry(195, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#a4cce4') },
      uHorizonColor: { value: new THREE.Color('#fcf4eb') },
      uSunColor: { value: new THREE.Color('#fff5d6') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
      uNightFactor: { value: 0.0 },
      uTime: { value: 0.0 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uNightFactor;
      uniform float uTime;
      varying vec3 vWorldDir;

      float skyHash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.56));
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunDot, 24.0) * mix(0.28, 0.16, uNightFactor);
        col += uSunColor * pow(sunDot, 5.0) * mix(0.14, 0.06, uNightFactor);

        // Soft twinkling watercolor stars & pale moon halo at night
        if (uNightFactor > 0.02 && dir.y > 0.05) {
          vec2 starUv = vec2(atan(dir.z, dir.x) * 26.0, asin(clamp(dir.y, -1.0, 1.0)) * 52.0);
          vec2 cell = floor(starUv);
          vec2 frac = fract(starUv) - 0.5;
          float rnd = skyHash(cell);
          if (rnd > 0.968) {
            float d = length(frac);
            float twinkle = 0.7 + 0.3 * sin(uTime * (1.2 + rnd * 2.0) + rnd * 50.0);
            float star = smoothstep(0.18, 0.02, d) * smoothstep(0.05, 0.28, dir.y) * twinkle;
            col += vec3(0.95, 0.92, 0.84) * star * uNightFactor * 0.92;
          }
          float moonDisc = smoothstep(0.9965, 0.9982, sunDot);
          col += vec3(0.95, 0.94, 0.88) * moonDisc * uNightFactor * 0.85;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'watercolorSkyDome';
  scene.add(skyDome);

  // 2. Primary directional sunlight + Hemisphere fill bounce
  const sunLight = new THREE.DirectionalLight('#fff1dc', 2.2);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 115;
  sunLight.shadow.camera.left = -30;
  sunLight.shadow.camera.right = 30;
  sunLight.shadow.camera.top = 34;
  sunLight.shadow.camera.bottom = -28;
  sunLight.shadow.bias = -0.0009;
  sunLight.target.position.set(4, 2, -10);
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight('#dfeff7', '#d8ccb6', 1.2);
  scene.add(hemiLight);

  scene.fog = new THREE.FogExp2('#eef0eb', 0.0068);

  // 3. Seasonal 3D weather particles (petals / motes / autumn leaves / winter mist wisps)
  const particleGroup = new THREE.Group();
  particleGroup.name = 'seasonalParticles';
  scene.add(particleGroup);

  const MAX_PARTICLES = 180;
  const petalGeo = new THREE.PlaneGeometry(0.15, 0.10, 2, 1);
  const pPos = petalGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    pPos.setZ(i, Math.abs(pPos.getX(i)) * 0.28);
  }
  petalGeo.computeVertexNormals();

  const leafGeo = new THREE.PlaneGeometry(0.24, 0.15, 2, 1);
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    lPos.setZ(i, Math.sin(lPos.getX(i) * 14.0) * 0.03);
  }
  leafGeo.computeVertexNormals();

  const moteGeo = new THREE.SphereGeometry(0.042, 6, 5);
  const mistGeo = new THREE.PlaneGeometry(5.0, 1.5);

  const pMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: false
  });

  let instMesh = new THREE.InstancedMesh(petalGeo, pMat, MAX_PARTICLES);
  instMesh.frustumCulled = false;
  particleGroup.add(instMesh);

  const states = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    states.push({
      x: 4 + Math.random() * 14,
      y: Math.random() * 9,
      z: -19 + Math.random() * 28,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rz: Math.random() * Math.PI * 2,
      phase: Math.random() * Math.PI * 2,
      scale: 0.7 + Math.random() * 0.65
    });
  }

  let currentSeason = SEASONS.spring;
  let currentHour = currentSeason.defaultHour;
  let qualityMode = 'high';
  const dummy = new THREE.Object3D();
  const sunDir = new THREE.Vector3(0.4, 0.7, 0.3).normalize();

  function getActiveParticleCount(season = currentSeason) {
    return qualityMode === 'lite' ? Math.max(8, Math.round(season.particles.count * 0.38)) : season.particles.count;
  }

  function rebuildParticlesForSeason(season) {
    particleGroup.remove(instMesh);
    const mode = season.particles.mode;
    const geo = mode === 'leaves' ? leafGeo : mode === 'motes' ? moteGeo : mode === 'mist' ? mistGeo : petalGeo;
    pMat.opacity = mode === 'mist' ? 0.14 : mode === 'motes' ? 0.55 : 0.92;
    instMesh = new THREE.InstancedMesh(geo, pMat, season.particles.count);
    instMesh.count = getActiveParticleCount(season);
    instMesh.frustumCulled = false;
    const tmpColor = new THREE.Color();
    for (let i = 0; i < season.particles.count; i++) {
      tmpColor.set(season.particles.colors[i % season.particles.colors.length]);
      instMesh.setColorAt(i, tmpColor);
      if (mode === 'mist') {
        states[i].x = -12 + Math.random() * 34;
        states[i].y = 1.6 + Math.random() * 7.0;
        states[i].z = -24 + Math.random() * 38;
      } else if (mode === 'petals' || mode === 'leaves') {
        // Concentrate gracefully around the real 山櫻花 tree (x=9.8, z=-8.7) & courtyard lawn
        const nearTree = i % 3 !== 0;
        states[i].x = nearTree ? 6.5 + Math.random() * 10.5 : -6.5 + Math.random() * 24;
        states[i].z = nearTree ? -17.5 + Math.random() * 15.5 : -6.0 + Math.random() * 18.0;
        states[i].y = 0.25 + Math.random() * 8.2;
      } else {
        states[i].x = -4.5 + Math.random() * 18;
        states[i].y = 1.2 + Math.random() * 5.8;
        states[i].z = -22 + Math.random() * 24;
      }
    }
    if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    particleGroup.add(instMesh);
  }

  const moonDir = new THREE.Vector3(-0.36, 0.58, 0.54).normalize();
  const isNightHour = (h = currentHour) => h >= 18.4 || h <= 6.3;

  function updateLighting() {
    const s = currentSeason;
    const hh = Math.floor(currentHour);
    const mm = Math.round((currentHour - hh) * 60);
    const isoDate = `${s.dateStr}T${String(hh).padStart(2, '0')}:${String(mm === 60 ? 0 : mm).padStart(2, '0')}:00+08:00`;
    const astroDir = sunPosition(new Date(isoDate), 24.80, 120.97);

    // Smoothly transition into serene indigo watercolor night after 17:30 or before 07:06
    const duskNight = THREE.MathUtils.smoothstep(currentHour, 17.5, 19.0);
    const dawnNight = 1.0 - THREE.MathUtils.smoothstep(currentHour, 5.8, 7.1);
    const nightFactor = Math.max(duskNight, dawnNight);

    // Clamp shadow light elevation gently above horizon, blending toward moonlight at night
    const elevClamped = Math.max(0.11, astroDir.y);
    sunDir.set(astroDir.x, elevClamped, astroDir.z).normalize().lerp(moonDir, nightFactor).normalize();
    sunLight.position.copy(sunDir).multiplyScalar(58).add(sunLight.target.position);

    // Warm golden tint as sun lowers toward morning / dusk (recedes at deep night)
    const goldenAmt = THREE.MathUtils.clamp((0.55 - Math.max(0.05, astroDir.y)) / 0.45, 0, 1) * (1.0 - nightFactor * 0.72);
    const baseSun = new THREE.Color(s.sunColor);
    const sunsetCol = new THREE.Color('#ffb97a');
    const moonCol = new THREE.Color('#9ab6e4');
    sunLight.color.copy(baseSun).lerp(sunsetCol, goldenAmt * 0.58).lerp(moonCol, nightFactor);

    const dayBright = THREE.MathUtils.clamp(astroDir.y * 1.45 + 0.28, 0.32, 1.0);
    sunLight.intensity = THREE.MathUtils.lerp(1.05 + dayBright * 1.55, 0.48, nightFactor);

    hemiLight.color.set(s.hemiSky).lerp(new THREE.Color('#4a618a'), nightFactor);
    hemiLight.groundColor.set(s.hemiGround).lerp(new THREE.Color('#2c2927'), nightFactor);
    hemiLight.intensity = THREE.MathUtils.lerp(0.88 + dayBright * 0.46, 0.62, nightFactor);

    const horizonCol = new THREE.Color(s.skyHorizon)
      .lerp(new THREE.Color('#f7cfa6'), goldenAmt * 0.46)
      .lerp(new THREE.Color('#273954'), nightFactor);
    const topCol = new THREE.Color(s.skyTop)
      .lerp(new THREE.Color('#7f94b0'), goldenAmt * 0.35)
      .lerp(new THREE.Color('#121d31'), nightFactor);
    skyMat.uniforms.uTopColor.value.copy(topCol);
    skyMat.uniforms.uHorizonColor.value.copy(horizonCol);
    skyMat.uniforms.uSunColor.value.copy(sunLight.color);
    skyMat.uniforms.uSunDir.value.copy(sunDir);
    skyMat.uniforms.uNightFactor.value = nightFactor;

    scene.fog.color.set(s.fogColor).lerp(horizonCol, 0.30).lerp(new THREE.Color('#1c293e'), nightFactor * 0.85);
    scene.fog.density = THREE.MathUtils.lerp(s.fogDensity, Math.max(s.fogDensity, 0.0085), nightFactor);

    sharedUniforms.uShadowTint.value.set(s.shadowTint).lerp(new THREE.Color('#3a4e73'), nightFactor);
    sharedUniforms.uPaperHighlight.value.set('#fcf8ef').lerp(new THREE.Color('#ffe8bf'), nightFactor);
    sharedUniforms.uWarmth.value = THREE.MathUtils.lerp(s.warmth + goldenAmt * 0.14, 0.03, nightFactor);

    // Warm interior Sanctuary / Lobby lights & golden Menorah/portico/sakura uplights glow vibrantly at night!
    const lampFactor = s.interiorLampBoost * (0.76 + goldenAmt * 0.85 + nightFactor * 1.15);
    const extFactor = s.exteriorAccentBoost * (0.65 + goldenAmt * 1.1 + nightFactor * 2.45) + nightFactor * 1.35;
    church.lamps.forEach((l) => {
      l.light.intensity = l.baseIntensity * (l.role === 'exteriorAccent' ? extFactor : lampFactor);
    });

    if (church.applyNightEmissive) {
      church.applyNightEmissive(nightFactor);
    }
    if (onNightFactorChange) {
      onNightFactorChange(nightFactor);
    }

    if (lightShafts) {
      lightShafts.group.visible = qualityMode === 'high';
      if (qualityMode === 'high') {
        lightShafts.update(sunDir, '#' + sunLight.color.getHexString(), s.beamIntensity * dayBright * (1.0 - nightFactor * 0.92));
      }
    }
  }

  function setSeason(seasonId, keepHour = false) {
    if (!SEASONS[seasonId]) return;
    currentSeason = SEASONS[seasonId];
    if (!keepHour) {
      currentHour = currentSeason.defaultHour;
    }
    church.applySeasonFoliage(currentSeason);
    rebuildParticlesForSeason(currentSeason);
    updateLighting();
    return currentSeason;
  }

  function setHour(hour) {
    currentHour = Math.max(6.0, Math.min(22.0, hour));
    updateLighting();
  }

  function toggleNight() {
    if (isNightHour(currentHour)) {
      currentHour = currentSeason.defaultHour;
    } else {
      currentHour = 20.0;
    }
    updateLighting();
    return { season: currentSeason, hour: currentHour, isNight: isNightHour(currentHour) };
  }

  function randomizeSeasonAndTime() {
    const ids = Object.keys(SEASONS);
    const pickId = ids[Math.floor(Math.random() * ids.length)];
    // Curated atmospheric time slots: ~75% varied morning/afternoon/golden dusk, ~25% night view
    const timePool = [
      8.2 + Math.random() * 2.2,
      13.0 + Math.random() * 2.4,
      16.1 + Math.random() * 1.4,
      19.5 + Math.random() * 1.8
    ];
    const pickHour = Number(timePool[Math.floor(Math.random() * timePool.length)].toFixed(1));
    currentSeason = SEASONS[pickId];
    currentHour = pickHour;
    church.applySeasonFoliage(currentSeason);
    rebuildParticlesForSeason(currentSeason);
    updateLighting();
    return { season: currentSeason, hour: currentHour, isNight: isNightHour(currentHour) };
  }

  function update(dt, elapsedSec) {
    skyMat.uniforms.uTime.value = elapsedSec;
    const mode = currentSeason.particles.mode;
    const count = getActiveParticleCount(currentSeason);
    instMesh.count = count;
    const wind = currentSeason.wind;

    for (let i = 0; i < count; i++) {
      const p = states[i];
      if (mode === 'petals') {
        p.y -= (0.45 + (i % 4) * 0.08) * dt;
        p.x += (Math.sin(elapsedSec * 1.3 + p.phase) * 0.52 - 0.16 * wind) * dt;
        p.z += Math.cos(elapsedSec * 1.1 + p.phase) * 0.34 * dt;
        p.rx += dt * 1.8;
        p.ry += dt * 1.2;
        if (p.y < 0.08) { p.y = 7.8 + Math.random() * 2.2; }
      } else if (mode === 'leaves') {
        p.y -= (0.65 + (i % 5) * 0.09) * dt;
        p.x += (Math.sin(elapsedSec * 2.0 + p.phase) * 0.80 - 0.22 * wind) * dt;
        p.z += Math.cos(elapsedSec * 1.5 + p.phase) * 0.52 * dt;
        p.rx += dt * 2.5;
        p.rz += dt * 1.9;
        if (p.y < 0.08) { p.y = 8.0 + Math.random() * 2.2; }
      } else if (mode === 'motes') {
        p.y += Math.sin(elapsedSec * 0.6 + p.phase) * 0.07 * dt;
        p.x += Math.cos(elapsedSec * 0.4 + p.phase) * 0.11 * dt;
      } else if (mode === 'mist') {
        p.x += 0.35 * dt;
        if (p.x > 22) p.x = -16;
        p.rx = 0;
        p.ry = 0;
        p.rz = 0;
      }

      dummy.position.set(p.x, p.y, p.z);
      if (mode === 'mist') {
        dummy.rotation.set(0, 0.25, 0);
        dummy.scale.set(p.scale * 1.15, p.scale * 0.85, 1);
      } else {
        dummy.rotation.set(p.rx, p.ry, p.rz);
        dummy.scale.setScalar(p.scale);
      }
      dummy.updateMatrix();
      instMesh.setMatrixAt(i, dummy.matrix);
    }
    instMesh.instanceMatrix.needsUpdate = true;
  }

  function setQualityMode(mode) {
    qualityMode = mode === 'lite' ? 'lite' : 'high';
    sunLight.castShadow = qualityMode === 'high';
    if (lightShafts) {
      lightShafts.group.visible = qualityMode === 'high';
    }
    instMesh.count = getActiveParticleCount(currentSeason);
    updateLighting();
    return qualityMode;
  }

  setSeason('spring');

  return {
    SEASONS,
    setSeason,
    setHour,
    toggleNight,
    randomizeSeasonAndTime,
    isNightHour,
    setQualityMode,
    update,
    getCurrentSeason: () => currentSeason,
    getCurrentHour: () => currentHour,
    particleGroup
  };
}
