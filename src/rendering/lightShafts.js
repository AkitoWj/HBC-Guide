import * as THREE from 'three';

/**
 * Soft translucent watercolor sunbeam shafts streaming through the church's
 * tall west arched sanctuary windows and fellowship lobby south windows.
 */
export function createLightShafts() {
  const group = new THREE.Group();
  group.name = 'watercolorLightShafts';

  const shaderMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#ffe9bc') },
      uOpacity: { value: 0.14 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormalV = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        // Soft vertical fade away from the window pane
        float along = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
        float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.15);
        float alpha = along * edge * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });

  const beams = [];
  // Exact window openings from official church.draco.glb (origin = main front door at ground level)
  const sources = [
    // Sanctuary west wall open-curtain arched windows (BAY[1]=6.1, BAY[2]=10.0 → z=-6.1, -10.0)
    { pos: new THREE.Vector3(-5.35, 3.3, -6.1), width: 1.75, height: 3.8, length: 8.2, side: 'west' },
    { pos: new THREE.Vector3(-5.35, 3.3, -10.0), width: 1.75, height: 3.8, length: 8.2, side: 'west' },
    // Sanctuary east wall arched windows (morning sun from east)
    { pos: new THREE.Vector3(5.35, 3.2, -2.2), width: 1.65, height: 3.4, length: 7.4, side: 'east' },
    { pos: new THREE.Vector3(5.35, 3.2, -13.9), width: 1.55, height: 3.4, length: 7.2, side: 'east' },
    // Menorah Hall (燈台樓大廳) south windows & doorway (MY=22.0 → z=-22.2)
    { pos: new THREE.Vector3(8.25, 2.1, -22.35), width: 1.7, height: 2.6, length: 5.8, side: 'south' },
    { pos: new THREE.Vector3(11.7, 2.0, -22.35), width: 1.7, height: 2.6, length: 5.8, side: 'south' },
    { pos: new THREE.Vector3(15.15, 2.1, -22.35), width: 1.7, height: 2.6, length: 5.8, side: 'south' }
  ];

  const up = new THREE.Vector3(0, 1, 0);

  sources.forEach((src) => {
    const geo = new THREE.BoxGeometry(src.width, src.length, src.height * 0.62);
    geo.translate(0, src.length * 0.5, 0);
    const mesh = new THREE.Mesh(geo, shaderMat);
    mesh.position.copy(src.pos);
    mesh.userData = src;
    group.add(mesh);
    beams.push(mesh);
  });

  function update(sunDir, colorHex, intensityFactor) {
    shaderMat.uniforms.uColor.value.set(colorHex);
    const rayDir = sunDir.clone().negate().normalize();
    beams.forEach((b) => {
      const { side } = b.userData;
      let facing = 0;
      if (side === 'west') {
        facing = Math.max(0, -sunDir.x);
      } else if (side === 'east') {
        facing = Math.max(0, sunDir.x);
      } else if (side === 'south') {
        facing = Math.max(0, sunDir.z);
      }
      const vis = facing > 0.12 && sunDir.y > 0.10;
      b.visible = vis;
      if (vis) {
        b.quaternion.setFromUnitVectors(up, rayDir);
        const s = 0.62 + (1 - Math.min(sunDir.y, 0.9)) * 0.52;
        b.scale.set(1, s, 1);
      }
    });
    shaderMat.uniforms.uOpacity.value = Math.max(0, Math.min(0.20, intensityFactor));
  }

  return { group, update };
}
