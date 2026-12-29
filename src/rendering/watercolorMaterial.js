import * as THREE from 'three';

/**
 * Shared seasonal uniforms updated dynamically by seasonSystem.js
 * so every watercolor surface responds harmoniously to sunlight, shadows, and season mood.
 */
export function createWatercolorUniforms(pigmentWashTexture) {
  return {
    uWashTex: { value: pigmentWashTexture },
    uPaperHighlight: { value: new THREE.Color('#fcf8ef') },
    uShadowTint: { value: new THREE.Color('#8e9cb2') },
    uWarmth: { value: 0.08 }
  };
}

/**
 * World-space Light Watercolor (淡水彩) palette & surface pattern table
 * mapped directly to the 52 material names exported in church.draco.glb / scene.json.
 *
 * patternMode:
 *   0 = clean organic watercolor wash
 *   1 = running-bond red brick (0.22m x 0.068m)
 *   2 = golden Menorah mosaic tiles (0.43m x 0.43m)
 *   3 = soft organic wood grain streaks
 *   4 = polished floor tile grid (0.60m x 0.60m)
 *   5 = terrazzo / pebble mineral speckle
 *   6 = hazy distant neighbour building window bands
 *   7 = concrete plaza expansion joints
 */
export const WATERCOLOR_MATERIAL_TABLE = {
  // Architecture & Masonry
  '牆': { color: '#bd6f59', washScale: 0.16, washStrength: 0.16, edgeStrength: 0.14, highlightLift: 0.16, pattern: 1 },
  '石': { color: '#eee8dd', washScale: 0.22, washStrength: 0.09, edgeStrength: 0.12, highlightLift: 0.22, pattern: 5 },
  '白': { color: '#f4efe6', washScale: 0.24, washStrength: 0.06, edgeStrength: 0.10, highlightLift: 0.25, pattern: 0 },
  '粉牆': { color: '#f0ece4', washScale: 0.18, washStrength: 0.08, edgeStrength: 0.09, highlightLift: 0.24, pattern: 0 },
  '天花': { color: '#f4f0e8', washScale: 0.16, washStrength: 0.06, edgeStrength: 0.06, highlightLift: 0.26, pattern: 0 },
  '屋頂': { color: '#b4b1ab', washScale: 0.14, washStrength: 0.16, edgeStrength: 0.14, highlightLift: 0.16, pattern: 0 },
  '綠': { color: '#9eb8aa', washScale: 0.25, washStrength: 0.12, edgeStrength: 0.14, highlightLift: 0.18, pattern: 0 },
  '金': { color: '#e2c57f', washScale: 0.30, washStrength: 0.12, edgeStrength: 0.14, highlightLift: 0.20, pattern: 2, emissive: '#94702f', emissiveIntensity: 0.14 },
  '金字': { color: '#efe6cc', washScale: 0.30, washStrength: 0.06, edgeStrength: 0.08, highlightLift: 0.22, pattern: 0, emissive: '#c2ab73', emissiveIntensity: 0.18 },

  // Grounds & Exterior
  '外圍地': { color: '#dad4c8', washScale: 0.05, washStrength: 0.16, edgeStrength: 0.0, highlightLift: 0.18, pattern: 0 },
  '地': { color: '#cac5bc', washScale: 0.10, washStrength: 0.18, edgeStrength: 0.05, highlightLift: 0.16, pattern: 7 },
  '柏油': { color: '#7b8085', washScale: 0.10, washStrength: 0.14, edgeStrength: 0.03, highlightLift: 0.10, pattern: 0 },
  '標線': { color: '#f0ece2', washScale: 0.20, washStrength: 0.06, edgeStrength: 0.05, highlightLift: 0.24, pattern: 0 },
  '步道': { color: '#cfc7b9', washScale: 0.22, washStrength: 0.14, edgeStrength: 0.08, highlightLift: 0.16, pattern: 5 },
  '抿石': { color: '#c4bcb0', washScale: 0.26, washStrength: 0.14, edgeStrength: 0.10, highlightLift: 0.14, pattern: 5 },
  '灰石': { color: '#c4c0b8', washScale: 0.24, washStrength: 0.12, edgeStrength: 0.12, highlightLift: 0.15, pattern: 5 },
  '斜坡橘': { color: '#cf9975', washScale: 0.24, washStrength: 0.14, edgeStrength: 0.10, highlightLift: 0.16, pattern: 0 },
  '棚布': { color: '#86a2aa', washScale: 0.25, washStrength: 0.15, edgeStrength: 0.14, highlightLift: 0.18, pattern: 0 },
  '柵黃': { color: '#ebad47', washScale: 0.35, washStrength: 0.08, edgeStrength: 0.14, highlightLift: 0.16, pattern: 0 },

  // Interior Floors, Walls & Wood
  '磨石子': { color: '#ddd4c6', washScale: 0.18, washStrength: 0.09, edgeStrength: 0.06, highlightLift: 0.20, pattern: 5 },
  '拋光磚': { color: '#eee7da', washScale: 0.18, washStrength: 0.07, edgeStrength: 0.05, highlightLift: 0.22, pattern: 4 },
  '木地板': { color: '#a88469', washScale: 0.26, washStrength: 0.12, edgeStrength: 0.12, highlightLift: 0.12, pattern: 3 },
  '木紋牆': { color: '#c4b19e', washScale: 0.22, washStrength: 0.10, edgeStrength: 0.10, highlightLift: 0.18, pattern: 3 },
  '橡木': { color: '#d4a976', washScale: 0.30, washStrength: 0.11, edgeStrength: 0.12, highlightLift: 0.16, pattern: 3 },
  '木': { color: '#9c7258', washScale: 0.28, washStrength: 0.14, edgeStrength: 0.14, highlightLift: 0.12, pattern: 3 },
  '深木': { color: '#614638', washScale: 0.30, washStrength: 0.12, edgeStrength: 0.16, highlightLift: 0.08, pattern: 3 },
  '壁畫': { color: '#99a8ba', washScale: 0.20, washStrength: 0.14, edgeStrength: 0.08, highlightLift: 0.16, pattern: 0 },
  '公布欄': { color: '#efe9dc', washScale: 0.32, washStrength: 0.08, edgeStrength: 0.10, highlightLift: 0.20, pattern: 0 },

  // Furniture, Curtains & Accents
  '椅面': { color: '#b4aca0', washScale: 0.45, washStrength: 0.08, edgeStrength: 0.14, highlightLift: 0.16, pattern: 0 },
  '椅背': { color: '#dcd8d1', washScale: 0.45, washStrength: 0.07, edgeStrength: 0.14, highlightLift: 0.20, pattern: 0 },
  '鍍鉻': { color: '#d2d4d6', washScale: 0.60, washStrength: 0.05, edgeStrength: 0.12, highlightLift: 0.28, pattern: 0 },
  '皮椅': { color: '#ad8061', washScale: 0.40, washStrength: 0.12, edgeStrength: 0.15, highlightLift: 0.14, pattern: 0 },
  '窗簾': { color: '#84837f', washScale: 0.28, washStrength: 0.16, edgeStrength: 0.16, highlightLift: 0.12, pattern: 0 },
  '紅塑膠': { color: '#b85358', washScale: 0.40, washStrength: 0.12, edgeStrength: 0.14, highlightLift: 0.14, pattern: 0 },
  '綠漆': { color: '#61aa94', washScale: 0.35, washStrength: 0.10, edgeStrength: 0.14, highlightLift: 0.16, pattern: 0 },
  '深': { color: '#454341', washScale: 0.35, washStrength: 0.08, edgeStrength: 0.12, highlightLift: 0.06, pattern: 0 },
  '黑': { color: '#3b3a3a', washScale: 0.35, washStrength: 0.08, edgeStrength: 0.12, highlightLift: 0.05, pattern: 0 },

  // Foliage & Seasonal
  '草': { color: '#82ab63', washScale: 0.20, washStrength: 0.22, edgeStrength: 0.05, highlightLift: 0.16, pattern: 0 },
  '葉': { color: '#5d8b49', washScale: 0.35, washStrength: 0.22, edgeStrength: 0.08, highlightLift: 0.14, pattern: 0, side: THREE.DoubleSide },
  '樹皮': { color: '#786659', washScale: 0.45, washStrength: 0.16, edgeStrength: 0.14, highlightLift: 0.10, pattern: 0 },
  '櫻樹皮': { color: '#654f48', washScale: 0.45, washStrength: 0.16, edgeStrength: 0.14, highlightLift: 0.10, pattern: 0 },
  '山櫻花': { color: '#e2497a', washScale: 0.55, washStrength: 0.18, edgeStrength: 0.06, highlightLift: 0.18, pattern: 0, side: THREE.DoubleSide },
  '花瓣紅': { color: '#e56883', washScale: 0.55, washStrength: 0.18, edgeStrength: 0.06, highlightLift: 0.18, pattern: 0, side: THREE.DoubleSide },
  '蘭花': { color: '#d79ccc', washScale: 0.55, washStrength: 0.14, edgeStrength: 0.08, highlightLift: 0.22, pattern: 0, side: THREE.DoubleSide },

  // Distant Neighbouring Buildings (soft hazy watercolor backdrop washes)
  '周邊': { color: '#dedad2', washScale: 0.08, washStrength: 0.16, edgeStrength: 0.03, highlightLift: 0.28, pattern: 6 },
  '周邊灰': { color: '#cfd2d6', washScale: 0.08, washStrength: 0.16, edgeStrength: 0.03, highlightLift: 0.28, pattern: 6 },
  '周邊米': { color: '#e2d8c9', washScale: 0.08, washStrength: 0.16, edgeStrength: 0.03, highlightLift: 0.28, pattern: 6 },
  '周邊紅': { color: '#d2afa2', washScale: 0.08, washStrength: 0.16, edgeStrength: 0.03, highlightLift: 0.26, pattern: 6 }
};

