import * as THREE from 'three';
import { shaderMaterial } from '@react-three/drei';

const PortalMaterial = shaderMaterial(
  {
    u_time: 0,
    u_scroll: 0,
    u_videoTexture: new THREE.Texture(),
  },
  // Vertex Shader
  /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  // Fragment Shader
  /* glsl */ `
    uniform float u_time;
    uniform float u_scroll;
    uniform sampler2D u_videoTexture;

    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;
      
      // Calculate distance from center
      vec2 center = vec2(0.5, 0.5);
      float dist = distance(uv, center);
      
      // 1. UV Zoom/Distortion
      // As u_scroll goes from 0 to 1, we zoom into the center
      // Power curve makes the zoom exponential towards the end
      float zoomFactor = max(0.0, 1.0 - pow(u_scroll, 2.0) * 0.9); 
      vec2 zoomedUv = center + (uv - center) * zoomFactor;
      
      // Add a slight barrel distortion
      float distortion = dist * u_scroll * 0.3;
      vec2 distortedUv = center + (zoomedUv - center) * (1.0 + distortion);
      
      // Make sure we clamp UVs so they don't wrap weirdly if zoom is excessive,
      vec2 finalUv = clamp(distortedUv, 0.0, 1.0);

      // 2. Chromatic Aberration
      // Offset channels based on scroll and distance from center
      float caStrength = pow(u_scroll, 1.5) * 0.08 * dist;
      vec2 offsetR = finalUv + vec2(caStrength, caStrength);
      vec2 offsetG = finalUv;
      vec2 offsetB = finalUv - vec2(caStrength, caStrength);
      
      float r = texture2D(u_videoTexture, offsetR).r;
      float g = texture2D(u_videoTexture, offsetG).g;
      float b = texture2D(u_videoTexture, offsetB).b;
      
      vec3 color = vec3(r, g, b);

      // 3. The Pupil Expansion (Alpha Mask / Threshold)
      // As u_scroll maxes out (approaches 1.0), the center should go completely black
      // We simulate a pupil expanding.
      float pupilRadius = pow(u_scroll, 3.0) * 2.0; // grows very large at the end
      float pupilSoftness = 0.5 - u_scroll * 0.45; // gets sharper as it grows
      
      // Calculate how close a pixel is to the expanding pupil
      float pupilMask = smoothstep(pupilRadius, pupilRadius + pupilSoftness, dist);
      
      // As u_scroll increases towards 1.0, fadeOut drops to 0, completely dissolving the pupil
      float fadeOut = smoothstep(1.0, 0.8, u_scroll);
      
      // We want the pupil black part to act as a transparent window to Phase 2.
      // 'pupilMask' is 0 in the pupil center, 1 outside.
      // Thus, alpha becomes 0 in the center pupil, revealing the Terrain Scene behind it.
      gl_FragColor = vec4(color * pupilMask * fadeOut, pupilMask * fadeOut);
    }
  `
);

export default PortalMaterial;