/**
 * Creates a soft world-space light-watercolor (淡水彩) material preserving Three.js
 * real shadow maps, hemisphere bounce, interior point lights, and InstancedMesh compatibility.
 * Requires NO UVs on the target mesh!
 */
export function createWatercolorMaterial(opts, sharedUniforms) {
  const {
    color = '#ece6da',
    map = null,
    washScale = 0.22,
    washStrength = 0.14,
    edgeStrength = 0.14,
    highlightLift = 0.18,
    pattern = 0,
    opacity = 1,
    transparent = false,
    side = THREE.DoubleSide,
    emissive = '#000000',
    emissiveIntensity = 0,
    depthWrite = true
  } = opts;

  const mat = new THREE.MeshLambertMaterial({
    color: new THREE.Color(color),
    map,
    opacity,
    transparent,
    side,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
    depthWrite
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWashTex = sharedUniforms.uWashTex;
    shader.uniforms.uPaperHighlight = sharedUniforms.uPaperHighlight;
    shader.uniforms.uShadowTint = sharedUniforms.uShadowTint;
    shader.uniforms.uWarmth = sharedUniforms.uWarmth;
    shader.uniforms.uWashScale = { value: washScale };
    shader.uniforms.uWashStrength = { value: washStrength };
    shader.uniforms.uEdgeStrength = { value: edgeStrength };
    shader.uniforms.uHighlightLift = { value: highlightLift };
    shader.uniforms.uPatternMode = { value: pattern };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWcWorldPos;
        varying vec3 vWcWorldNorm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wcLocalPos = vec4( transformed, 1.0 );
        vec3 wcLocalNorm = objectNormal;
        #ifdef USE_INSTANCING
          wcLocalPos = instanceMatrix * wcLocalPos;
          wcLocalNorm = mat3( instanceMatrix ) * wcLocalNorm;
        #endif
        vWcWorldPos = ( modelMatrix * wcLocalPos ).xyz;
        vWcWorldNorm = normalize( mat3( modelMatrix ) * wcLocalNorm );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uWashTex;
        uniform vec3 uPaperHighlight;
        uniform vec3 uShadowTint;
        uniform float uWarmth;
        uniform float uWashScale;
        uniform float uWashStrength;
        uniform float uEdgeStrength;
        uniform float uHighlightLift;
        uniform float uPatternMode;
        varying vec3 vWcWorldPos;
        varying vec3 vWcWorldNorm;

        float wcHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }`
      )
      .replace(
        '#include <dithering_fragment>',
        `
        vec3 wcN = normalize( vWcWorldNorm );
        vec3 wcAbsN = abs( wcN );

        // Tri-planar world-space watercolor wash mottling (works with zero UVs!)
        vec2 wcUvA = vWcWorldPos.xz * uWashScale;
        vec2 wcUvB = vWcWorldPos.xy * uWashScale;
        vec2 wcUvC = vWcWorldPos.zy * uWashScale;
        vec3 washSample =
          texture2D( uWashTex, wcUvA ).rgb * wcAbsN.y +
          texture2D( uWashTex, wcUvB ).rgb * wcAbsN.z +
          texture2D( uWashTex, wcUvC ).rgb * wcAbsN.x;

        // World-space architectural facade UV (horizontal x/z, vertical y)
        vec2 wallUv = (wcAbsN.x > wcAbsN.z) ? vWcWorldPos.zy : vWcWorldPos.xy;
        vec2 floorUv = vWcWorldPos.xz;
        // Screen-space UV derivatives computed BEFORE any floor/mod/fract to avoid boundary spikes
        vec2 dWall = vec2(
          length( vec2( dFdx( wallUv.x ), dFdy( wallUv.x ) ) ),
          length( vec2( dFdx( wallUv.y ), dFdy( wallUv.y ) ) )
        );
        vec2 dFloor = vec2(
          length( vec2( dFdx( floorUv.x ), dFdy( floorUv.x ) ) ),
          length( vec2( dFdx( floorUv.y ), dFdy( floorUv.y ) ) )
        );

        // ---- Procedural world-space surface hints (matched to Blender dimensions, analytic AA) ----
        if ( uPatternMode > 0.5 && uPatternMode < 1.5 ) {
          // 1: Running-bond red brick (0.22m x 0.068m) with analytic derivative AA & moire-free LOD fade
          float rowH = 0.068;
          float brickW = 0.22;
          vec2 fw = dWall / vec2( brickW, rowH );
          float brickLod = 1.0 - smoothstep( 0.11, 0.32, max( fw.x, fw.y ) );
          vec3 mortarCol = mix( gl_FragColor.rgb * 1.05, vec3( 0.80, 0.74, 0.68 ), 0.44 );
          if ( wcAbsN.y < 0.6 ) {
            vec3 avgBrickCol = mix( mortarCol, gl_FragColor.rgb, 0.86 );
            if ( brickLod > 0.002 ) {
              float rowIdx = floor( wallUv.y / rowH );
              float shift = mod( rowIdx, 2.0 ) * ( brickW * 0.5 );
              vec2 bPos = vec2( wallUv.x + shift, wallUv.y );
              vec2 bCell = floor( bPos / vec2( brickW, rowH ) );
              vec2 bFrac = fract( bPos / vec2( brickW, rowH ) );
              float aaX = clamp( max( 0.055, fw.x * 1.35 ), 0.055, 0.45 );
              float aaY = clamp( max( 0.11, fw.y * 1.35 ), 0.11, 0.48 );
              float mortarX = smoothstep( 0.0, aaX, bFrac.x ) * smoothstep( 1.0, 1.0 - aaX, bFrac.x );
              float mortarY = smoothstep( 0.0, aaY, bFrac.y ) * smoothstep( 1.0, 1.0 - aaY, bFrac.y );
              float isBrick = mortarX * mortarY;
              float bTone = ( wcHash( bCell ) - 0.5 ) * 0.20 * brickLod;
              vec3 detailCol = mix( mortarCol, gl_FragColor.rgb * ( 1.0 + bTone ), mix( 0.42, 1.0, isBrick ) );
              gl_FragColor.rgb = mix( avgBrickCol, detailCol, brickLod );
            } else {
              gl_FragColor.rgb = avgBrickCol;
            }
          }
        } else if ( uPatternMode > 1.5 && uPatternMode < 2.5 ) {
          // 2: Menorah golden mosaic tiles (0.43m x 0.43m)
          vec2 fw2 = dWall / 0.43;
          float lod2 = 1.0 - smoothstep( 0.12, 0.35, max( fw2.x, fw2.y ) );
          vec2 tFrac = fract( wallUv / 0.43 );
          float aa2 = clamp( max( 0.05, max( fw2.x, fw2.y ) * 1.3 ), 0.05, 0.42 );
          float grout = smoothstep( 0.0, aa2, tFrac.x ) * smoothstep( 1.0, 1.0 - aa2, tFrac.x )
                      * smoothstep( 0.0, aa2, tFrac.y ) * smoothstep( 1.0, 1.0 - aa2, tFrac.y );
          float tVar = ( wcHash( floor( wallUv / 0.43 ) ) - 0.5 ) * 0.13 * lod2;
          vec3 detail2 = mix( gl_FragColor.rgb * 0.76, gl_FragColor.rgb * ( 1.0 + tVar ), grout );
          gl_FragColor.rgb = mix( gl_FragColor.rgb * 0.96, detail2, lod2 );
        } else if ( uPatternMode > 2.5 && uPatternMode < 3.5 ) {
          // 3: Soft organic wood grain streaks
          float plankCoord = ( wcAbsN.y > 0.6 ) ? floorUv.y : wallUv.x;
          float grainCoord = ( wcAbsN.y > 0.6 ) ? floorUv.x : wallUv.y;
          float dPlank = ( wcAbsN.y > 0.6 ) ? dFloor.y : dWall.x;
          float fw3 = dPlank / 0.18;
          float lod3 = 1.0 - smoothstep( 0.12, 0.35, fw3 );
          float grainLod = 1.0 - smoothstep( 0.012, 0.04, dPlank );
          float pIdx = floor( plankCoord / 0.18 );
          float pFrac = fract( plankCoord / 0.18 );
          float aa3 = clamp( max( 0.04, fw3 * 1.3 ), 0.04, 0.42 );
          float seam = smoothstep( 0.0, aa3, pFrac ) * smoothstep( 1.0, 1.0 - aa3, pFrac );
          float grain = sin( plankCoord * 42.0 + grainCoord * 3.2 + washSample.r * 6.0 ) * 0.045 * grainLod;
          float pVar = ( wcHash( vec2( pIdx, 3.7 ) ) - 0.5 ) * 0.14 * lod3;
          gl_FragColor.rgb *= mix( 0.98, 0.90 + 0.10 * seam + pVar, lod3 ) + grain;
        } else if ( uPatternMode > 3.5 && uPatternMode < 4.5 ) {
          // 4: Polished lobby tile grid (0.60m x 0.60m)
          vec2 fw4 = dFloor / 0.60;
          float lod4 = 1.0 - smoothstep( 0.12, 0.36, max( fw4.x, fw4.y ) );
          vec2 tFrac = fract( floorUv / 0.60 );
          float aa4 = clamp( max( 0.025, max( fw4.x, fw4.y ) * 1.3 ), 0.025, 0.38 );
          float grout = smoothstep( 0.0, aa4, tFrac.x ) * smoothstep( 1.0, 1.0 - aa4, tFrac.x )
                      * smoothstep( 0.0, aa4, tFrac.y ) * smoothstep( 1.0, 1.0 - aa4, tFrac.y );
          float tVar = ( wcHash( floor( floorUv / 0.60 ) ) - 0.5 ) * 0.035 * lod4;
          vec3 detail4 = mix( gl_FragColor.rgb * 0.89, gl_FragColor.rgb * ( 1.0 + tVar ), grout );
          gl_FragColor.rgb = mix( gl_FragColor.rgb * 0.99, detail4, lod4 );
        } else if ( uPatternMode > 4.5 && uPatternMode < 5.5 ) {
          // 5: Terrazzo / stone mineral speckles
          float dPos = length( fwidth( vWcWorldPos ) );
          float lod5a = 1.0 - smoothstep( 0.010, 0.030, dPos );
          float lod5b = 1.0 - smoothstep( 0.022, 0.065, dPos );
          float sp1 = wcHash( floor( ( vWcWorldPos.xz + vWcWorldPos.y ) * 22.0 ) );
          float sp2 = wcHash( floor( ( vWcWorldPos.xy + vWcWorldPos.z ) * 11.0 ) );
          float speck = ( sp1 - 0.5 ) * 0.065 * lod5a + ( sp2 - 0.5 ) * 0.045 * lod5b;
          gl_FragColor.rgb *= ( 1.0 + speck );
        } else if ( uPatternMode > 5.5 && uPatternMode < 6.5 ) {
          // 6: Distant neighbour buildings — very soft faded window-band watercolor wash
          if ( wcAbsN.y < 0.55 ) {
            vec2 wGrid = fract( wallUv / vec2( 2.8, 3.2 ) );
            vec2 aa6 = clamp( dWall / vec2( 2.8, 3.2 ) * 1.4, vec2( 0.03 ), vec2( 0.22 ) );
            float inWin = smoothstep( 0.25 - aa6.x, 0.25 + aa6.x, wGrid.x ) * ( 1.0 - smoothstep( 0.72 - aa6.x, 0.72 + aa6.x, wGrid.x ) )
                        * smoothstep( 0.22 - aa6.y, 0.22 + aa6.y, wGrid.y ) * ( 1.0 - smoothstep( 0.74 - aa6.y, 0.74 + aa6.y, wGrid.y ) );
            gl_FragColor.rgb = mix( gl_FragColor.rgb, gl_FragColor.rgb * vec3( 0.76, 0.79, 0.82 ), inWin * 0.34 );
          }
        } else if ( uPatternMode > 6.5 && uPatternMode < 7.5 ) {
          // 7: Concrete plaza subtle diagonal expansion joints (rotated ~38 deg)
          float ang = 0.663;
          vec2 rp = vec2( floorUv.x * cos(ang) - floorUv.y * sin(ang), floorUv.x * sin(ang) + floorUv.y * cos(ang) );
          vec2 fw7 = dFloor / 4.6;
          float lod7 = 1.0 - smoothstep( 0.10, 0.32, max( fw7.x, fw7.y ) );
          vec2 jFrac = fract( rp / 4.6 );
          float aa7 = clamp( max( 0.008, max( fw7.x, fw7.y ) * 1.35 ), 0.008, 0.22 );
          float joint = smoothstep( 0.0, aa7, jFrac.x ) * smoothstep( 1.0, 1.0 - aa7, jFrac.x )
                      * smoothstep( 0.0, aa7, jFrac.y ) * smoothstep( 1.0, 1.0 - aa7, jFrac.y );
          gl_FragColor.rgb *= mix( 1.0, mix( 0.86, 1.0, joint ), lod7 );
        }

        // Soft organic brush-wash value variation
        float washVal = ( washSample.r - 0.5 ) * 2.0;
        float pigmentGran = ( washSample.g - 0.5 ) * 2.0;
        gl_FragColor.rgb *= ( 1.0 + washVal * uWashStrength + pigmentGran * ( uWashStrength * 0.35 ) );

        // High-key watercolor shadow tint & warm paper highlight lift
        float wcLum = dot( gl_FragColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
        float shadowAmt = smoothstep( 0.54, 0.05, wcLum );
        gl_FragColor.rgb = mix( gl_FragColor.rgb, gl_FragColor.rgb * uShadowTint * 1.24 + uShadowTint * 0.12, shadowAmt * 0.44 );

        float hiAmt = smoothstep( 0.60, 1.02, wcLum );
        gl_FragColor.rgb = mix( gl_FragColor.rgb, uPaperHighlight, hiAmt * uHighlightLift );

        // Subtle Fresnel pigment-pooling edge ring (水漬積墨邊緣)
        vec3 wcViewDir = normalize( vViewPosition );
        float wcFresnel = pow( 1.0 - clamp( abs( dot( normalize( vNormal ), wcViewDir ) ), 0.0, 1.0 ), 2.2 );
        float poolEdge = wcFresnel * ( 0.65 + 0.35 * washSample.b ) * uEdgeStrength;
        gl_FragColor.rgb *= ( 1.0 - poolEdge );

        // Seasonal warm/cool tint
        gl_FragColor.rgb += vec3( uWarmth * 0.42, uWarmth * 0.16, -uWarmth * 0.32 ) * wcLum;

        #include <dithering_fragment>`
      );
  };

  mat.customProgramCacheKey = () =>
    `wc-${pattern}-${washScale.toFixed(2)}-${washStrength.toFixed(2)}-${edgeStrength.toFixed(2)}-${highlightLift.toFixed(2)}-${map ? 1 : 0}`;

  return mat;
}
